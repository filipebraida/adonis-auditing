---
title: How it works
description: What happens between a save and its row in the audits table, and when no row is written.
---

# How it works

The `Auditable` mixin adds Lucid hooks to a model. When a save succeeds, they write a row in
the `audits` table before `save()` returns. This page follows that path; it needs nothing
installed.

## From a save to a row

1. Before the query, the mixin notes which fields changed and what they were.
2. Lucid writes the record.
3. The mixin leaves out the fields you [excluded](../protect/fields-and-masks.md), and stops
   if none is left.
4. It asks whether this change [should be recorded](../record/skipping.md).
5. The [resolvers](../context/user-and-metadata.md) read the user, the address and the rest
   from the HTTP request.
6. The values are [masked](../protect/fields-and-masks.md), and the row is written.
7. The [`audit:created`](../read/reacting.md) event goes out.

All of it is part of the save: if the row cannot be written, `save()` throws.

## The record and its row

Without a transaction the record is already in the database when its row is written. If the
row fails, the record stays changed. To keep both or none, save in a transaction. The row
uses the one of the model:

```ts
import db from '@adonisjs/lucid/services/db'
import Customer from '#models/customer'

await db.transaction(async (client) => {
  await Customer.create({ email: 'lena@old.example' }, { client })
})
```

Before you try again, load the record again. The instance has the new values and takes them as
saved, so another `save()` finds nothing to do.

## Outside a request

A queue worker, a command or a seeder has no HTTP request. The row is written with no user,
no metadata and no request id, and the log has a warning.
[Troubleshooting](../operate/troubleshooting.md) says what to do about it.
