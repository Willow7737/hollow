// Hollow Knight save file encryption/decryption utilities
// Ported from @KayDeeTee's Hollow Knight Save Manager

import aes from 'aes-js'
import * as base64 from './base64.js'

const CSHARP_HEADER = [0, 1, 0, 0, 0, 255, 255, 255, 255, 1, 0, 0, 0, 0, 0, 0, 0, 6, 1, 0, 0, 0]
const AES_KEY = stringToBytes('UKu52ePUBwetZ9wNX88o54dnfKRu0T1l')
const ecb = new aes.ModeOfOperation.ecb(AES_KEY)

export function stringToBytes(string) {
  return new TextEncoder().encode(string)
}

export function bytesToString(bytes) {
  return new TextDecoder().decode(bytes)
}

// AES-ECB decrypt with PKCS7 padding removal
export function aesDecrypt(bytes) {
  let data = ecb.decrypt(bytes)
  data = data.subarray(0, -data[data.length - 1])
  return data
}

// PKCS7 pad then AES-ECB encrypt
export function aesEncrypt(bytes) {
  const padValue = 16 - bytes.length % 16
  const padded = new Uint8Array(bytes.length + padValue)
  padded.fill(padValue)
  padded.set(bytes)
  return ecb.encrypt(padded)
}

// LengthPrefixedString — https://msdn.microsoft.com/en-us/library/cc236844.aspx
function generateLengthPrefixedString(length) {
  let len = Math.min(0x7FFFFFFF, length)
  const bytes = []
  for (let i = 0; i < 4; i++) {
    if (len >> 7 !== 0) {
      bytes.push(len & 0x7F | 0x80)
      len >>= 7
    } else {
      bytes.push(len & 0x7F)
      len >>= 7
      break
    }
  }
  if (len !== 0) {
    bytes.push(len)
  }
  return bytes
}

export function addHeader(bytes) {
  const lengthData = generateLengthPrefixedString(bytes.length)
  const newBytes = new Uint8Array(bytes.length + CSHARP_HEADER.length + lengthData.length + 1)
  newBytes.set(CSHARP_HEADER)
  newBytes.subarray(CSHARP_HEADER.length).set(lengthData)
  newBytes.subarray(CSHARP_HEADER.length + lengthData.length).set(bytes)
  newBytes.subarray(CSHARP_HEADER.length + lengthData.length + bytes.length).set([11])
  return newBytes
}

export function removeHeader(bytes) {
  bytes = bytes.subarray(CSHARP_HEADER.length, bytes.length - 1)
  let lengthCount = 0
  for (let i = 0; i < 5; i++) {
    lengthCount++
    if ((bytes[i] & 0x80) === 0) {
      break
    }
  }
  bytes = bytes.subarray(lengthCount)
  return bytes
}

export function decode(bytes) {
  bytes = bytes.slice()
  bytes = removeHeader(bytes)
  bytes = base64.decode(bytes)
  bytes = aesDecrypt(bytes)
  return bytesToString(bytes)
}

export function encode(jsonString) {
  let bytes = stringToBytes(jsonString)
  bytes = aesEncrypt(bytes)
  bytes = base64.encode(bytes)
  return addHeader(bytes)
}

export function hash(string) {
  return string.split('').reduce((a, b) => {
    return ((a << 5) - a) + b.charCodeAt(0)
  }, 0)
}

function round(value, precision) {
  const multi = Math.pow(10, precision)
  return Math.round(value * multi) / multi
}

export function humanTime(date) {
  const minutes = (new Date() - date) / 1000 / 60
  const hours = minutes / 60
  const days = hours / 24
  const weeks = days / 7
  const months = weeks / 4
  const years = months / 12

  if (minutes < 1) return 'just now'
  if (minutes < 120) return `about ${round(minutes, 0)} minutes ago`
  if (hours < 48) return `about ${round(hours, 0)} hours ago`
  if (days < 14) return `about ${round(days, 0)} days ago`
  if (weeks < 8) return `about ${round(weeks, 0)} weeks ago`
  if (months < 24) return `about ${round(months, 1)} months ago`
  return `about ${round(years, 1)} years ago`
}

export function downloadData(data, fileName) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }))
  a.href = url
  a.setAttribute('download', fileName)
  a.setAttribute('style', 'position: fixed; opacity: 0; left: 0; top: 0;')
  document.body.append(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

// Validate that a string is parseable JSON — returns { valid, error, errorLine }
export function validateJson(str) {
  try {
    const data = JSON.parse(str)
    return { valid: true, data, error: null, errorLine: null }
  } catch (e) {
    const match = e.message.match(/position (\d+)/)
    let errorLine = null
    if (match) {
      const pos = parseInt(match[1], 10)
      errorLine = str.substring(0, pos).split('\n').length
    }
    return { valid: false, error: e.message, errorLine }
  }
}

// Keep segments separate for exact navigation, including keys containing dots.
export function formatPath(parts) {
  return parts.map((part, i) => {
    if (typeof part === 'number') return `[${part}]`
    if (!/^[a-zA-Z_$][\w$]*$/.test(part)) return `[${JSON.stringify(part)}]`
    return i ? '.' + part : part
  }).join('') || 'root'
}

export function computeDiff(original, current) {
  const changes = []
  function walk(before, after, parts) {
    if (before === after) return
    if (before === null || after === null || typeof before !== 'object' ||
        typeof after !== 'object' || Array.isArray(before) !== Array.isArray(after)) {
      changes.push({ path: formatPath(parts), parts, oldVal: before, newVal: after })
      return
    }
    if (Array.isArray(before)) {
      for (let i = 0; i < Math.max(before.length, after.length); i++) {
        walk(before[i], after[i], [...parts, i])
      }
    } else {
      const keys = new Set([...Object.keys(before), ...Object.keys(after)])
      for (const key of keys) {
        walk(Object.hasOwn(before, key) ? before[key] : undefined,
          Object.hasOwn(after, key) ? after[key] : undefined, [...parts, key])
      }
    }
  }
  walk(original, current, [])
  return changes
}

// Get a value at a dot-path from a parsed JSON object
export function getValueAtPath(obj, path) {
  const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.')
  let current = obj
  for (const part of parts) {
    if (current === null || current === undefined) return undefined
    current = current[part]
  }
  return current
}

// Set a value at a dot-path in a parsed JSON object (returns new object)
export function setValueAtPath(obj, path, value) {
  const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.')
  const result = Array.isArray(obj) ? [...obj] : { ...obj }

  if (parts.length === 1) {
    result[parts[0]] = value
    return result
  }

  result[parts[0]] = setValueAtPath(obj[parts[0]], parts.slice(1).join('.'), value)
  return result
}
