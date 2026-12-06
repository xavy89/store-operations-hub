# Contributing

Store Operations Hub is an early public alpha. Small, reproducible improvements
are welcome. For a substantial feature or a new adapter, open an issue describing
the problem and data boundary before investing in an implementation.

## Local workflow

Use a staging WordPress site with PHP 8.2 or later, an InnoDB database, and
WooCommerce if testing commerce views. Do not develop against production orders
or a live payment processor. Use synthetic fixtures and a database backup.

Run the self-contained PHP checks from the repository root:

```sh
php -n tests/rules-test.php
php -n tests/overview-test.php
```

Build the frontend using a maintained Node.js version compatible with the locked
dependencies:

```sh
cd source
npm ci
npm run check
npm run build
cd ..
python3 tools/package.py
```

Commit source changes together with rebuilt `assets/hub.js` and `assets/hub.css`
when they change. Keep the dependency lockfile and applicable license notices.
Do not commit `node_modules`, local configuration, exports, databases or secrets.

## Pull requests

Describe the user-visible problem, the resulting behavior and the checks actually
run. Include reproduction steps or an appropriate regression test for a bug.
Call out compatibility limits and any change to persisted data, capabilities,
REST behavior or integration scope. Avoid combining unrelated refactors.

Commerce adapters must preserve the read-only boundary unless a separate design
explicitly introduces writes, authorization and review. Detecting a plugin is not
proof that its external account or service is connected. Report unavailable or
incomplete data clearly instead of manufacturing zero values.

Use synthetic examples in screenshots and fixtures. Masked customer data can
still be identifying; prefer invented records over redacted production exports.
Security issues belong in the process described in `SECURITY.md`.

Contributions are distributed under GPL-2.0-or-later. Preserve third-party notices
and identify the source and compatible license of any newly added dependency.
