// Preserve the order of anonymous printf conversions. Only named and numbered
// parameters can move independently when a sentence is translated.
const token = /%%|%(?:\d+\$)?[-+0#]*\d*(?:\.\d+)?[sdifouxXeEgGc]|\{\{[-\s]*[\p{L}\p{N}_.$-]+(?:\s*,[^{}]+)?\s*\}\}|\$?\{[\p{L}\p{N}_.$-]+\}/gu

export function tokens(text) {
  const fixed = [], movable = []
  for (const match of text.matchAll(token)) {
    let value = match[0]
    if (value === '%%') continue
    if (value.startsWith('%') && !/^%\d+\$/.test(value)) fixed.push(value)
    else {
      if (value.startsWith('{{')) value = value.replace(/\s+/g, '')
      movable.push(value)
    }
  }
  return [...movable.sort(), ...fixed]
}

export function compareTokens(source, target, implicitCount) {
  const expected = tokens(source), actual = tokens(target)
  // A natural dual, e.g. "رسالتان", already encodes two.
  const isCount = value => /^\{\{-?count(?:,[^{}]+)?\}\}$/.test(value)
  if (implicitCount && !actual.some(isCount)) {
    const index = expected.findIndex(isCount)
    if (index !== -1) expected.splice(index, 1)
  }
  if (expected.length !== actual.length || expected.some((v, i) => v !== actual[i])) {
    return { expected, actual }
  }
}
