---
title: Read the history
description: Query the rows of a record, by event, user or tag, and turn each one into text for a screen.
---

# Read the history

The rows are a Lucid model, `Audit`, so you query them as any other. This page shows the ways
to find them and to show what changed.

## Of a record

`audits()` returns a query, on any [auditable model](../record/models.md):

```ts
const timeline = await order.audits().orderBy('id', 'desc')
const approvals = await order.audits().where('event', 'approved')
const views = await order.audits().where('event', 'viewed').limit(20)
```

Order by `id`: rows written close together can have the same `createdAt`.

## Of a user, or of a record that is gone

```ts
import { Audit } from '@filipebraida/adonis-auditing'

const byUser = await Audit.query().where('userType', 'User').where('userId', '7')
const ofDeleted = await Audit.query().where('auditableType', 'order').where('auditableId', 42)
```

`auditableType` is the [name of the model](../record/models.md#the-name-in-the-table).

## By tag

`tags` is a JSON column, so the operator depends on the database. On PostgreSQL:

```ts
const rows = await Audit.query().whereRaw('tags @> ?::jsonb', [JSON.stringify(['order:42'])])
```

## What changed in a row

```ts
audit.changes() // { status: { old: 'draft', new: 'approved' } }
audit.changesFor('status') // { old: 'draft', new: 'approved' }
audit.changedFields() // ['status']
audit.changesDisplay() // 'status: "draft" → "approved"'
audit.changesDisplay({ labels: { status: 'Status' }, separator: ' to ' })
```

`changesDisplay()` writes a line for each field, with the values as JSON. On a created row the
old value is `undefined`, and on a deleted one the new value is.

## Which fields are masked

```ts
audit.maskedFields() // ['password']
audit.hasMaskedFields() // true
```

They find only the whole mask, `******`, in `newValues`. A value
[masked in part](../protect/fields-and-masks.md#show-a-part), such as `******7890`, does not
count, and neither does a deleted row.
