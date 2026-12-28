import Link from "next/link";
import { DeleteButton } from "@/components/desk/DeleteButton";

const item = "inline-flex items-center justify-center rounded-md px-2.5 py-1.5 text-xs font-semibold";

export function AuthorizationActions({
  id,
  number,
  action,
}: {
  id: string;
  number: string;
  action: (formData: FormData) => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-gray-200 bg-gray-50 p-0.5">
      <Link href={`/authorizations/${id}`} className={`${item} text-gray-700 hover:bg-white`}>
        Preview
      </Link>
      <Link href={`/authorizations/${id}/pdf`} className={`${item} text-brand-500 hover:bg-white`}>
        Download English
      </Link>
      <Link href={`/authorizations/${id}/pdf?lang=zh`} className={`${item} text-brand-500 hover:bg-white`}>
        Download 中文
      </Link>
      <DeleteButton action={action} id={id} confirmText={`Delete authorization ${number}?`} className={`${item} text-red-600 hover:bg-red-50`} />
    </div>
  );
}
