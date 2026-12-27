---
title: Getting started
description: Install the package, make a model auditable, and read who changed what in a record.
---

# Getting started

From the install to the history of a record: who changed it, when, and what each field was
before. You need an app with AdonisJS 7, Lucid 22 and Node 24.

## Install

```sh
node ace add @filipebraida/adonis-auditing
```

It registers the provider and the `audit:prune` command, and creates:

| File                   | What it is                                                         |
| ---------------------- | ------------------------------------------------------------------ |
| `config/auditing.ts`   | The options of the package                                         |
| `app/audit_resolvers/` | What each row says about the request: user, IP, user agent and URL |
| A migration            | The `audits` table                                                 |

It also adds the `#audit_resolvers/*` import to `package.json`.

## Create the table

Read the migration first. On MySQL, change `text` to `string` in the columns that have an index:
MySQL does not index a `text` column without a length. Then, in development:

```sh
node ace migration:run
```

In other environments, apply it the way your project applies its migrations.

## Let it see the request

The package finds the user by the current HTTP request, which AdonisJS shares only when you
ask. Turn on `useAsyncLocalStorage` in `config/app.ts`:

```ts
// config/app.ts
import { defineConfig } from '@adonisjs/core/http'

export const http = defineConfig({
  generateRequestId: true,
  useAsyncLocalStorage: true,
})
```

Keep the other options that your file has. Without this one the rows are still written, but
with no user, no IP and no request, and the log says `cannot read HttpContext`.

## Make a model auditable

Compose the model with `Auditable`:

```ts
// app/models/customer.ts
import { compose } from '@adonisjs/core/helpers'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { Auditable } from '@filipebraida/adonis-auditing'

export default class Customer extends compose(BaseModel, Auditable) {
  static auditMask = ['password']

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare email: string

  @column({ serializeAs: null })
  declare password: string
}
```

If your model extends a class that Lucid generated, keep it:

```ts
// app/models/customer.ts
import { compose } from '@adonisjs/core/helpers'
import { Auditable } from '@filipebraida/adonis-auditing'
import { CustomerSchema } from '#database/schema'

export default class Customer extends compose(CustomerSchema, Auditable) {
  static auditMask = ['password']
}
```

`auditMask` keeps a value out of the table: the row says that the password changed, and
shows `******` in its place.

The primary key has to be [a number in a property named `id`](../record/models.md#the-primary-key).

## Change a record

Nothing changes in the code that saves:

```ts
// app/controllers/customers_controller.ts
import type { HttpContext } from '@adonisjs/core/http'
import Customer from '#models/customer'

export default class CustomersController {
  async update({ params, request, response }: HttpContext) {
    const customer = await Customer.findOrFail(params.id)
    await customer.merge(request.only(['email', 'password'])).save()

    return response.redirect().back()
  }
}
```

The user comes from `ctx.auth`, so the route needs the auth middleware, with
`.use(middleware.auth())`. Without it the row has no user, and no warning says so.

Creating, updating and deleting a model each write a row in `audits`. An update keeps only
the fields that changed.

A query that changes rows without a model, such as `Customer.query().update()`,
[writes nothing](../record/models.md#what-leaves-no-row).

## Read the history with `audits()`

```ts
import Customer from '#models/customer'

const customer = await Customer.findOrFail(1)
const history = await customer.audits().orderBy('id', 'desc')

for (const audit of history) {
  console.log(audit.event, audit.userType, audit.userId)
  console.log(audit.changesDisplay())
}
```

After a change of email, that prints:

```txt
updated User 7
email: "lena@old.example" → "lena@new.example"
```

## Where to go next

- [Record your own events](../record/custom-events.md), such as an approval or an export.
- [Choose the fields](../protect/fields-and-masks.md) that go in a row, and mask secrets.
- [Show the history](../read/history.md) on a screen.
- [Delete old rows](../operate/pruning.md), because the table only grows.

What changed in each version is in the [changelog](../changelog.md).
