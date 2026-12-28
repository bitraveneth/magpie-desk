import Link from "next/link";
import { NewAuthorizationForm } from "@/components/desk/NewAuthorizationForm";
import { Banner, PageTitle } from "@/components/desk/DeskShell";
import { getPayments } from "@/lib/queries";

export default async function NewAuthorizationPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const messages = await searchParams;
  const payments = await getPayments();

  return (
    <>
      <div className="mb-4">
        <Link href="/authorizations" className="text-sm font-medium text-brand-500 hover:text-brand-600">
          Back to authorization letters
        </Link>
      </div>
      <PageTitle
        kicker="Authorization letters"
        title="New authorization"
        text="Choose the template and language. The preview updates here, then create the letter."
      />
      <Banner error={messages.error} notice={messages.notice} />
      <NewAuthorizationForm phone={payments.phone} />
    </>
  );
}
