import { parse, TYPE } from '@formatjs/icu-messageformat-parser'
import { arabicCases, rules } from './plural.js'

const signature = n => [TYPE[n.type], n.value, n.pluralType, n.offset].join(':')
const parameters = nodes => nodes.filter(n => n.type !== TYPE.literal && n.type !== TYPE.pound)
const start = node => node.location.start.offset

export function compareICU(source, translation, emit, format = 'icu') {
  const trees = []
  for (const [side, text] of [['source', source], ['translation', translation]]) {
    try {
      trees.push(parse(text, { captureLocation: true, ignoreTag: format === 'arb' }))
    } catch (error) {
      const position = error.location?.start
      emit('icu-syntax', { side, reason: error.message, position }, position?.offset)
    }
  }
  if (trees.length !== 2) return

  function compare(a, b, branch, anchor, impliedCount) {
    const left = parameters(a), right = parameters(b)
    if (impliedCount) {
      const isCount = n => n.type === TYPE.argument && n.value === impliedCount
      const index = left.findIndex(isCount)
      if (index >= 0 && !right.some(isCount)) left.splice(index, 1)
    }
    const expected = left.map(signature).sort(), actual = right.map(signature).sort()
    if (expected.length !== actual.length || expected.some((s,i) => s !== actual[i])) {
      const mismatch = right.find(n => !expected.includes(signature(n)))
      emit('icu-arguments', { branch, expected, actual }, mismatch ? start(mismatch) : anchor)
    }
    const byName = new Map()
    for (const node of right.slice().reverse()) {
      const key = signature(node)
      if (!byName.has(key)) byName.set(key, [])
      byName.get(key).push(node)
    }
    for (const node of left) {
      const target = byName.get(signature(node))?.pop()
      if (!target) continue
      const next = [...branch, node.value]
      if (node.type === TYPE.tag) compare(node.children, target.children, next, start(target))
      if (!node.options) continue
      const plural = node.type === TYPE.plural
      const required = plural ? arabicCases(node, target) : Object.keys(node.options)
      const permitted = new Set(required)
      if (plural) {
        for (const category of rules[node.pluralType].resolvedOptions().pluralCategories) {
          permitted.add(category)
        }
      }
      // In Flutter ARB the selector variable itself is often interpolated.
      // Zero, singular and dual wording can encode that count without a digit.
      const implied = key => format === 'arb' && plural && node.pluralType === 'cardinal' &&
        node.offset === 0 && ['zero','one','two','=0','=1','=2'].includes(key) ? node.value : undefined
      for (const key of required) {
        const path = [...next, key]
        if (!Object.hasOwn(target.options, key)) {
          // ICU can use "other" for an omitted grammatical category, but dropping
          // a named select branch or an explicit =n changes the source contract.
          const fallback = plural && !key.startsWith('=')
          emit(fallback ? 'icu-plural-fallback' : 'icu-missing-case',
            { branch: path }, start(target))
          continue
        }
        const original = Object.hasOwn(node.options, key) ? node.options[key] : node.options.other
        const translated = target.options[key]
        compare(original.value, translated.value, path, start(translated), implied(key))
      }
      for (const [key, option] of Object.entries(target.options)) {
        if (permitted.has(key)) continue
        const path = [...next, key]
        if (plural && /^=\d+$/.test(key)) {
          const sourceCategory = new Intl.PluralRules('en', { type: node.pluralType })
            .select(Number(key.slice(1)) - node.offset)
          const base = node.options[sourceCategory] ?? node.options.other
          compare(base.value, option.value, path, start(option), implied(key))
        } else emit('icu-extra-case', { branch: path }, start(option))
      }
    }
  }
  compare(...trees, [], 0)
}
