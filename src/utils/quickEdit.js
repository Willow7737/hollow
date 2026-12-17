import { setValueAtPath } from './crypto.js'
import { FIELD_CATEGORIES } from './hollowKnightFields.js'

export function availableCategories(data, query = '') {
  if (!data || typeof data !== 'object') return []
  const nested = Object.hasOwn(data, 'playerData')
  const player = nested ? data.playerData : data
  if (!player || typeof player !== 'object') return []
  const search = query.trim().toLowerCase()
  return FIELD_CATEGORIES.map(category => {
    const fields = []
    for (const field of category.fields) {
      // maxHealth can include temporary bonuses or a stale edit from an older export.
      const key = field.path === 'maxHealth' && Number.isInteger(player.maxHealthBase)
        ? 'maxHealthBase' : field.path
      if (!Object.hasOwn(player, key)) continue
      const value = player[key]
      const type = Array.isArray(value) ? 'array' : typeof value
      // Some save variants store ability flags as 0/1, others as booleans.
      const booleanFlag = type === 'boolean' && field.type === 'number' && field.path !== 'maxHealth'
      if (type !== field.type && !booleanFlag) continue
      const path = nested ? `playerData.${key}` : key
      if (!`${field.label} ${path} ${field.description}`.toLowerCase().includes(search)) continue
      fields.push({ ...field, type, path })
    }
    return { ...category, fields }
  }).filter(category => category.fields.length > 0)
}

export function applyQuickEdit(data, path, value) {
  const nested = Object.hasOwn(data, 'playerData')
  const prefix = nested ? 'playerData.' : ''
  if (path !== prefix + 'maxHealthBase' && path !== prefix + 'maxHealth') {
    return setValueAtPath(data, path, value)
  }

  const player = nested ? data.playerData : data
  const updated = { ...player }
  if (Number.isInteger(player.maxHealthBase)) updated.maxHealthBase = value

  // Fragile/Unbreakable Heart adds two regular masks, never two base masks.
  const heartEquipped = player.equippedCharm_23 ?? (Array.isArray(player.equippedCharms) && player.equippedCharms.includes(23))
  const bonus = heartEquipped && !player.brokenCharm_23 ? 2 : 0
  const fullHealth = value + (Number.isInteger(player.maxHealthBase) ? bonus : 0)
  for (const key of ['maxHealth', 'health', 'prevHealth']) {
    if (Number.isInteger(player[key])) updated[key] = fullHealth
  }
  return nested ? { ...data, playerData: updated } : updated
}
