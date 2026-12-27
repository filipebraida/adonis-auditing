import { test } from '@japa/runner'
import { recordDemo } from '../bin/record_demo.js'

test.group('Demo record', () => {
  test('the site shows rows that the package wrote', async ({ assert }) => {
    const rows = await recordDemo()

    assert.deepEqual(
      rows.map((row) => row.event),
      ['created', 'updated']
    )
    assert.deepEqual(rows[1], {
      event: 'updated',
      user: 'User 7',
      old: { email: 'lena@old.example', password: '******' },
      new: { email: 'lena@new.example', password: '******' },
      metadata: { ip_address: '203.0.113.7' },
    })
    assert.notInclude(JSON.stringify(rows), 'secret')
  })
})
