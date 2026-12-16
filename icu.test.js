import test from 'node:test'
import assert from 'node:assert/strict'
import {audit} from './audit.js'
import {html} from './report.js'
const check = (x,y) => audit({msg:x},{msg:y},{icu:true})
const en = '{n, plural, one {One} other {#}}'
const ar = '{n, plural, zero {صفر} one {واحد} two {اثنان} few {#} many {#} other {#}}'

test('Arabic expansion',()=>assert.deepEqual(check(en,ar),[]))
test('missing categories',()=>assert.equal(check(en,en).length,4))
test('exact selector',()=>assert.deepEqual(check(en.replace('one','=8 {Eight} one'),ar)[0].branch,['n','=8']))
test('nested selectors',()=>{
  const wrap = x => '{role, select, staff {'+x+'} other {OK}}'
  const bad = ar.replace('few {#}', 'few {{lost}}')
  assert.deepEqual(check(wrap(en),wrap(bad))[0].branch,['role','staff','n','few'])
})
test('syntax location',()=>assert.equal(check('OK','{day')[0].side,'translation'))
test('format type',()=>assert.equal(check('{x,number}','{x,date}')[0].code,'icu-arguments'))
test('tag contents',()=>assert.deepEqual(check('<b>{x}</b>','<b>{y}</b>')[0].branch,['b']))
test('ordinal Arabic',()=>assert.deepEqual(check('{x, selectordinal, one {#st} other {#th}}','{x, selectordinal, other {#}}'),[]))
test('HTML quotes data',()=>assert.ok(html([{code:'missing',path:'<img>'}]).includes('&lt;img&gt;')))
test('argument order',()=>assert.deepEqual(check('{x} {y}','{y} {x}'),[]))
