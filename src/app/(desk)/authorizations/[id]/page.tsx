import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { AuthorizationSheet } from "@/components/desk/AuthorizationSheet";
import { Banner, Field, StatusBadge } from "@/components/desk/DeskShell";
import { DeleteButton } from "@/components/desk/DeleteButton";
import { SealDesk } from "@/components/desk/SealDesk";
import { SubmitButton } from "@/components/desk/SubmitButton";
import {
  authorizationDate,
  chineseRecipient,
  chineseSignatoryTitle,
  tenderAuthorizationBodyZh,
} from "@/content/authorization";
import {
  deleteAuthorizationLetter,
  fillAuthorizationLetter,
  issueAuthorizationLetter,
  saveAuthorizationLetter,
} from "@/lib/mutations";
import { shanghaiDate } from "@/lib/money";
import { getAuthorizationLetter, getPayments, getPlacedSeal } from "@/lib/queries";

const fieldClass = "h-11 w-full rounded-lg border border-[#e5dfd4] bg-white px-3 text-sm text-[#0f0f0f]";

export default async function AuthorizationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; notice?: string; lang?: string }>;
}) {
  const { id } = await params;
  const messages = await searchParams;
  const letter = await getAuthorizationLetter(id);
  if (!letter) notFound();
  const [payments, placed] = await Promise.all([getPayments(), getPlacedSeal("authorization", letter.id)]);
  const issued = letter.status === "ISSUED";
  const lang = messages.lang === "zh" ? "zh" : "en";
  const recipient = lang === "zh" ? chineseRecipient(letter) : letter;
  const body = lang === "zh" && letter.templateId !== "blank" ? tenderAuthorizationBodyZh(letter) : letter.body;
  const signatoryTitle = lang === "zh" ? chineseSignatoryTitle(letter.signatoryTitle) : letter.signatoryTitle;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge label={issued ? "Issued" : "Draft"} />
          {issued && letter.issuedAt ? <StatusBadge label={shanghaiDate(letter.issuedAt)} /> : null}
          <div className="inline-flex items-center gap-0.5 rounded-lg border border-gray-200 bg-gray-50 p-0.5">
            <Link href={`/authorizations/${letter.id}/pdf`} className="inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-semibold text-brand-500 hover:bg-white">
              English PDF
            </Link>
            <Link href={`/authorizations/${letter.id}/pdf?lang=zh`} className="inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-semibold text-brand-500 hover:bg-white">
              Chinese PDF
            </Link>
            <DeleteButton
              action={deleteAuthorizationLetter}
              id={letter.id}
              confirmText={`Delete authorization ${letter.number}?`}
              className="inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/authorizations/${letter.id}`}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${lang === "en" ? "bg-brand-50 text-brand-500" : "text-gray-600 hover:bg-gray-100"}`}
          >
            English
          </Link>
          <Link
            href={`/authorizations/${letter.id}?lang=zh`}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${lang === "zh" ? "bg-brand-50 text-brand-500" : "text-gray-600 hover:bg-gray-100"}`}
          >
            中文
          </Link>
          {issued ? null : (
            <form action={issueAuthorizationLetter}>
              <input type="hidden" name="id" value={letter.id} />
              <Button type="submit">Issue letter</Button>
            </form>
          )}
        </div>
      </div>
      <Banner error={messages.error} notice={messages.notice} />
      {issued ? null : (
        <form action={saveAuthorizationLetter} className="mb-4 grid gap-4 rounded-2xl border border-gray-200 bg-white p-5">
          <input type="hidden" name="id" value={letter.id} />
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Letter title">
              <input name="title" defaultValue={letter.title} className={fieldClass} />
            </Field>
            <Field label="To">
              <input name="recipientTitle" defaultValue={letter.recipientTitle} className={fieldClass} />
            </Field>
            <Field label="Organization">
              <input name="recipientOrg" defaultValue={letter.recipientOrg} className={fieldClass} />
            </Field>
            <Field label="Authorized company or person">
              <input name="authorizedName" defaultValue={letter.authorizedName} className={fieldClass} />
            </Field>
          </div>
          <Field label="Recipient address">
            <textarea name="recipientAddress" rows={2} defaultValue={letter.recipientAddress} className="w-full rounded-lg border border-[#e5dfd4] px-3 py-2 text-sm" />
          </Field>
          <Field label="Authorized office">
            <textarea name="authorizedAddress" rows={2} defaultValue={letter.authorizedAddress} className="w-full rounded-lg border border-[#e5dfd4] px-3 py-2 text-sm" />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Product or tender item">
              <input name="product" defaultValue={letter.product} className={fieldClass} />
            </Field>
            <Field label="Manufacturer">
              <input name="manufacturer" defaultValue={letter.manufacturer} className={fieldClass} />
            </Field>
            <Field label="Signatory">
              <input name="signatoryName" defaultValue={letter.signatoryName} className={fieldClass} />
            </Field>
            <Field label="Signatory title">
              <input name="signatoryTitle" defaultValue={letter.signatoryTitle} className={fieldClass} />
            </Field>
          </div>
          <Field label="Letter text">
            <textarea name="body" rows={12} defaultValue={letter.body} className="w-full rounded-xl border border-[#e5dfd4] px-4 py-3 text-sm leading-7" />
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <button formAction={fillAuthorizationLetter} className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
              Fill text from template
            </button>
            <SubmitButton pendingLabel="Saving letter…">Save letter</SubmitButton>
          </div>
        </form>
      )}
      <SealDesk
        documentKind="authorization"
        documentId={letter.id}
        placed={placed ? { x: placed.x, y: placed.y, size: placed.size } : null}
      >
        <AuthorizationSheet
          lang={lang}
          number={letter.number}
          date={authorizationDate(letter.issuedAt ?? letter.createdAt, lang)}
          recipientTitle={recipient.recipientTitle}
          recipientOrg={recipient.recipientOrg}
          recipientAddress={recipient.recipientAddress}
          body={body}
          signatoryName={letter.signatoryName}
          signatoryTitle={signatoryTitle}
          phone={payments.phone}
        />
      </SealDesk>
    </>
  );
}
