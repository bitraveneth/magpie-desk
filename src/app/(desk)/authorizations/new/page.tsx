import { SubmitButton } from "@/components/desk/SubmitButton";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Banner, Field, PageTitle } from "@/components/desk/DeskShell";
import { authorizationTemplates, tenderAuthorizationBody, tenderAuthorizationDefaults } from "@/content/authorization";
import { createAuthorizationLetter } from "@/lib/mutations";

export default async function NewAuthorizationPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const messages = await searchParams;
  const body = tenderAuthorizationBody(tenderAuthorizationDefaults);

  return (
    <>
      <PageTitle
        kicker="Authorization letters"
        title="New authorization"
        text="Start from the tender authorization template, then edit any line before you save."
      />
      <Banner error={messages.error} notice={messages.notice} />
      <Card>
        <form action={createAuthorizationLetter} className="grid gap-4">
          <Field label="Template">
            <select name="templateId" defaultValue="tender" className="h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 shadow-theme-xs">
              {authorizationTemplates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name} · {template.detail}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Letter title">
            <Input name="title" defaultValue={tenderAuthorizationDefaults.title} />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="To">
              <Input name="recipientTitle" defaultValue={tenderAuthorizationDefaults.recipientTitle} />
            </Field>
            <Field label="Organization">
              <Input name="recipientOrg" defaultValue={tenderAuthorizationDefaults.recipientOrg} />
            </Field>
          </div>
          <Field label="Recipient address">
            <Textarea name="recipientAddress" rows={2} defaultValue={tenderAuthorizationDefaults.recipientAddress} />
          </Field>
          <Field label="Authorized company or person">
            <Input name="authorizedName" defaultValue={tenderAuthorizationDefaults.authorizedName} />
          </Field>
          <Field label="Authorized office">
            <Textarea name="authorizedAddress" rows={2} defaultValue={tenderAuthorizationDefaults.authorizedAddress} />
          </Field>
          <Field label="Product or tender item">
            <Input name="product" defaultValue={tenderAuthorizationDefaults.product} />
          </Field>
          <Field label="Manufacturer">
            <Input name="manufacturer" defaultValue={tenderAuthorizationDefaults.manufacturer} />
          </Field>
          <Field label="Letter text">
            <Textarea name="body" rows={16} defaultValue={body} />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Signatory">
              <Input name="signatoryName" defaultValue={tenderAuthorizationDefaults.signatoryName} />
            </Field>
            <Field label="Signatory title">
              <Input name="signatoryTitle" defaultValue={tenderAuthorizationDefaults.signatoryTitle} />
            </Field>
          </div>
          <div>
            <SubmitButton pendingLabel="Creating letter…">Create authorization</SubmitButton>
          </div>
        </form>
      </Card>
    </>
  );
}
