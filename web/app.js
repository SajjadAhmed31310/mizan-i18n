import { inspect } from '../audit.js'
import { guidance } from '../rules.js'
import { counts } from '../plural.js'
import { examples } from './examples.js'
import { previews } from './preview.js'

const $ = id => document.getElementById(id)
const labels = {
  title: ['Arabic translation lab', 'مختبر الترجمة العربية'],
  intro: ['Paste or drop JSON or ARB files. Review changes as you type.', 'اسحب ملفات JSON أو ARB إلى المحررين، أو الصق النص ليبدأ الفحص.'],
  reset: ['Load example', 'تحميل مثال'],
  source: ['Source', 'الأصل'], translation: ['Translation', 'الترجمة'],
  open: ['Open file', 'فتح ملف'], local: ['Your files stay in this browser.', 'ملفاتك تبقى داخل هذا المتصفح.'],
  fixed: ['Show corrected example', 'عرض المثال المصحح'],
  original: ['Show original example', 'عرض المثال الأصلي'],
  save: ['Save translation', 'تنزيل الترجمة'],
  findings: ['Findings', 'نتائج الفحص'], export: ['Report', 'تقرير'],
  all: ['All findings', 'جميع النتائج'], errors: ['Errors', 'الأخطاء'], warnings: ['Warnings', 'التنبيهات'],
  more: ['Show more', 'عرض المزيد'], preview: ['Plural explorer', 'صيغ العدد'],
  use: ['Run in your project', 'استخدم ميزان في مشروعك'],
  run: ['From a checkout with dependencies installed, run', 'بعد تنزيل المشروع وتثبيت المكتبات، شغّل الأمر التالي'],
  docs: ['Read the guide','دليل الاستخدام'],
  offline: ['Download offline lab', 'تنزيل نسخة تعمل بلا إنترنت'],
  licenses: ['Licenses', 'التراخيص'],
  query: ['Find a key or rule', 'ابحث عن مفتاح أو قاعدة'],
  filter: ['Severity', 'درجة الأهمية'], group: ['Plural key', 'مفتاح صيغة العدد'],
  format: ['Message format', 'تنسيق الرسائل'],
  discard: ['Replace both editors with the selected example?', 'استبدال محتوى المحررين بالمثال المختار؟'],
  noResults: ['No results match the current filters.', 'لا توجد نتائج تطابق هذا البحث.'],
  clean: ['No findings', 'لا ملاحظات'],
  cleanHelp: ['These catalogs pass the selected checks. Review wording with a native speaker.', 'اجتاز الملفان الفحوص المختارة. تبقى مراجعة المعنى والأسلوب مهمة.'],
  checkJSON: ['Check the JSON at the marked location.', 'راجع صياغة JSON عند الموضع المحدد.'],
  openError: ['Could not read this file.', 'تعذّرت قراءة الملف.'],
  fallback: ['Using other', 'يعرض صيغة other'],
  missing: ['Form missing', 'الصيغة ناقصة'],
  note: ['Branch preview. Runtime variables stay visible.', 'معاينة للفرع المحدد. تبقى المتغيّرات ظاهرة.'],
  noPreview: ['Sample Arabic categories. Add a plural message to preview your own text.', 'مثال لصيغ العدد. أضف رسالة فيها صيغ العدد لمعاينة نصّك.'],
  expected: ['Expected', 'المتوقّع'], actual: ['Found', 'الموجود'], first: ['First defined on line', 'التعريف الأول في السطر'],
  go: ['Go to line', 'انتقل إلى السطر'], empty: ['(empty)', '(فارغ)'],
  unavailable: ['No matching form', 'لا توجد صيغة مطابقة']
}
let language = location.hash === '#ar' || (location.hash !== '#en' && navigator.language.startsWith('ar')) ? 'ar' : 'en'
let custom = false, corrected = false, findings = [], groups = [], limit = 30, selected = 2
let timer, invalid = false
const t = key => labels[key][language === 'ar' ? 1 : 0]
const editor = side => $(side)
function element(tag, text, cls) {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  if (cls) node.className = cls
  return node
}

function localize() {
  document.documentElement.lang = language
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
  document.title = 'Mizan · ' + t('title')
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t)
  for (const id of ['query', 'filter', 'group', 'format']) $(id).setAttribute('aria-label', t(id))
  $('query').placeholder = t('query')
  $('language').lang = language === 'ar' ? 'en' : 'ar'
  $('language').textContent = language === 'ar' ? 'English' : 'العربية'
}

function jump(location) {
  const box = editor(location.side)
  const {offset,length} = location
  box.focus()
  box.setSelectionRange(offset, offset)
  box.setSelectionRange(offset, offset + length)
  // Estimate wrapped line height using a mirror with the same font and width.
  const mirror = box.cloneNode(false)
  mirror.removeAttribute('id')
  mirror.tabIndex = -1
  mirror.setAttribute('aria-hidden','true')
  mirror.style.cssText = 'position:absolute;visibility:hidden;height:0;min-height:0;top:0;width:' + box.clientWidth + 'px'
  mirror.value = box.value.slice(0,offset) + '|'
  document.body.append(mirror)
  box.scrollTop = Math.max(0, mirror.scrollHeight - box.clientHeight / 2)
  mirror.remove()
}

function issueRow(issue) {
  const {code, location, path, severity, branch} = issue
  const row = element('article', undefined, 'issue')
  const [title, guide] = guidance(code, language)
  const button = element('button', undefined, severity)
  const text = element('span')
  text.append(element('span',title,'issue-title'))
  const pointer = element('code',[path || '/', ...(branch ?? [])].join(' › '))
  pointer.dir = 'ltr'
  text.append(pointer)
  const short = (location.side === 'source' ? 'EN ' : 'AR ') + location.line + ':' + location.column
  const pos = element('small',short + ' ↗')
  pos.dir = 'ltr'
  button.append(text, pos)
  button.title = t('go') + ' ' + short
  button.setAttribute('aria-label',[t(severity + 's'),title,pointer.textContent,button.title].join(' · '))
  button.onclick = () => {
    const index = groups.findIndex(g => g.path === path || path.startsWith(g.path + '_') || path.startsWith(g.path + '/'))
    const category = issue.category ?? branch?.at(-1)
    if (index >= 0) {
      $('group').selectedIndex = index
      if (Object.hasOwn(counts,category)) selected = Object.keys(counts).indexOf(category)
      renderSample()
    }
    jump(location)
  }
  row.append(button,element('p',guide))
  if (issue.sourceLocation) {
    const source = element('button','EN ' + issue.sourceLocation.line + ':' + issue.sourceLocation.column + ' ↗')
    source.className = 'source-link'
    source.title = t('go') + ' ' + issue.sourceLocation.line
    source.onclick = () => jump(issue.sourceLocation)
    row.append(source)
  }
  if (issue.expected) {
    const display = list => list.map(s => s.replace(/:+$/,'')).join(', ') || '—'
    const detail = element('code', t('expected') + '  ' + display(issue.expected) + '\n' +
      t('actual') + '  ' + display(issue.actual),'detail')
    detail.dir = 'ltr'
    row.append(detail)
  }
  if (issue.reason) row.append(element('code',issue.reason,'detail'))
  if (issue.firstLine) row.append(element('p', t('first') + ' ' + issue.firstLine))
  return row
}

function renderFindings() {
  const query = $('query').value.trim().toLowerCase()
  const severity = $('filter').value
  const list = findings.filter(issue => {
    if (severity !== 'all' && issue.severity !== severity) return false
    return !query || [issue.code, issue.path, ...(issue.branch ?? []), ...(issue.expected ?? []),
      ...(issue.actual ?? []), ...guidance(issue.code,language)].join(' ').toLowerCase().includes(query)
  })
  const rows = list.slice(0,limit).map(issueRow)
  if (!rows.length) {
    const message = invalid ? 'checkJSON' : findings.length ? 'noResults' : 'cleanHelp'
    rows.push(element('p', t(message), 'empty'))
  }
  $('issues').replaceChildren(...rows)
  $('more').hidden = list.length <= limit
}

const illustration = ['لا رسائل', 'رسالة واحدة', 'رسالتان', '٣ رسائل', '١١ رسالة', '١٠٠ رسالة']
function renderSample() {
  const group = groups[$('group').selectedIndex]
  const categories = Object.keys(counts)
  const n = counts[categories[selected]] + (group?.offset ?? 0)
  const sample = group?.select(n)
  $('counts').replaceChildren(...categories.map((key,i) => {
    const button = element('button', counts[key] + (group?.offset ?? 0))
    button.setAttribute('aria-pressed', String(i === selected))
    button.title = key
    button.onclick = () => {
      selected = i
      renderSample()
      $('counts').children[i].focus({preventScroll:true})
    }
    return button
  }))
  $('category').textContent = sample?.key ?? categories[selected]
  $('branch').textContent = sample?.missing ? t('missing') : sample?.fallback ? t('fallback') : ''
  $('phrase').textContent = sample ? (sample.missing ? t('unavailable') : sample.value || t('empty')) : illustration[selected]
  $('sampleNote').textContent = t(group ? 'note' : 'noPreview')
}

function notice(text, location) {
  const el = $('notice')
  el.hidden = !text
  el.textContent = text
  if (location) {
    const button = element('button', t('go') + ' ' + location.line)
    button.onclick = () => jump(location)
    el.append(' ',button)
  }
}

function refresh() {
  clearTimeout(timer)
  notice('')
  const format = $('format').value
  const en = $('source').value, ar = $('translation').value
  $('command').textContent = 'node cli.js --format ' + format + (format === 'arb' ? ' app_en.arb app_ar.arb' : ' en.json ar.json')
  $('fixed').hidden = custom
  $('fixed').querySelector('span').textContent = t(corrected ? 'original' : 'fixed')
  $('save').hidden = !custom
  invalid = false
  try {
    findings = inspect(en,ar,{format}).sort((a,b) => a.severity.localeCompare(b.severity))
    groups = previews(JSON.parse(ar.replace(/^\uFEFF/,'')),format)
  } catch (err) {
    findings = []
    groups = []
    invalid = true
    notice(err.message,err.location)
  }
  $('export').disabled = invalid
  $('save').disabled = invalid
  const errors = findings.filter(i => i.severity === 'error').length
  const status = $('status')
  status.replaceChildren()
  if (findings.length) {
    for (const [kind,count] of [['error',errors],['warning',findings.length-errors]]) {
      if (count) status.append(element('span',t(kind + 's') + ' · ' + count,'pill ' + kind))
    }
  } else if (!invalid) status.append(element('span','✓ ' + t('clean'),'pill pass'))
  const active = $('group').value
  $('group').replaceChildren(...groups.map(g => new Option(g.path || '/',g.path)))
  if (groups.some(g => g.path === active)) $('group').value = active
  $('group').hidden = !groups.length
  renderSample()
  renderFindings()
}

function example(fixed = false) {
  if (custom && !confirm(t('discard'))) return
  custom = false
  const keepSelection = corrected !== fixed
  corrected = fixed
  $('filter').value = 'all'
  $('query').value = ''
  const data = examples[$('format').value]
  $('source').value = JSON.stringify(data.en,null,2)
  $('translation').value = JSON.stringify(fixed ? data.fixed : data.ar,null,2)
  if (!keepSelection) selected = 2 + Number($('format').value === 'icu')
  refresh()
}

function save(name, text) {
  const url = URL.createObjectURL(new Blob([text],{type:'application/json;charset=utf-8'}))
  const link = element('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url),1000)
}

for (const [side, pane, suffix] of [['source','enPane','Source'],['translation','arPane','Translation']]) {
  const input = $(side + 'File')
  const box = editor(side)
  async function load(file) {
    if (!file) return
    try {
      box.value = await file.text()
      if (file.name.toLowerCase().endsWith('.arb')) $('format').value = 'arb'
      custom = true
      refresh()
    } catch {
      notice(t('openError'))
    }
  }
  $('open' + suffix).onclick = () => input.click()
  input.onchange = () => { load(input.files[0]); input.value = '' }
  box.oninput = () => {
    custom = true
    $('fixed').hidden = true
    $('export').disabled = $('save').disabled = true
    clearTimeout(timer)
    timer = setTimeout(refresh,180)
  }
  $(pane).ondragover = e => {
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    $(pane).classList.add('drag')
  }
  $(pane).ondragleave = () => $(pane).classList.remove('drag')
  $(pane).ondrop = e => {
    if (!e.dataTransfer.files.length) return
    e.preventDefault()
    $(pane).classList.remove('drag')
    load(e.dataTransfer.files[0])
  }
}

$('reset').onclick = () => example()
$('fixed').onclick = () => example(!corrected)
$('format').onchange = () => custom ? refresh() : example()
$('query').oninput = $('filter').onchange = () => {limit = 30; renderFindings()}
$('more').onclick = () => {limit += 30; renderFindings()}
$('export').onclick = () => save('mizan-report.json',JSON.stringify(findings,null,2) + '\n')
$('save').onclick = () => save($('format').value === 'arb' ? 'app_ar.arb' : 'ar.json',$('translation').value)
$('group').onchange = renderSample
$('language').onclick = () => {
  language = language === 'en' ? 'ar' : 'en'
  location.hash = language
  localize()
  refresh()
}
$('offline').hidden = location.protocol === 'file:'
localize()
example()
