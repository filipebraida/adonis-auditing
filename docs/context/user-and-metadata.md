---
title: User and metadata
description: How a row finds who made the change and from where, and how to add facts of your own.
---

# User and metadata

Resolvers are small classes that read the HTTP request for each row. The install creates four
in `app/audit_resolvers/`, and `config/auditing.ts` lists them. They need
[`useAsyncLocalStorage`](../start/getting-started.md#let-it-see-the-request).

## Who did it

The user resolver returns a `type` and an `id`, both strings, or `null`:

```ts
// app/audit_resolvers/user_resolver.ts
import type { HttpContext } from '@adonisjs/core/http'
import type { UserResolver } from '@filipebraida/adonis-auditing/types'

export default class AppUserResolver implements UserResolver {
  async resolve(ctx: HttpContext) {
    const user = ctx.auth.user
    if (!user) return null

    return { type: 'User', id: String(user.id) }
  }
}
```

They go in `userType` and `userId`. The type lets one table hold users, admins and API keys.

The one that the install creates uses the name of the user's class. It reads what
`ctx.auth` already knows: on a route without the auth middleware, there is no user yet.

## Other facts of the request

Each entry of `resolvers` becomes a key of the row's `metadata`:

```ts
// app/audit_resolvers/referrer_resolver.ts
import type { HttpContext } from '@adonisjs/core/http'
import type { Resolver } from '@filipebraida/adonis-auditing/types'

export default class ReferrerResolver implements Resolver {
  async resolve(ctx: HttpContext) {
    return ctx.request.header('referer') ?? null
  }
}
```

```ts
// config/auditing.ts
import { defineConfig } from '@filipebraida/adonis-auditing'

export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  resolvers: {
    ip_address: () => import('#audit_resolvers/ip_address_resolver'),
    user_agent: () => import('#audit_resolvers/user_agent_resolver'),
    url: () => import('#audit_resolvers/url_resolver'),
    referrer: () => import('#audit_resolvers/referrer_resolver'),
  },
})
```

The `url` that comes with the install keeps the query string. If yours carries tokens, change
that resolver or remove it.

Behind a proxy, `ip_address` is right only when AdonisJS trusts the proxy: see `trustProxy` in
`config/app.ts`.

## When a resolver fails

- **A resolver of `resolvers`:** its key is missing, and the log has a warning.
- **The user resolver:** the error reaches whoever called `save()`, when the record is already
  written. Return `null` instead of throwing.

## Without a request

In a job or a command no resolver runs. To say who acted, record
[an event of your own](../record/custom-events.md) with it in `metadata`:

```ts
await order.auditCustom('expired', { metadata: { actor: 'nightly job' } })
```
