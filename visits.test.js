import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { countVisit } from './src/visits.js'

test('repeat visits read the shared count until 30 minutes have elapsed', async t => {
  let value = 41
  const server = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({key:'test', value: req.url === '/hit/test' ? ++value : value}))
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const api = 'http://127.0.0.1:' + server.address().port
  const storage = { getItem(name) { return this[name] }, setItem(name, value) { this[name] = value } }
  assert.equal(await countVisit(api, 'test', storage, 1000), 42)
  assert.equal(await countVisit(api, 'test', storage, 2000), 42)
  assert.equal(await countVisit(api, 'test', storage, 1801000), 43)
})
