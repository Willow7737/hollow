import { hash } from './crypto.js'

const HISTORY_KEY = 'bloodorca@hollow'

export function getHistory() {
  try {
    const items = JSON.parse(localStorage.getItem(HISTORY_KEY))?.history
    if (!Array.isArray(items)) return []
    return items.filter(item =>
      typeof item?.fileName === 'string' && typeof item.jsonString === 'string' &&
      Number.isFinite(item.hash) && Number.isFinite(Date.parse(item.date))
    ).map(item => ({ ...item, date: new Date(item.date) }))
  } catch {
    // Storage can be disabled or contain data left by an older version.
    return []
  }
}

function saveHistory(history) {
  while (true) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify({ history }))
      return true
    } catch (error) {
      // Keep the previous history intact if even the newest entry won't fit.
      if (error.name !== 'QuotaExceededError' || history.length <= 1) return false
      history.pop()
    }
  }
}

export function addToHistory(jsonString, fileName) {
  const item = { date: new Date(), fileName, jsonString, hash: hash(jsonString) }
  const previous = getHistory().filter(entry => entry.jsonString !== jsonString)
  return saveHistory([item, ...previous])
}

export function removeFromHistory(item) {
  return saveHistory(getHistory().filter(entry => entry.jsonString !== item.jsonString))
}
