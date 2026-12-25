export const duration = 300
export const grades = [
  { points: 1000, title: 'Zaliczone' },
  { points: 2500, title: 'Wzorowy fuks' },
  { points: 5000, title: 'Fuks nad fuksy' },
]

export function clockLeft(seconds) {
  const left = Math.max(0, Math.ceil(duration - seconds))
  return Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
}

export function grade(score) {
  return grades.filter((g) => score >= g.points).length
}
