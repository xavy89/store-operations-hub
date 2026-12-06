=== Store Operations Hub ===
Tags: woocommerce, operations, dashboard, audit, administration
Requires at least: 6.5
Requires PHP: 8.2
Stable tag: 0.1.0-alpha.1
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

An administrator workspace for store operations, evidence and decisions, with read-only WooCommerce reports.

== Description ==

Store Operations Hub keeps operational records, evidence, reviews, decisions and
an audit trail in the WordPress administrator. WooCommerce data views include
products, variations, reported stock, paginated orders and bounded paid-order and
refund summaries.

This is an early public alpha. Evaluate it on staging before production use.
MySQL or MariaDB with InnoDB is required. SQLite and network activation are not
supported; per-site use in multisite remains unvalidated.
The workspace starts empty. A recorded approval does not execute changes in the
store, a payment processor, an advertising platform or an email service.

Access requires a signed-in administrator with manage_options and
store_operations_hub. WooCommerce is optional for the workspace and required for
commerce reports. Other work areas do not constitute connected external services.

The plugin is independently maintained and is not an official WordPress or
WooCommerce product. Distribution through this repository does not imply a
WordPress.org directory review or listing.

== Installation ==

1. Back up your staging database.
2. Upload the built plugin ZIP using Plugins > Add New Plugin > Upload Plugin.
3. Activate Store Operations Hub.
4. Open Store Operations in the administrator menu.
5. Validate access, saved records and a sample paid order and refund against the
   same WooCommerce installation before considering production use.

== Frequently Asked Questions ==

= Does the plugin change orders, prices, stock or payment settings? =

Commerce views read WooCommerce data. The Hub writes its own workspace, audit and
cache records and grants its own administrator capability on activation.

= Does it connect to advertising, analytics or email services? =

No external reporting adapters are included in this alpha. Use dated evidence
and manual measurements for those workstreams. Plugin detection is not proof of
external authorization.

= Are store data sent to an AI service? =

No AI service connection or automatic ChatGPT-Claude communication is included.
The browser communicates with the REST API of the same WordPress installation.
Users can add source links and export data, and should handle those separately.

= What happens on deactivation? =

Hub data is retained. A JSON workspace export includes at most the latest 100
audit events. Back up the database to preserve the complete audit history.
There is no JSON restore or automatic data-deletion workflow in this alpha.

= Which accounts have access? =

Access requires both manage_options and store_operations_hub. Activation grants
the latter to the Administrator role. An ordinary WooCommerce shop manager does
not receive access automatically.

== Changelog ==

= 0.1.0-alpha.1 =

* First public, generic edition for WordPress/WooCommerce stores.
* Operational records, evidence, decisions, measurements and audit history.
* Read-only local WooCommerce products, orders and bounded overview reports.
* Independent plugin identifiers, generic interface and empty initial workspace.

== Upgrade Notice ==

= 0.1.0-alpha.1 =

Initial public alpha. Start on staging; no migration from another internal or
unrelated plugin is provided.
