---
title: Fields and masks
description: Choose the fields that go in a row, and hide the values of those that should not be read.
---

# Fields and masks

A row can hold what should not be read in a log. Leave a field out, or mask it: the row then
says that it changed, without the value. Both can be set on an
[auditable model](../record/models.md) or, for every model, in `config/auditing.ts`.

Names are those of the model, such as `apiKey`, not those of the columns.

## On a model

```ts
export default class Customer extends compose(BaseModel, Auditable) {
  static auditExclude = ['notes']
  static auditMask = ['password']

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare notes: string

  @column()
  declare password: string
}
```

| Option         | What it does                                                       |
| -------------- | ------------------------------------------------------------------ |
| `auditExclude` | Leaves these fields out                                            |
| `auditInclude` | Keeps only these fields. When it is set, `auditExclude` is ignored |
| `auditMask`    | Replaces the values of these fields                                |

An update that only touches fields left out writes no row.

## For every model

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
  auditExclude: ['createdAt', 'updatedAt'],
  hiddenFields: ['password', 'apiKey'],
})
```

`auditExclude` adds to the list of the model, and wins over its `auditInclude`. `hiddenFields`
takes the same as `auditMask`; for a field in both, the model's mask is used.

## Show a part

A list of names masks the whole value with `******`. An object chooses for each field:

```ts
export default class Card extends compose(BaseModel, Auditable) {
  static auditMask = {
    password: true as const,
    number: { strategy: 'keep-last' as const, n: 4 },
    apiKey: { strategy: 'keep-first' as const, n: 3 },
    phone: { redact: (value: unknown) => String(value).slice(0, 3) + '****' },
  }

  @column({ isPrimary: true })
  declare id: number
}
```

| Mask                               | `1234567890` becomes      |
| ---------------------------------- | ------------------------- |
| `true`                             | `******`                  |
| `{ strategy: 'keep-last', n: 4 }`  | `******7890`              |
| `{ strategy: 'keep-first', n: 3 }` | `123*******`              |
| `{ redact: (value) => … }`         | What the function returns |

`char` changes the `*` of the two strategies. A value no longer than `n` is masked whole.
`null` stays `null`.

## What each one reaches

|                                | Saves and deletes | `auditCustom()` | `metadata` |
| ------------------------------ | ----------------- | --------------- | ---------- |
| `auditInclude`, `auditExclude` | Yes               | No              | No         |
| `auditMask`, `hiddenFields`    | Yes               | Yes             | Yes        |

A mask looks at the first level of the object. A secret inside a JSON field, or in the URL
that a resolver keeps, is not found: leave that field out, or change the
[resolver](../context/user-and-metadata.md).

Rows already written do not change when you add a mask.
