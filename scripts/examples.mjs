import assert from 'node:assert/strict'
import { examples } from '../web/examples.js'
import { inspect } from '../audit.js'
for (const [format, { en, ar, fixed }] of Object.entries(examples)) {
  const compare = text => inspect(JSON.stringify(en), JSON.stringify(text), {format})
  const issues = compare(ar)
  assert.ok(issues.length > 0)
  assert.deepEqual(compare(fixed), [])
  console.log(format, issues.length, 'findings → clean')
}
