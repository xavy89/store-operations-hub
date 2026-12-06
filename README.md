# Store Operations Hub

An operations workspace inside WordPress for WooCommerce store administrators.
Keep operational records, dated evidence, reviews and decisions alongside a
read-only view of your store's products and orders.

**Early public alpha — 0.1.0-alpha.1.** Evaluate this release on staging before
using it with production data. The current validation scope and known gaps are
recorded in [Validation](docs/VALIDATION.md).

## What it does

- Organizes work across store management, marketing, product quality, customer
  operations, finance, payments and localization.
- Records an owner, priority, next review, supporting evidence and decision
  rationale for each operational item.
- Separates verified evidence, third-party claims and pending confirmation.
- Keeps an audit trail and detects conflicting saves from multiple admin tabs.
- Reads WooCommerce products, variations, reported stock and paginated orders.
- Summarizes paid orders and refunds for today, seven days or thirty days, with
  currency totals kept separate and dates based on the store's time zone.
- Supports manually entered measurements with comparable scopes and dates.

The workspace starts empty. Recording an approval does not execute a payment,
publish content, send a message or change a campaign. WooCommerce is the only
implemented commerce-data adapter. Other work areas and detected plugins do not
establish an external reporting connection. See [Integrations](docs/INTEGRATIONS.md).

## Requirements

- WordPress 6.5 or later and PHP 8.2 or later (declared minimums).
- MySQL or MariaDB with InnoDB tables. SQLite is not supported.
- WooCommerce on the same installation for commerce reports.
- A WordPress administrator with both `manage_options` and
  `store_operations_hub`. Activation grants the latter to the Administrator role.

Network activation is not supported. Per-site use in multisite has not been
validated. Compatibility with every WordPress, WooCommerce, database and extension
combination has not been established. This project is independently maintained;
it is not an official WordPress or WooCommerce product.

## Install on staging

1. Back up the staging database.
2. Use the plugin ZIP from a release, or build the package as described below.
3. In WordPress, open **Plugins → Add New Plugin → Upload Plugin**, select the
   ZIP and activate **Store Operations Hub**.
4. Open **Store Operations** in the administrator menu.
5. Create a sample record, add evidence and confirm a saved decision. Reconcile
   a paid order and a refund against WooCommerce on that same installation.
6. Verify that customer and ordinary shop-manager accounts cannot access the Hub.

Deactivation preserves the Hub's data. The JSON workspace backup includes the
workspace and up to the latest 100 audit events; use a database backup for the
complete audit history. This alpha does not provide a JSON restore workflow or
an automatic data-removal tool. See [Operations](docs/OPERATIONS.md).

## Build and check

From the repository root:

```sh
php -n tests/rules-test.php
php -n tests/overview-test.php
php -n tests/integration-workspace-test.php
cd source
npm ci --ignore-scripts
npm run check
npm run build
cd ..
python3 tools/package.py
```

The packaging command creates
`dist/store-operations-hub-0.1.0-alpha.1.zip`. The repository includes the PHP
implementation, TypeScript/React source, locked dependencies, compiled frontend
assets and license notices. Node.js and Python are build tools; they are not
required on the WordPress server when installing a built ZIP.

## Contribute

See [Contributing](CONTRIBUTING.md) for development and pull-request guidance,
[Architecture](docs/ARCHITECTURE.md) for data boundaries, and
[Security](SECURITY.md) for reporting a vulnerability. Useful contributions include
reproducible staging validation, accessibility fixes and carefully scoped adapters.

## License and origin

Plugin code is licensed under **GPL-2.0-or-later**, without warranty. This public
edition was adapted from an internal operations plugin originally developed by
Vertex Labs. Its company branding, business records and internal reference
materials are not distributed here. Preserve [LICENSE.txt](LICENSE.txt),
[THIRD-PARTY.md](THIRD-PARTY.md) and the notices in `licenses/`.
