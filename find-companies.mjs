// Looks for the public job list of each candidate company and saves the ones that answer.
// Run: node find-companies.mjs
import { readFile, writeFile } from 'node:fs/promises'

const here = new URL('./', import.meta.url)
const names = (await readFile(new URL('candidates.txt', here), 'utf8')).split(/\s+/).filter(Boolean)

const sources = {
  greenhouse: [n => `https://boards-api.greenhouse.io/v1/boards/${n}/jobs`, d => d.jobs?.length],
  ashby: [n => `https://api.ashbyhq.com/posting-api/job-board/${n}`, d => d.jobs?.length],
  lever: [n => `https://api.lever.co/v0/postings/${n}?mode=json`, d => Array.isArray(d) ? d.length : 0],
  smartrecruiters: [n => `https://api.smartrecruiters.com/v1/companies/${n}/postings?limit=1`, d => d.totalFound],
}

const found = [], missing = [], failed = []
const queue = [...new Set(names)]
async function worker() {
  for (let name; (name = queue.shift());) {
    const hits = []
    for (const [source, [url, count]] of Object.entries(sources)) {
      try {
        const r = await fetch(url(name), { signal: AbortSignal.timeout(30000) })
        if (r.status === 404) continue
        if (!r.ok) { failed.push(`${name} ${source} ${r.status}`); continue }
        const jobs = count(await r.json()) || 0
        if (jobs) hits.push({ name, source, jobs })
      } catch (e) { failed.push(`${name} ${source} ${e.name}`) }
    }
    if (hits.length) found.push(...hits)
    else missing.push(name)
  }
}
await Promise.all(Array.from({ length: 8 }, worker))
found.sort((a, b) => a.name.localeCompare(b.name))
await writeFile(new URL('companies.found.json', here), JSON.stringify(found, null, 1))
console.log(`candidates ${new Set(names).size}, companies found ${new Set(found.map(f => f.name)).size}, jobs ${found.reduce((s, f) => s + f.jobs, 0)}`)
console.log('found:', found.map(f => `${f.name}/${f.source}:${f.jobs}`).join(' '))
console.log('missing:', missing.join(' '))
console.log('failed:', failed.join(' | '))
