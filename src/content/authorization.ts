const companyNameEn = "Shenzhen Magpie Technology Co., Ltd.";
const companyNameZh = "深圳市喜鹊派科技有限公司";

export const authorizationTemplates = [
  {
    id: "tender",
    name: "Tender authorization",
    detail: "Authorize a partner to quote and sign a referenced tender.",
  },
  {
    id: "blank",
    name: "Blank letter",
    detail: "Start with an empty letter and write the text yourself.",
  },
] as const;

export type AuthorizationTemplateId = (typeof authorizationTemplates)[number]["id"];

export const tenderAuthorizationDefaults = {
  title: "AUTHORIZATION LETTER",
  recipientTitle: "The Tender Authority",
  recipientOrg: "Armed Forces Medical College (AFMC)",
  recipientAddress: "Kurmitola, Dhaka Cantonment, Dhaka-1206, Bangladesh",
  authorizedName: "A S & S Enterprise",
  authorizedAddress: "Kha-99/2, Lake City Road, Khilkhet, Dhaka-1229, Bangladesh",
  product: "WUKONG Multifunction Patient Simulator (Model TYE9090)",
  manufacturer: "Tellyes Scientific, China",
  signatoryName: "HAQUE MOHAMMAD MOZAMMEL",
  signatoryTitle: "Legal Representative",
} as const;

export const tenderAuthorizationChinese = {
  title: "授权书",
  recipientTitle: "招标主管部门",
  recipientOrg: "武装部队医学院（AFMC）",
  recipientAddress: "孟加拉国达卡库尔米托拉，达卡 Cantonment，Dhaka-1206",
  signatoryTitle: "法定代表人",
} as const;

export type AuthorizationFields = {
  title: string;
  recipientTitle: string;
  recipientOrg: string;
  recipientAddress: string;
  authorizedName: string;
  authorizedAddress: string;
  product: string;
  manufacturer: string;
  signatoryName: string;
  signatoryTitle: string;
};

export function isAuthorizationTemplate(value: string): value is AuthorizationTemplateId {
  return authorizationTemplates.some((item) => item.id === value);
}

function shanghaiParts(when: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(when);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return { year: read("year"), date: `${read("month")}${read("day")}` };
}

export function authorizationNumberBase(when: Date): string {
  const { year, date } = shanghaiParts(when);
  return `SMA${year.slice(-1)}${date}`;
}

export function normalizeLetterText(value: string): string {
  return value.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

export function authorizationDate(when: Date, lang: "en" | "zh"): string {
  if (lang === "zh") {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).formatToParts(when);
    const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
    return `${read("year")}年${read("month")}月${read("day")}日`;
  }
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(when);
}

export function tenderAuthorizationBody(fields: AuthorizationFields): string {
  const manufacturer = fields.manufacturer.trim() || "the manufacturer";
  const authorized = fields.authorizedName.trim() || "the authorized representative";
  const address = fields.authorizedAddress.trim();
  const product = fields.product.trim() || "the offered product";
  const office = address ? `, of ${address},` : "";
  const maker = manufacturer.replace(/, China$/, "");

  return [
    `${companyNameEn}, of Shenzhen, China, will source and supply the equipment for this tender with ${maker}. We authorize ${authorized}${office} to act for our company in the tender for the ${product}, manufactured by ${manufacturer}.`,
    "",
    `${authorized} may quote, negotiate, finalize, and sign the tender documents for this product. This authority applies if the procuring authority accepts the proposed alternative model and allows a submission under this tender.`,
    "",
    `We will purchase the equipment from the manufacturer and supply the agreed items, standard accessories, and software to ${authorized}. We will work with the manufacturer on installation, commissioning, technical support, user training, after-sales service, and spare parts, under the agreed supply terms.`,
    "",
    `The standard configuration includes a one-year warranty, as stated in the manufacturer's price list. We will support ${authorized} so the project can be completed under the contract.`,
    "",
    `This letter covers only the tender named above. It is issued by ${companyNameEn} and is not a manufacturer authorization.`,
  ].join("\n");
}

export function tenderAuthorizationBodyZh(fields: AuthorizationFields): string {
  const manufacturer = fields.manufacturer.trim() || "制造商";
  const authorized = fields.authorizedName.trim() || "被授权方";
  const address = fields.authorizedAddress.trim();
  const product = fields.product.trim() || "所供产品";
  const office = address ? `（地址：${address}）` : "";
  const maker = manufacturer.replace(/, China$/, "");

  return [
    `${companyNameZh}（中国深圳）将与 ${maker} 共同为本招标采购并供应设备。我司授权 ${authorized}${office} 代表我司参与本次招标，产品为${manufacturer.includes("China") ? "中国 " : ""}${maker} 生产的 ${product}。`,
    "",
    `${authorized} 可就该产品报价、谈判、确认并签署招标文件。此项授权以采购方接受所提出的替代型号，并允许在本招标项下提交为前提。`,
    "",
    `我司将向制造商采购设备，并向 ${authorized} 供应约定产品、标准配件及软件。我司将与制造商配合完成安装、调试、技术支持、用户培训、售后服务及备件供应，并按约定供货条款执行。`,
    "",
    `标准配置按制造商价目表提供一年质保。我司将支持 ${authorized}，按合同要求完成项目。`,
    "",
    `本函仅适用于上述招标，由${companyNameZh}出具，不属于制造商授权。`,
  ].join("\n");
}

export function blankAuthorizationBody(): string {
  return "";
}

export function authorizationBodyFor(templateId: string, fields: AuthorizationFields): string {
  if (templateId === "blank") return blankAuthorizationBody();
  return tenderAuthorizationBody(fields);
}

export function chineseRecipient(fields: AuthorizationFields) {
  const sameTender =
    fields.recipientTitle === tenderAuthorizationDefaults.recipientTitle &&
    fields.recipientOrg === tenderAuthorizationDefaults.recipientOrg &&
    fields.recipientAddress === tenderAuthorizationDefaults.recipientAddress;
  if (!sameTender) {
    return {
      recipientTitle: fields.recipientTitle,
      recipientOrg: fields.recipientOrg,
      recipientAddress: fields.recipientAddress,
    };
  }
  return {
    recipientTitle: tenderAuthorizationChinese.recipientTitle,
    recipientOrg: tenderAuthorizationChinese.recipientOrg,
    recipientAddress: tenderAuthorizationChinese.recipientAddress,
  };
}

export function chineseSignatoryTitle(title: string): string {
  return title === tenderAuthorizationDefaults.signatoryTitle ? tenderAuthorizationChinese.signatoryTitle : title;
}
