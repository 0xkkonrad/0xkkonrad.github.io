import { draw, nextOpportunity } from './rules.mjs'
import { clamp, angle, collide, acrossWall, tables, floorMark, stopRadius } from './map.mjs'

export function mug(water = false, fill = 0, kind = 'light') {
  return { water, fill, kind, foam: 0, sx: 0, sz: 0, dx: 0, dz: 0, trail: 0, ready: false }
}

// A direct hit lands on the guest before the rest of the spray scatters.
// Charge a single eks even if both hands are full and the player keeps pushing.
function bump(state, guest) {
  if (state.eks || state.pendingEks || state.t - guest.wetAt < 2.5 || guest.roaming?.yielding) return
  const m = state.hands.find((m, hand) => m && hand !== state.pouring && m.fill >= 0.12)
  if (!m) return
  m.fill -= 0.12
  if (!m.water) state.spilled += 0.06
  guest.wetKind = m.kind
  state.splash.hit = true
  state.splash.until = state.t + 0.8
  state.wobbleAt = state.t
  state.soak(guest, true)
}

// Constrain the whole step to the near side of each obstacle's tangent
// plane. A dash cannot tunnel through. If a glass lands underfoot, allow
// outward movement immediately, without shoving the player into furniture.
function avoid(p, ox, oz, marks, slide) {
  for (const o of marks) {
    const x = ox - o.x,
      z = oz - o.z,
      dx = p.x - ox,
      dz = p.z - oz
    const inward = -(x * dx + z * dz)
    if (inward <= 0) continue
    const d = Math.sqrt(x * x + z * z)
    const room = d * Math.max(0, d - stopRadius)
    if (inward <= room) continue
    if (slide) {
      const shift = (inward - room) / (d * d)
      p.x += x * shift
      p.z += z * shift
    } else {
      p.x = ox + dx * (room / inward)
      p.z = oz + dz * (room / inward)
    }
  }
}

export function walk(state, input, dt) {
  const { p, people, helper } = state
  const drunk = state.impairment
  // Controls are in floor coordinates, independent of the animated facing.
  // Dash accelerates through the same contact solver as an ordinary step.
  let dx = input.x || 0,
    dz = input.forward || 0
  if (input.dash && (dx || dz) && state.t >= p.nextDash && !state.charge && state.pouring < 0) {
    p.dashUntil = state.t + 0.16
    p.nextDash = state.t + 0.68
    p.dashX = dx
    p.dashZ = dz
    state.effect('step', 1, 0)
  }
  const dash = state.t < p.dashUntil && !state.drinking && !state.cantus?.open
  if (dash) {
    dx = p.dashX
    dz = p.dashZ
  }
  // Only walking is impaired. Timing, camera, and the rhythm input stay immediate.
  if (drunk >= 2 && !state.drinking && !state.cantus?.open) {
    const delay = [0, 0, 0.065, 0.115, 0.19][drunk]
    const mix = 1 - Math.exp(-dt / delay)
    p.intendedX = (p.intendedX || 0) + (dx - (p.intendedX || 0)) * mix
    p.intendedZ = (p.intendedZ || 0) + (dz - (p.intendedZ || 0)) * mix
    const sway = (drunk - 1) * 0.092 * Math.sin(state.t * 2.7) + (drunk === 4 ? 0.68 * Math.sin(state.t * 5.7) ** 9 : 0)
    dx = p.intendedX - p.intendedZ * sway
    dz = p.intendedZ + p.intendedX * sway
  } else p.intendedX = p.intendedZ = 0
  if (drunk && state.t - state.hiccupAt > 9.7) {
    state.hiccupAt = state.t
    state.effect('hiccup', 0.3)
  }
  const length = Math.max(1, Math.hypot(dx, dz))
  dx /= length
  dz /= length
  const speed = dash ? 9.8 : state.charge ? 2.45 : input.run ? 6.6 : 2.85
  let wantX = dx * speed,
    wantZ = -dz * speed
  // Bevel the two tight door corners: a straight run down either central
  // aisle brushes past the jamb. Deliberate lateral input always wins.
  if (!dx && Math.abs(p.x) < 2.12 && Math.abs(p.x) > 0.8) {
    if (dz < 0 && p.z > 4.15 && p.z < 6.65 && Math.abs(p.x) > 1.3) wantX = -Math.sign(p.x) * speed * 0.42
    if (dz > 0 && p.z < 6.26 && p.z > 3.38 && Math.abs(p.x) < 1.86) wantX = Math.sign(p.x) * speed * 0.44
  }
  wantX += Math.sin(state.t * 2.7) * drunk * 0.29 * Math.min(Math.abs(wantZ), 1)
  const oldYaw = p.yaw
  if (state.charge) {
    const g = state.charge.obj
    p.goal = Math.atan2(g.x - p.x, p.z - g.z)
  } else if (dx || dz) p.goal = Math.atan2(dx, dz)
  p.yaw += angle(p.goal - p.yaw) * (1 - Math.exp(-dt * (19 - 3 * drunk)))
  p.spin = clamp(angle(p.yaw - oldYaw) / dt, -10, 10)
  const factor = 1 - Math.exp(-dt * ((dash ? 37 : dx || dz ? 18 : 24) - drunk * 3.1))
  const ox = p.x,
    oz = p.z,
    vx = p.vx,
    vz = p.vz
  p.vx += (wantX - vx) * factor
  p.vz += (wantZ - vz) * factor
  const incomingX = p.vx,
    incomingZ = p.vz
  p.x += p.vx * dt
  p.z += p.vz * dt
  if (state.shards.length) avoid(p, ox, oz, state.shards, true)
  if (state.puddles.length) avoid(p, ox, oz, state.puddles, true)
  const guest = collide(p, people, helper)
  if (guest && incomingX ** 2 + incomingZ ** 2 > 4 ** 2) bump(state, guest)
  const block = state.block
  if (block && state.t >= block.at + 1 && state.t < block.until - 0.6 && Math.abs(p.x - block.x) < 1.86) {
    const line = (block.pair[0].seatZ + block.pair[1].seatZ) * 0.5
    // Close the entire gap from table to table, even when dashing diagonally.
    p.z = oz < line ? Math.min(p.z, line - 0.37) : Math.max(p.z, line + 0.37)
  }
  // A moving guest or a second barrier can push back into the first.
  // Shorten that final step along the same segment, preserving all contacts.
  if (state.shards.length) avoid(p, ox, oz, state.shards, false)
  if (state.puddles.length) avoid(p, ox, oz, state.puddles, false)
  p.vx = (p.x - ox) / dt
  p.vz = (p.z - oz) / dt
  p.speed = Math.hypot(p.vx, p.vz)
  // Someone standing up may displace a stationary player. That correction
  // carries no momentum into the next step.
  if (p.speed > Math.hypot(incomingX, incomingZ) + 0.01) {
    const along = Math.max(0, (p.vx * incomingX + p.vz * incomingZ) / p.speed)
    p.vx *= along / p.speed
    p.vz *= along / p.speed
    p.speed = along
  }
  p.stride += p.speed * dt * 2.2
  // The fuks braces for a straight run, including the pivot away from the tap
  // and a smooth change down to walking. Only a sudden stop, hard cut or
  // collision at speed sends the beer over the rim.
  const previous = Math.hypot(vx, vz)
  const dot = vx * wantX + vz * wantZ
  const hardTurn = dot <= 0.5 * previous * Math.hypot(wantX, wantZ)
  const blocked = (incomingX - p.vx) ** 2 + (incomingZ - p.vz) ** 2 > 3.2 ** 2
  let impact = 0
  if (!guest && previous > 3.1 && (hardTurn || blocked)) {
    // Only the momentum above a walk is unbraced, even when a low frame
    // rate squeezes the whole stop into a single step.
    const brake = previous - (vx * p.vx + vz * p.vz) / previous
    if (brake > 0) impact = Math.min(1, (previous - 3.1) / brake) * ((dot < 0 ? 1.69 : 1.36) + drunk * 0.14)
  }
  for (let i = 0; i < 2; i++) {
    const m = state.hands[i]
    if (!m) continue
    if (state.pouring === i) continue
    m.foam = Math.max(0, m.foam - dt * 0.17)
    const s = i ? 1 : -1
    // Damped oscillator in world space. Slopes are fractions of mug depth.
    const stiffness = 144 + s * 7
    m.dx -= impact * (p.vx - vx) + (stiffness * m.sx + 6.6 * m.dx) * dt
    m.dz -= impact * (p.vz - vz) + (stiffness * m.sz + 6.6 * m.dz) * dt
    m.sx = clamp(m.sx + m.dx * dt, -0.45, 0.45)
    m.sz = clamp(m.sz + m.dz * dt, -0.45, 0.45)
    const surge = Math.hypot(m.sx, m.sz)
    const over = surge + m.fill - 0.99
    if (surge > 0.19 && state.t - state.wobbleAt > 1.3) state.wobbleAt = state.t
    if (over > 0.004 && surge > 0.04 && m.fill > 0) {
      const lost = Math.min(m.fill, over * dt * 5.2)
      m.fill -= lost
      if (!m.water) state.spilled += lost * 0.5
      m.trail += lost
      if (m.trail > 0.011) {
        if (state.t - (state.sloshAt ?? -1) > 0.42) {
          state.sloshAt = state.t
          state.effect('splash', Math.min(0.89, 0.32 + surge))
        }
        const d = surge || 1
        spray(state, i, m.trail, m.sx / d, m.sz / d, 2.4, false)
        m.trail = 0
      }
    }
  }
}

export function spray(state, i, amount, nx, nz, speed, thrown) {
  const { p } = state,
    si = Math.sin(p.yaw),
    co = Math.cos(p.yaw),
    pair = state.hands[0] && state.hands[1],
    inner = i === 1 && pair,
    side = inner ? -0.184 : -0.26,
    forward = pair ? (inner ? 0.57 : 0.29) : 0.39
  const x = p.x + si * forward + side * co,
    z = p.z - co * forward + side * si
  const count = thrown ? 24 : 7
  const batch = thrown ? { hit: false } : state.splash
  const water = state.hands[i].water
  // Fixed collision samples belong to the simulation. A renderer may show
  // any subset of the spray without affecting landing points or wet suits.
  const sprayId = nextOpportunity(state, 'spray')
  let sample = 0
  const random = () => draw(state, 'spray', sprayId, sample++) - 0.5
  for (let k = 0; k < count; k++) {
    state.drops.push({
      x,
      y: 1.43,
      born: state.t,
      offset: pair ? -0.47 : -0.35,
      yaw: p.yaw,
      z,
      vx: p.vx * 0.48 + nx * speed + random() * 0.83,
      vz: p.vz * 0.48 + nz * speed + random() * 0.83,
      vy: (thrown ? 1.24 + p.pitch * 3 : 1.23) + random() * 0.93,
      water,
      kind: state.hands[i].kind,
      amount: amount / count,
      batch,
    })
  }
}

export function droplets(state, dt) {
  const { drops, people } = state
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]
    const prev = { x: d.x, z: d.z },
      height = d.y
    d.vy -= 9.81 * dt
    d.x += d.vx * dt
    d.z += d.vz * dt
    d.y += d.vy * dt
    if (acrossWall(prev, d) || d.y < 0.03 || Math.abs(d.x) > 6.48 || Math.abs(d.z) > 11.28) {
      if (d.y < 0.03 && !d.batch.landed) {
        // A single slosh throws dozens of particles. They form one pool,
        // and repeated spills in the same spot do not stack chores.
        d.batch.landed = true
        const mark = floorMark(d, state.t)
        const nearby = (o) => (o.x - mark.x) ** 2 + (o.z - mark.z) ** 2 < 1.3 ** 2
        if (!state.puddles.some(nearby) && !state.shards.some(nearby)) {
          state.puddles.push({ ...mark, spill: true, kind: d.kind })
        }
      }
      drops.splice(i, 1)
      continue
    }
    const hit = people.find(
      (g) => g.present && d.y > 0.72 && d.y < (g.stand ? 2.36 : 2.06) && Math.hypot(g.x - d.x, g.z - d.z) < 0.435,
    )
    if (hit) {
      if (state.t - hit.lastDrop > 0.78) hit.splash = 0
      hit.splash += d.amount
      hit.lastDrop = state.t
      if (hit.splash > 0.043 && !d.batch.hit && state.t - hit.wetAt > 2.5) {
        d.batch.hit = true
        hit.wetKind = d.kind
        state.soak(hit)
      }
      drops.splice(i, 1)
    } else if (
      tables.some(([x, z, w, l, y]) => height >= y && d.y < y && Math.abs(d.x - x) < w / 2 && Math.abs(d.z - z) < l / 2)
    )
      drops.splice(i, 1)
  }
}
