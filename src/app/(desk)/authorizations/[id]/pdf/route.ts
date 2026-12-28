import { authorizationDate } from "@/content/authorization";
import { buildAuthorizationLetterPdf } from "@/lib/authorization-pdf";
import { pdfResponse } from "@/lib/pdf";
import { getAuthorizationLetter, getPayments, pdfSeal } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const letter = await getAuthorizationLetter(id);
  if (!letter) return new Response("Not found", { status: 404 });
  const lang = new URL(request.url).searchParams.get("lang") === "zh" ? "zh" : "en";
  const payments = await getPayments();
  const bytes = await buildAuthorizationLetterPdf({
    lang,
    templateId: letter.templateId,
    number: letter.number,
    date: authorizationDate(letter.issuedAt ?? letter.createdAt, lang),
    title: letter.title,
    recipientTitle: letter.recipientTitle,
    recipientOrg: letter.recipientOrg,
    recipientAddress: letter.recipientAddress,
    authorizedName: letter.authorizedName,
    authorizedAddress: letter.authorizedAddress,
    product: letter.product,
    manufacturer: letter.manufacturer,
    body: letter.body,
    signatoryName: letter.signatoryName,
    signatoryTitle: letter.signatoryTitle,
    phone: payments.phone,
    seal: await pdfSeal("authorization", letter.id),
  });
  const suffix = lang === "zh" ? "-ZH" : "";
  return pdfResponse(bytes, `${letter.number}${suffix}.pdf`);
}
