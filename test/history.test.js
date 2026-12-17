import test from 'node:test'
import assert from 'node:assert/strict'
import { addToHistory, getHistory, removeFromHistory } from '../src/utils/history.js'

function storage(t, initial = null) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const store = {
    value: initial,
    limit: Infinity,
    getItem() { return this.value },
    setItem(key, value) {
      if (value.length > this.limit) throw new DOMException('full', 'QuotaExceededError')
      this.value = value
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  return store
}

test('corrupt history can be replaced without blocking a new file', t => {
  const store = storage(t, '{')
  assert.deepEqual(getHistory(), [])
  store.value = '{"history":[null,{"date":"invalid"}]}'
  assert.deepEqual(getHistory(), [])
  assert.equal(addToHistory('{}', 'user1.dat'), true)
  assert.ok(getHistory()[0].date instanceof Date)
})

test('blocked storage is optional', t => {
  storage(t)
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('denied') } })
  assert.deepEqual(getHistory(), [])
  assert.equal(addToHistory('{}', 'user1.dat'), false)
})

test('quota retries retain the latest file and never erase history on failure', t => {
  const store = storage(t)
  addToHistory('{"geo":1}', 'a.dat')
  store.limit = store.value.length + 8
  assert.equal(addToHistory('{"geo":2}', 'b.dat'), true)
  assert.deepEqual(getHistory().map(i => i.fileName), ['b.dat'])
  store.limit = 0
  assert.equal(addToHistory('{}', 'c.dat'), false)
  assert.equal(getHistory()[0].fileName, 'b.dat')
})

test('duplicate content moves to the front and a hash collision does not delete a different save', t => {
  storage(t)
  addToHistory('"Aa"', 'one')
  addToHistory('"BB"', 'two')
  addToHistory('"Aa"', 'three')
  const items = getHistory()
  assert.equal(items[0].hash, items[1].hash)
  assert.deepEqual(items.map(i => i.fileName), ['three', 'two'])
  removeFromHistory(items[0])
  assert.equal(getHistory()[0].fileName, 'two')
})
