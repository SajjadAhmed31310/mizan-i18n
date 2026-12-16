import {build} from 'esbuild'
import {mkdir, readFile, writeFile, copyFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import './build.mjs'

const dir = 'portable'
await mkdir(dir,{recursive:true})
const cli = dir + '/mizan.cjs'
await build({
  entryPoints:['cli.js'], platform:'node', mainFields:['module','main'], bundle:true, format:'cjs',
  outfile:cli, target:'node20', minify:true, legalComments:'inline', charset:'utf8'
})
const licenseFiles = [
  'LICENSE','node_modules/@formatjs/icu-messageformat-parser/LICENSE.md',
  'node_modules/@formatjs/icu-skeleton-parser/LICENSE.md','node_modules/jsonc-parser/LICENSE.md'
]
const notices = await Promise.all(licenseFiles.map(file=>readFile(file,'utf8')))
const license = notices.join('\n\n')
await writeFile(dir + '/LICENSES.txt',license)
await copyFile('_site/index.html',dir + '/mizan.html')
for (const name of ['en.json','ar.json','demo.en.json','demo.ar.json']) await copyFile(name,dir + '/' + name)
const guide = [
  'Mizan · ميزان',
  'Open mizan.html in a modern browser. No internet connection is needed.',
  'افتح ملف mizan.html بمتصفح حديث واضغط العربية. لا تحتاج إلى اتصال بالإنترنت.',
  '',
  'From this directory with Node.js 22 or 24 installed:',
  '  node mizan.cjs en.json ar.json',
  '  node mizan.cjs --icu --html review.html demo.en.json demo.ar.json',
  'The second pair intentionally returns exit 1 with four errors and two warnings.',
  'Use a new filename for each report. Run node mizan.cjs --help for all options.',
  '',
  'https://github.com/SajjadAhmed31310/mizan-i18n'
]
await writeFile(dir + '/README.txt',guide.join('\n')+'\n')
const files = ['mizan.html','mizan.cjs','en.json','ar.json','demo.en.json','demo.ar.json','LICENSES.txt','README.txt']
const hashes = await Promise.all(files.map(async name=>{
  const digest = createHash('sha256').update(await readFile(dir + '/' + name)).digest('hex')
  return digest + '  ' + name
}))
await writeFile(dir + '/SHA256SUMS',hashes.join('\n') + '\n')
const output = execFileSync(process.execPath,['mizan.cjs','--json','en.json','ar.json'],{cwd:dir,encoding:'utf8'})
assert.deepEqual(JSON.parse(output),[])
console.log('Portable lab and CLI verified.')
