#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { inspect, formats } from './audit.js'
import { baseline, regressions } from './baseline.js'
import { html } from './report.js'
import { annotation } from './annotation.js'

const usage = [
  'mizan [options] en.json ar.json',
  '  --format plain|icu|i18next|arb  Select the message syntax (default plain)',
  '  --icu                       Alias for --format icu',
  '  --json                      Print a JSON array of findings',
  '  --github                    Emit GitHub Actions annotations',
  '  --html FILE                 Save a new offline HTML report',
  '  --fail-on error|warning     Default warning (all findings)',
  '  --write-baseline FILE       Record current findings and exit 0',
  '  --baseline FILE             Only show findings above this baseline',
  '  --help                      Show this help'
].join('\n')

function run() {
  const { values: opts, positionals: files } = parseArgs({
    allowPositionals: true,
    options: {
      format: { type: 'string' }, icu: { type: 'boolean' },
      json: { type: 'boolean' }, github: { type: 'boolean' }, html: { type: 'string' },
      'fail-on': { type: 'string', default: 'warning' },
      'write-baseline': { type: 'string' }, baseline: { type: 'string' },
      help: { type: 'boolean', short: 'h' }
    }
  })
  if (opts.help) {
    console.log(usage)
    return 0
  }
  const format = opts.format ?? (opts.icu ? 'icu' : 'plain')
  if (files.length !== 2 || (opts.json && opts.github) || !formats.includes(format) || (opts.icu && format !== 'icu') ||
      !['warning','error'].includes(opts['fail-on']) ||
      (opts.baseline && opts['write-baseline']) ||
      Object.values(opts).includes('')) throw new Error(usage)
  const [source, translation] = files.map(file => readFileSync(file, 'utf8'))
  let issues = inspect(source, translation, { format })
  if (opts.baseline) {
    const previous = JSON.parse(readFileSync(opts.baseline, 'utf8').replace(/^\uFEFF/, ''))
    issues = regressions(issues, previous, format)
  }
  if (opts.html) writeFileSync(opts.html, html(issues), { flag: 'wx' })
  if (opts['write-baseline']) {
    const data = JSON.stringify(baseline(issues, format), null, 2) + '\n'
    writeFileSync(opts['write-baseline'], data, { flag: 'wx' })
  }
  if (opts.json) console.log(JSON.stringify(issues, null, 2))
  else {
    for (const issue of issues) {
      if (opts.github) {
        console.log(annotation(issue, files))
        continue
      }
      const { path, code, severity, location, ...details } = issue
      const { side, line, column } = location
      const file = files[side === 'source' ? 0 : 1]
      console.log(JSON.stringify(file) + ':' + line + ':' + column, severity,
        code, JSON.stringify(path), JSON.stringify(details))
    }
    const errors = issues.filter(i => i.severity === 'error').length
    console.log(errors + ' errors, ' + (issues.length - errors) + ' warnings')
  }
  if (opts['write-baseline']) return 0
  return issues.some(i => i.severity === 'error' || opts['fail-on'] === 'warning') ? 1 : 0
}

try {
  process.exitCode = run()
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
