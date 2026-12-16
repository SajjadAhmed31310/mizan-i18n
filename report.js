const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function html(issues) {
  const rules = [...new Set(issues.map(i=>i.code))].sort()
  const rows = issues.map(({code,path,...info}) =>
    `<article><strong>${escape(code)}</strong><bdi>${escape(path)}</bdi><pre>${escape(JSON.stringify(info,null,2))}</pre></article>`
  ).join('')
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mizan · Arabic catalog review</title>
<style>
body{max-width:900px;margin:6vh auto;padding:0 5%;font:17px system-ui;color:#143a38;background:#f6f6ee}
header{border-top:5px solid #08786a;padding-top:20px;display:flex;justify-content:space-between}
h1{font-size:clamp(30px,6vw,56px);letter-spacing:-.04em}
input,select{font:inherit;padding:12px;border:1px solid #91aaa5;border-radius:6px;max-width:100%;box-sizing:border-box}
article{background:white;margin:14px 0;padding:22px;border-radius:10px;overflow-wrap:anywhere}
strong{color:#a53e18;margin-right:18px}pre{white-space:pre-wrap;color:#41625e}
</style><header><b>ميزان / MIZAN</b>EN → AR</header>
<h1>Arabic catalog review</h1>
<input id="query" aria-label="Search" placeholder="Search paths or details">
<select id="rule" aria-label="Rule"><option value="">All rules</option>
${rules.map(r=>'<option>'+escape(r)+'</option>').join('')}</select>
<p id="count" aria-live="polite"></p>${rows}
<script>
const query=document.querySelector('#query'),rule=document.querySelector('#rule')
function filter(){
  let total=0
  for(const row of document.querySelectorAll('article')){
    row.hidden=(rule.value && row.querySelector('strong').textContent!==rule.value) ||
      !row.textContent.toLowerCase().includes(query.value.toLowerCase())
    if(!row.hidden) total++
  }
  document.querySelector('#count').textContent=total+' of ${issues.length} findings'
}
query.oninput=rule.onchange=filter
filter()
</script></html>`
}
