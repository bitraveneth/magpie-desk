import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Banner, Field, StatusBadge } from "@/components/desk/DeskShell";
import { PaperActions } from "@/components/desk/RowActions";
import { SealDesk } from "@/components/desk/SealDesk";
import { SubmitButton } from "@/components/desk/SubmitButton";
import { company } from "@/content/company";
import {
  deleteAuthorizationLetter,
  fillAuthorizationLetter,
  issueAuthorizationLetter,
  saveAuthorizationLetter,
} from "@/lib/mutations";
import { shanghaiDate, shanghaiDay } from "@/lib/money";
import { getAuthorizationLetter, getPayments, getPlacedSeal } from "@/lib/queries";

const fieldClass = "h-11 w-full rounded-lg border border-[#e5dfd4] bg-white px-3 text-sm text-[#0f0f0f]";

export default async function AuthorizationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const { id } = await params;
  const messages = await searchParams;
  const letter = await getAuthorizationLetter(id);
  if (!letter) notFound();
  const [payments, placed] = await Promise.all([getPayments(), getPlacedSeal("authorization", letter.id)]);
  const issued = letter.status === "ISSUED";

  const fields = (
    <>
      <input type="hidden" name="id" value={letter.id} />
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Letter title">
          <input name="title" defaultValue={letter.title} className={fieldClass} readOnly={issued} />
        </Field>
        <Field label="To">
          <input name="recipientTitle" defaultValue={letter.recipientTitle} className={fieldClass} readOnly={issued} />
        </Field>
        <Field label="Organization">
          <input name="recipientOrg" defaultValue={letter.recipientOrg} className={fieldClass} readOnly={issued} />
        </Field>
        <Field label="Authorized company or person">
          <input name="authorizedName" defaultValue={letter.authorizedName} className={fieldClass} readOnly={issued} />
        </Field>
      </div>
      <Field label="Recipient address">
        <textarea name="recipientAddress" rows={2} defaultValue={letter.recipientAddress} className="w-full rounded-lg border border-[#e5dfd4] px-3 py-2 text-sm" readOnly={issued} />
      </Field>
      <Field label="Authorized office">
        <textarea name="authorizedAddress" rows={2} defaultValue={letter.authorizedAddress} className="w-full rounded-lg border border-[#e5dfd4] px-3 py-2 text-sm" readOnly={issued} />
      </Field>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Product or tender item">
          <input name="product" defaultValue={letter.product} className={fieldClass} readOnly={issued} />
        </Field>
        <Field label="Manufacturer">
          <input name="manufacturer" defaultValue={letter.manufacturer} className={fieldClass} readOnly={issued} />
        </Field>
        <Field label="Signatory">
          <input name="signatoryName" defaultValue={letter.signatoryName} className={fieldClass} readOnly={issued} />
        </Field>
        <Field label="Signatory title">
          <input name="signatoryTitle" defaultValue={letter.signatoryTitle} className={fieldClass} readOnly={issued} />
        </Field>
      </div>
    </>
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge label={issued ? "Issued" : "Draft"} />
          {issued && letter.issuedAt ? <StatusBadge label={shanghaiDate(letter.issuedAt)} /> : null}
          <PaperActions
            pdfHref={`/authorizations/${letter.id}/pdf`}
            action={deleteAuthorizationLetter}
            id={letter.id}
            confirmText={`Delete authorization ${letter.number}?`}
          />
        </div>
        {issued ? null : (
          <form action={issueAuthorizationLetter}>
            <input type="hidden" name="id" value={letter.id} />
            <Button type="submit">Issue letter</Button>
          </form>
        )}
      </div>
      <Banner error={messages.error} notice={messages.notice} />
      <SealDesk
        documentKind="authorization"
        documentId={letter.id}
        placed={placed ? { x: placed.x, y: placed.y, size: placed.size } : null}
      >
        <article className="overflow-hidden rounded-2xl border border-[#e5dfd4] bg-white shadow-[0_22px_50px_rgba(15,15,15,0.06)]">
          <header className="flex flex-wrap items-center justify-between gap-8 bg-[#f6f2ea] px-6 py-8 sm:px-12 sm:py-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/magpie-logo-purple.png" alt="Magpie Studio" className="h-24 w-auto sm:h-32" />
            <div className="text-left sm:text-right">
              <p className="text-[11px] font-semibold tracking-[0.32em] text-[#5c2d91]">MAGPIE STUDIO</p>
              <h1 className="mt-1 text-4xl leading-none text-[#4a2476] sm:text-5xl" style={{ fontFamily: "var(--font-hero-title), sans-serif", letterSpacing: "0.06em" }}>
                AUTHORIZATION
              </h1>
              <p className="mt-4 text-lg font-semibold text-[#0f0f0f]">{letter.number}</p>
              <p className="text-sm text-[#6b6560]">{shanghaiDay(letter.issuedAt ?? letter.createdAt)}</p>
            </div>
          </header>
          <div className="h-1.5 bg-[#5c2d91]" />
          <div className="px-6 py-8 sm:px-12">
            <p className="text-sm font-semibold tracking-[0.16em] text-[#b45309]">{issued ? "ISSUED" : "DRAFT - FOR COMPANY APPROVAL"}</p>
            {issued ? (
              <div className="mt-6">
                <h2 className="text-2xl font-semibold text-[#0f0f0f]">{letter.title}</h2>
                <p className="mt-6 text-sm font-semibold text-[#6b6560]">To:</p>
                <p className="mt-1 font-semibold text-[#0f0f0f]">{letter.recipientTitle}</p>
                <p>{letter.recipientOrg}</p>
                <p className="whitespace-pre-wrap text-sm text-[#3d3935]">{letter.recipientAddress}</p>
                <div className="mt-6 whitespace-pre-wrap text-sm leading-7 text-[#0f0f0f]">{letter.body}</div>
                <p className="mt-8">Sincerely,</p>
                <p className="mt-6 font-semibold">{letter.signatoryName}</p>
                <p className="text-sm">{letter.signatoryTitle}</p>
                <p className="text-sm text-[#6b6560]">{company.nameEn}</p>
              </div>
            ) : (
              <form action={saveAuthorizationLetter} className="mt-6 grid gap-4">
                {fields}
                <Field label="Letter text">
                  <textarea name="body" rows={16} defaultValue={letter.body} className="w-full rounded-xl border border-[#e5dfd4] px-4 py-3 text-sm leading-7" />
                </Field>
                <div className="flex flex-wrap justify-end gap-2">
                  <button formAction={fillAuthorizationLetter} className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    Fill text from template
                  </button>
                  <SubmitButton pendingLabel="Saving letter…">Save letter</SubmitButton>
                </div>
              </form>
            )}
            <p className="legal-zh mt-8 text-sm text-[#6b6560]">{payments.companyName}</p>
          </div>
        </article>
      </SealDesk>
    </>
  );
}
