import test from 'node:test'
import assert from 'node:assert/strict'
import { computeDiff, decode, encode, getValueAtPath, setValueAtPath, validateJson } from '../src/utils/crypto.js'
import { pathOffset } from '../src/utils/navigation.js'
import { availableCategories } from '../src/utils/quickEdit.js'

const save = {
  geo: 9,
  playerData: { geo: 123, hasDash: true, equippedCharms: [1, 7] },
  sceneData: { rooms: [{ geo: 0 }, { geo: 2 }] },
}

test('PC saves round-trip Unicode, block boundaries and multi-byte lengths', () => {
  for (const length of [0, 1, 15, 16, 17, 96, 16384, 150000]) {
    const json = JSON.stringify({ ...save, note: '🌿' + 'a'.repeat(length) })
    assert.equal(decode(encode(json)), json)
  }
})

test('Quick Edit targets existing playerData fields and preserves unrelated data', () => {
  const fields = availableCategories(save).flatMap(category => category.fields)
  assert.deepEqual(fields.map(f => f.path), ['playerData.geo', 'playerData.equippedCharms', 'playerData.hasDash'])
  assert.equal(fields[2].type, 'boolean')
  const result = setValueAtPath(save, fields[0].path, 42)
  assert.equal(getValueAtPath(result, 'playerData.geo'), 42)
  assert.equal(result.geo, 9)
  assert.equal(save.playerData.geo, 123)
  assert.deepEqual(computeDiff(save, result).map(change => change.path), ['playerData.geo'])
})

test('flat numeric flags still work and searching finds fields in other tabs', () => {
  const result = availableCategories({ hasDash: 0, geo: 1 }, 'cloak')
  assert.equal(result.length, 1)
  assert.equal(result[0].id, 'abilities')
  assert.equal(result[0].fields[0].type, 'number')
  assert.equal(result[0].fields[0].path, 'hasDash')
  assert.deepEqual(availableCategories({ playerData: null, geo: 9 }), [])
  assert.deepEqual(availableCategories({ playerData: { geo: '9' } }), [])
})

test('tree and change navigation resolve repeated keys and arrays in both layouts', () => {
  const changed = structuredClone(save)
  changed.sceneData.rooms[1].geo = 3
  const [diff] = computeDiff(save, changed)
  assert.equal(diff.path, 'sceneData.rooms[1].geo')
  for (const indent of [0, 2]) {
    const text = JSON.stringify(changed, null, indent)
    assert.equal(pathOffset(text, diff.parts), text.lastIndexOf('"geo"'))
    assert.equal(pathOffset(text, ['playerData', 'equippedCharms', 1]), text.indexOf('7'))
    assert.equal(pathOffset(text, []), 0)
  }
})

test('deleted keys and array elements navigate to their surviving parent', () => {
  const text = '{"playerData":{"equippedCharms":[1]}}'
  const changes = computeDiff(save, JSON.parse(text))
  const offset = name => pathOffset(text, changes.find(c => c.path === name).parts)
  assert.equal(offset('playerData.geo'), text.indexOf('"playerData"'))
  assert.equal(offset('playerData.equippedCharms[1]'), text.indexOf('"equippedCharms"'))
  assert.equal(offset('sceneData'), 0)
})

test('escaped names, punctuation and inherited property names remain distinct', () => {
  const text = String.raw`{"a.b":[{"a\u0022b":5}],"constructor":2,"__proto__":3}`
  const data = JSON.parse(text)
  assert.equal(pathOffset(text, ['a.b', 0, 'a"b']), text.indexOf('"a\\u0022b"'))
  assert.deepEqual(computeDiff({}, data).map(c => c.path), ['["a.b"]', 'constructor', '__proto__'])
})

test('invalid edits fail validation and changing an object into an array is visible', () => {
  assert.equal(validateJson('{').valid, false)
  assert.equal(validateJson('').valid, false)
  assert.deepEqual(computeDiff({}, []), [{ path: 'root', parts: [], oldVal: {}, newVal: [] }])
})
