---
title: React to a row
description: Run code when a row is written, such as a notice to an admin, and wait for the transaction.
---

# React to a row

Each row sends the `audit:created` event, with the row in it. Listen to it to send a notice, a
webhook or a copy to another system. `node ace make:preload events` creates the file for your
listeners, and loads it when the app starts.

```ts
// start/events.ts
import emitter from '@adonisjs/core/services/emitter'

emitter.on('audit:created', ({ audit }) => {
  if (audit.event === 'approved') {
    console.log(`${audit.auditableType} ${audit.auditableId} was approved`)
  }
})
```

## Wait for the transaction

The event goes out as soon as the row is written, before the transaction of the model ends. If
it is rolled back, the row is gone, but your listener already ran. When what you do cannot be
undone, wait for the commit:

```ts
// start/events.ts
import emitter from '@adonisjs/core/services/emitter'
import logger from '@adonisjs/core/services/logger'
import type { Audit } from '@filipebraida/adonis-auditing'

async function notify(audit: Audit) {
  try {
    console.log(audit.event) // the notice, the webhook
  } catch (error) {
    logger.error({ err: error }, 'could not tell about an audit')
  }
}

emitter.on('audit:created', ({ audit }) => {
  if (audit.$trx) audit.$trx.after('commit', () => notify(audit))
  else return notify(audit)
})
```

Keep the `try`. Lucid discards an error thrown after the commit, and skips what else was waiting
for it, without a line in the log.

## A listener is part of the save

Without that wait, `save()` stops until the listeners end, and an error in one of them reaches whoever called it, when
the record is already written. Send slow work to a queue, and catch what can fail.

A listener that saves another auditable model writes a row, which sends the event again. Check
`audit.auditableType` so that it does not go round forever.
