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
export function resolve(search, fallback, saved = {}) {
  const q = new URLSearchParams(search)
  const requested = q.get('house') || q.get('preset') || q.get('code')
  const lang = [q.get('lang'), saved.lang, fallback, 'de'].find((s) => Object.hasOwn(languages, s))
  let code = normalizeCode(requested || (q.has('lang') ? null : saved.house)) || 'F1'
  let invalid = false
  if (code !== welecjaCode && !builtIn(code) && !custom(code)) {
    invalid = Boolean(requested)
    code = 'F1'
  }
  const classic = code === welecjaCode
  const players = q.get('players') ?? q.get('mod') ?? (requested || q.has('lang') ? null : saved.pack)
  let pack = standard
  if (!classic && players) {
    try { pack = decode(players) } catch { invalid = true }
  }
  return {
    code, classic, lang: classic ? 'pl' : lang, design: builtIn(code) || houses[0],
    pack, cast: JSON.stringify(pack.cast) === JSON.stringify(defaultCast) ? null : pack.cast,
    rules: null,
    invalid,
  }
}
export function link({ code, lang, pack }, params = {}) {
  const qs = new URLSearchParams({ lang, house: code })
  if (code !== welecjaCode && JSON.stringify(pack) !== JSON.stringify(standard)) qs.set('players', encode(pack))
  for (const [k,v] of Object.entries(params)) qs.set(k, v)
  return location.origin + location.pathname + '?' + qs
}
const browser = typeof document !== 'undefined'
export const edition = browser
  ? resolve(location.search, navigator.language.slice(0, 2), { lang: read('lang'), house: read('house'), pack: read('pack') })
  : resolve('?house=' + welecjaCode)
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
