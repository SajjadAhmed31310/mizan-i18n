import {parse, TYPE} from '@formatjs/icu-messageformat-parser'
import {pointer, object} from '../catalog.js'
import {rules, pluralObject, suffixGroups} from '../plural.js'

const numbers = new Intl.NumberFormat('ar', {useGrouping:false, numberingSystem:'arab'})

// Preview a single plural branch, not the entire message. Leave runtime arguments
// (including nested selects, markup and name variables) visible for the reviewer.
function icuFamily(text, path, arb) {
  let nodes
  try {
    nodes = parse(text, {captureLocation:true, ignoreTag:arb})
  } catch {
    return
  }
  const node = nodes.find(n => n.type === TYPE.plural && n.pluralType === 'cardinal')
  if (!node) return
  return {
    path, offset: node.offset,
    select(n) {
      const category = rules.cardinal.select(n - node.offset)
      const key = Object.hasOwn(node.options,'=' + n) ? '=' + n : category
      const fallback = !Object.hasOwn(node.options, key)
      const option = fallback ? node.options.other : node.options[key]
      const value = option.value.map(item => {
        if (arb && item.type === TYPE.argument && item.value === node.value) return numbers.format(n)
        if (item.type === TYPE.pound) return numbers.format(n - node.offset)
        if (item.type === TYPE.literal) return item.value
        return text.slice(item.location.start.offset, item.location.end.offset)
      }).join('')
      return {category, key, fallback, value}
    }
  }
}

function family(obj, stem, path) {
  return {
    path, offset:0,
    select(n) {
      const category = rules.cardinal.select(n)
      const missing = typeof obj[stem + category] !== 'string'
      const value = obj[stem + category] ?? obj[stem + 'other']
      return {category, key:category, missing, value: typeof value === 'string'
        ? value.replace(/\{\{\s*count\s*\}\}|\{count\}|%d/g,numbers.format(n)) : ''}
    }
  }
}

export function previews(target, format) {
  const result = []
  function visit(value, path) {
    if (typeof value === 'string' && (format === 'icu' || format === 'arb') && /,\s*plural\s*,/.test(value)) {
      const group = icuFamily(value,path,format === 'arb')
      if (group) result.push(group)
    }
    if (object(value) || Array.isArray(value)) {
      if (format !== 'arb' && pluralObject(value)) result.push(family(value,'',path))
      if (format === 'i18next') {
        for (const [stem, categories] of suffixGroups(value)) {
          if (categories.includes('two')) result.push(family(value,stem,pointer(path,stem.slice(0,-1))))
        }
      }
      for (const [key,entry] of Object.entries(value)) {
        if (!path && format === 'arb' && key.startsWith('@')) continue
        visit(entry,pointer(path,key))
      }
    }
  }
  visit(target,'')
  return result
}
