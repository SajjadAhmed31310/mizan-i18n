import { parseTree, printParseErrorCode } from 'jsonc-parser'

export const object = value =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

export const pointer = (path, key) =>
  path + '/' + String(key).replaceAll('~', '~0').replaceAll('/', '~1')

/** Find a JSON string character in the original file, even after \uXXXX escapes. */
function rawOffset(text, start, offset) {
  let i = start + 1
  for (let n = 0; n < offset && i < text.length && text[i] !== '"'; n++) {
    i += text[i] === '\\' ? (text[i + 1] === 'u' ? 6 : 2) : 1
  }
  return i
}

export function readCatalog(input, side) {
  if (typeof input !== 'string') throw new TypeError('Expected JSON text')
  // Preserve the BOM's width for selection ranges in an editor.
  const text = input.replace(/^\uFEFF/, ' ')
  const lines = [0]
  for (const match of text.matchAll(/\r\n?|\n/g)) lines.push(match.index + match[0].length)
  function location(offset, length = 1) {
    let low = 0, high = lines.length
    while (low + 1 < high) {
      const mid = Math.floor((low + high) / 2)
      if (lines[mid] > offset) high = mid
      else low = mid
    }
    return { side, line: low + 1, column: offset - lines[low] + 1, offset, length }
  }
  const errors = []
  const root = parseTree(text, errors, { disallowComments: true, allowTrailingComma: false })
  function fail(reason, offset) {
    const at = location(offset)
    const error = new SyntaxError(side + ' ' + at.line + ':' + at.column + ' ' + reason)
    error.location = at
    throw error
  }
  if (errors.length) fail(printParseErrorCode(errors[0].error), errors[0].offset)
  if (root?.type !== 'object') fail('Expected a JSON object', root?.offset ?? 0)
  const nodes = new Map()
  const duplicates = []
  function walk(node, path) {
    nodes.set(path, node)
    if (node.type === 'object') {
      const seen = new Map()
      for (const property of node.children) {
        const [key, value] = property.children
        const child = pointer(path, key.value)
        if (seen.has(key.value)) {
          duplicates.push({
            path: child, code: 'duplicate-key', severity: 'error',
            firstLine: seen.get(key.value), location: location(key.offset, key.length)
          })
        } else seen.set(key.value, location(key.offset).line)
        walk(value, child)
      }
    } else if (node.type === 'array') {
      node.children.forEach((value, i) => walk(value, pointer(path, i)))
    }
  }
  walk(root, '')
  function locate(path, character) {
    const exact = nodes.get(path)
    if (exact?.type === 'string' && Number.isInteger(character)) {
      return location(rawOffset(text, exact.offset, character))
    }
    while (!nodes.has(path)) path = path.slice(0, path.lastIndexOf('/'))
    const node = nodes.get(path)
    return location(node.offset, node === exact && node.type === 'string' ? node.length : 1)
  }
  return { value: JSON.parse(text), duplicates, locate }
}
