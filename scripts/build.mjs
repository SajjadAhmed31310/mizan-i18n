import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'

const read = path => readFile(path,'utf8')
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const { version } = JSON.parse(await read('package.json'))
const dependencies = ['@formatjs/icu-messageformat-parser','@formatjs/icu-skeleton-parser','jsonc-parser']
const licenses = [await read('LICENSE')]
for (const id of dependencies) {
  licenses.push(id + '\n' + await read('node_modules/' + id + '/LICENSE.md'))
}
const bundle = await build({
  entryPoints:['web/app.js'], bundle:true, write:false,
  minify:true, target:'es2022', legalComments:'inline', charset:'utf8'
})
const template = await read('web/index.html')
const css = await read('web/style.css')
const page = template
  .replace('/*STYLE*/', () => css)
  .replace('<!--VERSION-->', () => version)
  .replace('<!--LICENSES-->', () => escape(licenses.join('\n\n')))
  .replace('/*SCRIPT*/', () => bundle.outputFiles[0].text)
await mkdir('_site',{recursive:true})
await writeFile('_site/index.html',page)
console.log('Built offline lab (' + Buffer.byteLength(page) + ' bytes)')
