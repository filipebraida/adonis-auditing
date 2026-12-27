---
layout: landing
sidebar: false
pageClass: landing
title: adonis-auditing
titleTemplate: Audit log for AdonisJS and Lucid
description: Records who changed what in the Lucid models of an AdonisJS app, with masks, custom events and history.
home:
  note: AdonisJS and Lucid
  title: Know who changed what, and when.
  text: Add one mixin to a Lucid model. Each create, update and delete leaves a row with the user, the request and the fields that changed.
  start: { text: Get started, link: /start/getting-started }
  command: node ace add @filipebraida/adonis-auditing
  code: { title: Your code, text: 'The controller saves as it did before.', runs: 7 }
  demo:
    { title: The audits table, text: 'Real rows, written by the package.', run: Run it }
  features:
    title: What you get
    all: Getting started
    items:
      - title: Only what changed
        text: An update keeps the fields that changed, with the value before and after.
        link: /start/getting-started
      - title: Secrets stay out
        text: 'Mask a field whole, or keep the last digits, and still see that it changed.'
        link: /start/getting-started
      - title: Your own events
        text: 'Record that an order was approved or a file was exported, not only saves.'
        link: /start/getting-started
      - title: The user and the request
        text: 'Each row knows who did it, from which address, and in which request and tenant.'
        link: /start/getting-started
      - title: A history to show
        text: 'Read the rows of a record with Lucid, and turn each one into a sentence.'
        link: /start/getting-started
      - title: A table that does not grow forever
        text: 'One command deletes old rows by age, or keeps the last ones of each record.'
        link: /start/getting-started
---

```ts
// app/models/customer.ts
export default class Customer extends compose(BaseModel, Auditable) {
  static auditMask = ['password']

  @column({ isPrimary: true }) declare id: number
  @column() declare email: string
  @column() declare password: string
}
```

```ts
// app/controllers/customers_controller.ts
export default class CustomersController {
  async update({ params, request }: HttpContext) {
    const customer = await Customer.findOrFail(params.id)
    await customer.merge(request.only(['email', 'password'])).save()
  }
}
```
