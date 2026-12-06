# Integration scope

The Hub communicates with the same WordPress installation. Its only implemented
commerce adapter reads local WooCommerce data.

| System or workstream | Available in this alpha | Boundary |
| --- | --- | --- |
| WordPress | Existing administrative session; records, evidence, decisions, measurements and audit | Data is stored in this installation. |
| WooCommerce | Products, variations, reported stock, paginated orders, paid-order and refund summaries | Read-only commerce queries; no price, stock, fulfillment or payment changes. |
| Payment processors | WooCommerce's payment method and order state; manual evidence | No direct decline, dispute, settlement or bank-feed adapter. |
| Email, SMS and CRM | Manual operational records and dated measurements | No campaign reporting, sending, consent sync or automation execution. |
| Advertising and analytics | Manual reviews, source links and comparable measurements | No ad-account, GA4 or Search Console reporting connection. |
| Affiliates, rewards and fulfillment | Manual reconciliation and review areas | No automated payout, credit balance, carrier or delivery-event import. |
| Product quality | Product or variant review records and evidence links | No automated certification, laboratory verification or compliance determination. |
| AI assistants | None | No direct ChatGPT–Claude bridge, model API calls or automatic data export. |

The Connections page may recognize installed plugins. Presence, an active flag
or a familiar brand name does not establish valid external authorization or a
working reporting adapter. Do not enter service credentials into evidence notes.

Store views read when opened or refreshed. The overview can use a two-minute
cache. The source URL, observation time and environment identify the installation
that responded; a staging copy may contain stale commerce data.

Future adapters should define permissions, account identity, currency, time zone,
attribution or reporting windows, rate limits, freshness and failure behavior
before exposing numbers as comparable evidence.
