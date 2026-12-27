import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { test } from 'node:test'
import { promisify } from 'node:util'

const DOCS = new URL('../../docs/', import.meta.url)
const SITE = new URL('../', import.meta.url)
const OUT = new URL('.examples/', SITE)

/** What an example without imports takes for granted, less the models that it writes itself. */
const prelude = (code: string) => {
  const models = ['Customer', 'Order'].filter((name) => !code.includes(`class ${name} `))
  return `import { compose } from '@adonisjs/core/helpers'
import type { HttpContext } from '@adonisjs/core/http'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { Audit, Auditable } from '@filipebraida/adonis-auditing'
import auditing from '@filipebraida/adonis-auditing/services/main'
${models.map((name) => `import ${name} from '#models/${name.toLowerCase()}'\n`).join('')}
declare const audit: Audit
${models.map((name) => `declare const ${name.toLowerCase()}: ${name}\n`).join('')}
`
}

const model = (name: string, columns: string[]) => `import { compose } from '@adonisjs/core/helpers'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { Auditable } from '@filipebraida/adonis-auditing'
export default class ${name} extends compose(BaseModel, Auditable) {
  @column({ isPrimary: true }) declare id: number
${columns.map((it) => `  @column() declare ${it}`).join('\n')}
}
`

/** The app around the examples. */
const APP: Record<string, string> = {
  'app/models/customer.ts': model('Customer', ['email: string', 'password: string']),
  'app/models/order.ts': model('Order', ['status: string', 'views: number']),
  'database/schema.ts': `import { BaseModel, column } from '@adonisjs/lucid/orm'
export class CustomerSchema extends BaseModel {
  @column({ isPrimary: true }) declare id: number
  @column() declare email: string
}
`,
  'app.d.ts': `declare module '#audit_resolvers/*' {
  const resolver: new () => { resolve(): Promise<any> }
  export default resolver
}
`,
  'types.ts': `import '@adonisjs/lucid/database_provider'
declare module '@adonisjs/core/http' {
  interface HttpContext {
    auth: { user?: { id: number; organizationId: string | null } }
  }
}
`,
}

function complete(code: string): string {
  if (/^import /m.test(code)) return code
  if (/^export /m.test(code)) return prelude(code) + code
  return `${prelude(code)}export async function example() {\n${code}}\n`
}

test('every example of the pages compiles', async () => {
  await rm(OUT, { recursive: true, force: true })
  const names = (await readdir(DOCS, { recursive: true })).filter((name) => name.endsWith('.md'))
  let count = 0
  for (const name of names) {
    const text = await readFile(new URL(name.replaceAll('\\', '/'), DOCS), 'utf8')
    const folder = new URL(`${name.replaceAll('\\', '/').slice(0, -3)}/`, OUT)
    await mkdir(folder, { recursive: true })
    for (const { 1: code, index } of text.matchAll(/^```ts\n([\s\S]*?)^```$/gm)) {
      const line = text.slice(0, index).split('\n').length
      await writeFile(new URL(`line_${line}.ts`, folder), complete(code))
      count++
    }
  }
  assert.ok(count >= 35, `${count} examples`)

  for (const folder of ['app/models/', 'database/'])
    await mkdir(new URL(folder, OUT), { recursive: true })
  for (const [name, text] of Object.entries(APP)) await writeFile(new URL(name, OUT), text)
  await writeFile(
    new URL('tsconfig.json', OUT),
    JSON.stringify({
      compilerOptions: {
        target: 'ESNext',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        experimentalDecorators: true,
        useDefineForClassFields: false,
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        types: ['node'],
        typeRoots: ['../../node_modules/@types'],
        paths: { '#models/*': ['./app/models/*'], '#database/*': ['./database/*'] },
      },
      include: ['./**/*'],
    })
  )
  const compiler = new URL('node_modules/typescript/bin/tsc', SITE).pathname
  const problems = await promisify(execFile)(process.execPath, [
    compiler,
    '-p',
    new URL('tsconfig.json', OUT).pathname,
  ]).then(
    () => '',
    (error: { stdout: string; message: string }) => error.stdout || error.message
  )
  assert.equal(problems, '')
})
