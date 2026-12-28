import { acrossWall, angle, aisleClear, distance, handOffReach, stopRadius, walkerClearance, waterReach } from './map.mjs'
import { inviteToast } from './sobriety.mjs'
import { canCarry, pick, prepPlan } from './service.mjs'
import { pathBetween } from './route.mjs'
import { slipOnPuddle, tickSlip } from './physics.mjs'

const tour = [
  [-2.47, -3.04],
  [2.47, -3.04],
  [2.47, 4.52],
  [-2.47, 4.52],
]

function quip(n, lines) {
  const f = n.helper
  f.words = pick(lines)
  f.until = n.t + 2.45
}

// Only take glasses the runner can reach. The fuks keeps his own dirty
// stock and first refusal on every sliding mug.
function needsHelp(n) {
  const f = n.helper
  return (
    !f.job &&
    !f.eks &&
    n.t >= (f.nextWash || 0) &&
    n.clean <= 2 &&
    (n.eks || n.patience < 45 || n.director.heat > 0.55 || (n.served >= 5 && !n.clean))
  )
}

export function startWash(n, count, porcelain = false) {
  const f = n.helper
  if (f.job?.m) f.pair = null
  f.split = null
  f.job = { dirty: count, route: 0 }
  if (porcelain) n.personalMug = f.job
  f.nextWash = n.t + 36
  f.rushUntil = n.t + 5
  n.effect('stuk', 0.52, f)
  quip(n, ['Ty lej, ja zmywam!', 'Zostaw szkło, mam wprawę!', 'Pianę zostaw mnie. Tę ze zlewu!'])
}

function collectOnRoute(n) {
  if (!n.empties.length || !needsHelp(n)) return
  const f = n.helper
  let count = 0, porcelain = false
  for (let i = n.empties.length - 1; i >= 0 && count < 2; i--) {
    const e = n.empties[i]
    if (e.slide || distance(f, e) > 2.35 || (n.freeReturns && (e === n.hover || distance(n.p, e) < 2.55))) continue
    n.empties.splice(i, 1)
    if (n.personalMug === e) porcelain = true
    count++
  }
  if (count) startWash(n, count, porcelain)
}

export function saveReturn(n, landing, porcelain = false) {
  const f = n.helper
  if (f.job || f.eks || f.slip?.until > n.t || n.t < (f.nextWash || 0) || distance(f, landing) > 1.66) return false
  startWash(n, 1, porcelain)
  f.catches++
  n.awardCatch(false, true)
  n.effect('catch', 0.78, f)
  quip(n, ['Mam go! Ty leć dalej!', 'Ho, ho! O włos!', 'Cały! Aż sam się dziwię.'])
  return true
}

// Check the whole stride. A fresh spill underfoot permits a step out.
function obstruction(f, marks, dx, dz) {
  for (const mark of marks) {
    const x = mark.x - f.x
    const z = mark.z - f.z
    const along = x * dx + z * dz
    if (along <= 0) continue
    const u = Math.min(1, along / (dx * dx + dz * dz))
    if ((x - u * dx) ** 2 + (z - u * dz) ** 2 < stopRadius ** 2) return mark
  }
}

function blockedStep(n, target, dx, dz) {
  const f = n.helper
  const mark = obstruction(f, n.shards, dx, dz) || obstruction(f, n.puddles, dx, dz)
  if (!mark) return false
  if (mark.spill && f.speed > 3 && slipOnPuddle(n, f, mark)) {
    f.words = 'O rety!'
    f.until = f.slip.until
    return true
  }
  f.speed = 0
  // Double back to the cross aisle, keeping the original errand and
  // waypoint intact. Never detour recursively if another spill appears.
  const [x, z] = target
  const inAisle = Math.abs(dz) > Math.abs(dx) && Math.abs(f.x - x) < 0.5 && Math.abs(x) > 2 && Math.abs(x) < 2.5
  const guestHere = f.job?.g && Math.abs(f.job.g.x - x) < 2.96 && f.job.g.z > -3
  if (!f.away && !f.detour && inAisle && !guestHere && aisleClear(n, -Math.sign(x) * 2)) {
    const back = z > 0 ? -3.04 : 4.52
    f.detour = {
      target,
      points: [
        [x, back],
        [-x, back],
        [-x, z],
      ],
    }
    return true
  }
  // The door or both aisles can be cut off. Put the broom to work so
  // stock actually makes it back to the sink even on a crowded night.
  f.yaw = Math.atan2(mark.x - f.x, mark.z - f.z)
  f.sweep = { type: 'sweep', obj: mark, at: n.t, total: 2.4 }
  quip(n, [mark.spill ? 'Kto tu urządził ślizgawkę?' : 'Ostrożnie, szkło! Już zamiatam.'])
  return true
}

// A proposal never takes a mug. Keep the two tickets stable as the player
// moves, and invalidate them when a glass or an order changes.
const ready = m => m && m.fill >= 0.66 && m.foam <= 0.19
function propose(n) {
  const f = n.helper
  if (f.job || f.eks || n.eks || n.pouring >= 0 || n.charge) return null
  if (n.hands.filter(ready).length < 2) return null
  if (f.unreachable && n.t < f.unreachable.retry && distance(n.p, f.unreachable) < 0.2) return null
  const old = f.split
  if (old && old.g.order === old.order && old.partner.order === old.other &&
      n.hands[old.hand] === old.m && n.hands.includes(old.second) && ready(old.m) && ready(old.second)) return old
  const guests = n.waiting
  const plan = prepPlan(n, guests)
  // Waiting is in deadline order. Split the first two matches, leaving any third mug with the player.
  const pair = guests.filter((_, i) => plan[i].ready && ready(n.hands[plan[i].hand])).slice(0, 2)
  if (pair.length < 2) return null
  const [g, partner] = pair.sort((a, b) => distance(n.p, b) - distance(n.p, a))
  const hand = plan[guests.indexOf(g)].hand
  const second = n.hands[plan[guests.indexOf(partner)].hand]
  quip(n, ['Daj jeden, pobiegnę!'])
  return { g, partner, order: g.order, other: partner.order, hand, m: n.hands[hand], second }
}

export function handOff(n, g, hand) {
  const f = n.helper
  const split = f.split
  const m = n.hands[hand]
  f.job = { g, m }
  if (split) {
    f.pair = { ours: split.other, his: split.order }
    f.split = null
  }
  n.hands[hand] = null
  n.gestures[hand] = { kind: 'pass', at: n.t }
  if (!n.lesson && n.delegated && n.t >= (f.nextCall ?? 75) && !n.eks && !n.cantus) {
    f.nextCall = n.t + 85
    f.job.helpUntil = n.t + 5
    f.words = 'Wołają mnie na eks! Przejmiesz?'
    f.until = f.job.helpUntil
    n.effect('knock', 0.72, f)
  } else quip(n, [split ? 'Ty tam, ja tu!' : 'Zaniosę!'])
}

export function helpRunner(n) {
  const f = n.helper, job = f.job
  if (!(job?.helpUntil > n.t)) return
  if (job.m && canCarry(n.hands, job.m.kind)) {
    n.hands[n.hands.indexOf(null)] = job.m
    job.g.order.cover = true
    f.pair = null
    if (f.z > 5.2) f.away = true
    f.job = { wall: true, route: 0 }
    quip(n, ['Dzięki! Zaraz wracam!'])
  } else if (job.dirty > 1 && n.freeReturns) {
    job.dirty--
    n.dirty++
    job.helpUntil = 0
    f.rushUntil = n.t + 4
    quip(n, ['Uff, dzięki!'])
  }
}

// Match actual orders, never a later refill for the same guest.
export function teamBonus(n, order, byHelper) {
  if (n.team) {
    // Each human delivery can belong to just one duet.
    const last = n.team.delivery
    const paired = last && last.player !== n.p && last.order !== order && n.t <= last.at + 5
    n.team.delivery = paired ? null : { player: n.p, order, at: n.t }
    return paired ? 150 : 0
  }
  const f = n.helper, pair = f.pair
  if (!byHelper && order.cover) return 100
  if (!pair || order !== (byHelper ? pair.his : pair.ours)) return 0
  if (!pair.until) {
    pair.until = n.t + 5
    return 0
  }
  f.pair = null
  return n.t <= pair.until ? 150 : 0
}

const within = (a, b, reach) => distance(a, b) <= reach && !acrossWall(a, b)
const canServe = (f, g) => within(f, g, g.z < -3 ? 3.32 : 2.96)

// Off the circuit, the closest free floor tile may still be too far from
// the customer. In that case approach the obstruction and sweep it.
function shortcut(n) {
  const f = n.helper, g = f.job?.g
  if (g && !f.away && !f.pair && f.z < 5.2) return
  const lane = (g?.x ?? f.x) < 0 ? -2.47 : 2.47
  const goal = f.split ? n.p : g ? { x: g.id === 1 ? 0 : lane, z: Math.max(-3.04, g.z) }
    : f.away ? { x: lane, z: f.z > 0 ? 4.52 : -3.04 } : null
  if (!goal) return
  const task = f.split || g || 'return'
  if (task === 'return' && distance(f, goal) < 0.45) {
    f.leg = lane < 0 ? 0 : 2
    f.path = null
    f.away = false
    return
  }
  if (f.path?.task !== task || (n.t >= f.path.review && (!f.path.points.length || distance(goal, f.path) > 0.85))) {
    const usable = p => f.split ? within(p, n.p, handOffReach) : g ? canServe(p, g) : distance(p, goal) < 0.45
    let path = pathBetween(n, f, goal)
    if ((!path || !usable(path.at(-1))) && (n.shards.length || n.puddles.length || n.block)) {
      const clear = Object.assign(Object.create(n), { shards: [], puddles: [], block: null })
      path = pathBetween(clear, f, goal)
    }
    // At the very back of a row of chairs even a handoff may be out of
    // reach. Keep patrolling until the player steps out or a guest moves.
    if (!path && f.split) {
      f.unreachable = { x: goal.x, z: goal.z, retry: n.t + 4 }
      f.split = null
      return f.away ? shortcut(n) : undefined
    }
    f.path = {
      task, x: goal.x, z: goal.z, review: n.t + 0.4,
      points: path ? path.slice(1).map(p => [p.x, p.z]) : [],
    }
    f.away = true
    f.leg = lane < 0 ? 0 : 2
  }
  // Don't fall through to a straight patrol stride while off the path.
  return f.path.points[0] ?? null
}

export function runHelper(n, dt) {
  const f = n.helper
  tickSlip(n, f)
  if (f.pair?.until < n.t) f.pair = null
  if (n.t < f.stumbleUntil) {
    f.split = null
    f.speed = 0
    return
  }
  f.split = propose(n)
  if (n.toastHost === f || (n.offer?.g === f && n.offer.at + 2.5 > n.t && distance(n.p, f) < 3.2)) {
    f.speed = 0
    f.yaw = Math.atan2(n.p.x - f.x, n.p.z - f.z)
    return
  }
  if (n.waterOffered && !n.eks && !f.job && !f.split && !f.eks && !f.sweep && within(n.p, f, waterReach)) {
    f.waterUntil ??= n.t + 2.5
    if (n.t < f.waterUntil) {
      f.speed = 0
      f.yaw = Math.atan2(n.p.x - f.x, n.p.z - f.z)
      return
    }
  }
  if (f.sweep) {
    const { obj, at, total } = f.sweep
    if ((obj.spill ? n.puddles : n.shards).includes(obj)) {
      if (n.t < at + total || n.recovery?.obj === obj) return
      n.clearFloor(obj)
    }
    f.sweep = null
  }
  if (!f.split && !n.lesson) collectOnRoute(n)
  const job = f.job
  if ((job?.helpUntil > n.t && job.m) || (f.split && within(f, n.p, handOffReach))) {
    f.speed = 0
    f.yaw = Math.atan2(n.p.x - f.x, n.p.z - f.z)
    return
  }
  if (job?.dirty > 1 && job.helpUntil == null && n.t > 40 && !job.returning) {
    job.helpUntil = n.t + 5
    f.words = 'Łap jeden, bo upuszczę!'
    f.until = job.helpUntil
  }
  // Walk the rectangular circuit in the two free aisles, stopping beside a customer.
  if (job?.g && canServe(f, job.g)) {
    f.job = null
    if (!n.serve(job.g, job.m, true)) {
      f.pair = null
      startWash(n, 1, job.m.porcelain)
    } else if (f.leadAt !== n.t) quip(n, ['Ty następny, ja łapię oddech!', 'Do usług! Kto następny?', 'W duecie raźniej!'])
  }
  if (f.eks) {
    if (n.eks || n.t - f.eks.started > 4.5) f.eks = null
    else {
      if (n.t >= f.eks.beat) {
        f.eks.hits++
        f.eks.hitAt = n.t
        f.eks.beat += 0.78
      }
      f.speed = 0
      return
    }
  }
  if (n.eks && f.job?.wall) {
    f.job = null
    f.away = true
    f.path = f.detour = null
    f.speed = 0
    return
  }
  const stepTo = shortcut(n)
  if (stepTo === null) {
    f.speed = 0
    return
  }
  const errand = f.job?.dirty || f.job?.wall || f.job?.returning ? f.job : null
  if (!stepTo && errand && !errand.points) {
    const lane = f.x < 0 ? -2.07 : 2.07
    errand.points = errand.dirty
      ? [
          [lane, 4.55],
          // Approach the doorway down the centre. Impatient guests
          // wait one metre either side and can stay until expiry.
          [0, 5.5],
          [0, 8.06],
          [3.86, 8.56],
          [0, 8.06],
          [0, 5.5],
          [lane, 4.55],
        ]
      : [
          [lane, -3.02],
          [-5.49, -3.3],
          [lane, -3.02],
        ]
    // Finish the cross-aisle leg before turning into a long aisle.
    // Route indices for the sink and wall then stay relative to the errand.
    if ((errand.dirty && f.z < -2.7) || (errand.wall && f.z > 3.6)) {
      errand.staging = [lane, f.z]
    }
    f.leg = errand.wall ? (lane < 0 ? 1 : 2) : lane < 0 ? 0 : 3
  }
  const target = stepTo || (errand ? errand.staging || errand.points[errand.route] : tour[f.leg])
  if (f.detour && f.detour.target !== target) f.detour = null
  const [x, z] = f.detour?.points[0] || target,
    dx = x - f.x,
    dz = z - f.z
  const length = Math.hypot(dx, dz),
    speed = job?.dirty && job.helpUntil > n.t ? 1.15 : stepTo || errand || job || f.rushUntil > n.t ? 3.7 : 1.28,
    step = Math.min(length, dt * speed)
  f.speed = speed
  // Let a walking player slip past. A stationary player at the sink
  // must not pin the runner there after giving him the tray.
  if (job && distance(n.p, f) < 1.25 && (n.p.x - f.x) * dx + (n.p.z - f.z) * dz > 0) {
    if (n.p.vx * dx + n.p.vz * dz < -length) f.yieldUntil = n.t + 0.65
    if (n.t < f.yieldUntil) {
      f.speed = 0
      return
    }
  }
  const walker = n.roamer
  if (walker && distance(f, walker) < walkerClearance && (walker.x - f.x) * dx + (walker.z - f.z) * dz > 0) {
    // A guest can walk into the route and then wait at the kitchen.
    // Give him a moment to pass before going around him.
    if (stepTo && n.t >= f.path.review) f.path = null
    f.speed = 0
    return
  }
  // A planned endpoint can be just inside serving range. Walk the last
  // centimetres even when a normal patrol corner would already count.
  if (length < (stepTo ? 0.00001 : 0.035)) {
    f.speed = 0
    if (f.detour?.points.length) {
      f.detour.points.shift()
      return
    }
    if (stepTo) {
      f.path.points.shift()
      return
    }
    if (errand?.staging) {
      errand.staging = null
      return
    }
    if (errand) {
      if (errand.dirty && errand.route === 3) {
        n.clean += errand.dirty
        if (n.personalMug === errand) n.personalMug = null
        f.washed += errand.dirty
        n.effect('wash', 0.46, f)
        n.note('Czyste kufle  +' + errand.dirty, 1.4)
        errand.dirty = 0
        quip(n, ['Szkło lśni! Lej!', 'Nawet ucho umyłem!', 'A teraz moja przerwa… Żartuję!'])
        errand.returning = true
        if (distance(n.p, f) < 3.2 && !n.dirty) inviteToast(n, f, 'helper')
      }
      if (errand.wall && errand.route === 1) {
        f.eks = { active: true, started: n.t, beat: n.t + 0.78, hits: 0, hitAt: -80, missAt: -80 }
        f.yaw = Math.PI / 2
        n.effect('laugh', 0.5)
      }
      if (++errand.route >= errand.points.length) f.job = null
    } else f.leg = (f.leg + 1) % 4
    return
  }
  // The helper waits on the approach side until the arguing pair sits down.
  if (n.block && n.t >= n.block.at + 1 && n.t < n.block.until - 0.6 && Math.abs(f.x - n.block.x) < 1.86) {
    const [a, b] = n.block.pair
    const gap = (a.seatZ + b.seatZ) / 2 - f.z
    if (gap * dz > 0 && Math.abs(gap) < 1.04) {
      f.speed = 0
      return
    }
  }
  const stepX = (step * dx) / length
  const stepZ = (step * dz) / length
  if ((n.shards.length || n.puddles.length) && blockedStep(n, target, stepX, stepZ)) return
  f.x += stepX
  f.z += stepZ
  f.step += step * 4.2
  f.yaw += angle(Math.atan2(dx, dz) - f.yaw) * Math.min(1, dt * 10)
}
