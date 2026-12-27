# adonis-auditing

An audit log for [AdonisJS](https://adonisjs.com) apps that use
[Lucid](https://lucid.adonisjs.com). Add a mixin to a model, and each create, update and delete
leaves a row with the user, the request and the fields that changed.

**[Read the documentation](https://filipe.braida.com.br/adonis-auditing/)**, where you can also
see the rows it writes.

## A first look

```ts
// app/models/customer.ts
export default class Customer extends compose(BaseModel, Auditable) {
  static auditMask = ['password']

  @column({ isPrimary: true }) declare id: number
  @column() declare email: string
  @column() declare password: string
}
```

The code that saves stays as it is. The history is there to read:

```ts
await customer.merge({ email: 'lena@new.example' }).save()

const [last] = await customer.audits().orderBy('id', 'desc')
last.userId // '7'
last.changesDisplay() // 'email: "lena@old.example" → "lena@new.example"'
```

It also has events of your own, masks, tags, comments, tenants, an event for each row, and a
command that deletes old ones.

## Install

```sh
node ace add @filipebraida/adonis-auditing
```

Then follow [Getting started](https://filipe.braida.com.br/adonis-auditing/start/getting-started):
read the migration before you run it, and **turn on one option of AdonisJS, or the rows have
no user.**

## With a coding agent

From version 2.1.0 on, the package ships a skill and the documentation of its version. Add one
line to your `AGENTS.md` or `CLAUDE.md`:

```md
For audit logs, read node_modules/@filipebraida/adonis-auditing/skills/adonis-auditing/SKILL.md first.
```

There is also an [`llms.txt`](https://filipe.braida.com.br/adonis-auditing/llms.txt).

## Requirements

- Node 24
- `@adonisjs/core` ^7 and `@adonisjs/lucid` ^22
- Models with a number as primary key

## Documentation

- [What each row keeps](https://filipe.braida.com.br/adonis-auditing/record/models),
  [custom events](https://filipe.braida.com.br/adonis-auditing/record/custom-events) and
  [what to skip](https://filipe.braida.com.br/adonis-auditing/record/skipping)
- [Fields and masks](https://filipe.braida.com.br/adonis-auditing/protect/fields-and-masks)
- [Read the history](https://filipe.braida.com.br/adonis-auditing/read/history) and
  [delete old rows](https://filipe.braida.com.br/adonis-auditing/operate/pruning)
- [Configuration](https://filipe.braida.com.br/adonis-auditing/reference/configuration) and
  [the audits table](https://filipe.braida.com.br/adonis-auditing/reference/table)
- [Changelog](CHANGELOG.md)

## Contributing

See [CONTRIBUTING.md](https://github.com/filipebraida/adonis-auditing/blob/main/CONTRIBUTING.md)
for the setup and the checks.

## Credits

A maintained continuation of
[`@stouder-io/adonis-auditing`](https://github.com/StouderIO/adonis-auditing) 1.1.8, which is
archived. Its successor, `@adogrove/adonis-auditing`, moved to AGPL-3.0-or-later; this package
stays under MIT and is not related to it.

## License

MIT
