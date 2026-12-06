# Staging evaluation and operations

## First installation

Back up a staging WordPress database and install the built plugin ZIP. Use MySQL
or MariaDB with InnoDB; SQLite and network activation are not supported. An empty
workspace is expected. Create a synthetic item, assign its owner and next review,
add dated evidence, record a decision and refresh the page to check persistence.
Open a second administrator tab and verify that an outdated edit is rejected
instead of silently overwriting a newer revision.

Verify that customer, editor and ordinary shop-manager accounts cannot open the
Hub or retrieve its REST data. Test an expired nonce and a signed-out request.
Use the exact PHP, WordPress, WooCommerce and database configuration intended for
production when assessing compatibility.

## Reconcile store data

Compare a product, variation, SKU and stock value against WooCommerce on the same
site. Inspect the order table's pagination and date filters. Reconcile a paid
order and a refund with the overview, including a refund for an order paid in a
different period. Check store-local midnight, multi-currency orders if applicable,
and an empty reporting window.

The overview and order table use different date semantics: payment date for paid
summary values and creation date for the order table. Document the window and
source whenever exporting or comparing figures. Use processor or bank evidence
for settlement; a WooCommerce order total alone cannot establish it.

## Backups, upgrades and rollback

The JSON workspace backup contains the current workspace and up to 100 recent
audit events. It is a data export, not a complete database backup, and this alpha
has no JSON restore UI. Use the hosting provider's or database administrator's
backup and restore procedure for recovery of all Hub data.

Keep backups private. Before an upgrade, save the previous plugin package and a
full database backup, evaluate the new version on staging, and record the
configuration tested. Do not downgrade over changed storage without reviewing
compatibility. Deactivation stops access to the Hub while retaining its tables
and administrator capability; it does not undo historical entries.

No automatic data-erasure workflow is supplied in this alpha. If removal is
required, back up first and have an administrator inspect the plugin's current
table and capability names before removing only those resources.

## Working with evidence

Treat Verified, Third-party claim and Pending confirmation as different states.
Record who checked a source and when. Keep proposals distinct from implementation
and observed results. An internal approval does not send messages, change the
store or execute an external action.

Avoid payment credentials, access tokens, complete customer details and raw
production exports in free-text notes. Prefer minimal references to records in
their original system. Source links can reveal data to whoever can access the
Hub and should follow the store's own access and retention practices.
