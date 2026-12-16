import { compareICU } from './icu.js'
import { object, pointer, readCatalog } from './catalog.js'
import { forms, pluralObject, suffixGroups } from './plural.js'
import { compareTokens } from './tokens.js'

export const formats = ['plain', 'icu', 'i18next', 'arb']
const warnings = new Set(['extra', 'icu-extra-case', 'icu-plural-fallback', 'bidi-override', 'arb-locale', 'arb-orphan'])

// Strict editorial pairing: embeddings should be closed explicitly inside isolates.
function unpaired(text) {
  const stack = []
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if ('\u2066\u2067\u2068'.includes(c)) stack.push({ close: '\u2069', i })
    if ('\u202a\u202b\u202d\u202e'.includes(c)) stack.push({ close: '\u202c', i })
    if ((c === '\u202c' || c === '\u2069') && stack.pop()?.close !== c) return i
  }
  return stack[0]?.i
}

function run(source, target, options, catalogs) {
  const format = options.format ?? (options.icu ? 'icu' : 'plain')
  if (!formats.includes(format)) throw new TypeError('Unknown format: ' + format)
  if (!object(source) || !object(target)) throw new TypeError('Expected two JSON objects')
  const issues = catalogs ? [...catalogs.source.duplicates, ...catalogs.translation.duplicates] : []

  function report(path, code, details = {}, character) {
    const issue = { path, code, severity: warnings.has(code) ? 'warning' : 'error', ...details }
    if (catalogs) {
      const side = details.side ?? 'translation'
      issue.location = catalogs[side].locate(path, character)
      if (code === 'missing') issue.sourceLocation = catalogs.source.locate(path)
    }
    issues.push(issue)
  }

  function visit(a, b, path, implicitCount = false) {
    if (typeof a === 'string') {
      if (typeof b !== 'string') return report(path, 'expected-string')
      if (a.trim() && !b.trim()) report(path, 'empty')
      if (format === 'icu' || format === 'arb') {
        compareICU(a, b, (code, info, offset) => report(path, code, info, offset), format)
      } else {
        const diff = compareTokens(a, b, implicitCount)
        if (diff) report(path, 'placeholder', diff)
      }
      const index = unpaired(b)
      if (index !== undefined) report(path, 'bidi-pair', {}, index)
      const override = b.search(/[\u202d\u202e]/)
      if (override >= 0) report(path, 'bidi-override', {}, override)
      return
    }
    if (Array.isArray(a)) {
      if (!Array.isArray(b)) return report(path, 'expected-array')
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        const item = pointer(path, i)
        if (i >= a.length) report(item, 'extra')
        else if (i >= b.length) report(item, 'missing')
        else visit(a[i], b[i], item)
      }
      return
    }
    if (!object(a)) throw new TypeError('Unsupported source value at ' + path)
    if (!object(b)) return report(path, 'expected-object')

    const used = new Set(), consumed = new Set()
    function family(stem, required) {
      for (const category of forms) consumed.add(stem + category)
      for (const category of required) {
        const key = stem + category
        const child = pointer(path, key)
        used.add(key)
        if (!Object.hasOwn(b, key)) {
          report(child, 'missing-plural', { category })
          continue
        }
        const value = Object.hasOwn(a, key) ? a[key] : a[stem + 'other']
        visit(value, b[key], child, format === 'i18next' && ['zero','one','two'].includes(category))
      }
    }
    if (format !== 'arb' && pluralObject(a)) family('', forms)
    if (format === 'i18next') {
      for (const [stem, required] of suffixGroups(a)) family(stem, required)
    }
    for (const key of Object.keys(a)) {
      if (consumed.has(key)) continue
      used.add(key)
      const child = pointer(path, key)
      if (!Object.hasOwn(b, key)) report(child, 'missing')
      else visit(a[key], b[key], child)
    }
    for (const key of Object.keys(b)) {
      if (!used.has(key)) report(pointer(path, key), 'extra')
    }
  }
  if (format === 'arb') {
    for (const [side, catalog, language] of [['source', source, 'en'], ['translation', target, 'ar']]) {
      if (Object.hasOwn(catalog, '@@locale') &&
          String(catalog['@@locale']).split(/[-_]/)[0].toLowerCase() !== language) {
        report('/@@locale', 'arb-locale', {side, expected: [language], actual: [String(catalog['@@locale'])]})
      }
      for (const key of Object.keys(catalog)) {
        if (key.startsWith('@') && !key.startsWith('@@') && !Object.hasOwn(catalog, key.slice(1))) {
          report(pointer('',key), 'arb-orphan', {side})
        }
      }
    }
    for (const key of Object.keys(source)) {
      if (!key.startsWith('@') || key.startsWith('@@') || !Object.hasOwn(target,key)) continue
      const left = source[key]?.placeholders, right = target[key]?.placeholders
      if (!object(left) || !object(right)) continue
      for (const name of Object.keys(left)) {
        if (!Object.hasOwn(right,name)) continue
        const a = left[name]?.type, b = right[name]?.type
        if (a && b && a !== b) {
          const at = pointer(pointer('',key) + '/placeholders',name) + '/type'
          report(at,'arb-type',{ expected:[String(a)],actual:[String(b)] })
        }
      }
    }
    const messages = data => Object.fromEntries(Object.entries(data).filter(([key]) => !key.startsWith('@')))
    visit(messages(source),messages(target),'')
  } else visit(source, target, '')
  return issues
}

/** Compare parsed catalogs. For duplicate keys and file positions use inspect(). */
export function audit(source, target, options = {}) {
  return run(source, target, options)
}

/** Compare strict JSON texts. Line and column are one-based, offsets are UTF-16. */
export function inspect(source, translation, options = {}) {
  const catalogs = {
    source: readCatalog(source, 'source'),
    translation: readCatalog(translation, 'translation')
  }
  return run(catalogs.source.value, catalogs.translation.value, options, catalogs)
}
