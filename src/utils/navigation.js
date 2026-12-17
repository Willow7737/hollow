import { jsonLanguage } from '@codemirror/lang-json'

// Resolve on demand, even when CodeMirror hasn't parsed offscreen text yet.
// For a removed field, stop at its nearest surviving parent.
export function pathOffset(text, parts) {
  let node = jsonLanguage.parser.parse(text).topNode.firstChild
  let offset = node?.from ?? 0
  for (const part of parts) {
    if (node?.name === 'Object') {
      const property = node.getChildren('Property').findLast(prop => {
        const name = prop.firstChild
        return JSON.parse(text.slice(name.from, name.to)) === part
      })
      if (!property) break
      offset = property.from
      node = property.lastChild
    } else if (node?.name === 'Array') {
      let item = node.firstChild.nextSibling
      for (let i = 0; i < part && item; i++) item = item.nextSibling?.nextSibling
      if (!item || item.name === ']') break
      offset = item.from
      node = item
    } else break
  }
  return offset
}
