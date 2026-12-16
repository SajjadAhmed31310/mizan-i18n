import test from 'node:test'
import assert from 'node:assert/strict'
import { audit, inspect } from '../audit.js'
import { baseline, regressions } from '../baseline.js'
import { tokens } from '../tokens.js'

const i18next = { format: 'i18next' }
const icu = { format: 'icu' }

test('find both duplicate keys and retain the final value', () => {
  const issues = inspect('{"a":"A","a":"{n}"}', '{\n"a":"ب",\n"\\u0061":"ج"}')
  assert.deepEqual(issues.map(i => i.code), ['duplicate-key','duplicate-key','placeholder'])
  assert.equal(issues[0].location.side, 'source')
  assert.equal(issues[1].firstLine, 2)
  assert.equal(issues[1].location.line, 3)
  assert.equal(issues[2].location.column, 10)
})

test('JSON Pointer keys and UTF-16 selection after an escape and emoji', () => {
  const source = '{"a/b~":"{x}"}'
  const translation = '\uFEFF{\r\n "a/b~":"🧪\\u0633 {y}"\r\n}'
  const [issue] = inspect(source, translation, icu)
  assert.equal(issue.path, '/a~1b~0')
  assert.equal(issue.location.line, 2)
  assert.equal(issue.location.offset, translation.indexOf('{y}'))
})

test('report the exact position of an unclosed bidi mark', () => {
  const value = '{"k":"أهلاً \\u2068Mizan"}'
  const [issue] = inspect('{"k":"OK"}', value)
  assert.equal(issue.location.offset, value.indexOf('\\u2068'))
})

test('missing keys point to the nearest translation object', () => {
  const [issue] = inspect('{"a":{"b":"x"}}', '{\n  "a": {} }')
  assert.deepEqual([issue.location.line, issue.location.column], [2, 8])
})

test('JSON comments, trailing commas and invalid root types are input errors', () => {
  for (const text of ['{"a":1,}', '{/*test*/}', '[]', '42', '']) {
    assert.throws(() => inspect('{}',text), /translation 1:/)
  }
})
test('invalid format is a usage error', () => {
  assert.throws(() => audit({}, {}, { format: 'unknown' }), /Unknown format/)
})

test('arrays retain order, nested paths, missing items and extra items', () => {
  assert.deepEqual(audit({x:['{a}','b'], y:[]},{x:['{b}'], y:['c']})
    .map(i => [i.path,i.code]), [['/x/0','placeholder'],['/x/1','missing'],['/y/0','extra']])
  assert.equal(audit({x:[]},{x:{}})[0].code, 'expected-array')
})
test('JSON property names are compared as data', () => {
  const found = inspect('{"__proto__":{"constructor":"text"}}', '{"__proto__":{}}')
  assert.equal(found[0].path, '/__proto__/constructor')
})

test('i18next nested family allows number elision but requires other variables', () => {
  const items_one = '{{person}} has {{count}} item'
  const items_other = '{{person}} has {{count}} items'
  const source = { cart: { items_one, items_other } }
  const target = { cart: {
    items_zero: 'ليس لدى {{person}} عناصر',
    items_one: 'لدى {{person}} عنصر',
    items_two: 'عنصران',
    items_few: 'لدى {{person}} {{count}} عناصر',
    items_many: 'لدى {{ person }} {{ count }} عنصرًا',
    items_other: 'لدى {{person}} {{count}} عنصر'
  } }
  const issues = audit(source, target, i18next)
  assert.deepEqual(issues.map(i=>i.path), ['/cart/items_two'])
  assert.deepEqual(issues[0].expected, ['{{person}}'])
})
test('ordinal suffixes use Arabic ordinal categories', () => {
  const src = {rank_ordinal_one:'1st',rank_ordinal_other:'{{count}}th'}
  assert.deepEqual(audit(src,{rank_ordinal_other:'المرتبة {{count}}'},i18next),[])
})
test('unrelated suffix is left alone', () => {
  assert.deepEqual(audit({arrow_one:'One'}, {arrow_one:'واحد'},i18next),[])
})
test('extra plural forms expand only in i18next mode', () => {
  const x = { entry_one:'x',entry_other:'y' }
  assert.equal(audit(x,x,i18next).length,4)
  assert.deepEqual(audit(x,x),[])
})
test('anonymous printf order matters and literal %% is ignored', () => {
  assert.deepEqual(tokens('%%s'), [])
  assert.equal(audit({x:'%d %s'},{x:'%s %d'})[0].code,'placeholder')
  assert.deepEqual(audit({x:'%1$d %2$s'},{x:'%2$s %1$d'}),[])
  assert.deepEqual(tokens('100% free'),[])
})
test('recognize non-Latin and formatted variables', () => {
  assert.deepEqual(tokens('{{ اسم }} {{- person.id, uppercase}}').sort(),
    ['{{اسم}}','{{-person.id,uppercase}}'].sort())
})
test('ICU grammatical fallback and named case loss have different severity', () => {
  const x = {x:'{n,plural,one{a}other{b}}'}
  assert.ok(audit(x,x,icu).every(i => i.severity === 'warning'))
  assert.equal(audit({x:'{v,select,admin{a}other{b}}'}, {x:'{v,select,other{b}}'},icu)[0].severity,'error')
})
test('an exact Arabic zero selector is sufficient for the zero category', () => {
  const [a,b] = ['{n, plural, other {#}}','{n, plural, =0 {لا شيء} other {#}}']
  const issues = audit({x:a}, {x:b}, icu)
  assert.deepEqual(issues.map(i=>i.branch[1]).sort(),['few','many','one','two'])
})
test('syntax errors on both sides retain the right file', () => {
  const issues = inspect('{"x":"{a"}','{"x":"{b"}',icu)
  assert.deepEqual(issues.map(i=>i.location.side),['source','translation'])
})
test('a baseline survives reformatting but catches different arguments', () => {
  const compare = arg => inspect('{"x":"{who}"}',arg)
  const b = baseline(compare('{"x":"{User}"}'),'plain')
  assert.deepEqual(regressions(compare('{\n"x":"{User}"}'), b,'plain'),[])
  assert.equal(regressions(compare('{"x":"{Name}"}'), b,'plain').length,1)
  assert.throws(()=>regressions([],b,'icu'),/different/)
  assert.throws(()=>regressions([],{version:1,format:'plain',findings:[3]},'plain'))
})
test('each baseline entry is consumed only once', () => {
  const [issue] = inspect('{"x":"hi"}','{}')
  assert.equal(regressions([issue,issue],baseline([issue],'plain'),'plain').length,1)
})
