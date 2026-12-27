import { rules } from './config.js'
import { clamp, guests, seats, collide, place, path, distance, acrossWall } from './map.mjs'
import { ServicePace } from './pace.mjs'
import { sweep, beginTiming, targetBand } from './timing.mjs'

// Host only: routing and pace history never need to cross the wire.
const engines = new WeakMap()
export function start(count = 1, mod = rules[0], outside = false, seed = Math.floor(Math.random() * 65535)) {
  const s = {
    seed,
    mod,
    outside,
    kettle: { phase: 'idle' },
    time: mod.seconds,
    t: 0,
    served: 0,
    clean: 8,
    score: 0,
    combo: 0,
    best: 0,
    miss: 0,
    pace: 0.1,
    phase: 'play',
    pressure: 0,
    orders: [],
    pools: [],
    event: null,
    next: 24,
    acts: 0,
    songs: 0,
    serial: 0,
    players: Array.from({ length: count }, (_, i) => ({
      x: count === 1 ? 0 : i ? 1.16 : 0,
      z: outside ? 2 : 8,
      angle: 0,
      walk: false,
      hands: [],
      dirty: 0,
      perfect: 0,
      points: 0,
      served: 0,
      flash: 0,
      note: '',
      recovery: 0,
      dash: 0,
      slip: 0,
      aim: -1,
      busy: null,
    })),
  }
  engines.set(s, { pace: new ServicePace(), paths: s.players.map(() => []), spare: 0 })
  add(s, outside ? 0 : 6, 0)
  add(s, outside ? 1 : 13, 1)
  if (count === 2) add(s, outside ? 2 : 1, 2)
  return s
}
function add(s, seat, drink) {
  const id = ++s.serial
  const free = seats(s.outside)
    .map((_, i) => i)
    .filter((i) => !s.orders.some((o) => o.seat === i))
  if (!free.length) return
  const choose = (k, n) => Math.floor(((((Math.sin(s.seed + id * k) * 19983) % 1) + 1) % 1) * n)
  seat ??= free[choose(93, free.length)]
  const types = s.pressure < 0.24 ? 3 : s.pressure < 0.45 ? 4 : 5
  drink ??= choose(29, types)
  const limit = ((35 - 19 * s.pressure + 3 * s.orders.length) * s.mod.patience) / 100
  s.orders.push({ id, seat, drink, limit, end: s.t + limit })
}
function mark(p, note) {
  p.note = note
  p.flash = 1.45
}
function award(s, p, n) {
  s.score += n
  p.points += n
  mark(p, '+' + n)
}
function lose(s) {
  s.miss++
  s.combo = 0
  const engine = engines.get(s)
  engine.pace.record(-1)
  engine.spare = Math.max(0, engine.spare - 1)
}
export function reach(s, p, id) {
  const d = place(s.outside, id)
  if (!d) return false
  if (id < 6) return distance(p, d) < (s.outside ? 1.27 : 1.04)
  if (s.outside) return distance(p, d) < 1.86
  const g = guests[id - 6]
  return !acrossWall(p, g) && distance(p, g) < 3.15
}
export function nearest(s, p) {
  const ids = [0, 1, 2, 3, 4, 5, ...s.orders.map((o) => o.seat + 6)]
  const value = (id) =>
    distance(p, place(s.outside, id)) -
    (id >= 6 && p.hands.some((h) => s.orders.some((o) => o.seat === id - 6 && o.drink === h.drink)) ? 4 : 0)
  return ids.filter((id) => reach(s, p, id)).sort((a, b) => value(a) - value(b))[0] ?? -1
}
function startAction(s, p, id) {
  if (id < 0 || !reach(s, p, id)) return mark(p, 'range')
  if (id === 5) {
    const washed = p.dirty
    p.dirty = 0
    // Empty unwanted glasses to make room while retaining useful orders.
    const wanted = s.orders.map((o) => o.drink)
    const before = p.hands.length
    p.hands = p.hands.filter((h) => {
      const i = wanted.indexOf(h.drink)
      if (i < 0) return false
      wanted.splice(i, 1)
      return true
    })
    s.clean += washed + before - p.hands.length
    if (washed) award(s, p, washed * 3)
    else mark(p, 'clean')
    return
  }
  const pos = id < 6 ? place(s.outside, id) : seats(s.outside)[id - 6]
  p.angle = id < 6 ? 0 : Math.atan2(pos.x - p.x, pos.z - p.z)
  const order = s.orders.find((o) => o.seat === id - 6)
  if (id === 3) {
    if (!p.hands.some((h) => h.drink === 0)) return mark(p, 'base')
    // Finish the lager in hand with raspberry syrup at the red pump.
    p.busy = { id, timing: beginTiming(s), duration: 0.94, syrup: true }
    p.walk = false
    return
  }
  if (id < 6) {
    if (p.hands.length >= 3) return mark(p, 'full')
    if (!s.clean) return mark(p, 'wash')
    if (id === 4) {
      if (s.kettle.phase === 'idle') {
        s.kettle = { phase: 'heating', readyAt: s.t + 3.6, boilAt: s.t + 15 }
        return mark(p, 'boil')
      }
      if (s.kettle.phase === 'heating') return mark(p, 'boil')
      s.kettle = { phase: 'idle' }
    }
    s.clean--
  } else {
    if (!order || !p.hands.some((h) => h.drink === order.drink)) return mark(p, 'match')
    if (p.dirty >= 4) return mark(p, 'wash')
  }
  p.busy = {
    id,
    order: order?.id ?? 0,
    timing: beginTiming(s),
    duration: id >= 6 ? 0.92 : id === 1 ? 1.46 : id === 2 ? 0.8 : 1.22,
  }
  p.walk = false
}
export function gauge(s, p) {
  const b = p.busy,
    pass = b.id >= 6
  return targetBand(
    s,
    b.timing,
    sweep((s.t - b.timing.at) / b.duration),
    pass ? 'pass' : b.syrup ? 'berry' : b.id === 1 ? 'dark' : 'light',
    pass ? 0.58 : b.syrup ? 0.42 : 0.71,
  )
}
function release(s, p, auto) {
  const { id, order, syrup } = p.busy
  const shot = gauge(s, p)
  p.busy = null
  const hit = !auto && Math.abs(shot.error) <= shot.width
  const perfect = !auto && shot.perfect
  if (!auto && !hit) {
    // Cutting the action short costs more time than letting it finish.
    p.recovery = Math.max(0, 1.35 - shot.power)
    mark(p, 'slow')
  }
  if (syrup) {
    const base = p.hands.find((h) => h.drink === 0)
    base.drink = 3
    base.perfect = base.perfect && perfect
    if (hit) award(s, p, perfect ? 10 : 4)
    else if (auto) mark(p, 'ready')
    return
  }
  if (id < 6) {
    p.hands.push({ drink: id, perfect })
    if (hit) award(s, p, perfect ? 8 : 3)
    else if (auto) mark(p, 'ready')
    return
  }
  const o = s.orders.find((o) => o.id === order)
  if (!o) return mark(p, 'late')
  const [mug] = p.hands.splice(
    p.hands.findIndex((h) => h.drink === o.drink),
    1,
  )
  s.orders.splice(s.orders.indexOf(o), 1)
  p.dirty++
  p.served++
  s.served++
  s.combo++
  s.best = Math.max(s.best, s.combo)
  const bonus = (hit ? 6 : 0) + (perfect ? 12 : 0) + (mug.perfect ? 5 : 0) + p.hands.length * 4
  if (perfect) p.perfect++
  award(s, p, 10 + Math.min(s.combo - 1, 12) + bonus)
  p.pass = { x: p.x, z: p.z, seat: o.seat, at: s.t }
  const engine = engines.get(s)
  engine.pace.delivery(s, o, perfect, mug)
  engine.spare += clamp((o.end - s.t) / o.limit + 0.14) * (1.3 - s.pressure * 0.4)
  if (s.mod.spills && s.pools.length < 3 && engine.spare >= 2.6 && !auto && !hit) {
    s.pools.push({ x: p.x, z: p.z, at: s.t })
  }
}
function ritual(s, inputs, dt) {
  const e = s.event
  e.left -= dt
  for (const [i, p] of s.players.entries()) {
    if (e.picks[i] != null) continue
    const a = inputs[i]
    if (e.song != null) {
      if (Number.isInteger(a?.choice) && a.choice >= 0 && a.choice < 3) e.picks[i] = a.choice === e.answer
    } else if (a?.a) e.picks[i] = Math.abs(sweep((e.total - e.left) / 1.3) - 0.63) < 0.17
  }
  if (e.left > 0 && s.players.some((p, i) => e.picks[i] == null)) return
  s.players.forEach((p, i) => (e.picks[i] ? award(s, p, 35) : mark(p, 'late')))
  if (e.song != null && e.picks.some(Boolean)) s.songs++
  s.next = s.t + Math.max(19, 38 - 20 * s.pressure)
  s.event = null
}
function move(s, p, a, i, dt) {
  const paths = engines.get(s).paths
  p.dash = Math.max(0, p.dash - dt)
  p.slip = Math.max(0, p.slip - dt)
  p.recovery = Math.max(0, p.recovery - dt)
  if (p.slip > 0 || p.recovery > 0) {
    if (a.go != null) p.queued = a.go
    return
  }
  if (p.busy) {
    if (a.go != null && a.go !== p.busy.id) p.queued = a.go
    if (a.a || a.go === p.busy.id) release(s, p, false)
    else if (s.t - p.busy.timing.at >= p.busy.duration) release(s, p, true)
    return
  }
  if (a.pass && s.players.length === 2) {
    const partner = s.players[1 - i]
    if (distance(p, partner) > 4.4 || (!s.outside && acrossWall(p, partner))) return mark(p, 'range')
    if (partner.busy || partner.slip || partner.hands.length === 3) return mark(p, 'full')
    if (p.hands.length) {
      partner.hands.push(p.hands.shift())
      mark(p, 'sent')
      mark(partner, 'ready')
      p.toss = { x: p.x, z: p.z, at: s.t }
    }
    return
  }
  let x = a.x || 0,
    z = a.z || 0
  if (x || z || a.a) {
    p.aim = -1
    paths[i] = []
    delete p.queued
  }
  // The next ticket can arrive while running to a tap, not just during a pour.
  if (p.aim >= 0 && p.aim < 5 && a.go >= 6 && s.orders.some((o) => o.seat === a.go - 6 && o.drink === p.aim)) {
    p.queued = a.go
    return
  }
  let target = a.go
  if (target != null || a.floor) delete p.queued
  else if (p.aim < 0) {
    target = p.queued
    delete p.queued
  }
  if (target === 3 && !p.hands.some((h) => h.drink === 0)) {
    mark(p, 'base')
    target = 0
  }
  if (target != null) {
    const dest = place(s.outside, target)
    if (dest) {
      p.aim = target
      paths[i] = path(p, dest, s.outside)
      p.stuck = 0
    }
  } else if (a.floor) {
    p.aim = -1
    paths[i] = path(p, a.floor, s.outside)
    p.stuck = 0
  }
  const route = paths[i]
  let stride = (dt * 4.85 * s.mod.speed) / 100
  if (a.dash && p.dash === 0) p.dash = 0.85
  if (p.dash > 0.63) stride *= 2.15
  if (route.length) {
    const point = route[0]
    x = point.x - p.x
    z = point.z - p.z
    const gap = Math.hypot(x, z)
    if (gap <= stride + 0.003) {
      route.shift()
      stride = gap
    }
  }
  const d = Math.hypot(x, z)
  p.walk = d > 0.001
  if (p.walk) {
    const before = { x: p.x, z: p.z }
    p.angle = Math.atan2(x, z)
    p.x += (x * stride) / d
    p.z += (z * stride) / d
    if (s.outside) {
      p.x = clamp(p.x, -5.7, 5.7)
      p.z = clamp(p.z, -3, 3)
    } else collide(p, guests)
    if (route.length) {
      p.stuck = distance(before, p) < stride * 0.18 ? p.stuck + dt : 0
      if (p.stuck > 0.32) {
        route.length = 0
        p.aim = -1
        mark(p, 'range')
      }
    }
    const pool = s.pools.find((o) => distance(p, o) < 0.54 && s.t - o.at > 0.8)
    if (pool) {
      s.pools.splice(s.pools.indexOf(pool), 1)
      p.slip = 0.85
      p.walk = false
      p.dash = 0
      if (p.hands.length && p.dirty < 4) {
        p.hands.pop()
        p.dirty++
        lose(s)
      }
      mark(p, 'slip')
      return
    }
  }
  if (!route.length && p.aim >= 0) {
    const id = p.aim
    p.aim = -1
    startAction(s, p, id)
  } else if (a.a) startAction(s, p, nearest(s, p))
}
export function step(s, inputs, dt) {
  if (s.time <= 0) return
  if (s.event) {
    ritual(s, inputs, dt)
    return
  }
  s.time = Math.max(0, s.time - dt)
  s.t += dt
  if (s.t >= s.kettle.boilAt) s.kettle = { phase: 'idle' }
  else if (s.t >= s.kettle.readyAt) s.kettle.phase = 'ready'
  const engine = engines.get(s)
  engine.pace.update(s)
  s.pressure = engine.pace.tempo(s)
  for (const o of s.orders.slice())
    if (o.end < s.t) {
      s.orders.splice(s.orders.indexOf(o), 1)
      lose(s)
    }
  s.pools = s.pools.filter((o) => s.t - o.at < 18)
  s.players.forEach((p, i) => {
    p.flash = Math.max(0, p.flash - dt)
    move(s, p, inputs[i] || {}, i, dt)
  })
  const limit = Math.min(seats(s.outside).length, 1 + s.players.length + Math.floor(s.pressure * 3))
  while (s.orders.length < limit) add(s)
  if (s.mod.spills && s.t >= s.next - 7 && engine.spare >= 1.8 && s.poolAt !== s.next) {
    s.poolAt = s.next
    s.pools.push({ x: s.outside ? 0 : s.acts % 2 ? 1.97 : -1.97, z: s.outside ? 0 : 3.64, at: s.t })
  }
  if (s.t >= s.next && engine.spare >= 1.35 && s.players.every((p) => !p.busy && !p.slip) && s.time > 7) {
    const song = s.mod.music && s.acts % 2 === 0 ? (s.seed + Math.floor(s.acts / 2)) % 5 : null
    const total = song != null ? 11 : 5
    s.event = { song, answer: (s.seed + s.acts) % 3, total, left: total, picks: [] }
    s.acts++
    engine.spare -= 1.35
  }
}
