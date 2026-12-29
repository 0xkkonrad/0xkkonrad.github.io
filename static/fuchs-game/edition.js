import { matchingLook, randomLook, readLook } from './looks.js'
import { houseCodeFormat, houses, builtIn, welecjaCode, normalizeCode, defaultCast, valid, decode, encode } from './config.js'

// Resolve the house before creating meshes, song decks or a Night.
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
export const standard = { version: 1, cast: defaultCast }

export const custom = houseCodeFormat
// Keep existing house links valid, including case-sensitive signed codes.
// ?=F4 and ?F4 are convenient when typing an address by hand.
export function requestedCode(q) {
  for (const key of ['code', 'settings', 'house', 'preset', '']) {
    const value = normalizeCode(q.get(key))
    if (value) return value
  }
  for (const [k,v] of q) {
    if (v !== '') continue
    const code = normalizeCode(k)
    if (code === welecjaCode || builtIn(code) || custom(code) || readLook(code)) return code
  }
  return ''
}

const routes = ['editor','design','duo','split','seat','room','about','preview','export','session','saved','players','mod']
export function resolve(search, fallback, saved = {}, roll) {
  const q = new URLSearchParams(search)
  const requested = requestedCode(q)
  const lang = [q.get('lang'), saved.lang, fallback, 'de'].find(s => Object.hasOwn(languages,s))
  const savedHouse = normalizeCode(saved.house)
  // Only fresh menu visits roll. A shared link, stored draft or either
  // split-screen seat must resolve without consulting the random generator.
  const fresh = !!roll && !requested && !routes.some(key => q.has(key)) && savedHouse !== welecjaCode
  const preset = readLook(fresh ? roll() : requested)
  const restore = !requested && (!q.has('lang') || q.has('saved'))
  let code = preset?.code || requested || (restore && savedHouse !== welecjaCode && savedHouse) || 'F1'
  let invalid = false
  if (code !== welecjaCode && !builtIn(code) && !custom(code)) {
    invalid = Boolean(requested)
    code = 'F1'
  }
  const classic = code === welecjaCode
  const players = q.get('players') ?? q.get('mod') ?? (restore && !preset ? saved.pack : null)
  let pack = preset?.pack ?? standard
  if (!classic && players) {
    try { pack = decode(players) } catch { invalid = true }
  }
  return {
    code, classic, lang: classic ? 'pl' : lang, design: builtIn(code) || houses[0],
    pack, cast: JSON.stringify(pack.cast) === JSON.stringify(defaultCast) ? null : pack.cast,
    rules: null, invalid, fresh, look: matchingLook(preset?.look ?? (restore && saved.look), code, pack),
  }
}

export function link({ code, lang, pack, look }, params = {}, share = false) {
  const short = matchingLook(look, code, pack)
  const qs = share || short ? new URLSearchParams({code:short || code}) : new URLSearchParams({lang,house:code})
  if ((share || short) && code !== welecjaCode) qs.set('lang', lang)
  if (!short && code !== welecjaCode && JSON.stringify(pack) !== JSON.stringify(standard)) qs.set('players', encode(pack))
  for (const [k,v] of Object.entries(params)) qs.set(k, v)
  return location.origin + location.pathname + '?' + qs
}

function rollMenu() {
  let previous = ''
  try { previous = sessionStorage.getItem('fuchs.lastLook') || '' } catch {}
  const next = randomLook(previous)
  try { sessionStorage.setItem('fuchs.lastLook',next) } catch {}
  return next
}
const browser = typeof document !== 'undefined'
const saved = browser ? { lang: read('lang'), house: read('house'), pack: read('pack'), look: read('look') } : {}
const fallback = browser ? navigator.language.slice(0, 2) : 'de'
export const edition = browser
  ? resolve(location.search, fallback, saved, rollMenu)
  : resolve('?house=' + welecjaCode)
// Normal preferences stay separate from the temporary Polish game. In
// particular, its standard pair must never overwrite the editor's players.
const linkLanguage = browser && new URLSearchParams(location.search).get('lang')
export const regular = edition.classic ? resolve('', Object.hasOwn(languages, linkLanguage) ? linkLanguage : fallback, saved) : edition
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
    const base = sessionStorage.getItem('fuchs.draftBase')
    if ((!base || base === edition.code) && valid(draft)) {
      edition.design = draft
      edition.preview = true
    }
  } catch { edition.invalid = true }
}
