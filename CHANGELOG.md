# Changelog

All notable changes to this project are documented here.
This project adheres to [Semantic Versioning](https://semver.org).

## 2.0.0 — 2026-05-19

A rewrite for AdonisJS 7, published as `@filipebraida/adonis-auditing`. It continues
`@stouder-io/adonis-auditing` 1.1.8 under the MIT license.

### Added

- **Custom events:** `auditCustom()` records what is not a create, an update or a delete.
- **Masks:** `auditMask` on the model and `hiddenFields` in the config, for the whole value
  or for part of it (`keep-last`, `keep-first`, `redact`).
- **Fields left out:** `auditExclude` in the config, for every model.
- **Tags:** `auditTags()` adds tags to every row of a model.
- **Comments:** `auditComment`, and `auditCommentRequired` to ask for one.
- **Tenants and requests:** the `tenant_id` column, filled by `tenantResolver` or by the
  model, and the `request_id` column.
- **Conditions:** `auditIf` on the model, and `skipIfOnlyChanged` in the config.
- **Scopes:** `auditing.withoutAuditing()`, and `auditing.withAuditing()` inside it.
- **Reading:** `changes()`, `changesFor()`, `changedFields()`, `changesDisplay()`,
  `maskedFields()` and `hasMaskedFields()` on each row.
- **`audit:prune`:** deletes old rows by age, by number kept for each record, or both.

### Changed

- It needs Node 24, `@adonisjs/core` 7 and `@adonisjs/lucid` 22.
- An update records only the fields that changed.
- A row is written in the transaction of the model, when there is one.

## Earlier versions

The [releases on GitHub](https://github.com/filipebraida/adonis-auditing/releases) list the
alphas of 2.0.0.
