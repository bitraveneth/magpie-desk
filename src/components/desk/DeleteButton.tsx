"use client";

import { useFormStatus } from "react-dom";

const buttonClass =
  "inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50";

function DeleteSubmit({ formId, className }: { formId?: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      form={formId}
      className={className}
      onClick={(event) => {
        if (pending) event.preventDefault();
      }}
    >
      {pending ? "Deleting…" : "Delete"}
    </button>
  );
}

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
  const button = <DeleteSubmit formId={formId} className={className ?? buttonClass} />;

  if (formId) return button;

  return (
    <form action={action} className="inline-flex">
      <input type="hidden" name="id" value={id} />
      {button}
    </form>
  );
}
