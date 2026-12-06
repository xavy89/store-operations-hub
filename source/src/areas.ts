/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
import type { ModuleId } from "./model";

export type Area = {
  id: string;
  name: string;
  short: string;
  intro: string;
  modules: ModuleId[];
  reference: string;
  starter: { module: ModuleId; title: string; question: string };
};

export const AREAS: Area[] = [
  {
    id: "00",
    name: "Direction & decisions",
    short: "Direction",
    intro: "Cross-team priorities, approvals and weekly reviews.",
    modules: ["direction", "weekly"],
    reference:
      "Leadership reviews proposed price, discount and budget changes with Finance before execution.",
    starter: {
      module: "direction",
      title: "Review this week's cross-team decisions",
      question:
        "Which proposals need an owner, financial impact or a decision this week?",
    },
  },
  {
    id: "01",
    name: "Brand & design",
    short: "Brand & design",
    intro: "Master assets, visual consistency and packaging approvals.",
    modules: ["brand"],
    reference:
      "Use your approved brand originals across the storefront, campaigns and packaging. Record asset versions, usage permissions and required changes before approval.",
    starter: {
      module: "brand",
      title: "Review a creative against the brand masters",
      question:
        "Identify the original asset, version and intended channel. Record any needed corrections before approval.",
    },
  },
  {
    id: "02",
    name: "Website & search",
    short: "Website & search",
    intro: "Storefront, checkout, SEO, GEO and acquisition measurement.",
    modules: ["web", "seo", "analytics"],
    reference:
      "Review non-brand search performance, page indexing and the purchase journey. Cross-check platform attribution with dated order evidence.",
    starter: {
      module: "analytics",
      title: "Reconcile branded search and paid traffic",
      question:
        "Compare the same dates across Search Console, GA4 and WooCommerce. Which orders have verifiable source evidence?",
    },
  },
  {
    id: "03",
    name: "Marketing",
    short: "Marketing",
    intro: "Paid media, campaigns, agencies, email, SMS and CRM.",
    modules: ["campaigns", "tiktok", "meta", "crm"],
    reference:
      "Verify campaign timing, coupon rules, audience consent and attribution before launch or reporting results. Record which tools and sources support each claim.",
    starter: {
      module: "campaigns",
      title: "Review a promotion before launch",
      question:
        "Verify the coupon, time zone, destination, UTMs, margin and campaign approval against their sources.",
    },
  },
  {
    id: "04",
    name: "Products & quality",
    short: "Products & quality",
    intro: "Catalog, suppliers, inventory, batches and quality documentation.",
    modules: ["catalog", "quality", "suppliers"],
    reference:
      "Match each product and variant to its specifications and quality documents. Track stock by sellable variant and distinguish WooCommerce quantities from a physical count.",
    starter: {
      module: "quality",
      title: "Check quality documentation by sellable variant",
      question:
        "Which sellable variants have current specifications, inspection records or required certificates?",
    },
  },
  {
    id: "05",
    name: "Operations & customers",
    short: "Customer operations",
    intro: "Fulfillment, service, affiliates and rewards.",
    modules: ["orders", "support", "affiliates", "rewards"],
    reference:
      "Review order, carrier and delivery evidence separately. Use the delivery record and dispute state when reviewing affiliate commission eligibility.",
    starter: {
      module: "affiliates",
      title: "Reconcile an affiliate payout",
      question:
        "Check eligible orders, delivery evidence, commission rules, refunds and open disputes for the same period.",
    },
  },
  {
    id: "06",
    name: "Finance & margins",
    short: "Finance & margins",
    intro: "Cash reconciliation, pricing and contribution per order.",
    modules: ["finance", "margin"],
    reference:
      "Evaluate price and promotion changes against product cost, discounts, credit, commissions, processing, shipping and acquisition. Record the assumptions and the source date for each cost.",
    starter: {
      module: "margin",
      title: "Model contribution for a proposed offer",
      question:
        "What remains per order after discounts and all applicable costs? Specify which inputs still need confirmation.",
    },
  },
  {
    id: "07",
    name: "Legal & payments",
    short: "Legal & payments",
    intro: "Store policies, processor documentation and payment reviews.",
    modules: ["payments", "compliance"],
    reference:
      "Trace payment exceptions from checkout through the processor and back to WooCommerce. Reconcile settlement using the processor or bank statement.",
    starter: {
      module: "payments",
      title: "Reconcile a processor exception",
      question:
        "Match the WooCommerce status to the processor response and confirm whether funds settled.",
    },
  },
  {
    id: "08",
    name: "Store localization",
    short: "Store localization",
    intro: "Language variants, translations, shared cart and international SEO.",
    modules: ["localization"],
    reference:
      "Review each supported language and market in staging. Verify language switching, shared SKUs, currency display, translated policies and checkout continuity.",
    starter: {
      module: "localization",
      title: "Check a localized purchase journey",
      question:
        "Follow one shared SKU through the source and translated languages. Verify the translated product, cart, checkout and canonical links.",
    },
  },
  {
    id: "09",
    name: "Chargebacks",
    short: "Chargebacks",
    intro: "Case deadlines, delivery evidence, submissions and outcomes.",
    modules: ["disputes"],
    reference:
      "Build each case around the processor deadline, order confirmation, tracking, delivery evidence and submission receipt. Track the final outcome separately.",
    starter: {
      module: "disputes",
      title: "Review a dispute evidence file",
      question:
        "Record the case reference, response deadline and the evidence still needed before submission.",
    },
  },
];

export const areaView = (area: Area) => "area-" + area.id;
export function findArea(view: string) {
  return AREAS.find((area) => areaView(area) === view);
}
export function owningArea(module: string) {
  return AREAS.find((area) => area.modules.some((id) => id === module));
}
