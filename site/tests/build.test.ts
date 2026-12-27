import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { onSite } from '../.vitepress/plugins/links.ts'
import { slug } from '../.vitepress/plugins/slug.ts'
import { AT_LEAST, BASE, CODE_HEADING, GROUPS, LINKS_OUTSIDE, NAME, REPO } from './pages.ts'

const DIST = fileURLToPath(new URL('../.vitepress/dist/', import.meta.url))
const DOCS = fileURLToPath(new URL('../../docs/', import.meta.url))

const files = async () =>
  (await readdir(DIST, { recursive: true })).map((name) => name.replaceAll('\\', '/'))
const page = (name: string) => readFile(DIST + name, 'utf8')
const pages = async () => (await files()).filter((name) => name.endsWith('.html'))
const ids = (html: string) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))

test('every page of docs/ is on the site', async () => {
  const docs = (await readdir(DOCS, { recursive: true }))
    .map((name) => name.replaceAll('\\', '/'))
    .filter((name) => name.endsWith('.md'))
  assert.ok(docs.length >= AT_LEAST.pages)
  for (const name of docs) assert.ok(existsSync(DIST + name.replace(/\.md$/, '.html')), name)
})

test('every internal link reaches a page and a heading', async () => {
  const broken: string[] = []
  let checked = 0
  for (const name of await pages()) {
    if (name === '404.html') continue
    const html = await page(name)
    for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
      const url = new URL(href, `https://docs.test${BASE}${name.replace(/(index)?\.html$/, '')}`)
      if (url.origin !== 'https://docs.test') continue
      checked++
      const anchor = url.hash.slice(1)
      const path = url.pathname.replace(BASE, '') || 'index'
      const target = /\.(md|txt)$/.test(path) ? path : `${path}.html`
      if (!existsSync(DIST + target)) broken.push(`${name}: ${href} (no page)`)
      else if (anchor && !ids(await page(target)).has(decodeURIComponent(anchor)))
        broken.push(`${name}: ${href} (no heading)`)
    }
  }
  assert.ok(checked >= AT_LEAST.links)
  assert.deepEqual(broken, [])
})

test('a link is read from the folder of its page', () => {
  const from = (page: string, href: string) => onSite(href, page, 'me/lib')
  const github = 'https://github.com/me/lib/blob/main/'
  assert.equal(from('sending/messages.md', '../../examples/vue'), github + 'examples/vue')
  assert.equal(from('sending/messages.md', '../interface/bell.md#x'), '../interface/bell.md#x')
  assert.equal(from('sending/messages.md', './toasts.md'), './toasts.md')
  assert.equal(from('sending/messages.md', '../../CHANGELOG.md'), '../changelog.md')
  assert.equal(from('changelog.md', 'docs/sending/messages.md'), './sending/messages.md')
  assert.equal(from('changelog.md', 'README.md'), github + 'README.md')
  for (const href of ['#x', '/x', 'https://a.test/b', 'mailto:a@b.test'])
    assert.equal(from('sending/messages.md', href), href)
})

test('a link to a file outside docs/ goes to GitHub', async () => {
  const html = await page(`${LINKS_OUTSIDE.path}.html`)
  assert.ok(html.includes(`href="${REPO}/blob/main/${LINKS_OUTSIDE.file}"`))
})

test("headings have GitHub's anchors", async () => {
  assert.equal(slug('1. Add the channel'), '1-add-the-channel')
  assert.equal(slug('`<Toaster>` and `toast`'), 'toaster-and-toast')
  assert.ok(ids(await page(`${CODE_HEADING.path}.html`)).has(CODE_HEADING.id))
})

test('nothing loads from another domain', async () => {
  const outside: string[] = []
  for (const name of await files()) {
    if (name.endsWith('.html')) {
      for (const [tag] of (await page(name)).matchAll(/<(?:link|script|img|iframe)\s[^>]*>/g))
        if (
          /\s(?:src|href)="(?:https?:)?\/\//.test(tag) &&
          !/rel="(canonical|alternate)"/.test(tag)
        )
          outside.push(`${name}: ${tag}`)
    }
    if (name.endsWith('.css'))
      for (const [url] of (await page(name)).matchAll(/url\(["']?(?:https?:)?\/\/[^)]*\)/g))
        outside.push(`${name}: ${url}`)
  }
  assert.deepEqual(outside, [])
})

test('the site has one copy of Vue', async () => {
  const copies: string[] = []
  for (const name of await files())
    if (name.endsWith('.js') && (await page(name)).includes('__VUE_SSR_SETTERS__'))
      copies.push(name)
  assert.equal(copies.length, 1, copies.join(', '))
})

test('the title of the home names the package', async () => {
  assert.match(await page('index.html'), new RegExp(`<title>${NAME} \\| [^<]+</title>`))
})

test('the home says all that its page writes', async () => {
  const html = await page('index.html')
  const source = await readFile(DOCS + 'index.md', 'utf8')
  const texts = [...source.matchAll(/\btext: ('?)(.+?)\1(?:, (?:runs|link|run): .+)?(?: \})?$/gm)]
  assert.ok(texts.length >= 7)
  for (const [, , text] of texts)
    assert.ok(html.includes(`>${text}<`) || html.includes(`>${text} →<`), text)
})

test('the changelog is a page of the site', async () => {
  const html = await page('changelog.html')
  const source = await readFile(new URL('../../CHANGELOG.md', import.meta.url), 'utf8')
  const versions = [...source.matchAll(/^## (.+)$/gm)].map((m) => slug(m[1]))
  assert.ok(versions.includes('200--2026-05-19'))
  for (const version of versions) assert.ok(ids(html).has(version), version)
  assert.match(await page('start/getting-started.html'), /href="(\.\/)?\.\.\/changelog"/)
  for (const name of await pages())
    assert.ok(!(await page(name)).includes('blob/main/CHANGELOG.md'), name)
})

test('each page opens with what it is, and has a description', async () => {
  const wrong: string[] = []
  for (const group of GROUPS) {
    for (const name of await readdir(DOCS + group)) {
      const text = await readFile(`${DOCS}${group}/${name}`, 'utf8')
      const description = /^---\n(?:.*\n)*?description: (.+)\n(?:.*\n)*?---/.exec(text)?.[1] ?? ''
      const body = text.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^ *```[\s\S]*?^ *```$/gm, '')
      const at = `${group}/${name}`
      if (description.length < 30 || description.length > 160)
        wrong.push(`${at}: a description of ${description.length} characters`)
      if (body.match(/^# /gm)?.length !== 1) wrong.push(`${at}: not one title`)
      if (!/^\s*# .+\n\n[^#<|\s-]/.test(body)) wrong.push(`${at}: no opening text`)
      if (/^#+ Details and limits$/m.test(body)) wrong.push(`${at}: a "Details and limits"`)
      if (group !== 'reference' && text.split(/\s+/).length > 3100) wrong.push(`${at}: too long`)
    }
  }
  assert.deepEqual(wrong, [])
})

const docs = (name: string) => readFile(`${DOCS}${name}.md`, 'utf8')

test('no example reads $dirty in auditIf, where it is empty', async () => {
  for (const name of await readdir(DOCS, { recursive: true })) {
    if (!name.endsWith('.md')) continue
    for (const [code] of (await readFile(DOCS + name, 'utf8')).matchAll(/^```ts\n[\s\S]*?^```$/gm))
      assert.ok(!(code.includes('auditIf') && code.includes('$dirty')), name)
  }
})

test('the page on skipping says that $dirty is empty in auditIf', async () => {
  assert.match(await docs('record/skipping'), /`model\.\$dirty` is already empty/)
})

test('the page on events warns about a rollback', async () => {
  assert.match(await docs('read/reacting'), /rolled back/)
})

test('the page on models names what is not recorded', async () => {
  assert.ok((await docs('record/models')).includes('query().update('))
})

test('the pages say what a reader would otherwise find out in production', async () => {
  const wanted: [page: string, text: string][] = [
    ['record/models', 'saveQuietly()'],
    ['operate/troubleshooting', 'saveQuietly()'],
    ['../skills/adonis-auditing/SKILL', 'saveQuietly()'],
    ['read/reacting', 'Lucid discards an error thrown after the commit'],
    ['read/reacting', 'node ace make:preload events'],
    ['start/how-it-works', 'load the record again'],
    ['record/tags-and-comments', 'load the record again'],
    ['start/getting-started', 'middleware.auth()'],
    ['start/getting-started', 'compose(CustomerSchema, Auditable)'],
    ['start/getting-started', 'On MySQL'],
    ['reference/table', 'On MySQL'],
    ['reference/table', 'Number(audit.auditableId)'],
  ]
  const missing: string[] = []
  for (const [name, text] of wanted)
    if (!(await docs(name)).replace(/\s+/g, ' ').includes(text)) missing.push(`${name}: ${text}`)
  assert.deepEqual(missing, [])
})

test('no example of the config throws away the resolvers of the install', async () => {
  for (const name of await readdir(DOCS, { recursive: true }))
    if (name.endsWith('.md'))
      assert.doesNotMatch(await readFile(DOCS + name, 'utf8'), /resolvers: \{\},?\n/, name)
})

test('the migration is read before it is run', async () => {
  for (const name of ['../README', '../skills/adonis-auditing/SKILL', 'start/getting-started']) {
    const text = await docs(name)
    assert.doesNotMatch(text, /node ace add [^\n]*(\n|, then `)node ace migration:run/, name)
    const [mysql, run] = [text.indexOf('MySQL'), text.indexOf('node ace migration:run')]
    if (run >= 0) assert.ok(mysql >= 0 && mysql < run, `${name}: MySQL comes after the command`)
  }
})
