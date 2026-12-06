# Security policy

Store Operations Hub is an early alpha. No independent security audit or security
certification is claimed. The current security-related checks and outstanding
integration validation are listed in `docs/VALIDATION.md`.

## Reporting a vulnerability

Do not put exploit details, credentials, customer records or production exports
in a public issue. If GitHub's **Security → Report a vulnerability** option is
available for this repository, use that private reporting channel. If it is not
available, open an issue requesting a private contact route without including
the vulnerability details. No response-time guarantee is currently offered.

Include the affected version, WordPress/PHP/WooCommerce versions, necessary
configuration, minimal reproduction steps and potential impact. Use a synthetic
test installation and share only the information needed to reproduce the issue.

## Intended boundary

- Access requires a signed-in WordPress user with both `manage_options` and
  `store_operations_hub`, plus a valid REST nonce. Browser Origin headers, when
  supplied, must match the administrator origin.
- The Hub reads commerce data through the local WooCommerce APIs. It does not
  store processor credentials or implement external service adapters.
- Hub writes affect its own operational workspace, audit, cache and activation
  capability. A recorded approval is not an external action.
- Workspace changes are validated and written with revision checks. Database
  transactions require InnoDB.
- Evidence links are HTTP(S) URLs without embedded credentials. Following a
  link opens the destination; a saved link is not proof that it is trustworthy.

WordPress administrator access is powerful. The Hub is not a security boundary
against a compromised administrator, database, server or another privileged
plugin. Audit records are application records, not tamper-proof evidence.

Keep WordPress, WooCommerce and dependencies updated, limit administrator access,
and evaluate upgrades on staging. Treat workspace exports and database backups
as confidential. Order summaries omit buyer names and contact fields, but order
references, amounts and internal notes may still contain business-sensitive data.
