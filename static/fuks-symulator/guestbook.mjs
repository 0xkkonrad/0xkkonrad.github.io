import { draw } from './rules.mjs'
import { acrossWall, canSign, clamp, distance, stations } from './map.mjs'

// Stable indices are shared with friends. Only the subject goes in the link.
export const guestbookDares = [
  'Narysuj filistra z pamięci. Wąsy obowiązkowe.',
  'Narysuj fuksa z sześcioma kuflami. Ręce ma dwie.',
  'Podpisz się tak, żeby olderman mógł to odczytać.',
  'Narysuj oldermana bez brody.',
  'Lis ukradł mi dekiel. Narysuj portret pamięciowy.',
]
const subjects = ['Portret filistra', 'Sześć kufli', 'Mój podpis', 'Bez brody', 'Lis w deklu']

export function firstSubject(n, requested = n.challenge?.prompt) {
  return Number.isInteger(requested) && requested >= 0 && requested < guestbookDares.length
    ? requested
    : Math.floor(draw(n, 'guestbook', 0) * guestbookDares.length)
}

export function atLectern(n) {
  const desk = stations.guestbook
  return canSign(n) && distance(n.p, desk) <= desk.reach && !acrossWall(n.p, desk)
}

// The pen moves, never the system pointer. Drawing and hovering use the
// identical transform, including when a captured pointer leaves the sheet.
export function nibPosition(rect, x, y, reversed) {
  const u = clamp((x - rect.left) / rect.width)
  const v = clamp((y - rect.top) / rect.height)
  return reversed ? [1 - u, 1 - v] : [u, v]
}

export function entryCaption(prompt, double) {
  return {
    prompt,
    double,
    title: subjects[prompt],
    line: guestbookDares[prompt],
    dare: 'Teraz Twoja kolej, fuksie!',
  }
}

// Keep native paths at full precision. Only sample a copy for publication.
export function inkPoint([x, y]) {
  return Math.min(960, Math.round(x)) + 1024 * Math.round(y)
}

export function compactInk(strokes) {
  if (!strokes.length || strokes.length > 128) return null
  const count = strokes.reduce((n, s) => n + s.points.length, 0)
  const ends = strokes.reduce((n, s) => n + Math.min(s.points.length, 2), 0)
  const ratio = count > 1000 ? (1000 - ends) / (count - ends) : 1
  return strokes.map(({ points }) => {
    if (ratio === 1 || points.length <= 2) return points
    const last = 1 + Math.floor((points.length - 2) * ratio)
    return Array.from({ length: last + 1 }, (_, i) => points[Math.round(i * (points.length - 1) / last)])
  })
}

export function validDrawing(entry) {
  const { ink, prompt, side, day } = entry || {}
  if (!Number.isInteger(prompt) || !guestbookDares[prompt] || (side !== 0 && side !== 1) ||
      typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !Array.isArray(ink) || !ink.length || ink.length > 128) return false
  let count = 0
  for (const line of ink) {
    if (!Array.isArray(line) || !line.length) return false
    count += line.length
    if (count > 1000 || line.some(n => !Number.isInteger(n) || n < 0 || n > 720 * 1024 + 960 || n % 1024 > 960)) return false
  }
  return true
}
