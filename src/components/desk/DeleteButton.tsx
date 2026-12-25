"use client";

import { useState } from "react";

const buttonClass =
  "inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60";

export function DeleteButton({
  action,
  id,
  formId,
  className,
}: {
  action: (formData: FormData) => void;
  id: string;
  confirmText: string;
  formId?: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);

  const button = (
    <button
      type="submit"
      form={formId}
      disabled={busy}
      className={className ?? buttonClass}
      onClick={() => setBusy(true)}
    >
      {busy ? "Deleting…" : "Delete"}
    </button>
  );

  if (formId) return button;

  return (
    <form action={action} className="inline-flex">
      <input type="hidden" name="id" value={id} />
      {button}
    </form>
  );
}
