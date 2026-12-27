import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright'

import { LAST, NAME, PAGE } from './pages.ts'
import { serve } from './serve.ts'

const DIST = fileURLToPath(new URL('../.vitepress/dist/', import.meta.url))

let site: Awaited<ReturnType<typeof serve>>
let browser: Browser

before(async () => {
  site = await serve(DIST)
  browser = await chromium.launch()
})
after(async () => {
  await browser?.close()
  site?.close()
})

/** Opens a page in a fresh profile; the test fails on any error it logs, or request it should not make. */
async function open(
  path: string,
  options: BrowserContextOptions = {},
  prepare?: (page: Page) => Promise<unknown>
) {
  const context = await browser.newContext(options)
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (entry) => {
    if (entry.type() === 'error' || entry.type() === 'warning') errors.push(entry.text())
  })
  // Only the site's own files.
  page.on('request', (request) => {
    const url = request.url()
    if (!url.startsWith(site.url)) errors.push(`asked for ${url}`)
  })
  await prepare?.(page)
  await page.goto(site.url + path, { waitUntil: 'networkidle' })
  return {
    page,
    async done(known?: RegExp) {
      await context.close()
      assert.deepEqual(
        errors.filter((error) => !known?.test(error)),
        []
      )
    },
  }
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

const PAGES = (await readdir(DIST, { recursive: true }))
  .map((name) => name.replaceAll('\\', '/'))
  .filter((name) => name.endsWith('.html') && name !== '404.html')
  .map((name) => name.replace(/(index)?\.html$/, ''))
const LOOK = {
  light: { page: '#ffffff', text: '#3f4a44', heading: '#18201b', link: '#1e4e25', code: '#eef2ef' },
  dark: { page: '#111613', text: '#c3ccc6', heading: '#eef2ef', link: '#93cda0', code: '#1b241f' },
}

/** Every text on screen whose contrast with what is behind it is below 4.5:1. */
const faintText = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const paint = (colors: string[]) => {
      canvas.clearRect(0, 0, 1, 1)
      for (const color of colors) {
        canvas.fillStyle = color
        canvas.fillRect(0, 0, 1, 1)
      }
      return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3)
    }
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((value) => {
        const part = value / 255
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const faint = new Set<string>()
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (texts.nextNode()) {
      const element = texts.currentNode.parentElement!
      if (!texts.currentNode.nodeValue!.trim()) continue
      if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      const behind: string[] = []
      for (let at: Element | null = element; at; at = at.parentElement)
        behind.unshift(getComputedStyle(at).backgroundColor)
      const { color } = getComputedStyle(element)
      const [low, high] = [luminance(paint(behind)), luminance(paint([...behind, color]))].sort(
        (a, b) => a - b
      )
      const ratio = (high + 0.05) / (low + 0.05)
      if (ratio < 4.5)
        faint.add(
          `${ratio.toFixed(2)} ${color} ${element.className}: ${element.textContent!.trim().slice(0, 40)}`
        )
    }
    return [...faint]
  })

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the ${colorScheme} look has its colours and font, and text is easy to read`, async () => {
    const { page, done } = await open(PAGE, { colorScheme })
    const style = (selector: string, property: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property)
    const rgb = (hex: string) =>
      `rgb(${[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)).join(', ')})`
    const look = LOOK[colorScheme]
    assert.equal(await style('body', 'background-color'), rgb(look.page))
    assert.equal(await style('.vp-doc p', 'color'), rgb(look.text))
    assert.equal(await style('.vp-doc h1', 'color'), rgb(look.heading))
    assert.equal(await style('.vp-doc p a', 'color'), rgb(look.link))
    assert.equal(await style('.vp-doc div[class*=language-]', 'background-color'), rgb(look.code))
    assert.match(await style('.vp-doc p', 'font-family'), /^"Public Sans Variable"/)
    assert.match(await style('.vp-doc pre code', 'font-family'), /^"JetBrains Mono Variable"/)
    assert.ok(await page.evaluate(() => document.fonts.check('16px "Public Sans Variable"')))
    assert.deepEqual(await faintText(page), [])
    for (const path of ['changelog', '']) {
      await page.goto(site.url + path, { waitUntil: 'networkidle' })
      assert.deepEqual(await faintText(page), [], path)
    }
    await done()
  })
}

test('no page scrolls sideways on a phone', async () => {
  const { page, done } = await open('', { viewport: { width: 390, height: 844 } })
  const wide: string[] = []
  for (const path of PAGES) {
    await page.goto(site.url + path, { waitUntil: 'load' })
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    )
    if (extra > 0) wide.push(`${path}: ${extra}px`)
  }
  assert.deepEqual(wide, [])
  await done()
})

test('on a phone, the menus open with the keyboard', async () => {
  const { page, done } = await open(PAGE, { viewport: { width: 390, height: 844 } })
  await page.getByRole('button', { name: 'mobile navigation' }).focus()
  await page.keyboard.press('Enter')
  await page.locator('#VPNavScreen').getByRole('link', { name: 'Changelog' }).waitFor()
  await page.keyboard.press('Enter')
  await page.locator('#VPNavScreen').waitFor({ state: 'detached' })

  await button(page, 'Menu').focus()
  await page.keyboard.press('Enter')
  const sidebar = page.locator('#VPSidebarNav')
  await sidebar.getByRole('link', { name: 'Getting started' }).waitFor()
  assert.equal(await sidebar.evaluate((nav) => nav.parentElement!.classList.contains('open')), true)
  await done()
})

/** The names of the animations running inside an element, one frame at a time, for a second. */
const motion = (page: Page) =>
  page.evaluate(async () => {
    const seen = new Set<string>()
    const until = performance.now() + 1000
    while (performance.now() < until) {
      for (const animation of document.querySelector('.home')!.getAnimations({ subtree: true }))
        if (animation.id) seen.add(animation.id)
      await new Promise(requestAnimationFrame)
    }
    return [...seen].sort()
  })

test('the menu shows every page, with nothing to open', async () => {
  const { page, done } = await open(PAGE)
  const menu = page.locator('#VPSidebarNav')
  const links = menu.getByRole('link')
  assert.ok((await links.count()) >= PAGES.length - 1)
  for (const link of await links.all()) assert.equal(await link.isVisible(), true)
  assert.equal(await menu.locator('.collapsible').count(), 0)
  await done()
})

test('the search box has one frame when it is focused', async () => {
  const { page, done } = await open(PAGE)
  await page.keyboard.press('Control+k')
  const input = page.locator('.VPLocalSearchBox input')
  await input.waitFor()
  assert.equal(await input.evaluate((it) => it === document.activeElement), true)
  assert.equal(await input.evaluate((it) => getComputedStyle(it).outlineStyle), 'none')
  await done()
})

test('the menu shows the line of the page that opens', async () => {
  const { page, done } = await open(LAST.path, {
    viewport: { width: 1280, height: 800 },
  })
  const current = page.locator('.VPSidebarItem.is-active', { hasText: LAST.text }).last()
  const inSight = async (line: typeof current) => {
    const box = (await line.boundingBox())!
    return box.y >= 64 && box.y + box.height <= 800
  }
  assert.equal(await inSight(current), true)
  assert.equal(await page.evaluate(() => window.scrollY), 0)

  await page.locator('.VPNavBar').getByRole('link', { name: 'Docs', exact: true }).click()
  await page.waitForURL('**/start/getting-started')
  await page.waitForTimeout(300)
  const first = page.locator('.VPSidebarItem.is-active', { hasText: 'Getting started' }).last()
  assert.equal(await inSight(first), true)
  await done()
})

test('a page can be copied and seen as Markdown', async () => {
  const { page, done } = await open(PAGE, {
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const source = await readFile(`${DIST}${PAGE}.md`, 'utf8')
  await button(page, 'Copy page as Markdown').click()
  await page.getByRole('status').getByText('Copied').waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), source)
  const view = page.getByRole('link', { name: 'View as Markdown' })
  assert.ok((await view.getAttribute('href'))!.endsWith(`/${PAGE}.md`))
  await done()
})

test('a page that cannot be fetched is not copied', async () => {
  const { page } = await open(PAGE, {
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  await page.evaluate(() => navigator.clipboard.writeText('before'))
  await page.route('**/*.md', (route) => route.fulfill({ status: 404, body: 'Not found' }))
  await button(page, 'Copy page as Markdown').click()
  await page.getByRole('status').getByText('Could not copy').waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'before')
  await page.context().close()
})

const DEMO = '[data-demo]'
const rows = (page: Page) => page.locator(`${DEMO} [data-row]:visible`)
/** Clicks "Run it", and waits for the rows it leaves. */
async function run(page: Page, count: number) {
  await button(page, 'Run it').click()
  await page.waitForFunction(
    ([selector, wanted]) =>
      [...document.querySelectorAll(selector as string)].filter((it) =>
        it.checkVisibility({ visibilityProperty: true })
      ).length === wanted,
    [`${DEMO} [data-row]`, count] as const
  )
}

test('"Run it" adds the recorded update, with the password masked', async () => {
  const { page, done } = await open('')
  assert.equal(await rows(page).count(), 1)
  assert.match(await rows(page).first().innerText(), /created/)
  await run(page, 2)
  const text = await rows(page).first().innerText()
  assert.match(text, /updated/)
  assert.match(text, /User 7/)
  assert.match(text, /lena@old\.example[\s\S]*lena@new\.example/)
  assert.match(text, /\*{6}/)
  await done()
})

test('running again starts over, and never repeats the update', async () => {
  const { page, done } = await open('')
  for (const count of [2, 1, 2]) {
    await run(page, count)
    const events = await rows(page).locator('[data-event]').allInnerTexts()
    assert.deepEqual(events, ['updated', 'created'].slice(-count))
  }
  await done()
})

test('without JavaScript the first row is there', async () => {
  const { page, done } = await open('', { javaScriptEnabled: false })
  assert.equal(await rows(page).count(), 1)
  await done()
})

for (const width of [1280, 390]) {
  test(`at ${width}px the page does not jump when the row comes`, async () => {
    const { page, done } = await open('', { viewport: { width, height: 900 } })
    const height = () => page.locator(DEMO).evaluate((it) => it.getBoundingClientRect().height)
    const before = await height()
    await run(page, 2)
    assert.equal(await height(), before)
    await done()
  })
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the rows are easy to read in the ${colorScheme} look`, async () => {
    const { page, done } = await open('', { colorScheme })
    await run(page, 2)
    await page.waitForFunction(() => document.getAnimations().length === 0)
    assert.deepEqual(await faintText(page), [])
    await done()
  })
}

test('a run lights the code, then the new row', async () => {
  const { page, done } = await open('')
  await button(page, 'Run it').click()
  assert.deepEqual(await motion(page), ['line', 'row'])
  await done()
})

test('with reduced motion the demo works and nothing moves', async () => {
  const { page, done } = await open('', { reducedMotion: 'reduce' })
  await button(page, 'Run it').click()
  assert.deepEqual(await motion(page), [])
  assert.equal(await rows(page).count(), 2)
  await done()
})

test('the home leads a coding agent to its page', async () => {
  const { page, done } = await open('')
  const section = page.locator('.home-agents')
  assert.match((await section.textContent())!, /SKILL\.md/)
  const index = await section.getByRole('link', { name: 'llms.txt' }).getAttribute('href')
  assert.ok(index!.endsWith(`/${NAME}/llms.txt`))
  await section.getByRole('link', { name: /coding agents/i }).click()
  await page.waitForURL('**/start/coding-agents')
  await done()
})
