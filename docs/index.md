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
  demo: { title: The audits table, text: 'Real rows, written by the package.', run: Run it }
  features:
    title: What you get
    all: Getting started
    items:
      - title: Only what changed
        text: An update keeps the fields that changed, with the value before and after.
        link: /record/models
      - title: Secrets stay out
        text: 'Mask a field whole, or keep the last digits, and still see that it changed.'
        link: /protect/fields-and-masks
      - title: Your own events
        text: 'Record that an order was approved or a file was exported, not only saves.'
        link: /record/custom-events
      - title: The user and the request
        text: 'Each row knows who did it, from which address, and in which request and tenant.'
        link: /context/user-and-metadata
      - title: A history to show
        text: 'Read the rows of a record with Lucid, and turn each one into a sentence.'
        link: /read/history
      - title: A table that does not grow forever
        text: 'One command deletes old rows by age, or keeps the last ones of each record.'
        link: /operate/pruning
  agents:
    title: Your coding agent can read it too
    items:
      - title: A skill in the npm package
        text: It matches the version you installed, so your agent follows the API you have.
      - title: llms.txt
        text: An index of every page, with full links.
        link: /llms.txt
      - title: Every page as Markdown
        text: Add .md to the address of any page.
    text: 'One line in your AGENTS.md or CLAUDE.md is enough:'
    line: For audit logs, read node_modules/@filipebraida/adonis-auditing/skills/adonis-auditing/SKILL.md first.
    more: { text: More for coding agents, link: /start/coding-agents }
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
