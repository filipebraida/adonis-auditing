---
title: Troubleshooting
description: Rows without a user, updates that are not recorded, and the other things that go wrong first.
---

# Troubleshooting

What to check when a row is missing, or has less than you expected.

## The rows have no user

Or the log says `adonis-auditing: cannot read HttpContext (asyncLocalStorage disabled?)`.

- **`useAsyncLocalStorage` is off.** It is off by default in AdonisJS.
  [Turn it on](../start/getting-started.md#let-it-see-the-request).
- **There is no request.** In a job, a command or a seeder the row is written without a user.
  Record [an event with the actor](../context/user-and-metadata.md#without-a-request), or
  [skip the block](../record/skipping.md#everything-in-a-block).
- **The route has no auth middleware,** so `ctx.auth.user` is empty. This one leaves no warning.

## An update writes no row

- It was made [by a query](../record/models.md#what-leaves-no-row), or with `saveQuietly()`.
- `auditIf` reads `model.$dirty`, which is
  [empty at that point](../record/skipping.md#by-a-rule-of-the-model).
- All it changed is in `auditExclude` or `skipIfOnlyChanged`, or is not in `auditInclude`.
- It runs inside `withoutAuditing()`, perhaps in a middleware.

## A field is missing from an update

A hook of the model filled it.
[The changed fields are noted before](../record/models.md#what-leaves-no-row) such hooks run.

## The history of a record is empty

The class was renamed and has no `auditableName`. Set it to
[the old name](../record/models.md#the-name-in-the-table).

## The save fails, but the record changed

The row is written after the record. A missing comment, the user resolver or a listener of
`audit:created` can fail at that point. Save
[in a transaction](../start/how-it-works.md#the-record-and-its-row) to undo both, and load the
record again before you retry.

## The row fails with an invalid `bigint`

The model has a UUID as its key.
[Only numbers are supported](../record/models.md#the-primary-key).
