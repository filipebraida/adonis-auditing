---
title: Configuration
description: Every option of config/auditing.ts, of the model and of the auditing service, with its default.
---

# Configuration

The options in one place. Each links to the page that explains it.

## In `config/auditing.ts`

```ts
import { defineConfig } from '@filipebraida/adonis-auditing'

export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  resolvers: {
    ip_address: () => import('#audit_resolvers/ip_address_resolver'),
    user_agent: () => import('#audit_resolvers/user_agent_resolver'),
    url: () => import('#audit_resolvers/url_resolver'),
  },
  hiddenFields: [],
  auditExclude: [],
})
```

| Option              | Default  | What it is                                                                                        |
| ------------------- | -------- | ------------------------------------------------------------------------------------------------- |
| `userResolver`      | Required | [Who did it](../context/user-and-metadata.md#who-did-it)                                          |
| `resolvers`         | Required | [The keys of `metadata`](../context/user-and-metadata.md#other-facts-of-the-request). May be `{}` |
| `tenantResolver`    | None     | [The tenant](../context/tenant-and-request.md#the-tenant)                                         |
| `hiddenFields`      | `[]`     | [Masks for every model](../protect/fields-and-masks.md#for-every-model)                           |
| `auditExclude`      | `[]`     | [Fields left out of every model](../protect/fields-and-masks.md#for-every-model)                  |
| `skipIfOnlyChanged` | `[]`     | [Fields whose change alone writes no row](../record/skipping.md#by-the-fields-that-changed)       |

## On the model

| Static                 | Default           | What it is                                                              |
| ---------------------- | ----------------- | ----------------------------------------------------------------------- |
| `auditableName`        | Name of the class | [The name in the table](../record/models.md#the-name-in-the-table)      |
| `auditInclude`         | `[]`              | [The only fields kept](../protect/fields-and-masks.md#on-a-model)       |
| `auditExclude`         | `[]`              | [Fields left out](../protect/fields-and-masks.md#on-a-model)            |
| `auditMask`            | `[]`              | [Fields masked](../protect/fields-and-masks.md#show-a-part)             |
| `auditIf`              | None              | [A rule to skip a change](../record/skipping.md#by-a-rule-of-the-model) |
| `auditCommentRequired` | `false`           | [Asks for a comment](../record/tags-and-comments.md#ask-for-a-comment)  |

| Member                         | What it is                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------- |
| `audits()`                     | [A query of its rows](../read/history.md#of-a-record)                                        |
| `auditCustom(event, payload?)` | [Writes a custom event](../record/custom-events.md)                                          |
| `withoutAudit(callback)`       | [Silences this record](../record/skipping.md#one-record)                                     |
| `auditTags()`                  | [Tags for every row](../record/tags-and-comments.md#tag-the-rows-of-a-model). Yours to write |
| `auditComment`                 | [The reason, for the next row](../record/tags-and-comments.md#say-why)                       |

## The service

`@filipebraida/adonis-auditing/services/main` exports it by default:

| Method                      | What it is                                                             |
| --------------------------- | ---------------------------------------------------------------------- |
| `withoutAuditing(callback)` | [Silences a block](../record/skipping.md#everything-in-a-block)        |
| `withAuditing(callback)`    | [Records again inside it](../record/skipping.md#everything-in-a-block) |
| `isDisabled()`              | Whether the code runs in a silent block                                |

## What the package exports

| From                                  | What                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `@filipebraida/adonis-auditing`       | `Auditable`, `Audit`, `defineConfig`, `errors`                                                   |
| `@filipebraida/adonis-auditing/types` | `Resolver`, `UserResolver`, `TenantResolver`, `MaskConfig`, `MaskStrategy`, `AuditCustomPayload` |

`errors.E_AUDIT_COMMENT_MISSING` is the only error of its own.
