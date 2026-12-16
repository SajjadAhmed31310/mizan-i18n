import {test} from 'node:test'
import assert from 'node:assert/strict'
import {audit, inspect} from '../audit.js'
import {examples} from '../web/examples.js'
import {previews} from '../web/preview.js'

const arb = {format:'arb'}
const {en,ar,fixed} = examples.arb

test('metadata descriptions do not require translations', () => {
  assert.deepEqual(audit({a:'Hi','@a':{description:'Greeting',optional:true}},{a:'مرحباً'},arb),[])
})
test('accept regional variants and source-only metadata', () => {
  const target = {photos:fixed.photos,'@@locale':'ar-IQ'}
  assert.deepEqual(audit(en,target,arb),[])
})
test('compare explicitly declared parameter types', () => {
  const [error] = inspect(JSON.stringify(en),JSON.stringify({...fixed,'@photos':ar['@photos']}),arb)
  assert.equal(error.path,'/@photos/placeholders/n/type')
  assert.equal(error.code,'arb-type')
  assert.deepEqual(error.expected,['int'])
})
test('one and two can drop the number while retaining a name', () => {
  assert.deepEqual(audit(en,fixed,arb),[])
  const issue = audit(en,ar,arb).find(i=>i.code==='icu-arguments')
  assert.deepEqual(issue.branch,['n','two'])
  assert.deepEqual(issue.expected,['argument:name::'])
})
test('the Arabic few case still expects the numeric variable', () => {
  const target = {...fixed,photos:fixed.photos.replace('few{{n}', 'few{')}
  const issues = audit(en,target,arb)
  assert.equal(issues.length,1)
  assert.deepEqual(issues[0].branch,['n','few'])
})
test('extra metadata and a wrong locale remain reviewable', () => {
  const target = {'@@locale':'de','@old':{description:'gone'}}
  assert.deepEqual(audit({},target,arb).map(i=>i.code),['arb-locale','arb-orphan'])
})
test('preview renders the count and omits all metadata', () => {
  const groups = previews({...fixed,'@photos':{description:fixed.photos}},'arb')
  assert.equal(groups.length,1)
  assert.equal(groups[0].select(3).value,'٣ صور من {name}')
})
test('literal angle brackets in ARB messages are text', () => {
  const text = {a:'<name>'}
  assert.deepEqual(audit(text,text,arb),[])
})
