import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

import { changes, createDemo, type DemoRow } from '../demo/client.ts'

const recorded: DemoRow[] = JSON.parse(
  await readFile(new URL('../demo/record.json', import.meta.url), 'utf8')
)
const events = (demo: ReturnType<typeof createDemo>) => demo.shown.map((row) => row.event)

test('it starts with the row of the insert', () => {
  assert.deepEqual(events(createDemo(recorded)), ['created'])
})

test('a run puts the update first, and the next one starts over', () => {
  const demo = createDemo(recorded)
  demo.run()
  assert.deepEqual(events(demo), ['updated', 'created'])
  demo.run()
  assert.deepEqual(events(demo), ['created'])
  demo.run()
  assert.deepEqual(events(demo), ['updated', 'created'])
})

test('each field shows what it was and what it is', () => {
  assert.deepEqual(changes(recorded[1]), [
    { field: 'email', old: 'lena@old.example', new: 'lena@new.example' },
    { field: 'password', old: '******', new: '******' },
  ])
  assert.deepEqual(changes(recorded[0])[0], {
    field: 'email',
    old: undefined,
    new: 'lena@old.example',
  })
})
