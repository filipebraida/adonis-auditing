---
title: The audits table
description: The columns and indexes that the migration creates, and the property of each on the Audit model.
---

# The audits table

The install creates a migration for the `audits` table. Read it before you run it: it is
yours to change.

## Columns

| Column                     | Property on `Audit`      | Type            | What it holds                                                                          |
| -------------------------- | ------------------------ | --------------- | -------------------------------------------------------------------------------------- |
| `id`                       | `id`                     | increments      | The key                                                                                |
| `user_type`, `user_id`     | `userType`, `userId`     | text, nullable  | [Who did it](../context/user-and-metadata.md#who-did-it)                               |
| `event`                    | `event`                  | text            | `created`, `updated`, `deleted` or [your own](../record/custom-events.md)              |
| `auditable_type`           | `auditableType`          | text            | [The name of the model](../record/models.md#the-name-in-the-table)                     |
| `auditable_id`             | `auditableId`            | bigint          | [The key of the record](../record/models.md#the-primary-key)                           |
| `old_values`, `new_values` | `oldValues`, `newValues` | jsonb, nullable | [The values](../record/models.md#what-each-row-keeps)                                  |
| `tags`                     | `tags`                   | jsonb, nullable | [A list of strings](../record/tags-and-comments.md)                                    |
| `metadata`                 | `metadata`               | jsonb, nullable | [What the resolvers found](../context/user-and-metadata.md#other-facts-of-the-request) |
| `tenant_id`                | `tenantId`               | text, nullable  | [The tenant](../context/tenant-and-request.md#the-tenant)                              |
| `audit_comment`            | `auditComment`           | text, nullable  | [Why](../record/tags-and-comments.md#say-why)                                          |
| `request_id`               | `requestId`              | text, nullable  | [The request](../context/tenant-and-request.md#the-request)                            |
| `created_at`, `updated_at` | `createdAt`, `updatedAt` | timestamp       | When the row was written                                                               |

On PostgreSQL, `auditableId` arrives as a string, because the driver reads a `bigint` that way.
Compare it with `Number(audit.auditableId)`.

## Indexes

| Columns                          | For                         |
| -------------------------------- | --------------------------- |
| `auditable_type`, `auditable_id` | The history of a record     |
| `user_type`, `user_id`           | What a user did             |
| `event`                          | Rows of one event           |
| `created_at`                     | A period, and `audit:prune` |
| `tenant_id`                      | The rows of a tenant        |
| `request_id`                     | The rows of a request       |

On MySQL, change `text` to `string` in these columns before you run the migration: it does not
index a `text` column without a length.

There is none for `tags`. If you search by tag on PostgreSQL, add a GIN index.
