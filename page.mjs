// Builds public/index.html from jobs.json. Run: node page.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const here = new URL('./', import.meta.url)
const data = JSON.parse(readFileSync(new URL('jobs.json', here), 'utf8'))
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const longDate = d => new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const web = u => { if (!/^https:\/\//.test(u)) throw new Error(`Not a web address: ${u}`); return esc(u) }

const jobs = [...data.manual, ...data.jobs]
const groups = [
  ['product', 'Global product', 'These jobs are about products for international markets, or about the localization of a product.'],
  ['engineering', 'Internationalization engineering', 'These engineers prepare products for more languages and countries.'],
  ['ai', 'Multilingual AI', 'These jobs are about AI research, models and data for many languages.'],
].filter(([g]) => jobs.some(j => j.group === g))
const places = p => { const all = p.split('; '); return all.length > 4 ? `${all.slice(0, 3).join('; ')} and ${all.length - 3} more` : all.join('; ') }
const item = j => `<li data-type="${j.group}" data-text="${esc(`${j.title} ${j.company} ${j.place}`.toLowerCase())}"><div><h3><a href="${web(j.url)}">${esc(j.title)}</a></h3><p>${esc(j.company)}${j.place ? `, ${esc(places(j.place))}` : ''}${j.pay ? `. ${esc(j.pay)}` : ''}</p></div><p class="when">${j.date ? `Posted ${longDate(j.date)}` : `Checked ${longDate(j.checked)}`}</p></li>`
const section = (group, title, text) => { const list = jobs.filter(j => j.group === group); return `<section><h2>${title}</h2><p>${text}</p><ul>${list.map(item).join('\n')}</ul></section>` }

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Global Product and Engineering Jobs</title>
<meta name="description" content="Senior jobs in global product management, internationalization engineering and multilingual AI.">
<link rel="canonical" href="https://jobs.languagesandstories.com/">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Commissioner:wght@400;500&family=Literata:opsz,wght@7..72,300..700&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fcf8ee,#131b2c);--tint:light-dark(#e6edf6,#1a2439);--ink:light-dark(#1b2740,#eef2f9);--soft:light-dark(#414b62,#c6cfe0);--line:light-dark(#ddd6c3,#34415c);--edge:light-dark(#7b849a,#8391ad);--blue:light-dark(#365a96,#a9c1ec);--on-blue:light-dark(#fff,#131b2c);--serif:Literata,Georgia,serif;--sans:Commissioner,"Segoe UI",system-ui,sans-serif}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:1.15rem/1.55 var(--serif)}
header,main,footer{padding:clamp(26px,3.4vw,46px) max(5vw,20px,calc(50vw - 520px))}
header{background:var(--tint)}
h1,h2{font-weight:300;letter-spacing:-.02em;line-height:1.15;margin:0;text-wrap:balance}
h1{font-size:clamp(2rem,4.6vw,3.1rem)}h2{font-size:clamp(1.5rem,2.6vw,1.9rem)}
h3{font-size:1.2rem;font-weight:500;line-height:1.3;margin:0}
p{margin:.7em 0 0;max-width:62ch;color:var(--soft)}
a{color:var(--blue);text-decoration-thickness:1px;text-underline-offset:.2em}
:focus-visible{outline:2px solid var(--blue);outline-offset:3px}
form{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font:1rem var(--sans)}
input,button{font:inherit;color:inherit;background:var(--bg);border:1px solid var(--edge);border-radius:12px;padding:10px 16px;min-height:44px}
input{flex:1 1 240px}button{cursor:pointer}
button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:var(--on-blue)}
#count{font:1rem var(--sans);min-height:1.5em}
section{margin-top:clamp(26px,3vw,40px)}section[hidden],li[hidden]{display:none}
ul{list-style:none;margin:18px 0 0;padding:0}
li{display:grid;grid-template-columns:minmax(0,1fr) 15rem;gap:4px 24px;padding:16px 0;border-top:1px solid var(--line)}
li p{margin-top:.2em}.when{font:1rem/1.6 var(--sans);text-align:right;margin:0}
footer{border-top:1px solid var(--line)}footer p:first-child{margin-top:0}
@media(max-width:700px){li{grid-template-columns:1fr}.when{text-align:left}}
</style>
</head>
<body>
<header><h1>Global Product and Engineering Jobs</h1>
<p>These are open jobs for experienced professionals who build products for a global audience.</p></header>
<main>
<form id="filter" role="search"><input id="q" type="search" aria-label="Search by title, company or place" placeholder="Title, company or place">
${groups.map(([g, t]) => `<button type="button" aria-pressed="false" data-type="${g}">${t}</button>`).join('')}</form>
<p id="count" aria-live="polite">${jobs.length} jobs</p>
${groups.map(g => section(...g)).join('\n')}
</main>
<footer><p>A script read the public job lists of ${new Set(JSON.parse(readFileSync(new URL('companies.json', here), 'utf8')).map(c => c.name)).size} companies on ${longDate(data.checked)}. Junior, translation, annotation and sales jobs are left out, and so are ads older than one year.</p>
<p>Each link opens the original ad on the company’s job page. The code is <a href="https://github.com/o-ndr/global-product-and-engineering-jobs">on GitHub</a>, and you can <a href="https://github.com/o-ndr/global-product-and-engineering-jobs/issues">suggest a company or a job</a> there.</p>
<p>Oleksandr Pysaryuk runs this board and writes <a href="https://languagesandstories.com/">Languages and Stories</a>.</p></footer>
<script>
const q=document.getElementById('q'),buttons=[...document.querySelectorAll('button')],items=[...document.querySelectorAll('li')];let type='';
function show(){const words=q.value.toLowerCase().split(/\\s+/).filter(Boolean);let n=0;for(const li of items){li.hidden=(type&&li.dataset.type!==type)||!words.every(w=>li.dataset.text.includes(w));if(!li.hidden)n++}
for(const s of document.querySelectorAll('section'))s.hidden=!s.querySelector('li:not([hidden])');document.getElementById('count').textContent=n===1?'1 job':n?n+' jobs':'No jobs match. Try a shorter word.'}
q.addEventListener('input',show);document.getElementById('filter').addEventListener('submit',e=>e.preventDefault());
for(const b of buttons)b.addEventListener('click',()=>{type=type===b.dataset.type?'':b.dataset.type;for(const x of buttons)x.setAttribute('aria-pressed',x.dataset.type===type);show()});
</script>
</body>
</html>
`
mkdirSync(new URL('public/', here), { recursive: true })
writeFileSync(new URL('public/index.html', here), html)
writeFileSync(new URL('public/jobs.json', here), JSON.stringify(data))
console.log(`Built the page with ${jobs.length} jobs.`)
