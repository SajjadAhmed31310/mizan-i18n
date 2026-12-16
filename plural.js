export const forms = ['zero', 'one', 'two', 'few', 'many', 'other']
export const counts = { zero: 0, one: 1, two: 2, few: 3, many: 11, other: 100 }
export const rules = {
  cardinal: new Intl.PluralRules('ar'),
  ordinal: new Intl.PluralRules('ar', { type: 'ordinal' })
}

export const pluralObject = obj => Object.hasOwn(obj, 'one') &&
  Object.hasOwn(obj, 'other') &&
  Object.keys(obj).every(key => forms.includes(key) && typeof obj[key] === 'string')

/** Never expand a lone key ending in "_one", e.g. "arrowhead_one". */
export function suffixGroups(obj) {
  const groups = new Map()
  for (const key of Object.keys(obj)) {
    if (!key.endsWith('_one') || typeof obj[key] !== 'string') continue
    const stem = key.slice(0, -3)
    if (!Object.hasOwn(obj, stem + 'other') || typeof obj[stem + 'other'] !== 'string') continue
    const ordinal = stem.endsWith('_ordinal_')
    groups.set(stem, ordinal ? ['other'] : forms)
  }
  return groups
}

/** For cardinal 0, 1 and 2 an exact case can cover the whole Arabic category. */
export function arabicCases(node, translated) {
  const required = Object.keys(node.options).filter(key => key.startsWith('='))
  for (const category of rules[node.pluralType].resolvedOptions().pluralCategories) {
    const exact = '=' + (node.offset + counts[category])
    if (node.pluralType === 'cardinal' && counts[category] <= 2 &&
        Object.hasOwn(translated.options, exact)) continue
    required.push(category)
  }
  return required
}
