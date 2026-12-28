import Link from "next/link";
import { RowActions } from "@/components/desk/RowActions";
import { PageTitle, StatusBadge } from "@/components/desk/DeskShell";
import { deleteAuthorizationLetter } from "@/lib/mutations";
import { shanghaiDate } from "@/lib/money";
import { listAuthorizationLetters } from "@/lib/queries";

export default async function AuthorizationsPage() {
  const letters = await listAuthorizationLetters();

  return (
    <>
      <PageTitle
        kicker="Authorization letters"
        title="Authorization letters"
        text="Create a letter from the tender template, edit the text, place the company seal, and download the PDF."
      />
      <div className="mb-4 flex justify-end">
        <Link href="/authorizations/new" className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
          New authorization
        </Link>
      </div>
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pt-4 pb-3 sm:px-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">All authorization letters</h2>
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="border-y border-gray-100">
              <tr>
                {["Letter", "Authorized", "Tender", "Stage", "Updated", "Action"].map((label) => (
                  <th key={label} className="py-3 text-start text-xs font-medium text-gray-500">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {letters.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-sm text-gray-500">
                    No authorization letters yet.
                  </td>
                </tr>
              ) : (
                letters.map((letter) => (
                  <tr key={letter.id}>
                    <td className="py-3">
                      <Link href={`/authorizations/${letter.id}`} className="text-sm font-medium text-gray-800 hover:text-brand-500">
                        {letter.number}
                      </Link>
                      {letter.sample ? <p className="text-xs text-gray-500">Sample</p> : null}
                    </td>
                    <td className="py-3 text-sm text-gray-500">{letter.authorizedName || "—"}</td>
                    <td className="py-3 text-sm text-gray-500">
                      <p>{letter.recipientOrg || letter.title}</p>
                      {letter.product ? <p className="text-xs text-gray-400">{letter.product}</p> : null}
                    </td>
                    <td className="py-3">
                      <StatusBadge label={letter.status === "ISSUED" ? "Issued" : "Draft"} />
                    </td>
                    <td className="py-3 text-sm text-gray-500">{shanghaiDate(letter.updatedAt)}</td>
                    <td className="py-3">
                      <RowActions
                        viewHref={`/authorizations/${letter.id}`}
                        pdfHref={`/authorizations/${letter.id}/pdf`}
                        action={deleteAuthorizationLetter}
                        id={letter.id}
                        confirmText={`Delete authorization ${letter.number}?`}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
