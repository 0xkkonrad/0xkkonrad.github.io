import { draw } from './rules.mjs'
import { acrossWall, canSign, clamp, distance, stations } from './map.mjs'

// Stable indices are shared with friends. Only the subject goes in the link.
export const guestbookDares = [
  'Narysuj filistra z pamięci. Wąsy obowiązkowe.',
  'Narysuj fuksa z sześcioma kuflami. Ręce ma dwie.',
  'Podpisz się tak, żeby olderman mógł to odczytać.',
  'Narysuj oldermana bez brody. Nikomu nie pokażę.',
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
