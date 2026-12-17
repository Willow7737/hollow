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
      if (!Object.hasOwn(player, field.path)) continue
      const value = player[field.path]
      const type = Array.isArray(value) ? 'array' : typeof value
      // Some save variants store ability flags as 0/1, others as booleans.
      const booleanFlag = type === 'boolean' && field.type === 'number'
      if (type !== field.type && !booleanFlag) continue
      const path = nested ? `playerData.${field.path}` : field.path
      if (!`${field.label} ${path} ${field.description}`.toLowerCase().includes(search)) continue
      fields.push({ ...field, type, path })
    }
    return { ...category, fields }
  }).filter(category => category.fields.length > 0)
}
