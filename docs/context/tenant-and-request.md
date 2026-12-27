---
title: Tenant and request
description: Keep the tenant of each row in an app with many customers, and find all that one request changed.
---

# Tenant and request

Two columns answer "in which account?" and "in which request?". The tenant needs a resolver or
a field of the model; the request needs an option of AdonisJS.

## The tenant

Write a resolver that returns a string or `null`:

```ts
// app/audit_resolvers/tenant_resolver.ts
import type { HttpContext } from '@adonisjs/core/http'
import type { TenantResolver } from '@filipebraida/adonis-auditing/types'

export default class AppTenantResolver implements TenantResolver {
  async resolve(ctx: HttpContext) {
    return ctx.auth.user?.organizationId ?? null
  }
}
```

Then name it in the config:

```ts
// config/auditing.ts
import { defineConfig } from '@filipebraida/adonis-auditing'

export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  tenantResolver: () => import('#audit_resolvers/tenant_resolver'),
  resolvers: {
    ip_address: () => import('#audit_resolvers/ip_address_resolver'),
    user_agent: () => import('#audit_resolvers/user_agent_resolver'),
    url: () => import('#audit_resolvers/url_resolver'),
  },
})
```

When it returns `null`, fails, or there is no request, the row takes the `tenantId` of the
model, if it has one. Without either, `tenantId` is `null`.

The package only keeps the tenant. Filter by it when you read:

```ts
const rows = await Audit.query().where('tenantId', 'acme').orderBy('id', 'desc')
```

## The request

Every row written in one request has the same `requestId`. It is the id AdonisJS gives the
request, from the `x-request-id` header or, with `generateRequestId`, a new one:

```ts
// config/app.ts
import { defineConfig } from '@adonisjs/core/http'

export const http = defineConfig({
  generateRequestId: true,
  useAsyncLocalStorage: true,
})
```

All that one request changed:

```ts
const rows = await Audit.query().where('requestId', 'the-id').orderBy('id', 'asc')
```

A row from a job, a command or a seeder has no request id.
