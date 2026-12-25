import { angle, aisleClear, distance, stopRadius } from './map.mjs'
import { inviteToast } from './sobriety.mjs'
import { pick } from './service.mjs'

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

export function startWash(n, count, engraved = false) {
  const f = n.helper
  f.job = { dirty: count, route: 0 }
  if (engraved) n.personalMug = f.job
  f.nextWash = n.t + 36
  f.rushUntil = n.t + 5
  n.effect('stuk', 0.52, f)
  quip(n, ['Ty lej, ja zmywam!', 'Zostaw szkło, mam wprawę!', 'Pianę zostaw mnie. Tę ze zlewu!'])
}

function collectOnRoute(n) {
  if (!n.empties.length || !needsHelp(n)) return
  const f = n.helper
  let count = 0, engraved = false
  for (let i = n.empties.length - 1; i >= 0 && count < 2; i--) {
    const e = n.empties[i]
    if (e.slide || distance(f, e) > 2.35 || (n.freeReturns && (e === n.hover || distance(n.p, e) < 2.55))) continue
    n.empties.splice(i, 1)
    if (n.personalMug === e) engraved = true
    count++
  }
  if (count) startWash(n, count, engraved)
}

export function saveReturn(n, landing, engraved = false) {
  const f = n.helper
  if (f.job || f.eks || n.t < (f.nextWash || 0) || distance(f, landing) > 1.66) return false
  startWash(n, 1, engraved)
  f.catches++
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
  f.speed = 0
  // Double back to the cross aisle, keeping the original errand and
  // waypoint intact. Never detour recursively if another spill appears.
  const [x, z] = target
  const inAisle = Math.abs(dz) > Math.abs(dx) && Math.abs(f.x - x) < 0.5 && Math.abs(x) > 2 && Math.abs(x) < 2.5
  const guestHere = f.job?.g && Math.abs(f.job.g.x - x) < 2.96 && f.job.g.z > -3
  if (!f.detour && inAisle && !guestHere && aisleClear(n, -Math.sign(x) * 2)) {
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

export function runHelper(n, dt) {
  const f = n.helper
  if (n.t < f.stumbleUntil) {
    f.speed = 0
    return
  }
  if (n.toastHost === f || (n.offer?.g === f && n.offer.at + 2.5 > n.t && distance(n.p, f) < 3.2)) {
    f.speed = 0
    f.yaw = Math.atan2(n.p.x - f.x, n.p.z - f.z)
    return
  }
  if (n.waterOffered && !f.job && !f.eks && distance(n.p, f) < 3.2) {
    f.speed = 0
    f.yaw = Math.atan2(n.p.x - f.x, n.p.z - f.z)
    return
  }
  if (f.sweep) {
    const { obj, at, total } = f.sweep
    if ((obj.spill ? n.puddles : n.shards).includes(obj)) {
      if (n.t < at + total || n.recovery?.obj === obj) return
      n.clearFloor(obj)
    }
    f.sweep = null
  }
  collectOnRoute(n)
  const job = f.job
  // Walk the rectangular circuit in the two free aisles, stopping beside a customer.
  if (job?.g && distance(f, job.g) < (job.g.z < -3 ? 3.32 : 2.96)) {
    f.job = null
    if (!n.serve(job.g, job.m, true)) startWash(n, 1, job.m.engraved)
    else if (f.leadAt !== n.t) quip(n, ['Ty następny, ja łapię oddech!', 'Do usług! Kto następny?', 'W duecie raźniej!'])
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
    return
  }
  const errand = f.job?.dirty || f.job?.wall || f.job?.returning ? f.job : null
  if (errand && !errand.points) {
    const lane = f.x < 0 ? -2.07 : 2.07
    errand.points = errand.dirty
      ? [
          [lane, 4.55],
          [0, 6.85],
          [0.2, 8.06],
          [3.86, 8.56],
          [0.2, 8.06],
          [0, 6.85],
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
  const target = errand ? errand.staging || errand.points[errand.route] : tour[f.leg]
  if (f.detour && f.detour.target !== target) f.detour = null
  const [x, z] = f.detour?.points[0] || target,
    dx = x - f.x,
    dz = z - f.z
  const length = Math.hypot(dx, dz),
    speed = errand || job || f.rushUntil > n.t ? 3.7 : 1.28,
    step = Math.min(length, dt * speed)
  f.speed = speed
  const walker = n.roamer
  if (walker && distance(f, walker) < 0.9 && (walker.x - f.x) * dx + (walker.z - f.z) * dz > 0) {
    f.speed = 0
    return
  }
  if (length < 0.035) {
    if (f.detour?.points.length) {
      f.detour.points.shift()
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
