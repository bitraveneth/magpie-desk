import { readFile } from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { company, defaultBranch, paymentDefaults } from "@/content/company";
import { authorizationNumberBase, tenderAuthorizationBody, tenderAuthorizationDefaults } from "@/content/authorization";
import { questionBank } from "@/content/questions";
import { ensurePipelineSamples } from "@/lib/sample-pipeline";
import { join, keepDatabaseAwake, prisma } from "@/lib/db";
import { holdReads, keep, remember } from "@/lib/read-cache";
import { formatDocumentNumber, invoiceNumberBase, shortNumber, uniqueCode } from "@/lib/contract-number";
import { ndaBody } from "@/lib/nda-text";

export const documentKinds = ["requirement", "quotation", "contract", "invoice", "authorization"] as const;
export type DocumentKind = (typeof documentKinds)[number];

export function isDocumentKind(value: string): value is DocumentKind {
  return documentKinds.includes(value as DocumentKind);
}

const jobInclude = {
  partner: true,
  nda: true,
  answers: true,
  files: {
    select: { id: true, questionId: true, fileName: true, mime: true, createdAt: true },
    orderBy: { createdAt: "asc" as const },
  },
  quotation: {
    include: {
      lines: { orderBy: { sort: "asc" as const } },
      contract: {
        include: {
          invoice: { include: { lines: { orderBy: { sort: "asc" as const } } } },
        },
      },
    },
  },
} as const;

export type DeskJob = NonNullable<Awaited<ReturnType<typeof getJob>>>;

export async function origin(): Promise<string> {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const proto = headerList.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

const globalForDesk = globalThis as unknown as {
  deskReady?: boolean;
  deskPromise?: Promise<void> | null;
  questionCache?: Awaited<ReturnType<typeof prisma.requirementQuestion.findMany>> | null;
  questionCachedAt?: number;
};
let questionCache: Awaited<ReturnType<typeof prisma.requirementQuestion.findMany>> | null = globalForDesk.questionCache ?? null;
let questionCachedAt = globalForDesk.questionCachedAt ?? 0;

export function invalidateQuestionCache() {
  questionCache = null;
  questionCachedAt = 0;
  globalForDesk.questionCache = null;
  globalForDesk.questionCachedAt = 0;
}

export async function ensureDesk() {
  if (globalForDesk.deskReady) return;
  if (!globalForDesk.deskPromise) {
    globalForDesk.deskPromise = loadDesk()
      .then(() => {
        globalForDesk.deskReady = true;
      })
      .catch((error: unknown) => {
        globalForDesk.deskPromise = null;
        throw error;
      });
  }
  await globalForDesk.deskPromise;
}

async function loadDesk() {
  const ready = await prisma.companyProfile.findUnique({ where: { id: "company" }, select: { seeded: true } });
  if (ready?.seeded) {
    keepDatabaseAwake();
    return;
  }

  await prisma.companyProfile.upsert({
    where: { id: "company" },
    update: {},
    create: {
      id: "company",
      publicName: company.publicName,
      nameEn: company.nameEn,
      nameZh: company.nameZh,
      email: company.email,
      address: company.address,
    },
  });

  await ensurePaymentDefaults();

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(8421101)`;
    const current = await tx.companyProfile.findUniqueOrThrow({ where: { id: "company" } });
    if (current.seeded) return;

    await tx.partner.upsert({
      where: { code: "sample-partner" },
      update: {},
      create: { name: "Sample Partner", code: "sample-partner", sample: true },
    });

    await tx.companyProfile.update({
      where: { id: "company" },
      data: { seeded: true },
    });
  });

  await ensureQuestions();
  await refreshUntouchedQuestions();
  await syncQuestionPath();
  await ensurePipelineSamples();
  keepDatabaseAwake();
}

async function syncQuestionPath() {
  const gate = await prisma.requirementQuestion.findUnique({ where: { id: "project-type" }, select: { options: true } });
  const shop = await prisma.requirementQuestion.findUnique({ where: { id: "shop-sell" }, select: { id: true } });
  const languages = await prisma.requirementQuestion.findUnique({ where: { id: "site-languages" }, select: { types: true } });
  const ready =
    gate?.options.includes("Ecommerce website") &&
    Boolean(shop) &&
    languages?.types.includes("WEBSITE") &&
    languages.types.includes("SHOP");
  if (ready) return;

  for (let index = 0; index < questionBank.length; index += 6) {
    const chunk = questionBank.slice(index, index + 6);
    await prisma.$transaction(
      chunk.map((question) =>
        prisma.requirementQuestion.upsert({
          where: { id: question.id },
          update: {
            types: question.types,
            section: question.section,
            sectionLabel: question.sectionLabel,
            sectionSort: question.sectionSort,
            sort: question.sort,
            ...(question.id === "project-type" || question.section === "shop"
              ? {
                  label: question.label,
                  help: question.help,
                  kind: question.kind,
                  options: question.options,
                  required: question.required,
                  locked: question.locked,
                }
              : {}),
          },
          create: {
            id: question.id,
            section: question.section,
            sectionLabel: question.sectionLabel,
            sort: question.sort,
            sectionSort: question.sectionSort,
            label: question.label,
            help: question.help,
            kind: question.kind,
            options: question.options,
            types: question.types,
            required: question.required,
            locked: question.locked,
            dependsOn: question.dependsOn,
            dependsValue: question.dependsValue,
          },
        }),
      ),
    );
  }
  invalidateQuestionCache();
}

const retiredChoices: Record<string, { kind: string; options: string[] }> = {
  "site-languages": { kind: "SHORT", options: [] },
  "dev-language": {
    kind: "DROPDOWN",
    options: ["No preference", "JavaScript or TypeScript", "PHP", "Python", "Java or C#", "Other"],
  },
};

function sameList(left: string[], right: string[]) {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}

async function refreshUntouchedQuestions() {
  const rows = await prisma.requirementQuestion.findMany({ where: { id: { in: Object.keys(retiredChoices) } } });
  let changed = false;
  for (const row of rows) {
    const previous = retiredChoices[row.id];
    const seed = questionBank.find((question) => question.id === row.id);
    if (!previous || !seed) continue;
    if (row.kind !== previous.kind || !sameList(row.options, previous.options)) continue;
    await prisma.requirementQuestion.update({
      where: { id: row.id },
      data: {
        section: seed.section,
        sectionLabel: seed.sectionLabel,
        sectionSort: seed.sectionSort,
        sort: seed.sort,
        label: seed.label,
        help: seed.help,
        kind: seed.kind,
        options: seed.options,
        types: seed.types,
      },
    });
    changed = true;
  }
  if (changed) invalidateQuestionCache();
}

async function ensureQuestions() {
  const existing = await prisma.requirementQuestion.findMany({ select: { id: true } });
  const have = new Set(existing.map((row) => row.id));
  for (const question of questionBank) {
    if (have.has(question.id)) continue;
    await prisma.requirementQuestion.create({
      data: {
        id: question.id,
        section: question.section,
        sectionLabel: question.sectionLabel,
        sort: question.sort,
        sectionSort: question.sectionSort,
        label: question.label,
        help: question.help,
        kind: question.kind,
        options: question.options,
        types: question.types,
        required: question.required,
        locked: question.locked,
        dependsOn: question.dependsOn,
        dependsValue: question.dependsValue,
      },
    });
  }
}

export async function listQuestions() {
  await ensureDesk();
  if (questionCache && Date.now() - questionCachedAt < 30_000) return questionCache;
  questionCache = await prisma.requirementQuestion.findMany({
    orderBy: [{ sectionSort: "asc" }, { sort: "asc" }],
  });
  questionCachedAt = Date.now();
  globalForDesk.questionCache = questionCache;
  globalForDesk.questionCachedAt = questionCachedAt;
  return questionCache;
}

export async function getPublicBrief(shareToken: string) {
  await ensureDesk();
  return prisma.requirement.findUnique({
    where: { shareToken },
    include: {
      answers: true,
      files: { select: { id: true, questionId: true, fileName: true } },
      nda: true,
      quotation: { select: { id: true } },
    },
  });
}

export async function getCompany() {
  await ensureDesk();
  const profile = await prisma.companyProfile.findUniqueOrThrow({ where: { id: "company" } });
  return profile;
}

export async function ensurePaymentDefaults() {
  const row = await prisma.paymentSettings.upsert({
    where: { id: "payments" },
    update: {},
    create: { id: "payments", ...paymentDefaults },
  });
  const blank = !row.companyName && !row.taxNumber && !row.bankName && !row.accountName && !row.accountNumber;
  if (!blank) return row;
  return prisma.paymentSettings.update({
    where: { id: "payments" },
    data: { ...paymentDefaults },
  });
}

export async function getPayments() {
  await ensureDesk();
  return remember("payments", () => ensurePaymentDefaults());
}

export async function listBankAccounts() {
  await ensureDesk();
  return remember("banks", async () => {
    const payments = await ensurePaymentDefaults();
    const existing = await prisma.bankAccount.findMany({ orderBy: { createdAt: "asc" } });
    if (existing.length > 0) {
      const combined = existing.find((account) => account.bankName === "平安银行深圳新城支行" && !account.branchName);
      if (!combined) return existing;
      const fixed = await prisma.bankAccount.update({
        where: { id: combined.id },
        data: { bankName: defaultBranch.bankName, branchName: defaultBranch.branchName },
      });
      return existing.map((account) => (account.id === fixed.id ? fixed : account));
    }
    const created = await prisma.bankAccount.create({
      data: {
        bankName: defaultBranch.bankName,
        branchName: defaultBranch.branchName,
        accountName: payments.accountName || paymentDefaults.accountName,
        accountNumber: payments.accountNumber || paymentDefaults.accountNumber,
        isDefault: true,
      },
    });
    return [created];
  });
}

export function paymentDetailLines(payments: {
  companyName: string;
  taxNumber: string;
  address: string;
  phone: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
}) {
  return [
    payments.companyName ? `Company: ${payments.companyName}` : "",
    payments.taxNumber ? `Tax number: ${payments.taxNumber}` : "",
    payments.address ? `Address: ${payments.address}` : "",
    payments.phone ? `Phone: ${payments.phone}` : "",
    payments.bankName ? `Bank: ${payments.bankName}` : "",
    payments.accountName ? `Account name: ${payments.accountName}` : "",
    payments.accountNumber ? `Account number: ${payments.accountNumber}` : "",
  ].filter(Boolean);
}

export async function getJob(id: string) {
  await ensureDesk();
  return remember(`job:${id}`, () => prisma.requirement.findUnique({ ...join, where: { id }, include: jobInclude }));
}

export async function getJobByToken(shareToken: string) {
  await ensureDesk();
  return prisma.requirement.findUnique({ ...join, where: { shareToken }, include: jobInclude });
}

export async function getJobByQuotation(id: string) {
  await ensureDesk();
  const quotation = await prisma.quotation.findUnique({
    where: { id },
    select: { requirementId: true },
  });
  if (!quotation) return null;
  return getJob(quotation.requirementId);
}

export async function getJobByContract(id: string) {
  await ensureDesk();
  const contract = await prisma.contract.findUnique({
    where: { id },
    select: { quotation: { select: { requirementId: true } } },
  });
  if (!contract) return null;
  return getJob(contract.quotation.requirementId);
}

export async function getJobByInvoice(id: string) {
  await ensureDesk();
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    select: { contract: { select: { quotation: { select: { requirementId: true } } } } },
  });
  if (!invoice?.contract) return null;
  return getJob(invoice.contract.quotation.requirementId);
}

const invoiceInclude = {
  lines: { orderBy: { sort: "asc" as const } },
  contract: { include: { quotation: { include: { requirement: true } } } },
} as const;

export async function getInvoiceRecord(id: string) {
  await ensureDesk();
  return remember(`invoice:${id}`, () => prisma.invoice.findUnique({ ...join, where: { id }, include: invoiceInclude }));
}

export async function listInvoices() {
  await ensureDesk();
  return remember("invoices", () =>
    prisma.invoice.findMany({
      ...join,
      orderBy: { updatedAt: "desc" },
      include: invoiceInclude,
    }),
  );
}

export async function takeInvoiceNumber(otherCompany: string) {
  const base = invoiceNumberBase(otherCompany, new Date());
  const existing = await prisma.invoice.findMany({
    where: { OR: [{ number: base }, { number: { startsWith: `${base}-` } }] },
    select: { number: true },
  });
  const taken = new Set(existing.map((row) => row.number));
  if (!taken.has(base)) return base;
  for (let n = 2; n < 500; n += 1) {
    const number = `${base}-${n}`;
    if (!taken.has(number)) return number;
  }
  return `${base}-${uniqueCode(4)}`;
}

export function invoiceParties(invoice: {
  clientName: string;
  clientCompany: string;
  title: string;
  contract: { quotation: { requirement: { clientName: string; clientCompany: string; title: string } } } | null;
}) {
  const job = invoice.contract?.quotation.requirement;
  return {
    clientName: invoice.clientName || job?.clientName || "",
    clientCompany: invoice.clientCompany || job?.clientCompany || "",
    title: invoice.title || job?.title || "",
  };
}

export async function listRequirements() {
  await ensureDesk();
  return remember("requirements", () =>
    prisma.requirement.findMany({
      ...join,
      orderBy: { updatedAt: "desc" },
      include: {
        partner: true,
        nda: true,
        quotation: { include: { contract: { include: { invoice: { include: { lines: true } } } } } },
      },
    }),
  );
}

export async function listPartners() {
  await ensureDesk();
  return remember("partners", () =>
    prisma.partner.findMany({
      ...join,
      orderBy: { createdAt: "desc" },
      include: {
        requirements: {
          include: {
            quotation: { include: { contract: { include: { invoice: { include: { lines: true } } } } } },
          },
        },
      },
    }),
  );
}

export async function getPartner(id: string) {
  await ensureDesk();
  return remember(`partner:${id}`, () =>
    prisma.partner.findUnique({
      ...join,
      where: { id },
      include: {
        requirements: {
          orderBy: { updatedAt: "desc" },
          include: {
            quotation: { include: { contract: { include: { invoice: { include: { lines: true } } } } } },
          },
        },
      },
    }),
  );
}

export async function getPartnerByCode(code: string) {
  await ensureDesk();
  return prisma.partner.findUnique({ where: { code } });
}

export function contractCompanyName(clientCompany: string, publicName: string): string {
  return clientCompany.trim() || publicName;
}

export async function takeDocumentNumber(companyName: string, kind?: "NDA") {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const number = formatDocumentNumber(companyName, new Date(), uniqueCode(), kind);
    const existing = kind === "NDA"
      ? await prisma.nda.findUnique({ where: { number } })
      : await prisma.contract.findUnique({ where: { number } });
    if (!existing) return number;
  }
  throw new Error("Could not generate a unique document number");
}

export async function listQuotations() {
  await ensureDesk();
  return remember("quotations", () =>
    prisma.quotation.findMany({
      ...join,
      orderBy: { updatedAt: "desc" },
      include: {
        lines: { orderBy: { sort: "asc" } },
        requirement: { select: { id: true, title: true, clientName: true, clientCompany: true, sample: true } },
      },
    }),
  );
}

export async function getQuotationPage(id: string) {
  await ensureDesk();
  return remember(`quotation:${id}`, () =>
    prisma.quotation.findUnique({
      ...join,
      where: { id },
      include: {
        lines: { orderBy: { sort: "asc" } },
        requirement: true,
        contract: { include: { invoice: { select: { id: true, number: true } } } },
      },
    }),
  );
}

export async function warmDeskReads() {
  return holdReads(loadDeskReads());
}

async function loadDeskReads() {
  const [jobs, invoices, quotations, partners, notices, payments, banks] = await Promise.all([
    prisma.requirement.findMany({ ...join, orderBy: { updatedAt: "desc" }, include: jobInclude }),
    prisma.invoice.findMany({ ...join, orderBy: { updatedAt: "desc" }, include: invoiceInclude }),
    prisma.quotation.findMany({
      ...join,
      orderBy: { updatedAt: "desc" },
      include: {
        lines: { orderBy: { sort: "asc" } },
        requirement: true,
        contract: { include: { invoice: { select: { id: true, number: true } } } },
      },
    }),
    prisma.partner.findMany({
      ...join,
      orderBy: { createdAt: "desc" },
      include: {
        requirements: {
          orderBy: { updatedAt: "desc" },
          include: {
            quotation: { include: { contract: { include: { invoice: { include: { lines: true } } } } } },
          },
        },
      },
    }),
    prisma.deskNotice.findMany({
      where: { readAt: null },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { requirement: { select: { id: true, title: true, number: true } } },
    }),
    ensurePaymentDefaults(),
    prisma.bankAccount.findMany({ orderBy: { createdAt: "asc" } }),
  ]);

  keep("requirements", jobs);
  for (const job of jobs) {
    keep(`job:${job.id}`, job);
    const quotation = job.quotation;
    const contract = quotation?.contract;
    if (quotation && contract) {
      keep(`contract:${contract.id}`, {
        ...contract,
        quotation: {
          id: quotation.id,
          requirement: {
            id: job.id,
            number: job.number,
            clientName: job.clientName,
            clientCompany: job.clientCompany,
            title: job.title,
          },
        },
      });
    }
  }
  keep("invoices", invoices);
  for (const invoice of invoices) keep(`invoice:${invoice.id}`, invoice);
  keep("quotations", quotations);
  for (const quotation of quotations) keep(`quotation:${quotation.id}`, quotation);
  keep("partners", partners);
  for (const partner of partners) keep(`partner:${partner.id}`, partner);
  keep("notices", notices);
  keep("payments", payments);
  keep("seal", await ensureSealDefaults());

  let bankRows = banks;
  const combined = bankRows.find((account) => account.bankName === "平安银行深圳新城支行" && !account.branchName);
  if (combined) {
    const fixed = await prisma.bankAccount.update({
      where: { id: combined.id },
      data: { bankName: defaultBranch.bankName, branchName: defaultBranch.branchName },
    });
    bankRows = bankRows.map((account) => (account.id === fixed.id ? fixed : account));
  }
  if (bankRows.length === 0) {
    bankRows = [
      await prisma.bankAccount.create({
        data: {
          bankName: defaultBranch.bankName,
          branchName: defaultBranch.branchName,
          accountName: payments.accountName || paymentDefaults.accountName,
          accountNumber: payments.accountNumber || paymentDefaults.accountNumber,
          isDefault: true,
        },
      }),
    ];
  }
  keep("banks", bankRows);
}

export async function getContractPage(id: string) {
  await ensureDesk();
  return remember(`contract:${id}`, () =>
    prisma.contract.findUnique({
      ...join,
      where: { id },
      include: {
        invoice: { select: { id: true, number: true } },
        quotation: { include: { requirement: true } },
      },
    }),
  );
}

export async function takeAuthorizationNumber(when = new Date()) {
  const base = authorizationNumberBase(when);
  const existing = await prisma.authorizationLetter.findMany({
    where: { number: { startsWith: base } },
    select: { number: true },
  });
  const taken = new Set(existing.map((row) => row.number));
  for (let n = 1; n < 1000; n += 1) {
    const number = `${base}${String(n).padStart(3, "0")}`;
    if (!taken.has(number)) return number;
  }
  throw new Error("Could not generate an authorization number");
}

export async function takeShortNumber(prefix: "REQ" | "QUO" | "INV" | "AUTH") {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const number = shortNumber(prefix, new Date(), uniqueCode());
    const existing =
      prefix === "REQ"
        ? await prisma.requirement.findUnique({ where: { number } })
        : prefix === "QUO"
          ? await prisma.quotation.findUnique({ where: { number } })
          : prefix === "INV"
            ? await prisma.invoice.findUnique({ where: { number } })
            : await prisma.authorizationLetter.findUnique({ where: { number } });
    if (!existing) return number;
  }
  throw new Error("Could not generate a unique number");
}

export async function takeShareToken() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const shareToken = uniqueCode(12).toLowerCase();
    const existing = await prisma.requirement.findUnique({ where: { shareToken } });
    if (!existing) return shareToken;
  }
  throw new Error("Could not generate a requirement link");
}

export function freshNdaBody(job: { clientName: string; clientCompany: string; title: string }) {
  return ndaBody(job);
}

async function defaultSealBytes() {
  try {
    return await readFile(path.join(process.cwd(), "public/brand/company-seal.png"));
  } catch {
    return null;
  }
}

export async function ensureSealDefaults() {
  const existing = await prisma.sealSettings.findUnique({ where: { id: "seal" } });
  if (existing?.image && existing.mime) return existing;
  const image = await defaultSealBytes();
  if (!image) {
    return existing ?? prisma.sealSettings.upsert({
      where: { id: "seal" },
      update: {},
      create: { id: "seal" },
    });
  }
  return prisma.sealSettings.upsert({
    where: { id: "seal" },
    update: { image, mime: "image/png" },
    create: { id: "seal", image, mime: "image/png" },
  });
}

export async function getSeal() {
  await ensureDesk();
  return remember("seal", () => ensureSealDefaults());
}

export async function getPlacedSeal(documentKind: DocumentKind, documentId: string) {
  await ensureDesk();
  return remember(`seal:${documentKind}:${documentId}`, () =>
    prisma.placedSeal.findUnique({
      where: { documentKind_documentId: { documentKind, documentId } },
    }),
  );
}

export async function pdfSeal(documentKind: DocumentKind, documentId: string) {
  const [seal, placed] = await Promise.all([getSeal(), getPlacedSeal(documentKind, documentId)]);
  if (!placed || !seal.image || !seal.mime) return null;
  return {
    bytes: new Uint8Array(seal.image),
    mime: seal.mime,
    x: placed.x,
    y: placed.y,
    size: placed.size,
  };
}

async function ensureAuthorizationSample() {
  const body = tenderAuthorizationBody(tenderAuthorizationDefaults);
  const extras = await prisma.authorizationLetter.findMany({
    where: { sample: true },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (extras.length > 1) {
    const extraIds = extras.slice(1).map((row) => row.id);
    await prisma.placedSeal.deleteMany({ where: { documentKind: "authorization", documentId: { in: extraIds } } });
    await prisma.authorizationLetter.deleteMany({ where: { id: { in: extraIds } } });
  }
  const existing = await prisma.authorizationLetter.findFirst({ where: { sample: true }, orderBy: { createdAt: "asc" } });
  if (existing) {
    const needsRefresh =
      existing.title !== tenderAuthorizationDefaults.title ||
      existing.body !== body ||
      !existing.number.startsWith("SMA");
    if (!needsRefresh) {
      const placed = await prisma.placedSeal.findUnique({
        where: { documentKind_documentId: { documentKind: "authorization", documentId: existing.id } },
      });
      if (!placed) {
        await prisma.placedSeal.create({
          data: { documentKind: "authorization", documentId: existing.id, x: 68, y: 70, size: 22 },
        });
      }
      return;
    }
    await prisma.authorizationLetter.update({
      where: { id: existing.id },
      data: {
        number: existing.number.startsWith("SMA") ? existing.number : await takeAuthorizationNumber(existing.createdAt),
        title: tenderAuthorizationDefaults.title,
        body,
      },
    });
  }
  await prisma.authorizationLetter.create({
    data: {
      number: await takeAuthorizationNumber(),
      templateId: "tender",
      title: tenderAuthorizationDefaults.title,
      recipientTitle: tenderAuthorizationDefaults.recipientTitle,
      recipientOrg: tenderAuthorizationDefaults.recipientOrg,
      recipientAddress: tenderAuthorizationDefaults.recipientAddress,
      authorizedName: tenderAuthorizationDefaults.authorizedName,
      authorizedAddress: tenderAuthorizationDefaults.authorizedAddress,
      product: tenderAuthorizationDefaults.product,
      manufacturer: tenderAuthorizationDefaults.manufacturer,
      body,
      signatoryName: tenderAuthorizationDefaults.signatoryName,
      signatoryTitle: tenderAuthorizationDefaults.signatoryTitle,
      sample: true,
    },
  });
  const created = await prisma.authorizationLetter.findFirst({ where: { sample: true }, select: { id: true } });
  if (created) {
    await prisma.placedSeal.create({
      data: { documentKind: "authorization", documentId: created.id, x: 68, y: 70, size: 22 },
    });
  }
}

export async function listAuthorizationLetters() {
  await ensureDesk();
  await ensureAuthorizationSample();
  return remember("authorizations", () =>
    prisma.authorizationLetter.findMany({
      ...join,
      orderBy: { updatedAt: "desc" },
    }),
  );
}

export async function getAuthorizationLetter(id: string) {
  await ensureDesk();
  await ensureAuthorizationSample();
  return remember(`authorization:${id}`, () => prisma.authorizationLetter.findUnique({ ...join, where: { id } }));
}
