import test from 'node:test'
import assert from 'node:assert/strict'
import { decode, encode } from '../src/utils/crypto.js'
import { applyQuickEdit, availableCategories } from '../src/utils/quickEdit.js'

function editMasks(data, count) {
  const fields = availableCategories(data, 'Max Health').flatMap(c => c.fields)
  assert.equal(fields.length, 1)
  return applyQuickEdit(data, fields[0].path, count)
}

test('repair an earlier maxHealth-only edit, including after PC and Switch export', () => {
  const playerData = {
    health: 3, maxHealth: 9, maxHealthBase: 5, prevHealth: 4,
    geo: 740, healthBlue: 2, joniHealthBlue: 0, heartPieces: 1, maxHealthCap: 9,
  }
  const save = { playerData, maxHealth: 15, sceneData: { health: 10 } }
  assert.equal(availableCategories(save)[0].fields[0].path, 'playerData.maxHealthBase')
  const updated = editMasks(save, 9)
  const expected = { ...save, playerData: { ...playerData, health: 9, maxHealth: 9, maxHealthBase: 9, prevHealth: 9 } }
  const plain = JSON.stringify(updated)
  assert.deepEqual(JSON.parse(plain), expected)
  assert.deepEqual(JSON.parse(decode(encode(plain))), expected)
  assert.equal(save.playerData.maxHealthBase, 5)
  assert.equal(save.playerData.health, 3)
})

test('lowering masks respects a flat save and leaves missing fields absent', () => {
  const flat = { maxHealthBase: 9, maxHealth: 9, health: 8, geo: 1 }
  assert.deepEqual(editMasks(flat, 6), { maxHealthBase: 6, maxHealth: 6, health: 6, geo: 1 })
  assert.deepEqual(editMasks({ maxHealth: 5 }, 7), { maxHealth: 7 })
  assert.deepEqual(editMasks({ playerData: { maxHealthBase: 5 } }, 7), { playerData: { maxHealthBase: 7 } })
})

test('Heart adds two regular masks without increasing base masks or stacking on repeated edits', () => {
  const player = { maxHealthBase: 5, maxHealth: 7, health: 7, prevHealth: 7, equippedCharm_23: true }
  const updated = editMasks(editMasks(player, 7), 8)
  assert.deepEqual(updated, { ...player, maxHealthBase: 8, maxHealth: 10, health: 10, prevHealth: 10 })
  assert.equal(editMasks({ maxHealthBase: 5, maxHealth: 7, equippedCharms: [23] }, 8).maxHealth, 10)
  assert.equal(editMasks({ ...player, brokenCharm_23: true }, 8).maxHealth, 8)
  assert.equal(editMasks({ ...player, equippedCharm_23: false }, 8).maxHealth, 8)
})

test('Geo edits never refill health or modify base masks', () => {
  const playerData = { maxHealthBase: 5, health: 1, maxHealth: 5, geo: 4 }
  assert.deepEqual(applyQuickEdit({ playerData }, 'playerData.geo', 120),
    { playerData: { ...playerData, geo: 120 } })
})
