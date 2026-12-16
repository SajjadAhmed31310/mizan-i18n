import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../cli.js', import.meta.url))

function fixtures(t) {
  const dir = mkdtempSync(join(tmpdir(),'mizan-check-'))
  t.after(() => rmSync(dir, {recursive:true,force:true}))
  const save = (file, content) => writeFileSync(join(dir,file),content)
  save('en.json','{"k":"Hi"}')
  save('ar.json','{"k":"مرحباً","unused":"سابق"}')
  const run = (...args) => spawnSync(process.execPath,[cli,...args,'en.json','ar.json'],{
    encoding:'utf8',cwd:dir
  })
  return {run,save,read:file=>readFileSync(join(dir,file),'utf8')}
}

test('warning threshold, JSON and baseline round trip', t => {
  const {run,save,read} = fixtures(t)
  assert.equal(run().status,1)
  const result = run('--fail-on','error','--json')
  assert.equal(result.status,0)
  assert.equal(JSON.parse(result.stdout)[0].code,'extra')
  assert.equal(run('--write-baseline','snapshot.json').status,0)
  assert.equal(JSON.parse(read('snapshot.json')).findings.length,1)
  assert.equal(run('--baseline','snapshot.json').status,0)
  save('ar.json','{"unused":"سابق"}')
  const regression = run('--baseline','snapshot.json','--json')
  assert.equal(regression.status,1)
  assert.deepEqual(JSON.parse(regression.stdout).map(i=>i.code),['missing'])
})
test('refuse to overwrite catalogs and reports', t => {
  const {run,read} = fixtures(t)
  const initial = read('ar.json')
  assert.equal(run('--html','ar.json').status,2)
  assert.equal(run('--write-baseline','ar.json').status,2)
  assert.equal(read('ar.json'),initial)
  assert.equal(run('--html','review.html').status,1)
  assert.equal(run('--html','review.html').status,2)
  assert.match(read('review.html'),/unused/)
})
test('bad JSON returns status 2 with side and line', t => {
  const {run,save} = fixtures(t)
  save('ar.json','{\n"item":,}')
  const result = run('--json')
  assert.equal(result.status,2)
  assert.match(result.stderr,/translation 2:/)
})
test('reject unknown or conflicting flags', t => {
  const {run} = fixtures(t)
  for (const args of [['--fail-on','unknown'],['--icu','--format','plain'],['--bad']]) {
    assert.equal(run(...args).status,2)
  }
})
