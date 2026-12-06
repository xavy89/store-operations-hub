# Validation status

Release candidate: **0.1.0-alpha.1**.

This document records validation of the public edition. Historical checks from
its internal predecessor are not treated as proof that this edition passes.
Checks below were recorded on 2026-12-05. PHP was executed using PHP 8.2.36
through `@php-wasm/cli@3.1.67`; frontend checks used the locked npm dependencies.

## Automated checks

| Check | Command or scope | Current status |
| --- | --- | --- |
| Rules and permission checks | `php -n tests/rules-test.php` | Passed: 43 checks |
| Overview aggregation checks | `php -n tests/overview-test.php` | Passed: 16 checks |
| Workspace transaction contract | `php -n tests/integration-workspace-test.php` | Passed: 14 checks with simulated wpdb |
| PHP syntax | All 7 PHP files | Passed |
| TypeScript | `cd source && npm run check` | Passed |
| Frontend build | `cd source && npm run build` | Passed |
| Packaging | `python3 tools/package.py` | Passed: 33 files; ZIP CRC checked; SHA256 sidecar generated |
| Public-content review | Source, assets, docs and ZIP inspected for internal business material and credentials | Passed: no private business data or credentials found; original-author attribution retained |

Standalone PHP checks use controlled WordPress/WooCommerce stubs. They do not
replace activation and integration tests against a real WordPress database.

## Integration checks still required

- Activation and table creation with MySQL/MariaDB and InnoDB. SQLite and network
  activation are intentionally unsupported; per-site multisite remains untested.
- Saved workspace and audit transaction behavior, concurrent editors and database
  errors, including rollback.
- Administrator access and denial for customers, editors and shop managers.
- WordPress REST nonce and Origin enforcement on the target site's configuration.
- WooCommerce classic and HPOS order storage, supported version combinations,
  currencies, refunds, variations, pagination and time-zone boundaries.
- Store checkout and ordinary administrator screens with the existing theme and
  other installed plugins.
- Desktop and mobile layout, keyboard navigation, focus management and screen
  reader use on the built public edition.
- Backup and recovery procedures on the intended hosting environment.

Until these checks have recorded evidence, production readiness and a complete
compatibility matrix remain unestablished. There is no claimed independent
security audit, performance certification or published adoption metric.
