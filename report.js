import { guidance } from './rules.js'

function escape(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
}

export function html(issues) {
  const rules = [...new Set(issues.map(i => i.code))].sort()
  const errors = issues.filter(i => i.severity === 'error').length
  const rows = issues.map(({code,path,severity,location,sourceLocation,...info}) => {
    const [title, tip] = guidance(code)
    const [arabic, hint] = guidance(code,'ar')
    const pos = location ? [location.side === 'source' ? 'EN' : 'AR',location.line,location.column].join(':') : ''
    const origin = sourceLocation ? ' / EN:' + sourceLocation.line + ':' + sourceLocation.column : ''
    return `<article data-level="${escape(severity)}">
      <div><strong>${escape(code)}</strong><bdi>${escape(path)}</bdi><small>${escape(pos + origin)}</small></div>
      <section lang="en"><b>${escape(title)}</b> · ${escape(tip)}</section>
      <section lang="ar" dir="rtl"><b>${escape(arabic)}</b> · ${escape(hint)}</section>
      ${Object.keys(info).length ? '<pre>' + escape(JSON.stringify(info,null,2)) + '</pre>' : ''}
    </article>`
  }).join('')
  return `<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mizan · Arabic catalog review</title>
<style>
*{box-sizing:border-box}
body{max-width:940px;margin:5vh auto;padding:0 5%;font:16px/1.6 system-ui;color:#143a38;background:#f6f7f2}
header{border-top:5px solid #08786a;padding-top:20px;display:flex;justify-content:space-between}
h1{font-size:clamp(27px,6vw,46px);letter-spacing:-.04em;margin:20px 0 8px}
input,select{font:inherit;padding:9px;border:1px solid #91aaa5;border-radius:7px;max-width:100%;margin-top:6px;background:white}
article{background:white;margin:14px 0;padding:22px;border-radius:12px;overflow-wrap:anywhere;border-inline-start:4px solid #bc4225}
article[data-level=warning]{border-color:#cb8b17}
article div{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap}
small{margin-inline-start:auto;color:#495f58}
strong{color:#a53e18}pre{white-space:pre-wrap;color:#38534c;padding:12px;background:#f1f5ee;border-radius:6px;font-size:14px}
section{margin-top:10px}section[lang=ar]{font-size:17px;color:#165847}
@media print{input,select{display:none}article{break-inside:avoid;border:1px solid #ccc}}
</style>
<header><b>ميزان · MIZAN</b>EN → AR</header>
<h1>Arabic catalog review</h1>
<p>${errors} errors · ${issues.length-errors} warnings</p>
<input id="query" aria-label="Search" placeholder="Search keys or details">
<select id="rule" aria-label="Rule"><option value="">All rules</option>
${rules.map(r => '<option>'+escape(r)+'</option>').join('')}</select>
<select id="level" aria-label="Severity"><option value="">All findings</option><option value="error">Errors</option><option value="warning">Warnings</option></select>
<p id="count" aria-live="polite"></p>${rows}
<script>
const query=document.querySelector('#query'),rule=document.querySelector('#rule'),level=document.querySelector('#level')
function filter(){
  let total=0
  for(const row of document.querySelectorAll('article')){
    row.hidden=(rule.value && row.querySelector('strong').textContent!==rule.value) ||
      (level.value && row.dataset.level!==level.value) ||
      !row.textContent.toLowerCase().includes(query.value.toLowerCase())
    if(!row.hidden) total++
  }
  document.querySelector('#count').textContent=total+' of ${issues.length} findings'
}
query.oninput=rule.onchange=level.onchange=filter
filter()
</script></html>`
}
