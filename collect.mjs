// Reads the public job list of every company in companies.json and keeps the jobs that rules.mjs selects.
// Writes jobs.json. Run: node collect.mjs
import { readFile, writeFile } from 'node:fs/promises'
import { select } from './rules.mjs'

const here = new URL('./', import.meta.url)
const read = async (f, fallback) => { try { return JSON.parse(await readFile(new URL(f, here), 'utf8')) } catch (e) { if (fallback !== undefined && e.code === 'ENOENT') return fallback; throw e } }
const companies = await read('companies.json')
// The jobs that are on the live board now. They are used only for companies that do not answer today.
const site = 'https://o-ndr.github.io/global-product-and-engineering-jobs/'
const old = await fetch(site + 'jobs.json').then(r => r.ok ? r.json() : { jobs: [] }).catch(() => ({ jobs: [] }))

const decode = s => String(s || '').replace(/&(?:amp|lt|gt|quot|nbsp|#39);/g, e => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&nbsp;': ' ', '&#39;': "'" })[e])
const plain = html => decode(decode(html)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const day = d => d ? new Date(d).toISOString().slice(0, 10) : ''

async function get(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(45000) })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return await r.json()
    } catch (e) { if (attempt === 2) throw e }
  }
}

const feeds = {
  async greenhouse(n) {
    const d = await get(`https://boards-api.greenhouse.io/v1/boards/${n}/jobs?content=true`)
    return d.jobs.map(j => ({ id: j.id, title: j.title, url: j.absolute_url, place: j.location?.name, date: day(j.first_published || j.updated_at), text: plain(j.content) }))
  },
  async ashby(n) {
    const d = await get(`https://api.ashbyhq.com/posting-api/job-board/${n}?includeCompensation=true`)
    return d.jobs.filter(j => j.isListed !== false).map(j => ({ id: j.id, title: j.title, url: j.jobUrl, place: [j.location, ...(j.secondaryLocations || []).map(l => l.location)].filter(Boolean).join('; '), date: day(j.publishedAt), pay: j.compensation?.compensationTierSummary || '', text: j.descriptionPlain || plain(j.descriptionHtml) }))
  },
  async lever(n) {
    const d = await get(`https://api.lever.co/v0/postings/${n}?mode=json`)
    return d.map(j => ({ id: j.id, title: j.text, url: j.hostedUrl, place: (j.categories?.allLocations || [j.categories?.location]).filter(Boolean).join('; '), date: day(j.createdAt), text: [j.descriptionPlain, ...(j.lists || []).map(l => `${l.text} ${plain(l.content)}`), j.additionalPlain].join(' ') }))
  },
  // SmartRecruiters gives titles only in its list, so descriptions are not searched for these companies.
  async smartrecruiters(n) {
    const all = []
    for (let offset = 0; ; offset += 100) {
      const d = await get(`https://api.smartrecruiters.com/v1/companies/${n}/postings?limit=100&offset=${offset}`)
      all.push(...d.content)
      if (!d.content.length || all.length >= d.totalFound) break
    }
    return all.map(j => ({ id: j.id, title: j.name, url: `https://jobs.smartrecruiters.com/${j.company.identifier}/${j.id}`, place: j.location?.fullLocation || [j.location?.city, j.location?.country].filter(Boolean).join(', '), date: day(j.releasedDate), text: '' }))
  },
}

const kept = [], failed = []
let read_ = 0
const queue = [...companies].sort((a, b) => b.jobs - a.jobs)
async function worker() {
  for (let c; (c = queue.shift());) {
    try {
      const jobs = await feeds[c.source](c.name)
      read_ += jobs.length
      for (const job of jobs) {
        const why = select(job, c)
        if (why) kept.push({ company: c.label || c.name, source: c.source, id: String(job.id), title: job.title.trim(), url: job.url, place: (job.place || '').replace(/(, )+/g, ', '), date: job.date, pay: job.pay || '', ...why })
      }
    } catch (e) {
      failed.push(`${c.name} (${c.source}): ${e.message}`)
      // A company that did not answer keeps yesterday's jobs. A company that answered loses the jobs it took down.
      kept.push(...old.jobs.filter(j => j.source === c.source && j.company === (c.label || c.name)))
    }
  }
}
await Promise.all(Array.from({ length: 12 }, worker))

// The same job is often published once per city or country, so those ads become one entry with several places.
const merged = new Map()
for (const j of kept) {
  const key = j.company + '|' + j.title.replace(/\s*\([^)]*\)\s*$/, '')
  const same = merged.get(key)
  if (!same) { merged.set(key, j); continue }
  same.place = [...new Set([...same.place.split('; '), ...j.place.split('; ')])].filter(Boolean).join('; ')
  if (j.date > same.date) Object.assign(same, { date: j.date, url: j.url })
}
kept.splice(0, kept.length, ...merged.values())

// Jobs added by hand are removed 30 days after the last check.
const manual = (await read('manual.json', [])).filter(j => Date.now() - Date.parse(j.checked) < 30 * 864e5)
// The page needs only the facts about each job, so the piece of text used for reviewing is left out.
for (const j of kept) { delete j.around; delete j.count }

// When many companies do not answer, the update stops here and the live board is unchanged.
if (failed.length > companies.length / 5) {
  console.error(`${failed.length} of ${companies.length} job lists did not answer:\n${failed.join('\n')}`)
  process.exit(1)
}

kept.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
await writeFile(new URL('jobs.json', here), JSON.stringify({ checked: new Date().toISOString(), companies: companies.length, read: read_, failed, manual, jobs: kept }, null, 1))
console.log(`companies ${companies.length}, jobs read ${read_}, kept ${kept.length}, failed ${failed.length}`)
if (failed.length) console.log(failed.join('\n'))
