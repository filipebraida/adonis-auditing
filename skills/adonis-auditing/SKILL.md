---
name: adonis-auditing
description: Use when an AdonisJS app with Lucid needs an audit log, change history, activity trail or record of who changed what with the @filipebraida/adonis-auditing package - making a model auditable, recording custom events, masking secrets, tenants, comments, showing or pruning the history - or when audit rows are missing, have no user, or that code is being changed, tested or upgraded.
---

# adonis-auditing

The `Auditable` mixin writes a row in the `audits` table for each create, update and delete
of a Lucid model, with the user, the request and the fields that changed.

The pages linked here ship with the package and match the installed version. Read the page of
the task before you write code; do not rely on memory for option names. The links are
relative to this file. From the root of the app, the pages are in
`node_modules/@filipebraida/adonis-auditing/docs/`.

## Set it up

Follow [Getting started](../../docs/start/getting-started.md) in its order:

1. `node ace add @filipebraida/adonis-auditing`.
2. Read what it created: `config/auditing.ts`, `app/audit_resolvers/` and the migration. On
   MySQL, change the indexed `text` columns of the migration to `string`.
3. Check which database the app points to, and apply the migration the way the project does. Do
   not run it on a deployed environment or on real data unless the person asked.
4. `useAsyncLocalStorage: true` in `defineConfig` of `config/app.ts`. AdonisJS has it off, and
   without it no row has a user.
5. `compose(BaseModel, Auditable)` on each model to record, with `auditMask` for its secrets.
6. Nothing in the code that saves.

Then check one row: change a record through a route with the auth middleware, and see that
`userId` is there and that no secret is.

## Mistakes to avoid

- **Changing rows by a query, or quietly.** `Model.query().update()` and `.delete()`, `db`
  queries, `attach()`, `detach()`, `sync()`, `saveQuietly()` and the other quiet methods write no
  audit row. Save models, or use `auditCustom()`.
- **`model.$dirty` in `auditIf`.** It is already empty, so a rule on it skips or keeps every
  update. To ignore fields, use `skipIfOnlyChanged` in the config.
- **A field that only a `beforeSave` or `beforeUpdate` hook of the model fills.** The update
  does not list it.
- **Acting on `audit:created` at once.** It goes out before the transaction commits. If
  `audit.$trx` is set, wait with `audit.$trx.after('commit', …)`, and catch errors
  inside: Lucid discards them there.
- **A listener or user resolver that throws.** The error reaches `save()`, with the record
  already written.
- **`auditCommentRequired` without a transaction.** The error comes after the write, and the
  change stays. It also holds for `auditCustom()`.
- **Saving the same instance again after a failed transaction.** It takes its values as saved and
  does nothing. Load the record again.
- **Replacing `CustomerSchema` with `BaseModel`.** If the model extends a generated schema, use
  `compose(CustomerSchema, Auditable)`.
- **`resolvers: {}` when you edit the config.** It drops the IP, user agent and URL.
- **A UUID as primary key.** The key must be a number in a property named `id`.
- **Names of columns in the options.** Use those of the model: `apiKey`, not `api_key`.
- **`auditExclude` or `auditInclude` for an `auditCustom()` payload.** They do not apply. Masks
  do, there and in `metadata`, but only at the first level of the object.
- **`maskedFields()` for a mask that shows a part.** It only finds `******`.
- **Renaming a class without `auditableName`.** Its old rows are no longer found.
- **`--model` of `audit:prune` with the class name,** when the model has an `auditableName`.
- **`audit:prune` without `--dry-run` first.** There is no undo. Do not run it on real data
  unless the person asked.

## Which page to read

| Task                                     | Page                                                           |
| ---------------------------------------- | -------------------------------------------------------------- |
| Install, and a first model               | [Getting started](../../docs/start/getting-started.md)         |
| The order of things, transactions        | [How it works](../../docs/start/how-it-works.md)               |
| What a row keeps, what leaves none       | [Auditable models](../../docs/record/models.md)                |
| An approval, an export, a view           | [Custom events](../../docs/record/custom-events.md)            |
| Tags, a reason for the change            | [Tags and comments](../../docs/record/tags-and-comments.md)    |
| Seeders, imports, noise                  | [Skip a change](../../docs/record/skipping.md)                 |
| Passwords, tokens, personal data         | [Fields and masks](../../docs/protect/fields-and-masks.md)     |
| The user, the IP, facts of your own      | [User and metadata](../../docs/context/user-and-metadata.md)   |
| Many tenants, all that a request changed | [Tenant and request](../../docs/context/tenant-and-request.md) |
| A timeline on a screen, queries          | [Read the history](../../docs/read/history.md)                 |
| A notice or a webhook                    | [React to a row](../../docs/read/reacting.md)                  |
| Retention                                | [Delete old rows](../../docs/operate/pruning.md)               |
| A row that is missing or has no user     | [Troubleshooting](../../docs/operate/troubleshooting.md)       |
| A new version of the package             | [The changelog](../../CHANGELOG.md)                            |

To look something up: [configuration](../../docs/reference/configuration.md) and
[the audits table](../../docs/reference/table.md).
