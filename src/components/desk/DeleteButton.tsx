"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";

const buttonClass =
  "inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50";

function ConfirmDelete() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className="inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
      disabled={pending}
    >
      {pending ? "Deleting…" : "Delete"}
    </button>
  );
}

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
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const popup = open ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f0f0f]/40 p-4" onClick={() => setOpen(false)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`delete-title-${id}`}
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-[0_22px_50px_rgba(15,15,15,0.18)]"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-red-600">DELETE</p>
        <h2 id={`delete-title-${id}`} className="mt-2 text-lg font-semibold text-gray-900">
          Delete this?
        </h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">{confirmText}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            onClick={() => setOpen(false)}
          >
            Cancel
          </button>
          {formId ? (
            <button
              type="submit"
              form={formId}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              onClick={() => setOpen(false)}
            >
              Delete
            </button>
          ) : (
            <ConfirmDelete />
          )}
        </div>
      </div>
    </div>
  ) : null;

  const trigger = (
    <button type="button" className={className ?? buttonClass} onClick={() => setOpen(true)}>
      Delete
    </button>
  );

  if (formId) {
    return (
      <>
        {trigger}
        {popup}
      </>
    );
  }

  return (
    <form ref={formRef} action={action} className="inline-flex">
      <input type="hidden" name="id" value={id} />
      {trigger}
      {popup}
    </form>
  );
}
