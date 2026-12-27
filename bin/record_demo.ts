/*
 * The rows that the home of the documentation shows, written by the package
 * itself: `npm run record:demo` puts them in `site/demo/record.json`.
 */

import { writeFile } from 'node:fs/promises'

import { IgnitorFactory } from '@adonisjs/core/factories'
import { HttpContextFactory } from '@adonisjs/core/factories/http'
import { compose } from '@adonisjs/core/helpers'
import { HttpContext } from '@adonisjs/core/http'
import { defineConfig as defineLucidConfig } from '@adonisjs/lucid'
import { BaseModel, column } from '@adonisjs/lucid/orm'

import AuditingProvider from '../providers/auditing_provider.js'
import Auditable from '../src/auditable/mixin.js'
import { defineConfig } from '../src/define_config.js'

export interface DemoRow {
  event: string
  user: string
  old: Record<string, unknown> | null
  new: Record<string, unknown> | null
  metadata: Record<string, unknown>
}

const ROOT = new URL('../', import.meta.url)

class Customer extends compose(BaseModel, Auditable) {
  static auditMask = ['password']

  @column({ isPrimary: true }) declare id: number
  @column() declare email: string
  @column() declare password: string
}

const config = {
  database: defineLucidConfig({
    connection: 'sqlite',
    connections: {
      sqlite: {
        client: 'better-sqlite3',
        connection: { filename: ':memory:' },
        useNullAsDefault: true,
        migrations: { paths: ['tests/migrations'] },
      },
    },
  }),
  auditing: defineConfig({
    userResolver: async () => ({
      default: class {
        async resolve() {
          return { type: 'User', id: '7' }
        }
      },
    }),
    resolvers: {
      ip_address: async () => ({
        default: class {
          async resolve() {
            return '203.0.113.7'
          }
        },
      }),
    },
  }),
}

/** Runs the callback as a request would: the resolvers only run inside one. */
async function inRequest(callback: () => Promise<void>) {
  const original = HttpContext.get
  const ctx = new HttpContextFactory().create()
  HttpContext.get = () => ctx
  try {
    await callback()
  } finally {
    HttpContext.get = original
  }
}

export async function recordDemo(): Promise<DemoRow[]> {
  const app = new IgnitorFactory()
    .merge({
      rcFileContents: {
        providers: [
          () => import('@adonisjs/lucid/database_provider'),
          () => Promise.resolve({ default: AuditingProvider }),
        ],
      },
      config,
    })
    .withCoreConfig()
    .withCoreProviders()
    .create(ROOT)
    .createApp('test')

  await app.init()
  await app.boot()
  try {
    await app.start(() => {})
    const db = await app.container.make('lucid.db')
    const { MigrationRunner } = await import('@adonisjs/lucid/migration')
    await new MigrationRunner(db, app, { direction: 'up', connectionName: 'sqlite' }).run()
    await db.connection().schema.createTable('customers', (table) => {
      table.increments('id')
      table.text('email')
      table.text('password')
    })

    let customer!: Customer
    await inRequest(async () => {
      customer = await Customer.create({ email: 'lena@old.example', password: 'secret-1' })
      await customer.merge({ email: 'lena@new.example', password: 'secret-2' }).save()
    })

    const audits = await customer.audits().orderBy('id', 'asc')
    return audits.map((audit) => ({
      event: audit.event,
      user: `${audit.userType} ${audit.userId}`,
      old: audit.oldValues,
      new: audit.newValues,
      metadata: audit.metadata ?? {},
    }))
  } finally {
    await app.terminate()
  }
}

if (import.meta.main) {
  const rows = await recordDemo()
  await writeFile(new URL('site/demo/record.json', ROOT), JSON.stringify(rows, null, 2) + '\n')
}
