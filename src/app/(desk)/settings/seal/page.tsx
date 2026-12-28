import { Banner, PageTitle } from "@/components/desk/DeskShell";
import { resetSealImage, saveSealImage } from "@/lib/mutations";
import { getSeal } from "@/lib/queries";

export default async function SealSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const messages = await searchParams;
  const seal = await getSeal();

  return (
    <>
      <PageTitle
        kicker="Seal"
        title="Company seal"
        text="This is the official seal. Open any document and place it where you need it."
      />
      <Banner error={messages.error} notice={messages.notice} />
      <section className="rounded-2xl border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-start gap-8">
          <div className="rounded-2xl border border-dashed border-gray-200 bg-[linear-gradient(45deg,#f3f4f6_25%,transparent_25%),linear-gradient(-45deg,#f3f4f6_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f3f4f6_75%),linear-gradient(-45deg,transparent_75%,#f3f4f6_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0] p-6">
            {seal.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/files/seal" alt="Company seal" className="h-40 w-auto" />
            ) : (
              <p className="text-sm text-gray-500">No seal saved yet.</p>
            )}
          </div>
          <div className="min-w-[260px] flex-1">
            <h2 className="text-lg font-semibold text-gray-800">Replace the seal</h2>
            <p className="mt-1 text-sm text-gray-500">Use a PNG with a transparent background. JPEG also works.</p>
            <form action={saveSealImage} className="mt-4 grid gap-3">
              <input name="seal" type="file" accept="image/png,image/jpeg" required className="text-sm" />
              <button type="submit" className="inline-flex w-fit items-center justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
                Save seal
              </button>
            </form>
            <form action={resetSealImage} className="mt-3">
              <button type="submit" className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
                Restore original seal
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
