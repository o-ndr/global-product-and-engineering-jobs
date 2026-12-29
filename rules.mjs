// Decides which jobs are on the board, and in which of the three groups: product, engineering or ai.
// The board is for senior people, so coordinator, specialist, vendor and support jobs are left out.

import { readFileSync } from 'node:fs'
// hidden.json lists jobs that a person removed from the board, with the reason.
const hidden = JSON.parse(readFileSync(new URL('hidden.json', import.meta.url), 'utf8'))

// Words that name the field.
const field = /locali[sz]ation|internationali[sz]ation|globali[sz]ation|multilingual|multi-lingual|\bi18n\b|\bl10n\b|\bg11n\b|machine translation/i
const words = /\bi18n\b|\bl10n\b|\bg11n\b|internationali[sz]ation|locali[sz]ation|globali[sz]ation|multilingual|multi-lingual|machine translation|low-resource languages/gi

// Job families.
const product = /product (manager|lead|owner|designer|director|management)|(director|head|vp|vice president)\b.{0,20}\bproduct\b/i
const engineer = /engineer|developer|architect/i
const research = /research|scientist|machine learning|technical staff|\bAI\b/i

// Seniority, read from the title.
const senior = /\b(senior|sr|staff|principal|lead|head|director|vp|vice president|group)\b|manager|technical staff/i
const top = /\b(staff|principal|lead|head|director|vp|vice president)\b|engineering manager/i
const junior = /\b(junior|associate|assistant|coordinator|specialist|intern|apprentice|graduate|new grad|entry)\b|project manager|\bQA\b/i

const out = /translator|proofread|interpreter|annotator|evaluators?\b|auditor|\btutor|account (executive|manager)|\bsales|customer (success|service|support)|marketing|solutions? (engineer|consultant|architect)|recruit|training|learning (designer|experience)|speakers?\b|counsel|legal|attorney|security|language manager|public sector|life sciences|merchandising|renewals|supply|project lead|in test\b/i
// "Localization" in robotics means finding the position of a vehicle.
const robot = /\bmapping\b|\bSLAM\b|lidar|perception|calibration|autonom(y|ous)|robot/i

export function select(job, company) {
  const { title } = job
  if (hidden.some(h => h.company === (company.label || company.name) && h.title === title.trim())) return null
  // Ads older than one year are left out, because companies often forget them.
  if (job.date && Date.now() - Date.parse(job.date) > 365 * 864e5) return null
  if (out.test(title) || junior.test(title) || robot.test(title)) return null

  // "Multilingual development" means several programming languages.
  const text = job.text.replace(/multilingual (development|programming|engineering|environment)/gi, 'polyglot $1')
  const found = (text.match(words) || []).map(w => w.toLowerCase().replace('isation', 'ization').replace('multi-', 'multi'))
  const languageAI = found.filter(w => /multilingual|machine translation|low-resource/.test(w)).length
  const first = text.search(words)
  const pick = group => ({ group, count: found.length, around: first < 0 ? '' : text.slice(Math.max(0, first - 110), first + 150).trim() })

  // 1. The title names the field.
  if (field.test(title)) {
    if (research.test(title)) return pick('ai')
    if (engineer.test(title)) return pick('engineering')
    return senior.test(title) ? pick('product') : null
  }
  if (!senior.test(title)) return null
  // 2. Product managers, product designers and product leaders for international markets.
  if (product.test(title) && /\binternational\b|\bglobal\b|expansion|new markets/i.test(title)) return pick('product')
  // 3. Engineering leaders and staff engineers for international products.
  if (engineer.test(title) && /\binternational\b/i.test(title) && top.test(title)) return pick('engineering')
  // 4. The description names the field several times.
  if (robot.test(text) && !/i18n|l10n|internationali|multilingual/i.test(text)) return null
  if (research.test(title) && languageAI >= 2) return pick('ai')
  if (product.test(title) && found.length >= 2) return pick('product')
  if (engineer.test(title) && found.length >= 4) return pick('engineering')
  return null
}
