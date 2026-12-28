import { company } from "@/content/company";
import { shanghaiDay } from "@/lib/money";
import { buildAuthorizationPdf, documentFooter, pdfResponse } from "@/lib/pdf";
import { getAuthorizationLetter, getPayments, pdfSeal } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const letter = await getAuthorizationLetter(id);
  if (!letter) return new Response("Not found", { status: 404 });
  const payments = await getPayments();
  const bytes = await buildAuthorizationPdf({
    party: company,
    number: letter.number,
    date: shanghaiDay(letter.issuedAt ?? letter.createdAt),
    status: letter.status === "ISSUED" ? "Issued" : "DRAFT - FOR COMPANY APPROVAL",
    title: letter.title,
    recipientTitle: letter.recipientTitle,
    recipientOrg: letter.recipientOrg,
    recipientAddress: letter.recipientAddress,
    body: letter.body,
    signatoryName: letter.signatoryName,
    signatoryTitle: letter.signatoryTitle,
    footer: documentFooter(payments),
    seal: await pdfSeal("authorization", letter.id),
  });
  return pdfResponse(bytes, `${letter.number}.pdf`);
}
