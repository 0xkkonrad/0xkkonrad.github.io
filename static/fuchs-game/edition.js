import { houseCodeFormat, houses, rules, defaultCast, valid, decode, encode } from './config.js'

// Resolve once before creating any meshes, song decks, or a Night. Every edition
// runs the same modules. A Fuks link must ignore all previously selected mods.
export const api = '' // Set to the project's Worker origin when checkout is live.
export async function post(path, data) {
  if (!api) throw Error('Support service unavailable')
  const response = await fetch(api + '/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok) throw Error('Support service unavailable')
  return response.json()
}
export function read(key) {
  try {
    return localStorage.getItem('fuchs.' + key)
  } catch {
    return null
  }
}
export const languages = { de: 'Deutsch', pl: 'Polski', en: 'English', lv: 'Latviešu', et: 'Eesti' }
export const standard = { version: 1, title: '', rules: rules[0], cast: defaultCast }
export const builtIn = (key) => /^F[1-4]$/.test(key) && houses[Number(key[1]) - 1]
export const custom = houseCodeFormat
export function resolve(search, fallback, saved = {}) {
  const q = new URLSearchParams(search)
  const requested = q.get('house') || q.get('preset')
  const lang = [q.get('lang'), saved.lang, fallback, 'de'].find((s) => Object.hasOwn(languages, s))
  let code = requested || (q.has('lang') ? null : saved.house) || (lang === 'pl' ? 'FUKS' : 'F1')
  let invalid = false
  if (code.toUpperCase() === 'FUKS') code = 'FUKS'
  if (code !== 'FUKS' && !builtIn(code) && !custom(code)) {
    invalid = true
    code = 'F1'
  }
  const classic = code === 'FUKS'
  const mod = !classic && (q.has('mod') ? q.get('mod') : requested || q.has('lang') ? null : saved.pack)
  let pack = standard
  if (mod) {
    try { pack = decode(mod) } catch { invalid = true }
  }
  return {
    code, classic, lang: classic ? 'pl' : lang, design: builtIn(code) || houses[0],
    pack, cast: JSON.stringify(pack.cast) === JSON.stringify(defaultCast) ? null : pack.cast,
    rules: JSON.stringify(pack.rules) === JSON.stringify(rules[0]) ? null : pack.rules,
    invalid,
  }
}
export function link({ code, lang, pack }, params = {}) {
  const qs = new URLSearchParams({ lang, house: code })
  if (code !== 'FUKS' && JSON.stringify(pack) !== JSON.stringify(standard)) qs.set('mod', encode(pack))
  for (const [k,v] of Object.entries(params)) qs.set(k, v)
  return location.origin + location.pathname + '?' + qs
}
const browser = typeof document !== 'undefined'
export const edition = browser
  ? resolve(location.search, navigator.language.slice(0, 2), { lang: read('lang'), house: read('house'), pack: read('pack') })
  : resolve('?house=FUKS')
if (custom(edition.code)) {
  try {
    const { config } = await post('load', { code: edition.code })
    if (!valid(config)) throw Error('Invalid house')
    edition.design = config
  } catch {
    edition.invalid = true
    edition.code = 'F1'
  }
}
// A preview sits on top of a real free or signed house. Retain the
// underlying design so exports and "leave preview" keep the right code.
edition.baseDesign = edition.design
if (browser && !edition.classic && new URLSearchParams(location.search).has('preview')) {
  try {
    const draft = JSON.parse(sessionStorage.getItem('fuchs.draft'))
    if (valid(draft)) {
      edition.design = draft
      edition.preview = true
    }
  } catch { edition.invalid = true }
}
