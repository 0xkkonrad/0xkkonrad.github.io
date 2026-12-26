import { angle, bearing, chatReach, collide, distance, guests } from './map.mjs'
import { bell, gardenBounds } from './garden.mjs'
import { pulse } from './motion.mjs'

// A few guests have gone out for air by the time the scorecard closes.
// They take their own portraits and regalia with them.
const outdoors = [4, 6, 9, 13, 16]
const north = -3.09, south = 4.65
const west = [[-5.31, north], [-2, north], [-2, south], [-5.31, south]]
const centre = [[-2, north], [2, north], [2, south], [-2, south]]
const east = [[2, north], [5.24, north], [5.24, south], [2, south]]

// Join a circuit of the tables from the guest's seat. The presidium has
// to go around the ends of the high table before joining either aisle.
function circuit(g) {
  const x = g.seatX
  const side = g.id < 3 ? (g.id === 0 ? -1 : 1) : Math.sign(x)
  const outer = Math.abs(x) > 4
  const path = outer || g.id < 3 || g.id % 3 === 0 ? (side < 0 ? west : east) : centre
  const lane = side * (outer ? 5 : 2)
  const end = g.seatZ < 1 ? north : south
  const at = path.findIndex(([a, b]) => Math.round(a) === lane && b === end)
  const way = path.map((_, i) => path[(at + (g.id % 2 ? i : -i) + 4) % 4])
  if (g.id < 3) way.unshift([side * 3.42, -5.86], [side * 3.42, north])
  else if (!outer) way.unshift([lane, g.seatZ])
  return way
}

function join(g, path, pause) {
  g.stand = true
  g.roaming = { party: true, path, next: 0, loop: path.length - 4, pause, visits: 0 }
  g.walkSpeed = g.walkPhase = 0
  g.walkYaw = g.look
}

export function openParty(n) {
  n.afterparty = true
  n.closing = undefined
  n.block = n.roamer = n.story = n.windowWalk = null
  for (const g of n.people) {
    Object.assign(g, {
      x: g.seatX, z: g.seatZ, present: !outdoors.includes(g.id), stand: true,
      order: null, dropped: null, roaming: null, blocking: false, closingWindow: false,
      glass: 0, buzz: 0, until: 0, sleepUntil: 0, slideAt: -Infinity, applaudUntil: 0,
    })
    if (g.present) join(g, circuit(g), g.id === 1 ? 2 : (g.id * 0.79) % 2.8)
  }
}

function visitors() {
  const front = [[-2, 5], [-4.1, 9], [-1.9, 13], [0, 14.6], [1.9, 13], [4.1, 9], [2.4, 5.8], [0, 4.65]]
  const rear = [[-3.63, -17.5], [0, -21.2], [3.63, -17.5], [0, -13.8]]
  return outdoors.map((id, i) => {
    const path = i < 3 ? front : rear
    const at = [0, 3, 6, 0, 2][i]
    const [x, z] = path[at]
    const g = { ...guests[id], x, z, id, reach: chatReach, present: true, toastAt: -Infinity, wetAt: -Infinity }
    join(g, path, 0.3 * i)
    g.roaming.loop = 0
    g.roaming.next = (at + 1) % path.length
    return g
  })
}

// Keep a guest's reply with his seat, wherever he walks after midnight.
const greetings = [
  'Fuksie, dziś to ja ci naleję.',
  'Za moich czasów kufle były cięższe.',
  'Poznajesz mnie bez kufla?',
  'Ktoś widział mój drugi but?',
  'Lis też się wpisał. Łapą.',
  'Plama? To taki wzór.',
  'Wyszedłem na chwilę. Który dziś mamy?',
  'Mój bas jeszcze siedzi przy stole.',
  'To był ostatni. Teraz już naprawdę.',
  'Ciii… wiewiórka śpi mi w deklu.',
  'Mam czkawkę w rytmie walca.',
  'Ja tylko sprawdzałem, czy stół równy.',
  'Nikt nie widział. Poza fotografem.',
  'Do fontanny wrzuca się grosz, nie kufel!',
  'Kto dopisał tę zwrotkę o mnie?',
  'Śpiewnik otwarty. Oczy mniej.',
  'Rybki też proszą o dokładkę.',
  'Klawisz się klei. Zgadnij, od czego.',
]
const replies = {
  bow: ['Kłaniam się niżej!', 'Do następnej knajpy!', 'Chapeau bas, fuksie!'],
  sing: ['Fa, la, la… Wyżej, fuksie!', 'Ty basem, ja jak umiem!', 'Fiduuucit!'],
}

function gesture(g) {
  const turn = g.chatCount || 0
  if (turn % 3 === 0) return 'wave'
  return (g.id + turn) % 2 ? 'bow' : 'sing'
}

const verbs = { wave: 'Zagadaj', bow: 'Ukłon', sing: 'Zaśpiewaj' }
export const chatVerb = g => verbs[gesture(g)]

export function gardenChat(walk, goal = walk.goal) {
  if (!walk.visitors || walk.speech || walk.recovery || walk.snowball) return
  let best
  for (const obj of walk.visitors) {
    const gap = distance(walk.p, obj)
    if (gap > chatReach) continue
    if (obj === goal) return { type: 'chat', obj }
    const rank = gap - .43 * Math.cos(bearing(walk.p, obj))
    if (!best || rank < best.rank) best = { type: 'chat', obj, rank }
  }
  return best
}

export function greet(state, g) {
  if (!state.afterparty || !g?.roaming?.party || !g.present || state.snowball || state.recovery ||
      state.speech || distance(state.p, g) > chatReach) return
  const kind = gesture(g)
  const turn = g.chatCount || 0
  g.chatCount = turn + 1
  g.reply = kind
  state.greetedAt = g.chatAt = state.t
  g.words = kind === 'wave' ? greetings[g.id] : replies[kind][(g.id + Math.floor(turn / 3)) % replies[kind].length]
  g.until = state.t + 2.8
  state.lastCall = g.id
  const yaw = Math.atan2(g.x - state.p.x, state.p.z - g.z)
  if (state.outside) state.p.yaw = yaw
  else state.p.goal = yaw
  if (kind === 'sing') {
    for (const other of state.outside ? state.visitors : state.people)
      if (other.present && distance(g, other) < 3.2) other.chorusUntil = Math.max(other.chorusUntil || 0, state.t + 2.3)
    state.effect?.('flourish', 4)
  } else state.effect?.(kind === 'bow' ? 'applause' : 'chuckle', .65)
}

// Give the fuks right of way. A slight sidestep lets two walkers meet
// head-on without freezing in an aisle or pushing an idle player along.
function yieldTo(g, other, radius) {
  const dx = g.x - other.x, dz = g.z - other.z
  const d = Math.hypot(dx, dz)
  if (d >= radius) return
  const amount = (radius - d) / (d || 1)
  g.x += d ? (dx - dz * .32) * amount : radius
  g.z += (dz + dx * .32) * amount
}

export function stepParty(state, dt) {
  if (!state.afterparty || !(dt > 0)) return
  if (state.greetedAt != null && !state.snowSalute) {
    const age = state.t - state.greetedAt
    state.salute = pulse(age, 0, .18, .64, .29)
    if (age >= 1.12) state.greetedAt = null
  }
  const people = state.outside ? (state.visitors ??= visitors()) : state.people
  for (const g of people) {
    if (!g.present) continue
    const trip = g.roaming
    // The two walkers by the fountain come up opposite sides of the bell.
    // Rejoin their circuit on the pavilion side of the water.
    if (trip.approach && state.t >= state.choirUntil) {
      trip.approach = null
      trip.next = trip.path.findIndex(([, z]) => z < -20)
    }
    const cue = trip.approach
    const x = cue ? cue.x : trip.path[trip.next][0]
    const z = cue ? cue.z : trip.path[trip.next][1]
    const dx = x - g.x, dz = z - g.z
    const gap = Math.hypot(dx, dz)
    const fromX = g.x, fromZ = g.z
    const hit = state.t - (g.snowHitAt ?? -Infinity) < 1.2
    let look = Math.atan2(dx, dz)
    const chatting = g.until > state.t && distance(state.p, g) < 3
    if ((!cue && trip.pause > 0) || hit || chatting) {
      trip.pause -= dt
      look = hit || chatting ? Math.atan2(state.p.x - g.x, state.p.z - g.z) : trip.facing ?? g.look
    } else if (cue && gap < .24) {
      if (cue.next) trip.approach = cue.next
      else look = Math.atan2(bell.x - g.x, bell.z + 1.7 - g.z)
    } else if (!cue && (gap < .4 || (gap < 1.05 && Math.hypot(x - state.p.x, z - state.p.z) < .91))) {
      if (trip.next >= trip.loop && (trip.visits++ + g.id) % 3 === 0) {
        trip.pause = 1.3 + ((g.id + trip.visits) % 5) * 0.55
        trip.facing = Math.atan2(-g.x, (state.outside ? (g.z < 0 ? -17.5 : 9) : 0) - g.z)
      }
      if (++trip.next === trip.path.length) trip.next = trip.loop
    } else {
      const rate = cue ? 2.5 : (g.rank === 'filister' ? .69 : .91) + (g.id % 4) * .057
      const step = Math.min(1, dt * rate / gap)
      g.x += dx * step
      g.z += dz * step
    }
    for (const other of people) if (other !== g && other.present) yieldTo(g, other, .76)
    yieldTo(g, state.p, .84)
    if (state.outside) gardenBounds(g, state.winter)
    else collide(g, [], state.helper)
    const travelled = Math.min(Math.hypot(g.x - fromX, g.z - fromZ), dt * 1.6)
    g.walkSpeed += (travelled / dt - g.walkSpeed) * (1 - Math.exp(-11 * dt))
    g.walkPhase += travelled * 5.2
    g.walkYaw += angle(look - g.walkYaw) * (1 - Math.exp(-6 * dt))
  }
}
