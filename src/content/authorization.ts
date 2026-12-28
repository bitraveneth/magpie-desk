const companyName = "Shenzhen Magpie Technology Co., Ltd.";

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
  title: "AUTHORIZATION LETTER FOR TENDER",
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

export function tenderAuthorizationBody(fields: AuthorizationFields): string {
  const manufacturer = fields.manufacturer.trim() || "the manufacturer";
  const authorized = fields.authorizedName.trim() || "the authorized representative";
  const address = fields.authorizedAddress.trim();
  const product = fields.product.trim() || "the offered product";
  const office = address ? `, having its office at ${address},` : "";

  return [
    `We, ${companyName}, Shenzhen, China, as the proposed sourcing and supply partner for ${manufacturer.replace(/, China$/, "")}, hereby authorize ${authorized}${office} to represent our company for the above-referenced tender in relation to the ${product}, manufactured by ${manufacturer}.`,
    "",
    `We authorize ${authorized} to quote, negotiate, finalize and execute the relevant tender documents for the product offered, subject to the procuring authority accepting the proposed alternative model and permitting submission under the referenced tender.`,
    "",
    `Shenzhen Magpie will arrange procurement from the manufacturer and supply the agreed equipment, standard accessories and software to ${authorized}. We will coordinate with the manufacturer for installation, commissioning, technical support, user training, after-sales service and the availability of necessary spare parts, in accordance with the agreed supply terms.`,
    "",
    "We confirm that the standard configuration is offered with a one-year warranty as specified in the manufacturer's price list. We will cooperate with " +
      authorized +
      " to support successful project execution in accordance with the agreed contractual requirements.",
    "",
    `This authorization is limited to the referenced tender and is issued on behalf of ${companyName}; it does not constitute a manufacturer-issued authorization.`,
  ].join("\n");
}

export function blankAuthorizationBody(): string {
  return "";
}

export function authorizationBodyFor(templateId: string, fields: AuthorizationFields): string {
  if (templateId === "blank") return blankAuthorizationBody();
  return tenderAuthorizationBody(fields);
}
