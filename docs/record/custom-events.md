---
title: Custom events
description: Record what is not a save, such as an approval, an export or a view, with auditCustom().
---

# Custom events

Some things worth recording are not a create, an update or a delete. `auditCustom()` writes a
row with a name you choose, on a [model that is auditable](./models.md).

```ts
await order.auditCustom('viewed')

await order.auditCustom('approved', {
  old: { status: 'draft' },
  new: { status: 'approved' },
  tags: ['state'],
  metadata: { reason: 'editorial approval' },
})
```

## What you can send

| Key        | What it is                                                                |
| ---------- | ------------------------------------------------------------------------- |
| `old`      | The values before, as an object                                           |
| `new`      | The values after                                                          |
| `tags`     | Tags of this row, before those of [`auditTags()`](./tags-and-comments.md) |
| `metadata` | Added to what the resolvers found; the same key replaces theirs           |

All are optional. The record has to be saved already, because the row keeps its `id`.

## What applies to it

- [Masks](../protect/fields-and-masks.md) apply to `old`, `new` and `metadata`.
- `auditInclude`, `auditExclude` and `auditIf` do not: you chose what to send.
- [`withoutAudit()` and `withoutAuditing()`](./skipping.md) silence it.

A custom event does not save the model. When you also call `save()`, there are two rows: the
`updated` one and yours. To keep only yours, save inside
[`withoutAudit()`](./skipping.md#one-record).
