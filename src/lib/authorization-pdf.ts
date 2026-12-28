import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { company, paymentDefaults } from "@/content/company";
import {
  chineseRecipient,
  chineseSignatoryTitle,
  normalizeLetterText,
  tenderAuthorizationBodyZh,
  tenderAuthorizationChinese,
  type AuthorizationFields,
} from "@/content/authorization";
import type { PdfSeal } from "@/lib/pdf";

const pageWidth = 595.28;
const pageHeight = 841.89;
const margin = 54;
const ink = rgb(0.08, 0.08, 0.08);
const muted = rgb(0.38, 0.36, 0.34);
const accent = rgb(0.361, 0.176, 0.569);
const cream = rgb(0.965, 0.949, 0.918);

export type AuthorizationPdfInput = AuthorizationFields & {
  lang: "en" | "zh";
  templateId?: string;
  number: string;
  date: string;
  body: string;
  phone?: string;
  seal?: PdfSeal | null;
};

async function loadFontkit() {
  const imported = (await import("@pdf-lib/fontkit")) as { default?: { create: (buffer: Uint8Array) => unknown } };
  return imported.default ?? imported;
}

function pdfText(value: string) {
  return normalizeLetterText(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

function textWidth(font: PDFFont, text: string, size: number) {
  try {
    return font.widthOfTextAtSize(text, size);
  } catch {
    return text.length * size * 0.5;
  }
}

function fontFor(text: string, preferred: PDFFont, fallback: PDFFont, size: number) {
  try {
    preferred.widthOfTextAtSize(text, size);
    return preferred;
  } catch {
    return fallback;
  }
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  const tokens: string[] = [];
  let word = "";
  for (const char of pdfText(text)) {
    if (/[\u3400-\u9fff]/.test(char)) {
      if (word) tokens.push(word);
      word = "";
      tokens.push(char);
    } else if (char === " ") {
      if (word) tokens.push(word);
      word = "";
      tokens.push(" ");
    } else {
      word += char;
    }
  }
  if (word) tokens.push(word);
  for (const token of tokens) {
    const next = line + token;
    if (line && textWidth(font, next, size) > maxWidth) {
      lines.push(line.trimEnd());
      line = token.trimStart();
    } else {
      line = next;
    }
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines.length ? lines : [""];
}

function drawSeal(page: PDFPage, sealImage: Awaited<ReturnType<PDFDocument["embedPng"]>>, seal: PdfSeal) {
  const width = Math.max(72, (seal.size / 100) * pageWidth);
  const height = (sealImage.height / sealImage.width) * width;
  const x = (seal.x / 100) * pageWidth;
  const y = pageHeight - (seal.y / 100) * pageHeight - height;
  page.drawImage(sealImage, { x, y, width, height });
}

export async function buildAuthorizationLetterPdf(input: AuthorizationPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit((await loadFontkit()) as Parameters<PDFDocument["registerFontkit"]>[0]);
  const latin = await doc.embedFont(StandardFonts.TimesRoman);
  const latinBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const cjk = await doc.embedFont(await readFile(path.join(process.cwd(), "src/fonts/wqy-microhei.ttf")), { subset: true });
  const logo = await doc.embedPng(await readFile(path.join(process.cwd(), "public/brand/magpie-logo-purple.png")));
  const watermark = await doc.embedPng(await readFile(path.join(process.cwd(), "public/brand/magpie-watermark.png")));
  const page = doc.addPage([pageWidth, pageHeight]);

  const zh = input.lang === "zh";
  const bodyFont = zh ? cjk : latin;
  const boldFont = zh ? cjk : latinBold;
  const recipientSource = {
    ...input,
    recipientTitle: pdfText(input.recipientTitle),
    recipientOrg: pdfText(input.recipientOrg),
    recipientAddress: pdfText(input.recipientAddress),
  };
  const recipient = zh ? chineseRecipient(recipientSource) : recipientSource;
  const title = zh ? tenderAuthorizationChinese.title : "AUTHORIZATION LETTER";
  const body = pdfText(zh && input.templateId !== "blank" ? tenderAuthorizationBodyZh(input) : input.body);
  const closing = zh ? "此致" : "Sincerely,";
  const role = zh ? chineseSignatoryTitle(input.signatoryTitle) : input.signatoryTitle;
  const companyLine = zh ? company.nameZh : company.nameEn;
  const dateLabel = zh ? "日期" : "Date";
  const numberLabel = zh ? "授权编号" : "Auth No";
  const toLabel = zh ? "致：" : "To:";
  const footerAddress = zh
    ? "中国广东省深圳市南山区粤海街道麻岭社区高新中二道2号深圳软件园6栋401-26"
    : company.address.replace(/\s*\n\s*/g, ", ");
  const phone = (input.phone?.trim() || paymentDefaults.phone).replace(/\D/g, "");
  const local = phone.startsWith("86") ? phone.slice(2) : phone;
  const phoneLine = local.length === 11 ? `+86 ${local.slice(0, 3)} ${local.slice(3, 7)} ${local.slice(7)}` : `+86 ${local}`;

  page.drawRectangle({ x: 0, y: pageHeight - 108, width: pageWidth, height: 108, color: cream });
  page.drawRectangle({ x: 0, y: pageHeight - 114, width: pageWidth, height: 6, color: accent });
  page.drawRectangle({ x: 0, y: 0, width: pageWidth, height: 78, color: cream });
  page.drawRectangle({ x: 0, y: 78, width: pageWidth, height: 4, color: accent });

  const markSize = 280;
  page.drawImage(watermark, {
    x: (pageWidth - markSize) / 2,
    y: (pageHeight - markSize) / 2 - 10,
    width: markSize,
    height: markSize,
  });

  const logoH = 50;
  const logoW = (logo.width / logo.height) * logoH;
  page.drawImage(logo, { x: margin, y: pageHeight - 30 - logoH, width: logoW, height: logoH });

  const zhW = cjk.widthOfTextAtSize(company.nameZh, 16);
  const enW = latin.widthOfTextAtSize(company.nameEn, 10);
  page.drawText(company.nameZh, {
    x: pageWidth - margin - zhW,
    y: pageHeight - 48,
    size: 16,
    font: cjk,
    color: ink,
  });
  page.drawText(company.nameEn, {
    x: pageWidth - margin - enW,
    y: pageHeight - 66,
    size: 10,
    font: latin,
    color: accent,
  });

  const labelFont = zh ? cjk : latinBold;
  const numberW = labelFont.widthOfTextAtSize(numberLabel, 10) + 8 + latinBold.widthOfTextAtSize(input.number, 10);
  page.drawText(numberLabel, {
    x: pageWidth - margin - numberW,
    y: pageHeight - 86,
    size: 10,
    font: labelFont,
    color: accent,
  });
  page.drawText(input.number, {
    x: pageWidth - margin - latinBold.widthOfTextAtSize(input.number, 10),
    y: pageHeight - 86,
    size: 10,
    font: latinBold,
    color: accent,
  });

  const dateLine = pdfText(`${dateLabel}  ${input.date}`);
  const dateFont = fontFor(dateLine, zh ? cjk : latin, cjk, 10);
  page.drawText(dateLine, {
    x: pageWidth - margin - textWidth(dateFont, dateLine, 10),
    y: pageHeight - 136,
    size: 10,
    font: dateFont,
    color: ink,
  });

  let y = pageHeight - 172;
  const titleW = boldFont.widthOfTextAtSize(title, zh ? 24 : 20);
  page.drawText(title, {
    x: (pageWidth - titleW) / 2,
    y,
    size: zh ? 24 : 20,
    font: boldFont,
    color: accent,
  });

  y -= 36;
  page.drawText(toLabel, { x: margin, y, size: 11, font: boldFont, color: ink });
  y -= 16;
  for (const row of [recipient.recipientTitle, recipient.recipientOrg, recipient.recipientAddress]) {
    if (!row) continue;
    const clean = pdfText(row);
    const font = fontFor(clean, /[\u3400-\u9fff]/.test(clean) ? cjk : latin, cjk, 11);
    page.drawText(clean, { x: margin, y, size: 11, font, color: ink });
    y -= 15;
  }

  y -= 12;
  const maxWidth = pageWidth - margin * 2;
  for (const paragraph of body.split("\n")) {
    if (!paragraph.trim()) {
      y -= 10;
      continue;
    }
    for (const row of wrap(paragraph, bodyFont, 11, maxWidth)) {
      const font = fontFor(row, bodyFont, cjk, 11);
      page.drawText(row, { x: margin, y, size: 11, font, color: ink });
      y -= 16;
    }
    y -= 8;
  }

  y -= 6;
  page.drawText(closing, { x: margin, y, size: 11, font: bodyFont, color: ink });

  const signatoryName = pdfText(input.signatoryName);
  page.drawText(signatoryName, { x: margin, y: 184, size: 12, font: fontFor(signatoryName, latinBold, cjk, 12), color: ink });
  if (role) {
    const cleanRole = pdfText(role);
    page.drawText(cleanRole, { x: margin, y: 168, size: 10, font: fontFor(cleanRole, bodyFont, cjk, 10), color: ink });
  }
  page.drawText(companyLine, {
    x: margin,
    y: 154,
    size: 10,
    font: zh ? cjk : latin,
    color: muted,
  });

  if (input.seal && (input.seal.mime === "image/png" || input.seal.mime === "image/jpeg")) {
    try {
      const embedded =
        input.seal.mime === "image/png" ? await doc.embedPng(input.seal.bytes) : await doc.embedJpg(input.seal.bytes);
      drawSeal(page, embedded, input.seal);
    } catch {
      // Keep the letter even if the seal image cannot be drawn.
    }
  } else {
    try {
      const seal = await doc.embedPng(await readFile(path.join(process.cwd(), "public/brand/company-seal.png")));
      const sealW = 118;
      const sealH = (seal.height / seal.width) * sealW;
      page.drawImage(seal, {
        x: pageWidth - margin - sealW + 6,
        y: 136,
        width: sealW,
        height: sealH,
      });
    } catch {
      // The letter can print without a seal if the image is missing.
    }
  }

  const footerRows = [footerAddress, phoneLine, company.email];
  footerRows.forEach((row, index) => {
    const font = /[\u3400-\u9fff]/.test(row) ? cjk : latin;
    const width = font.widthOfTextAtSize(row, 8);
    page.drawText(row, {
      x: (pageWidth - width) / 2,
      y: 52 - index * 13,
      size: 8,
      font,
      color: index === 0 ? ink : muted,
    });
  });

  return doc.save();
}
