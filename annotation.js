import { guidance } from './rules.js'

function escape(text) {
  return text.replaceAll('%','%25').replaceAll('\r','%0D').replaceAll('\n','%0A')
}

export function annotation(issue, files) {
  const {severity, code, location, path, branch} = issue
  const {side, line, column} = location
  const file = escape(files[side === 'source' ? 0 : 1]).replaceAll(':','%3A').replaceAll(',','%2C')
  const [title, hint] = guidance(code)
  const label = [path, ...(branch ?? [])].join(' > ')
  return '::' + severity + ' file=' + file + ',line=' + line + ',col=' + column +
    ',title=Mizan - ' + title + '::' + escape(label + ' — ' + hint)
}
