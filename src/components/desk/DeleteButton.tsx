"use client";

import { useState } from "react";

const buttonClass =
  "inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60";

export function DeleteButton({
  action,
  id,
  confirmText,
  formId,
  className,
}: {
  action: (formData: FormData) => void;
  id: string;
  confirmText: string;
  formId?: string;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const label = busy ? "Deleting…" : armed ? "Confirm delete" : "Delete";

  const button = (
    <button
      type="submit"
      form={formId}
      disabled={busy}
      title={armed ? confirmText : "Delete"}
      className={className ?? buttonClass}
      onClick={(event) => {
        if (busy) {
          event.preventDefault();
          return;
        }
        if (!armed) {
          event.preventDefault();
          setArmed(true);
          return;
        }
        setBusy(true);
      }}
    >
      {label}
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
