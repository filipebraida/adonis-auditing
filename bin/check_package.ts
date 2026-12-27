/*
 * What only shows once the package is packed and installed: files left out or
 * in, links between the pages it ships, and entries that load. Run it after a
 * build: `npm run check:package`.
 */

import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, posix } from 'node:path'

const root = join(import.meta.dirname, '..')
const skill = 'skills/adonis-auditing/SKILL.md'

function run(command: string, args: string[], cwd: string) {
  return execFileSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
}

async function installed(name: string) {
  const manifest = await readFile(join(root, 'node_modules', name, 'package.json'), 'utf8')
  return `${name}@${JSON.parse(manifest).version}`
}

const out = await mkdtemp(join(tmpdir(), 'adonis-auditing-'))
try {
  const [pack] = JSON.parse(
    run('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', out], root)
  )
  const packed: string[] = pack.files.map((file: { path: string }) => file.path)
  const allowed = [
    /^build\/(?!bin|tests)/,
    /^(README|LICENSE|CHANGELOG)\.md$/,
    /^(package\.json|docs\/changelog\.md|skills\/adonis-auditing\/SKILL\.md)$/,
    /^docs\/(start|record|protect|context|read|operate|reference)\/[^/]+\.md$/,
  ]
  const stray = packed.filter((path) => !allowed.some((it) => it.test(path)))
  if (stray.length > 0) throw new Error(`Packed by mistake: ${stray.join(', ')}`)

  // The skill sends an agent to these pages, and the pages to each other.
  if (!packed.includes(skill)) throw new Error('No skill packed')
  for (const path of packed.filter((it) => /^(docs|skills)\//.test(it))) {
    const text = await readFile(join(root, path), 'utf8')
    for (const [, link] of text.matchAll(/\]\((\.[^)#\s]+)/g)) {
      const target = posix.join(posix.dirname(path), link)
      if (!packed.includes(target)) throw new Error(`${path}: ${link} is not in the package`)
    }
  }

  const app = join(out, 'app')
  await mkdir(app)
  await writeFile(join(app, 'package.json'), '{ "private": true, "type": "module" }')
  const peers = await Promise.all(['@adonisjs/core', '@adonisjs/lucid', 'luxon'].map(installed))
  run('npm', ['install', '--no-audit', '--no-fund', join(out, pack.filename), ...peers], app)
  const entries = ['', '/types', '/auditing_provider', '/commands']
  const imports = entries.map((entry) => `await import('@filipebraida/adonis-auditing${entry}')`)
  run('node', ['--input-type=module', '--eval', imports.join(';')], app)
  console.log(`${packed.length} files, and the package loads`)
} finally {
  await rm(out, { recursive: true, force: true })
}
