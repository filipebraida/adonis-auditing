---
title: Auditable models
description: What each create, update and delete records, the name a model has in the table, and what leaves no row.
---

# Auditable models

A model composed with `Auditable` records its creates, updates and deletes. This page says
what goes in each row, and which changes leave none. It needs the setup of
[Getting started](../start/getting-started.md).

```ts
// app/models/order.ts
import { compose } from '@adonisjs/core/helpers'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { Auditable } from '@filipebraida/adonis-auditing'

export default class Order extends compose(BaseModel, Auditable) {
  static auditableName = 'order'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare status: string
}
```

## What each row keeps

| Event     | `oldValues`                        | `newValues`                             |
| --------- | ---------------------------------- | --------------------------------------- |
| `created` | `null`                             | The fields that were set, with the `id` |
| `updated` | The fields that changed, as before | The same fields, as they are now        |
| `deleted` | Every field that was loaded        | `null`                                  |

The three have the tag `mutation`. The names are those of the model, such as `createdAt`,
not those of the columns. A save that changes nothing writes nothing.
A value that the database fills by default is not in the `created` row.

## The name in the table

`auditableName` is what the row says the record is. Without it, the name of the class is
used. Set it before the first row: `audits()` looks for this name, so a class renamed later
no longer finds its old rows.

## The primary key

The key has to be a number, in a property named `id`. The column that holds it is a
`bigint`: a UUID does not fit in it on PostgreSQL.

## What leaves no row

- **A query without a model:** `Order.query().update({ status: 'paid' })`,
  `Order.query().delete()` and the queries of `db`. Lucid runs no hooks for them. Load the
  models and save each one, or record [an event of your own](./custom-events.md).
- **The quiet methods of Lucid:** `saveQuietly()`, `createQuietly()`, `createManyQuietly()` and
  `deleteQuietly()` run no hooks.
- **Pivot tables:** `attach()`, `detach()` and `sync()` write to a table that has no model.
- **A field that a hook of the model fills:** the changed fields are noted before the model's
  own `beforeSave` and `beforeUpdate` run. If only such a hook touches a field, the update
  does not list it. `updatedAt` is left out of updates for the same reason.

`save()`, `create()`, `createMany()` and `delete()` do write rows.
