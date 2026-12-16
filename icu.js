import {parse, TYPE} from '@formatjs/icu-messageformat-parser'

const signature = n => [TYPE[n.type], n.value, n.pluralType, n.offset].join(':')
const parameters = nodes => nodes.filter(n => n.type !== TYPE.literal && n.type !== TYPE.pound)

export function compareICU(source, translation, emit) {
  const trees = []
  for (const [side, text] of [['source',source], ['translation',translation]]) {
    try {
      trees.push(parse(text))
    } catch (error) {
      emit('icu-syntax', {side, reason:error.message, position:error.location?.start})
      return
    }
  }
  function compare(a,b,branch) {
    const left = parameters(a), right = parameters(b)
    const expected = left.map(signature).sort(), actual = right.map(signature).sort()
    if (JSON.stringify(expected) !== JSON.stringify(actual)) {
      emit('icu-arguments',{branch,expected,actual})
    }
    for (const node of left) {
      const index = right.findIndex(other => signature(node) === signature(other))
      if (index < 0) continue
      const [target] = right.splice(index,1)
      const next = [...branch,node.value]
      if (node.type === TYPE.tag) compare(node.children,target.children,next)
      if (!node.options) continue
      const keys = Object.keys(node.options)
      const required = node.type === TYPE.select ? keys : [
        ...new Intl.PluralRules('ar',{type:node.pluralType}).resolvedOptions().pluralCategories,
        ...keys.filter(k => k.startsWith('='))
      ]
      for (const key of required) {
        const path = [...next,key]
        if (!Object.hasOwn(target.options,key)) {
          emit('icu-missing-case',{branch:path})
          continue
        }
        const original = Object.hasOwn(node.options,key) ? node.options[key] : node.options.other
        compare(original.value,target.options[key].value,path)
      }
      for (const key of Object.keys(target.options)) {
        if (!required.includes(key)) emit('icu-extra-case',{branch:[...next,key]})
      }
    }
  }
  compare(...trees,[])
}
