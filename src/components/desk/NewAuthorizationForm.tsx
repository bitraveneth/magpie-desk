"use client";

import { useMemo, useState } from "react";
import { AuthorizationSheet } from "@/components/desk/AuthorizationSheet";
import { SubmitButton } from "@/components/desk/SubmitButton";
import {
  authorizationDate,
  authorizationTemplates,
  chineseRecipient,
  chineseSignatoryTitle,
  tenderAuthorizationBody,
  tenderAuthorizationBodyZh,
  tenderAuthorizationDefaults,
  type AuthorizationTemplateId,
} from "@/content/authorization";
import { createAuthorizationLetter } from "@/lib/mutations";

const fieldClass = "h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 shadow-theme-xs";

export function NewAuthorizationForm({ phone }: { phone?: string }) {
  const [templateId, setTemplateId] = useState<AuthorizationTemplateId>("tender");
  const [lang, setLang] = useState<"en" | "zh">("en");
  const today = useMemo(() => new Date(), []);
  const fields = tenderAuthorizationDefaults;
  const zh = lang === "zh";
  const recipient = zh ? chineseRecipient(fields) : fields;
  const previewBody =
    templateId === "blank"
      ? zh
        ? "创建后可在预览页填写授权书内容。"
        : "Create the letter, then write the text on the preview page."
      : zh
        ? tenderAuthorizationBodyZh(fields)
        : tenderAuthorizationBody(fields);

  return (
    <form action={createAuthorizationLetter} className="grid gap-5">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="title" value={fields.title} />
      <input type="hidden" name="recipientTitle" value={fields.recipientTitle} />
      <input type="hidden" name="recipientOrg" value={fields.recipientOrg} />
      <input type="hidden" name="recipientAddress" value={fields.recipientAddress} />
      <input type="hidden" name="authorizedName" value={fields.authorizedName} />
      <input type="hidden" name="authorizedAddress" value={fields.authorizedAddress} />
      <input type="hidden" name="product" value={fields.product} />
      <input type="hidden" name="manufacturer" value={fields.manufacturer} />
      <input type="hidden" name="signatoryName" value={fields.signatoryName} />
      <input type="hidden" name="signatoryTitle" value={fields.signatoryTitle} />
      <input type="hidden" name="body" value={templateId === "blank" ? "Write the authorization letter text." : tenderAuthorizationBody(fields)} />

      <div className="grid gap-4 rounded-2xl border border-gray-200 bg-white p-5 md:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">Template</span>
          <select
            name="templateId"
            value={templateId}
            onChange={(event) => setTemplateId(event.target.value as AuthorizationTemplateId)}
            className={fieldClass}
          >
            {authorizationTemplates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
              </option>
            ))}
          </select>
        </label>
        <div>
          <p className="mb-2 block text-sm font-semibold">Language</p>
          <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded-md px-4 py-2 text-sm font-medium ${lang === "en" ? "bg-white text-brand-500 shadow-sm" : "text-gray-600"}`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang("zh")}
              className={`rounded-md px-4 py-2 text-sm font-medium ${lang === "zh" ? "bg-white text-brand-500 shadow-sm" : "text-gray-600"}`}
            >
              中文
            </button>
          </div>
        </div>
      </div>

      <AuthorizationSheet
        lang={lang}
        number="Preview"
        date={authorizationDate(today, lang)}
        recipientTitle={recipient.recipientTitle}
        recipientOrg={recipient.recipientOrg}
        recipientAddress={recipient.recipientAddress}
        body={previewBody}
        signatoryName={fields.signatoryName}
        signatoryTitle={zh ? chineseSignatoryTitle(fields.signatoryTitle) : fields.signatoryTitle}
        phone={phone}
      />

      <div>
        <SubmitButton pendingLabel="Creating letter…">Create and preview</SubmitButton>
      </div>
    </form>
  );
}
