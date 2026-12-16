import {compareICU} from './icu.js'
const forms = ['zero','one','two','few','many','other']
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const pathOf = (p,k) => p + '/' + k.replaceAll('~','~0').replaceAll('/','~1')
const tokens = s => (s.match(/\{\{[\w.]+\}\}|\{[\w.]+\}|%(?:\d+\$)?[sdif]/g) ?? []).sort()
const plural = v => Object.hasOwn(v,'one') && Object.hasOwn(v,'other') &&
  Object.keys(v).every(k => forms.includes(k) && typeof v[k] === 'string')

function balanced(text) {
  const stack = []
  for (const c of text) {
    if ('\u2066\u2067\u2068'.includes(c)) stack.push('isolate')
    if ('\u202a\u202b\u202d\u202e'.includes(c)) stack.push('embed')
    if (c === '\u202c' && stack.pop() !== 'embed') return false
    if (c === '\u2069' && stack.pop() !== 'isolate') return false
  }
  return stack.length === 0
}

/** Compare an English catalog with its Arabic translation. Paths use JSON Pointer. */
export function audit(source, target, {icu = false} = {}) {
  if (!object(source) || !object(target)) throw new TypeError('Expected two JSON objects')
  const issues = []
  function report(path, code, details = {}) {
    issues.push({path, code, ...details})
  }
  function visit(a,b,p) {
    if (typeof a === 'string') {
      if (typeof b !== 'string') return report(p,'expected-string')
      if (a.trim() && !b.trim()) report(p,'empty')
      if (icu) compareICU(a,b,(code,info) => report(p,code,info))
      const expected = tokens(a), actual = tokens(b)
      if (!icu && expected.join('|') !== actual.join('|')) report(p,'placeholder',{expected,actual})
      if (!balanced(b)) report(p,'bidi-pair')
      if (/[\u202d\u202e]/.test(b)) report(p,'bidi-override')
      return
    }
    if (!object(a)) throw new TypeError('Unsupported source value at ' + p)
    if (!object(b)) return report(p,'expected-object')
    const isPlural = plural(a)
    const keys = isPlural ? forms : Object.keys(a)
    for (const k of keys) {
      const path = pathOf(p,k)
      if (!Object.hasOwn(b,k)) report(path,isPlural ? 'missing-plural' : 'missing')
      else visit(Object.hasOwn(a,k) ? a[k] : a.other,b[k],path)
    }
    for (const k of Object.keys(b)) {
      if (isPlural ? !forms.includes(k) : !Object.hasOwn(a,k)) report(pathOf(p,k),'extra')
    }
  }
  visit(source,target,'')
  return issues
}
