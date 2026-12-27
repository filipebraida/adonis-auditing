---
title: Skip a change
description: Leave out one record, a whole block of code, or the changes that match a condition.
---

# Skip a change

Not every change is worth a row. You can silence one record, everything inside a callback, or
what a rule describes. All of it is for [auditable models](./models.md).

## One record

```ts
await order.withoutAudit(async () => {
  order.views += 1
  await order.save()
})
```

Only this instance is silent. Other models saved in the callback still write their rows.

## Everything in a block

For a seeder or a bulk import:

```ts
import auditing from '@filipebraida/adonis-auditing/services/main'
import Customer from '#models/customer'

await auditing.withoutAuditing(async () => {
  await Customer.createMany([{ email: 'lena@old.example' }, { email: 'marco@old.example' }])
})
```

Inside it, `withAuditing()` records again. It serves a request that a middleware silenced but
that has one event to keep:

```ts
await auditing.withoutAuditing(async () => {
  await customer.save() // no row

  await auditing.withAuditing(async () => {
    await order.save() // a row
  })
})
```

The innermost of the two wins. Neither brings back a record inside its own `withoutAudit()`.

## By a rule of the model

`auditIf` gets the model and the event, `created`, `updated` or `deleted`. Return `false` to
write nothing. It can be `async`, and does not run for `auditCustom()`.

```ts
export default class Order extends compose(BaseModel, Auditable) {
  static auditIf = (order: Order) => !order.isTest

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare isTest: boolean
}
```

It runs after the save, so it sees the new values, and `model.$dirty` is already empty. A rule
that reads it cannot tell what changed: use the option below.

## By the fields that changed

`skipIfOnlyChanged` skips an update when every field it changed is in the list. It is for all
models, and only for updates:

```ts
// config/auditing.ts
import { defineConfig } from '@filipebraida/adonis-auditing'

export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  resolvers: {
    ip_address: () => import('#audit_resolvers/ip_address_resolver'),
    user_agent: () => import('#audit_resolvers/user_agent_resolver'),
    url: () => import('#audit_resolvers/url_resolver'),
  },
  skipIfOnlyChanged: ['lastSeenAt', 'views'],
})
```

To drop a field from every row instead, see
[Fields and masks](../protect/fields-and-masks.md).
