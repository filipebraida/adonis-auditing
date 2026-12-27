---
title: Tags and comments
description: Tag every row of a model to find it later, and ask for a written reason before a change.
---

# Tags and comments

Tags group rows that you want to find together. A comment says why one change was made. Both
work on any [auditable model](./models.md).

## Tag the rows of a model

`auditTags()` adds tags to every row that the model writes. It can be `async`. A common use is
to link a child to its parent:

```ts
export default class OrderItem extends compose(BaseModel, Auditable) {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare orderId: number

  auditTags() {
    return [`order:${this.orderId}`]
  }
}
```

They come after the tags of the row itself:

| Call                                           | Tags                   |
| ---------------------------------------------- | ---------------------- |
| `item.save()`                                  | `mutation`, `order:42` |
| `item.auditCustom('sent', { tags: ['ship'] })` | `ship`, `order:42`     |

[Read the history](../read/history.md#by-tag) shows how to find them.

## Say why

Set `auditComment` before the save:

```ts
customer.email = 'lena@new.example'
customer.auditComment = 'Asked for in ticket 1234'
await customer.save()
```

It is not a column of the model. The next row takes it, in `auditComment`, and it is cleared.

## Ask for a comment

With `auditCommentRequired`, a change without one throws `E_AUDIT_COMMENT_MISSING`, with
status 400:

```ts
export default class BankAccount extends compose(BaseModel, Auditable) {
  static auditCommentRequired = true

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare balance: number
}
```

It holds for creates, updates, deletes and `auditCustom()`. A save that is
[skipped](./skipping.md) needs no comment, but `auditCustom()` asks for one even then.

The check runs after the record was written. **Without a transaction, the error comes and the
change stays.** Save in a transaction to undo it:

```ts
import db from '@adonisjs/lucid/services/db'
import Customer from '#models/customer'

const customer = await Customer.findOrFail(1)

await db.transaction(async (client) => {
  customer.useTransaction(client)
  await customer.merge({ email: 'lena@new.example' }).save()
})
```

To try again with a comment, load the record again first. The instance takes its new values as
saved, so another `save()` would do nothing, and say nothing.
