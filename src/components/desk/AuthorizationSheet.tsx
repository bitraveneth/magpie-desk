import { company, paymentDefaults } from "@/content/company";

export function AuthorizationSheet({
  lang,
  number,
  date,
  recipientTitle,
  recipientOrg,
  recipientAddress,
  body,
  signatoryName,
  signatoryTitle,
  phone,
}: {
  lang: "en" | "zh";
  number: string;
  date: string;
  recipientTitle: string;
  recipientOrg: string;
  recipientAddress: string;
  body: string;
  signatoryName: string;
  signatoryTitle: string;
  phone?: string;
}) {
  const zh = lang === "zh";
  const digits = (phone || paymentDefaults.phone).replace(/\D/g, "");
  const local = digits.startsWith("86") ? digits.slice(2) : digits;
  const phoneLine = local.length === 11 ? `+86 ${local.slice(0, 3)} ${local.slice(3, 7)} ${local.slice(7)}` : `+86 ${local}`;
  const address = zh
    ? "中国广东省深圳市南山区粤海街道麻岭社区高新中二道2号深圳软件园6栋401-26"
    : company.address.replace(/\s*\n\s*/g, ", ");

  return (
    <article className="relative overflow-hidden rounded-2xl border border-[#e5dfd4] bg-white shadow-[0_22px_50px_rgba(15,15,15,0.06)]">
      <header className="relative bg-[#f6f2ea] px-6 py-6 sm:px-10">
        <div className="flex items-start justify-between gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/magpie-logo-purple.png" alt="Magpie Studio" className="h-14 w-auto sm:h-16" />
          <div className="text-right">
            <p className="legal-zh text-lg font-semibold text-[#0f0f0f] sm:text-xl">{company.nameZh}</p>
            <p className="mt-1 text-sm text-[#5c2d91]">{company.nameEn}</p>
            <p className="mt-2 text-sm font-semibold text-[#5c2d91]">
              {zh ? "授权编号" : "Auth No"} {number}
            </p>
          </div>
        </div>
      </header>
      <div className="h-1.5 bg-[#5c2d91]" />
      <div className="relative px-6 py-8 sm:px-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/magpie-watermark.png"
          alt=""
          className="pointer-events-none absolute top-1/2 left-1/2 w-64 -translate-x-1/2 -translate-y-1/2 opacity-100"
        />
        <p className="relative text-right text-sm text-[#0f0f0f]">
          {zh ? "日期" : "Date"} {date}
        </p>
        <h2 className={`relative mt-6 text-center text-3xl font-semibold text-[#5c2d91] ${zh ? "legal-zh" : ""}`}>
          {zh ? "授权书" : "AUTHORIZATION LETTER"}
        </h2>
        <div className={`relative mt-8 text-sm leading-7 text-[#0f0f0f] ${zh ? "legal-zh" : ""}`}>
          <p className="font-semibold">{zh ? "致：" : "To:"}</p>
          {recipientTitle ? <p>{recipientTitle}</p> : null}
          {recipientOrg ? <p>{recipientOrg}</p> : null}
          {recipientAddress ? <p>{recipientAddress}</p> : null}
          <div className="mt-5 whitespace-pre-wrap">{body}</div>
          <p className="mt-6">{zh ? "此致" : "Sincerely,"}</p>
          <div className="mt-16">
            <p className="font-semibold">{signatoryName}</p>
            <p>{signatoryTitle}</p>
            <p className="text-[#6b6560]">{zh ? company.nameZh : company.nameEn}</p>
          </div>
        </div>
      </div>
      <footer className="border-t-4 border-[#5c2d91] bg-[#f6f2ea] px-6 py-5 text-center text-xs leading-6 text-[#6b6560]">
        <p className={zh ? "legal-zh text-[#0f0f0f]" : "text-[#0f0f0f]"}>{address}</p>
        <p>{phoneLine}</p>
        <p>{company.email}</p>
      </footer>
    </article>
  );
}
