import { inspect } from '../audit.js'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Read only pinned public JSON. The catalogs stay in memory and are never republished.
const sets = [
  ['immich-app/immich','25b561540c6e9f0c698cce90ebe3ee924af534eb','i18n','ar','icu'],
  ['excalidraw/excalidraw','0d0121807d4ba7ec50b87f70f2cfcb9dc8817a91','packages/excalidraw/locales','ar-SA','plain'],
  ['louislam/uptime-kuma','43ee942d84296e34a64399821987b7abe77d9356','src/lang','ar','plain']
]
const count = obj => typeof obj === 'string' ? 1 : Object.values(obj).reduce((n,v)=>n+count(v),0)
const results = []
for (const [repo, sha, folder, locale, format] of sets) {
  const texts = await Promise.all(['en',locale].map(async lang => {
    const url = 'https://raw.githubusercontent.com/' + [repo,sha,folder,lang + '.json'].join('/')
    const response = await fetch(url,{signal:AbortSignal.timeout(30000)})
    if (!response.ok) throw Error(url + ' returned ' + response.status)
    return response.text()
  }))
  const issues = inspect(...texts,{format})
  const files = texts.map(text => ({
    entries: count(JSON.parse(text)),
    sha256: createHash('sha256').update(text).digest('hex')
  }))
  const byRule = {}
  for (const issue of issues) byRule[issue.code] = (byRule[issue.code] ?? 0) + 1
  const errors = issues.filter(issue=>issue.severity === 'error').length
  results.push({ repo, sha, folder, locale, format, files, errors, warnings:issues.length-errors, byRule })
}
if (process.argv.includes('--print')) console.log(JSON.stringify(results,null,2))
else {
  const expected = JSON.parse(await readFile(new URL('../docs/catalog-results.json',import.meta.url),'utf8'))
  assert.deepEqual(results,expected)
  console.table(results.map(({repo,files,errors,warnings})=>({
    repo, source:files[0].entries, translation:files[1].entries, errors, warnings
  })))
  console.log('Pinned file digests and rule counts match.')
}
