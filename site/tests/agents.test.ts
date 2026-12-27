import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { toMarkdown } from '../.vitepress/plugins/llms.ts'
import { slug } from '../.vitepress/plugins/slug.ts'
import { AT_LEAST, NAME, PACKAGE, PAGE, SITE } from './pages.ts'

const DIST = fileURLToPath(new URL('../.vitepress/dist/', import.meta.url))
const DOCS = fileURLToPath(new URL('../../docs/', import.meta.url))

const read = (name: string) => readFile(DIST + name, 'utf8')
const pages = (await readdir(DOCS, { recursive: true }))
  .map((name) => name.replaceAll('\\', '/'))
  .filter((name) => name.endsWith('.md') && name !== 'index.md')

/** The text a reader sees as text: no code, where `](` and `#` mean something else. */
const prose = (text: string) =>
  text.replace(/^ *(`{3,})[^\n]*\n[\s\S]*?^ *\1 *$/gm, '').replace(/`[^`\n]*`/g, '')
const headings = (text: string) =>
  new Set(
    [...text.replace(/^ *(`{3,})[^\n]*\n[\s\S]*?^ *\1 *$/gm, '').matchAll(/^#+ (.+)$/gm)].map((m) =>
      slug(m[1])
    )
  )

test('only links in the text get a full address, never code', () => {
  const page = [
    '---\ntitle: A\n---\n\n# A',
    '<!-- react -->',
    'A `span over\ntwo lines` and [`b`](./b.md), then `[c](./c.md)`.',
    '```md\n[d](./d.md)\n\n\n<!-- react -->\n```',
  ].join('\n\n')
  assert.equal(
    toMarkdown(page, 'x/a.md', 'https://example.com/', 'me/it'),
    [
      '# A',
      'A `span over\ntwo lines` and [`b`](https://example.com/x/b.md), then `[c](./c.md)`.',
      '```md\n[d](./d.md)\n\n\n<!-- react -->\n```\n',
    ].join('\n\n')
  )
})

test('llms.txt lists every page, with its address and what it holds', async () => {
  const text = await read('llms.txt')
  assert.match(text, new RegExp(`^# ${NAME}\\n\\n> .+\\n`))
  const links = [...text.matchAll(/^- \[(.+)\]\((.+)\): (.{30,})$/gm)].map((m) => m[2])
  assert.deepEqual(links.toSorted(), pages.map((name) => SITE + name).toSorted())
  for (const link of links) assert.ok(existsSync(DIST + link.slice(SITE.length)), link)
  assert.ok(text.includes(`${SITE}llms-full.txt`))
})

test('each page is there as Markdown, with its code and no marks', async () => {
  for (const name of pages) {
    const text = await read(name)
    assert.match(text, /^# .+\n/, name)
    assert.doesNotMatch(text, /<!-- (mirror|react|vue|\/framework)|<!--@include/, name)
  }
  assert.ok((await read(`${PAGE}.md`)).includes('```ts\n'))
  assert.match(await read('changelog.md'), /^## 2\.0\.0 /m)
})

test('every link of the Markdown is a full address that exists', async () => {
  const wrong: string[] = []
  let checked = 0
  for (const name of [...pages, 'llms-full.txt']) {
    const text = await read(name)
    for (const [, href] of prose(text).matchAll(/\]\(([^)\s]+)\)/g)) {
      checked++
      if (href.startsWith('#')) {
        if (name === 'llms-full.txt') wrong.push(`${name}: ${href} has no page`)
        else if (!headings(text).has(href.slice(1))) wrong.push(`${name}: ${href}`)
      } else if (!/^[a-z]+:/.test(href)) wrong.push(`${name}: ${href} is relative`)
      else if (href.startsWith(SITE)) {
        const [file, anchor] = href.slice(SITE.length).split('#')
        if (!existsSync(DIST + file)) wrong.push(`${name}: ${href} (no file)`)
        else if (anchor && !headings(await read(file)).has(anchor.replace(/-\d$/, '')))
          if (!headings(await read(file)).has(anchor)) wrong.push(`${name}: ${href} (no heading)`)
      }
    }
  }
  assert.ok(checked >= AT_LEAST.markdownLinks)
  assert.deepEqual(wrong, [])
})

test('llms-full.txt holds every page', async () => {
  const text = await read('llms-full.txt')
  for (const name of pages) assert.ok(text.includes(`\nSource: ${SITE}${name}\n`), name)
})

test('a page names its Markdown, for a reader that is not a person', async () => {
  const html = await read(`${PAGE}.html`)
  assert.ok(html.includes(`<link rel="alternate" type="text/markdown" href="${SITE}${PAGE}.md">`))
  assert.ok(!(await read('index.html')).includes('type="text/markdown"'))
})

test('every path to the skill has the scope of the package', async () => {
  let count = 0
  for (const name of [...pages, 'index.md', '../README.md'])
    for (const [path] of (await readFile(DOCS + name, 'utf8')).matchAll(
      /node_modules\/\S*SKILL\.md/g
    )) {
      count++
      assert.equal(path, `node_modules/${PACKAGE}/skills/${NAME}/SKILL.md`, name)
    }
  assert.ok(count >= 3, `${count} paths`)
})
