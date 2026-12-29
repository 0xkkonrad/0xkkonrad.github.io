export const houses = [
  ['#215649', '#f8dfa2', '#912f36', '#365556'],
  ['#263959', '#f9edd3', '#ac4238', '#4b586c'],
  ['#782443', '#eed594', '#23312b', '#61303b'],
  ['#246478', '#ddddde', '#131929', '#2e4a60'],
  ['#792834', '#e7cc88', '#193655', '#384759'],
  ['#164941', '#fdf1db', '#bc3330', '#6a4532'],
  ['#1e4777', '#fff7df', '#f0b22f', '#365c69'],
  ['#125862', '#ffe8c9', '#b95a31', '#32534b'],
].map(([a, b, c, wall], i) => ({ colors: [a, b, c], wall, house: i + 1, hat: 1 + (i % 4), shield: 1 + (i % 3) }))
export const houseIds = houses.map(d => d.house)
export const welecjaCode = 'Welecja'
export function normalizeCode(key) {
  const value = typeof key === 'string' ? key.trim() : ''
  if (value.toLowerCase() === welecjaCode.toLowerCase()) return welecjaCode
  return /^f\d+$/i.test(value) ? value.toUpperCase() : value
}
const presets = new Map(houses.map(d => ['F' + d.house, d]))
export const builtIn = key => presets.get(key)
export const rgb = (s) => typeof s === 'string' && /^#[a-fA-F0-9]{6}$/.test(s)
// The order of these optional fields is part of the H2 house code.
export const housePaints = ['plaster','roof','trim','floor','wood','cloth','crown']
export const houseOptions = {
  // Keep the retired division byte in place so existing H2 codes still decode.
  flag:[1,2,3], banners:[1,2,3], division:[1,2,3,4], rim:[1,2,3],
  braid:['house','gold','silver','plain'], emblem:['auto','none','star','rosette','zirkel'],
}
export const houseCodeFormat = key => typeof key === 'string' && /^(?:H1-[A-Za-z0-9_-]{60}|H2-[A-Za-z0-9_-]{98})$/.test(key)
export function valid(d) {
  return !!(
    d &&
    Array.isArray(d.colors) &&
    d.colors.length === 3 &&
    [...d.colors, d.wall].every(rgb) &&
    [1, 2, 3, 4].includes(d.hat) && houseIds.includes(d.house) &&
    [1, 2, 3].includes(d.shield) &&
    housePaints.every(k=>d[k] === undefined || rgb(d[k])) &&
    Object.entries(houseOptions).every(([k,options])=>d[k] === undefined || options.includes(d[k]))
  )
}

export const defaultCast = [
  { name: '', id: 9, jacket: '#26374c' },
  { name: '', id: 3, jacket: '#86383c' },
]
export const beards = ['none','pencil','curl','handlebar','walrus','horseshoe','chops','goatee','beard','fork','shovel']
export const frames = ['none','round','square','gold','monocle','pince','cat']
// Shared by the character builder and player links. All additions
// to the v1 outfit are optional so earlier character links stay playable.
export const styles = {
  model: ['man','woman'],
  build: ['slim','regular','broad','stout'],
  stature: ['short','medium','tall'],
  jaw: ['round','square','long','sharp'],
  nose: ['button','chisel','hawk','red'],
  gaze: ['merry','firm','worried','cocky','startled','arch','sleepy'],
  smile: ['grin','laugh','smirk','gap','o','frown'],
  scar: ['none','left','right','temple','pair'],
  hairstyle: ['crop','part','curls','bob','braid','bun'],
  glasses: frames, beard: beards,
  neck: ['bow','tie','ribbon'],
  cap: ['house','teller','embroidered','barrel','sturmer','bieder','baltic','black','beret','none'],
  braid: houseOptions.braid,
  emblem: houseOptions.emblem,
  tilt: [-.26,-.13,0,.13,.26],
  band: ['fox','single','repeat','tricolour','folded','bow','pin','arm','none'],
  metal: ['gold','silver'],
  bandSide: ['right','left'],
  zipfel: ['none','single','pair'],
}
export const societies = ['men','women','mixed']
const tones = ['skin','hair','tie','crown']
const optional = [...tones, ...Object.keys(styles)]
export function cleanProfile(p) {
  const clean = { name:p.name.trim(), id:p.id, jacket:p.jacket }
  for (const k of optional) if (Object.hasOwn(p,k) && p[k]!==undefined) clean[k]=p[k]
  return clean
}
export function profile(p) {
  return !!(
    p &&
    typeof p.name === 'string' &&
    p.name.length <= 16 &&
    !/[<>\u0000-\u001f]/.test(p.name) &&
    Number.isInteger(p.id) &&
    p.id >= 0 &&
    p.id < 19 &&
    rgb(p.jacket) &&
    tones.every(k => p[k] === undefined || rgb(p[k])) &&
    Object.keys(styles).every(k => p[k] === undefined || styles[k].includes(p[k]))
  )
}
export function packValid(p) {
  return (
    p?.version === 1 &&
    (p.society === undefined || societies.includes(p.society)) &&
    Array.isArray(p.cast) &&
    p.cast.length === 2 &&
    p.cast.every(profile)
  )
}
export function encode(pack) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(pack))))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}
export function decode(s) {
  if (!s || s.length > 4096) throw Error()
  const p = JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)),
    ),
  )
  if (!packValid(p)) throw Error()
  // Keep the characters from earlier saves. Their shift settings are retired.
  return {version: 1, cast: p.cast.map(cleanProfile), ...(p.society ? {society:p.society} : {})}
}
