import { createHash } from 'node:crypto'

// Keep paths, branch names and expected/actual variables in the identity.
// Deliberately exclude absolute locations: a blank line is not a regression.
function fingerprint(issue) {
  const { location, sourceLocation, firstLine, position, ...rest } = issue
  const data = { ...rest, file: location?.side }
  return createHash('sha256').update(JSON.stringify(data)).digest('hex')
}

export function baseline(issues, format) {
  return { version: 1, format, findings: issues.map(fingerprint).sort() }
}

export function regressions(issues, previous, format) {
  if (previous?.version !== 1 || previous.format !== format ||
      !Array.isArray(previous.findings) ||
      !previous.findings.every(s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s))) {
    throw new TypeError('Invalid baseline or a different catalog format')
  }
  const remaining = new Map()
  for (const id of previous.findings) remaining.set(id, (remaining.get(id) ?? 0) + 1)
  return issues.filter(issue => {
    const id = fingerprint(issue)
    if (!remaining.get(id)) return true
    remaining.set(id, remaining.get(id) - 1)
    return false
  })
}
