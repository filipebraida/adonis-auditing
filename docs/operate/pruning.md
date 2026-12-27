---
title: Delete old rows
description: Keep the audits table small with audit:prune, by age, by number of rows, or both.
---

# Delete old rows

The `audits` table only grows. `audit:prune` deletes old rows, and you run it by hand or on a
schedule. Give it `--days`, `--keep` or both.

```sh
# Older than 90 days
node ace audit:prune --days=90

# All but the 10 newest of each record
node ace audit:prune --keep=10

# Only count
node ace audit:prune --days=90 --dry-run
```

| Flag            | What it does                                      |
| --------------- | ------------------------------------------------- |
| `--days`, `-d`  | Deletes rows older than this many days            |
| `--keep`, `-k`  | Keeps this many of the newest rows of each record |
| `--model`, `-m` | Only the rows of one model                        |
| `--dry-run`     | Says how many rows would go, and deletes none     |

- `--model` takes the [name in the table](../record/models.md#the-name-in-the-table): `order`
  if the model has `auditableName = 'order'`, not `Order`.
- With both, a row goes if either rule says so. `--dry-run` then counts twice a row that both
  would delete.
- `--keep=0` deletes every row.
- There is no undo, and no copy is kept. Check with `--dry-run` first, and how long the law or
  your contracts ask you to keep the rows.

## On a schedule

Run it once a day from cron, or from the scheduler of your app:

```txt
0 3 * * * cd /srv/app && node ace.js audit:prune --days=365
```
