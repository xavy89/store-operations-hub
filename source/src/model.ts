/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
import { config, dateInStore } from "./wp";

export const MODULES = [
  {
    id: "catalog",
    label: "Catalog & inventory",
    short: "Catalog",
    icon: "Package",
    description: "SKU-level stock, availability, and restock decisions.",
    color: "blue",
    fields: [
      "SKU",
      "Variant / format",
      "Physical stock",
      "Reserved units",
      "Reorder point",
      "Expected arrival",
    ],
  },
  {
    id: "quality",
    label: "Product quality",
    short: "Quality",
    icon: "FileCheck2",
    description: "Product-to-batch traceability and documented testing.",
    color: "purple",
    fields: [
      "Batch / lot",
      "Report reference",
      "Reviewer / provider",
      "Report date",
      "Inspection / certification evidence",
      "Coverage gap",
    ],
  },
  {
    id: "orders",
    label: "Orders & incidents",
    short: "Orders",
    icon: "Truck",
    description: "Fulfillment exceptions, delivery issues, and resolution.",
    color: "teal",
    fields: [
      "Order reference",
      "Payment state",
      "Fulfillment state",
      "Carrier",
      "Incident type",
      "Resolution due",
    ],
  },
  {
    id: "payments",
    label: "Payment reviews",
    short: "Payments",
    icon: "CreditCard",
    description:
      "Rejections, settlement questions, and payment reconciliation.",
    color: "orange",
    fields: [
      "Order reference",
      "Processor response code",
      `Amount (${config.currency})`,
      "Payment state",
      "Rejection category",
      "Support case",
    ],
  },
  {
    id: "seo",
    label: "SEO / GEO",
    short: "SEO / GEO",
    icon: "Globe2",
    description: "Search visibility, index coverage, and verifiable citations.",
    color: "teal",
    fields: [
      "Page URL",
      "Search query",
      "Index status",
      "Canonical URL",
      "GEO citation / prompt",
      "Observation method",
    ],
  },
  {
    id: "tiktok",
    label: "TikTok",
    short: "TikTok",
    icon: "Clapperboard",
    description: "Creative tests, measurement quality, and spend decisions.",
    color: "pink",
    fields: [
      "Campaign reference",
      "Ad group / creative",
      "Destination / UTM",
      "Attribution window",
      "Test variable",
      `Budget proposal (${config.currency}/day)`,
    ],
  },
  {
    id: "meta",
    label: "Meta",
    short: "Meta",
    icon: "Layers3",
    description: "Campaign reviews, purchase events, and creative proposals.",
    color: "blue",
    fields: [
      "Campaign reference",
      "Ad set / creative",
      "Destination / UTM",
      "Attribution window",
      "Event verification",
      `Budget proposal (${config.currency}/day)`,
    ],
  },
  {
    id: "affiliates",
    label: "Affiliates",
    short: "Affiliates",
    icon: "Users",
    description: "Attribution, commission review, and partner follow-through.",
    color: "purple",
    fields: [
      "Partner reference",
      "Coupon / referral",
      "Commission basis",
      "Delivery confirmation",
      `Credit proposal (${config.currency})`,
      "Attribution evidence",
    ],
  },
  {
    id: "crm",
    label: "Email & CRM",
    short: "Email & CRM",
    icon: "Mail",
    description:
      "Email campaigns, lifecycle flows, SMS consent and attribution.",
    color: "teal",
    fields: [
      "Flow / campaign",
      "Segment",
      "Draft / live status",
      "Trigger",
      "UTM convention",
      "Consent evidence",
    ],
  },
  {
    id: "weekly",
    label: "Weekly tasks",
    short: "Weekly",
    icon: "CalendarDays",
    description: "Recurring reviews with explicit owners and next checkpoints.",
    color: "blue",
    fields: [
      "Cadence",
      "Review checklist",
      "Dependencies",
      "Completion criteria",
    ],
  },
  {
    id: "direction",
    label: "Leadership decisions",
    short: "Leadership",
    icon: "Compass",
    description:
      "Cross-team decisions, investment priorities and accountable owners.",
    color: "blue",
    fields: [
      "Decision requested",
      "Business objective",
      "Options considered",
      "Trade-offs",
      "Affected areas",
    ],
  },
  {
    id: "brand",
    label: "Brand assets & packaging",
    short: "Brand",
    icon: "Palette",
    description:
      "Master logos, creative approvals, packaging and asset versions.",
    color: "blue",
    fields: [
      "Asset / version",
      "Format / channel",
      "Original reference",
      "Design review",
      "Approval scope",
    ],
  },
  {
    id: "web",
    label: "Storefront & checkout",
    short: "Storefront",
    icon: "PanelsTopLeft",
    description:
      "Mobile conversion, cart incentives, checkout and release checks.",
    color: "blue",
    fields: [
      "Page or flow",
      "Device",
      "Expected behavior",
      "Observed behavior",
      "Release / rollback",
    ],
  },
  {
    id: "analytics",
    label: "Analytics & attribution",
    short: "Analytics",
    icon: "ChartNoAxesCombined",
    description:
      "Reconcile WooCommerce orders with campaign and organic attribution.",
    color: "blue",
    fields: [
      "Property / channel",
      "Period",
      "Event / order key",
      "Attribution model",
      "Measurement gap",
    ],
  },
  {
    id: "campaigns",
    label: "Promotions & agencies",
    short: "Campaigns",
    icon: "Megaphone",
    description:
      "Promotion calendars, coupon settings, creative briefs and agency reviews.",
    color: "blue",
    fields: [
      "Campaign / partner",
      "Dates & timezone",
      "Discount / budget",
      "Coupon constraints",
      "Destination / UTM",
      "Approval owner",
    ],
  },
  {
    id: "suppliers",
    label: "Suppliers & procurement",
    short: "Suppliers",
    icon: "Boxes",
    description:
      "Purchase orders, supplier evidence, replenishment and arrivals.",
    color: "blue",
    fields: [
      "Supplier reference",
      "Purchase order",
      "SKU / lot",
      "Quantity expected",
      "Delivery checkpoint",
    ],
  },
  {
    id: "support",
    label: "Customer support",
    short: "Support",
    icon: "MessagesSquare",
    description: "Track support cases, response times and remedies.",
    color: "blue",
    fields: [
      "Case reference",
      "Channel",
      "Issue",
      "Response due",
      "Resolution evidence",
    ],
  },
  {
    id: "rewards",
    label: "Rewards & store credit",
    short: "Rewards",
    icon: "Gift",
    description:
      "Review posted credits, redemptions and historical adjustments.",
    color: "blue",
    fields: [
      "Credit reference",
      "Order / account reference",
      "Posted amount",
      "Redemption",
      "Reconciliation date",
    ],
  },
  {
    id: "finance",
    label: "Cash & reconciliation",
    short: "Finance",
    icon: "Wallet",
    description: "Check cash movement against order and settlement records.",
    color: "blue",
    fields: [
      "Reporting period",
      "Source statements",
      "Settlement reference",
      "Fees and refunds",
      "Reconciled balance",
    ],
  },
  {
    id: "margin",
    label: "Pricing & contribution",
    short: "Margins",
    icon: "ChartColumnIncreasing",
    description:
      "Assess contribution after product costs, discounts, fees, shipping and acquisition.",
    color: "blue",
    fields: [
      "SKU / offer",
      "Net merchandise value",
      "Cost of goods",
      "Fees and shipping",
      "Credit / commission",
      "Acquisition cost",
    ],
  },
  {
    id: "compliance",
    label: "Policies & processor reviews",
    short: "Compliance",
    icon: "ShieldCheck",
    description:
      "Review store policies, customer-facing claims, processor documents and approvals.",
    color: "blue",
    fields: [
      "Document / policy",
      "Version / date",
      "Review scope",
      "Reviewer",
      "Evidence reference",
    ],
  },
  {
    id: "localization",
    label: "Store localization",
    short: "Localization",
    icon: "Languages",
    description:
      "Validate translated pages, linked inventory, checkout and search indexing.",
    color: "blue",
    fields: [
      "Source language URL",
      "Translated URL",
      "Translation review",
      "Shared cart / SKU",
      "Hreflang / canonical",
      "Staging verification",
    ],
  },
  {
    id: "disputes",
    label: "Dispute casework",
    short: "Chargebacks",
    icon: "Files",
    description:
      "Track processor deadlines, delivery evidence, submissions and outcomes.",
    color: "blue",
    fields: [
      "Case reference",
      "Processor",
      "Response deadline",
      "Delivery evidence",
      "Submission receipt",
      "Outcome / reconciliation",
    ],
  },
] as const;
export type ModuleId = (typeof MODULES)[number]["id"];
export const PRIORITIES = ["Critical", "High", "Medium", "Low"] as const;
export const STATES = [
  "Open",
  "Investigating",
  "Awaiting approval",
  "Approved",
  "Deferred",
  "Resolved",
  "Rejected",
  "Archived",
] as const;
export const LEVELS = [
  "Verified",
  "Third-party claim",
  "Pending confirmation",
] as const;
export const KINDS = [
  "Task",
  "Proposal",
  "Incident",
  "Experiment",
  "Risk",
  "Reference",
] as const;
export const CHANNELS = [
  "Operations",
  "WooCommerce",
  "Payments",
  "Google",
  "Bing",
  "TikTok",
  "Meta",
  "Affiliates",
  "Email & CRM",
  "Email",
  "Shipping",
  "SMS",
  "GA4",
  "Search Console",
  "WordPress",
  "Finance",
  "Brand",
];
export type Evidence = {
  id: string;
  label: string;
  url: string;
  note: string;
  date: string;
  classification: (typeof LEVELS)[number];
};
export type RecordItem = {
  id: string;
  title: string;
  module: ModuleId;
  kind: (typeof KINDS)[number];
  priority: (typeof PRIORITIES)[number];
  status: (typeof STATES)[number];
  product: string;
  channel: string;
  owner: string;
  date: string;
  nextReview: string;
  evidenceLevel: (typeof LEVELS)[number];
  description: string;
  hypothesis: string;
  proposedChange: string;
  rollbackPlan: string;
  successCriteria: string;
  result: string;
  riskImpact: number;
  riskLikelihood: number;
  fields: Record<string, string>;
  evidence: Evidence[];
  createdAt: string;
  updatedAt: string;
};
export const METRICS = [
  {
    id: "paid_orders",
    label: "Paid orders",
    unit: "orders",
    aggregation: "sum",
  },
  {
    id: "revenue",
    label: "Paid order revenue",
    unit: config.currency,
    aggregation: "sum",
  },
  { id: "ad_spend", label: "Ad spend", unit: config.currency, aggregation: "sum" },
  { id: "clicks", label: "Clicks", unit: "clicks", aggregation: "sum" },
  {
    id: "purchases",
    label: "Attributed purchases",
    unit: "purchases",
    aggregation: "sum",
  },
  {
    id: "failed_payments",
    label: "Rejected payment attempts",
    unit: "attempts",
    aggregation: "sum",
  },
  {
    id: "payment_attempts",
    label: "All payment attempts",
    unit: "attempts",
    aggregation: "sum",
  },
  { id: "sessions", label: "Sessions", unit: "sessions", aggregation: "sum" },
  {
    id: "emails_sent",
    label: "Emails sent",
    unit: "emails",
    aggregation: "sum",
  },
  { id: "stock", label: "Stock on hand", unit: "units", aggregation: "last" },
  {
    id: "indexed_pages",
    label: "Indexed pages",
    unit: "pages",
    aggregation: "last",
  },
] as const;
export type Measurement = {
  id: string;
  metric: string;
  value: number;
  date: string;
  module: ModuleId;
  channel: string;
  product: string;
  source: string;
  url: string;
  scope: string;
  evidenceLevel: (typeof LEVELS)[number];
  createdAt: string;
};
export type Decision = {
  id: string;
  recordId: string;
  title: string;
  module: ModuleId;
  product: string;
  channel: string;
  priority: (typeof PRIORITIES)[number];
  at: string;
  actor: string;
  disposition:
    "Approved" | "Rejected" | "Deferred" | "Superseded" | "Established";
  reason: string;
  revisitWhen: string;
  proposal: string;
  rollback: string;
  evidenceLevel: (typeof LEVELS)[number];
};
export type Workspace = {
  records: RecordItem[];
  measurements: Measurement[];
  decisions: Decision[];
};
export type AuditEvent = {
  id: string;
  at: string;
  action: string;
  recordId: string;
  title: string;
  actor: string;
  detail: string;
};
export type WorkspaceResponse = {
  workspace: Workspace;
  revision: number;
  updatedAt: string;
  audit: AuditEvent[];
  canEdit: boolean;
  mode: "saved" | "preview";
  error?: string;
};
export function todayStore() {
  return dateInStore();
}
export function moduleFor(id: string) {
  return MODULES.find((x) => x.id === id) || MODULES[0];
}
export function emptyRecord(module: ModuleId = "weekly"): RecordItem {
  return {
    id: "",
    title: "",
    module,
    kind: "Task",
    priority: "Medium",
    status: "Open",
    product: "All products",
    channel: "Operations",
    owner: "Unassigned",
    date: todayStore(),
    nextReview: "",
    evidenceLevel: "Pending confirmation",
    description: "",
    hypothesis: "",
    proposedChange: "",
    rollbackPlan: "",
    successCriteria: "",
    result: "",
    riskImpact: 1,
    riskLikelihood: 1,
    fields: {},
    evidence: [],
    createdAt: "",
    updatedAt: "",
  };
}
export function safeUrl(url: string) {
  if (!url) return true;
  try {
    const u = new URL(url);
    return (
      ["https:", "http:"].includes(u.protocol) && !u.username && !u.password
    );
  } catch {
    return false;
  }
}
export function priorityRank(p: string) {
  return PRIORITIES.indexOf(p as (typeof PRIORITIES)[number]);
}
export function isOpen(r: RecordItem) {
  return !["Resolved", "Rejected", "Archived"].includes(r.status);
}
export type Filters = {
  from: string;
  to: string;
  priority: string;
  product: string;
  channel: string;
  status: string;
  evidence: string;
  search: string;
};
export function filterRecords(records: RecordItem[], f: Filters) {
  return records.filter(
    (r) =>
      (!f.from || r.date >= f.from) &&
      (!f.to || r.date <= f.to) &&
      (!f.priority || r.priority === f.priority) &&
      (!f.product || r.product === f.product) &&
      (!f.channel || r.channel === f.channel) &&
      (!f.status || r.status === f.status) &&
      (!f.evidence || r.evidenceLevel === f.evidence) &&
      (!f.search ||
        `${r.id} ${r.title} ${r.description} ${r.hypothesis} ${r.proposedChange} ${r.result} ${r.product} ${r.owner}`
          .toLowerCase()
          .includes(f.search.toLowerCase())),
  );
}
export function compareMeasurements(
  rows: Measurement[],
  metric: string,
  start: string,
  end: string,
) {
  const config = METRICS.find((m) => m.id === metric);
  const selected = rows.filter(
    (r) => r.metric === metric && r.date >= start && r.date <= end,
  );
  if (!selected.length) return { value: null, count: 0, days: 0 };
  if (config?.aggregation === "last") {
    const latest = selected.reduce((a, b) => (a.date > b.date ? a : b));
    return {
      value: latest.value,
      count: selected.length,
      days: new Set(selected.map((r) => r.date)).size,
    };
  }
  return {
    value: selected.reduce((n, r) => n + r.value, 0),
    count: selected.length,
    days: new Set(selected.map((r) => r.date)).size,
  };
}
