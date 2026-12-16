#!/usr/bin/env node
import {readFileSync, writeFileSync} from 'node:fs'
import {audit} from './audit.js'
import {html} from './report.js'

const args = process.argv.slice(2)
const usage = 'Usage: mizan [--icu] [--json] [--html NEW_FILE] en.json ar.json'
let json = false, icu = false, report
try {
  while (args[0]?.startsWith('--')) {
    switch (args.shift()) {
      case '--json': json = true; break
      case '--icu': icu = true; break
      case '--html': report = args.shift(); if (!report) throw Error(usage); break
      case '--help': console.log(usage); process.exit(0)
      default: throw Error(usage)
    }
  }
  if (args.length !== 2) throw Error(usage)
  const catalogs = args.map(file => JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,'')))
  const issues = audit(...catalogs,{icu})
  if (report) writeFileSync(report,html(issues),{flag:'wx'})
  if (json) console.log(JSON.stringify(issues,null,2))
  else {
    for (const {path,code,...info} of issues) console.log(code,JSON.stringify(path),JSON.stringify(info))
    console.log(issues.length + ' issues')
  }
  process.exitCode = issues.length ? 1 : 0
} catch (err) {
  console.error(err.message)
  process.exitCode = 2
}
