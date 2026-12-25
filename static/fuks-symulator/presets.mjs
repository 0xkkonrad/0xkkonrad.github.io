import { duration, grades, shiftAt } from './evening.mjs'
import { drinks, recipes } from './service.mjs'
import { secondPot } from './tea.mjs'

const beer = [recipes.light, recipes.dark, recipes.zero]
const kitchen = [...beer, recipes.tea, secondPot]
export const presets = [
  {
    id: 'minute', title: 'Ostatnia minuta', icon: 'foamTall', hint: 'Trzy zamówienia na start',
    seconds: 60, seed: 13691, targets: [600, 1500, 3000],
    opening: ['light', 'light', 'dark'], taps: beer, limit: 32, tempo: 0.54,
  },
  {
    id: 'rush', title: 'Pełna sala', icon: 'shelf', hint: 'Dwa razy więcej zamówień',
    seconds: 180, seed: 19872, targets: [1500, 3500, 6500],
    opening: ['light', 'dark', 'light', 'zero'], taps: beer, limit: 29, tempo: 0.57,
  },
  {
    id: 'morning', title: 'Wczorajszy', icon: 'mugDirty', hint: 'Masz już cztery piwa',
    seconds: 180, seed: 27251, targets: [800, 2000, 4000],
    opening: ['light', 'dark'], taps: drinks, limit: 44, tempo: 0.24,
  },
  {
    id: 'tea', title: 'Angielska herbatka', icon: 'tea', hint: 'Dwa czajniki, połowa sali pije herbatę',
    seconds: 180, seed: 17154, targets: [1000, 2200, 4200],
    opening: ['tea', 'light', 'tea', 'dark'], taps: kitchen, limit: 38, tempo: 0.4,
  },
  {
    id: 'major', title: 'Fuksmajor', icon: 'trophy', hint: 'Wszystkie utrudnienia od startu',
    seconds: 300, seed: 57942, targets: [3000, 6000, 10000],
    opening: ['light', 'dark', 'berry', 'zero'], taps: drinks, limit: 26, tempo: 0.69,
  },
]
for (const preset of presets)
  preset.grades = grades.map(({ title }, i) => ({ title, points: preset.targets[i] }))

// Start later on the wall clock, but keep simulation time and every local deadline based at zero.
export function beginPreset(n, preset) {
  n.preset = preset
  n.unscaled = duration - preset.seconds
  n.shift = n.director.tableShift = shiftAt(n.elapsed)
  n.intro = false
  n.drinks = preset.id === 'morning' ? 4 : 0
  n.director.rung = preset.id === 'major' ? 7 : 2
  n.leakSeen = preset.id === 'minute' || preset.id === 'tea'
  n.introduced = new Set(preset.taps.map(tap => tap.id))
  if (preset.id === 'major') {
    n.introduced.add('darkBerry')
    n.introduced.add('blend')
  }
  Object.assign(n.p, { x: 0.32, z: 7.77, yaw: Math.PI, goal: Math.PI })
  for (const [i, kind] of preset.opening.entries()) {
    const guest = n.people[[12, 15, 6, 8][i]]
    n.order(guest, kind)
    guest.order.limit += 4 * i
    guest.order.end += 4 * i
    n.spawned++
  }
  if (preset.id === 'tea') n.secondKettle = { phase: 'idle' }
  n.next = 4
}
