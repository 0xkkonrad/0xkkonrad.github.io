export const houses = [
  ['#215649', '#f8dfa2', '#912f36', '#365556'],
  ['#263959', '#f9edd3', '#ac4238', '#4b586c'],
  ['#782443', '#eed594', '#23312b', '#61303b'],
  ['#246478', '#ddddde', '#131929', '#2e4a60'],
].map(([a, b, c, wall], i) => ({ colors: [a, b, c], wall, house: i + 1, hat: i + 1, shield: 1 + (i % 3) }))
export const rgb = (s) => typeof s === 'string' && /^#[a-fA-F0-9]{6}$/.test(s)
export function valid(d) {
  return !!(
    d &&
    Array.isArray(d.colors) &&
    d.colors.length === 3 &&
    [...d.colors, d.wall].every(rgb) &&
    [d.hat, d.house].every((i) => [1, 2, 3, 4].includes(i)) &&
    [1, 2, 3].includes(d.shield)
  )
}

export const rules = [
  { seconds: 300, speed: 100, patience: 100, spills: true, music: true },
  { seconds: 420, speed: 100, patience: 160, spills: false, music: true },
  { seconds: 120, speed: 110, patience: 70, spills: true, music: false },
  { seconds: 180, speed: 145, patience: 100, spills: true, music: true },
]
export const defaultCast = [
  { name: '', id: 9, jacket: '#26374c' },
  { name: '', id: 3, jacket: '#86383c' },
]
export const beards = ['none','pencil','curl','handlebar','walrus','horseshoe','chops','goatee','beard','fork','shovel']
export const frames = ['none','round','square','gold','monocle','pince','cat']
export function cleanProfile(p) {
  const clean = { name:p.name.trim(), id:p.id, jacket:p.jacket }
  for (const k of ['hair','tie','beard','glasses']) if (Object.hasOwn(p,k)) clean[k]=p[k]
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
    (p.hair === undefined || rgb(p.hair)) && (p.tie === undefined || rgb(p.tie)) &&
    (p.beard === undefined || beards.includes(p.beard)) &&
    (p.glasses === undefined || frames.includes(p.glasses))
  )
}
export function validRules(r) {
  const within = (n, l, h) => Number.isInteger(n) && n >= l && n <= h
  return !!(
    r &&
    within(r.seconds, 60, 600) &&
    within(r.speed, 70, 160) &&
    within(r.patience, 60, 200) &&
    typeof r.spills === 'boolean' &&
    typeof r.music === 'boolean'
  )
}
export function packValid(p) {
  return (
    p?.version === 1 &&
    validRules(p.rules) &&
    Array.isArray(p.cast) &&
    p.cast.length === 2 &&
    p.cast.every(profile) &&
    typeof p.title === 'string' &&
    p.title.length <= 32 &&
    !/[<>\u0000-\u001f]/.test(p.title)
  )
}
export function encode(pack) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(pack))))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}
export function decode(s) {
  if (!s || s.length > 2048) throw Error()
  const p = JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)),
    ),
  )
  if (!packValid(p)) throw Error()
  p.cast = p.cast.map(cleanProfile)
  return p
}
