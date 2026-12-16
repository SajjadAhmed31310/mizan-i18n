import { test } from 'node:test'
import assert from 'node:assert/strict'
import { examples } from '../web/examples.js'
import { previews } from '../web/preview.js'
import { annotation } from '../annotation.js'
import { inspect } from '../audit.js'
import { guidance } from '../rules.js'

test('all six Arabic categories preview independently', () => {
  const [preview] = previews(examples.icu.fixed,'icu')
  const cases = [0,1,2,3,11,100].map(n => preview.select(n))
  assert.deepEqual(cases.map(c=>c.key),['zero','one','two','few','many','other'])
  assert.ok(cases.every(c=>c.value.includes('{name}') && !c.fallback))
  assert.match(cases[3].value,/٣ رسائل/)
})
test('missing ICU branch uses other but a suffix gap is marked missing', () => {
  assert.equal(previews(examples.icu.ar,'icu')[0].select(11).fallback,true)
  assert.equal(previews(examples.i18next.ar,'i18next')[0].select(11).missing,true)
})
test('respect ICU offsets, exact selectors and escaped pounds', () => {
  const [group] = previews({s:"{n,plural,offset:1 =1{لا أحد} other{'#' #}}"},'icu')
  assert.equal(group.offset,1)
  assert.equal(group.select(1).value,'لا أحد')
  assert.equal(group.select(4).value,'# ٣')
})
test('nested JSON and a malformed message do not block other previews', () => {
  const groups = previews({a:[{b:examples.icu.ar.inbox}], bad:'{n, plural, '},'icu')
  assert.deepEqual(groups.map(g=>g.path),['/a/0/b'])
})
test('localized guidance for every demo issue', () => {
  for (const [format, data] of Object.entries(examples)) {
    const issues = inspect(JSON.stringify(data.en),JSON.stringify(data.ar),{format})
    for (const {code} of issues) {
      assert.match(guidance(code,'ar')[1],/[\u0600-\u06ff]/)
      assert.ok(guidance(code,'en')[1])
    }
  }
})
test('missing key has both source and translation anchors', () => {
  const [issue] = inspect('{\n  "a": "a"\n}','{}')
  assert.equal(issue.sourceLocation.line,2)
  assert.equal(issue.location.line,1)
})
test('one annotation per finding even with line breaks in key names', () => {
  const [issue] = inspect('{"a\\nb%":"x"}','{}')
  const line = annotation(issue,['a','a:b,c.json'])
  assert.match(line,/^::error file=a%3Ab%2Cc.json,line=1,col=1/)
  assert.match(line,/a%0Ab%25/)
  assert.equal(line.split('\n').length,1)
})
