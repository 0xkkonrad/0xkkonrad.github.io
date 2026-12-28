import { edition } from './edition.js'

export const duration = 300
export const shifts = [
  { at: 0, label: 'Otwarcie' },
  { at: 80, label: 'Czas na rundę' },
  { at: 180, label: 'Pełna sala' },
  { at: 270, label: 'Ostatnie zamówienia' },
]
export function shiftAt(elapsed) {
  return elapsed >= shifts[3].at ? 3 : elapsed >= shifts[2].at ? 2 : elapsed >= shifts[1].at ? 1 : 0
}

export const grades = [
  { points: 1000, title: 'Fuks' },
  { points: 2500, title: 'Wzorowy fuks' },
  { points: 5000, title: edition.classic ? 'Duma Welecji' : 'Duma korporacji' },
]

export function clockLeft(seconds) {
  const left = Math.max(0, Math.ceil(duration - seconds))
  return Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
}

export function grade(score, scale = grades) {
  return scale.filter((g) => score >= g.points).length
}
