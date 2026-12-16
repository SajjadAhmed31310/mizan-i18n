import test from 'node:test'
import assert from 'node:assert/strict'
import {audit} from './audit.js'
import {spawnSync} from 'node:child_process'
const cases = [
  ['nested',{a:'A'},{},['missing']],
  ['blank','Hello','  ',['empty']],
  ['surplus',{}, {b:'B'},['extra']],
  ['repeat','{n}{n}','{n}',['placeholder']],
  ['reorder','{{n}} %1$s','%1$s {{n}}',[]],
  ['balanced','A','\u2066x\u2069',[]],
  ['unclosed','A','\u2068x',['bidi-pair']],
  ['override','A','\u202ex\u202c',['bidi-override']],
  ['type','a',[],['expected-string']],
  ['plural',{one:'a',other:'b'},{one:'أ',other:'ب'},Array(4).fill('missing-plural')],
  ['inherited', {constructor:'a'}, {},['missing']]
]
for (const [name,a,b,codes] of cases) test(name,()=>{
  assert.deepEqual(audit({x:a},{x:b}).map(i=>i.code),codes)
})
test('pointer escaping',()=>assert.equal(audit({'a/b~':''},{})[0].path,'/a~1b~0'))
test('invalid root',()=>assert.throws(()=>audit([],{}),TypeError))
for (const [file,status] of [['ar.json',0],['en.json',1],['missing.json',2]]) {
  test('CLI status '+status,()=>{
    const result = spawnSync(process.execPath,['cli.js','--json','en.json',file],{encoding:'utf8'})
    assert.equal(result.status,status)
    if (status !== 2) assert.ok(Array.isArray(JSON.parse(result.stdout)))
  })
}
