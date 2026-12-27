import { draw, nextOpportunity } from './rules.mjs'
import { clamp, angle, collide, acrossWall, distance, tables, floorMark, stopRadius } from './map.mjs'

export const dashDuration = 0.16
export const dashCooldown = dashDuration
export const slipSeconds = 0.9
export const slipImpact = 0.32
export const walkSpeed = (level) => 4.2 * (level === 1 ? 1.1 : level === 2 || level === 3 ? 1.15 : 1)

// Keep contact latched until the fuks steps clear. Holding dash at the rim
// or retrying the same waypoint must never start another fall.
export function slipOnPuddle(n, actor, mark) {
  if (actor.slip || n.lesson || n.afterparty) return false
  actor.stumbleUntil = n.t + slipSeconds
  actor.slip = { mark, at: n.t, until: actor.stumbleUntil, landed: false }
  actor.speed = 0
  n.effect('splash', 0.85, actor)
  return true
}

export function tickSlip(n, actor) {
  const slip = actor.slip
  if (!slip) return
  if (!slip.landed && n.t >= slip.at + slipImpact && n.t < slip.until) {
    slip.landed = true
    n.effect('plop', .92, actor)
    n.effect('chuckle', .65, actor)
  }
  if (n.t >= slip.until && (distance(actor, slip.mark) > stopRadius + 0.25 || !n.puddles.includes(slip.mark)))
    actor.slip = null
}

export function mug(fill = 0, kind = 'light') {
  return { fill, kind, foam: 0, sx: 0, sz: 0, dx: 0, dz: 0, trail: 0, ready: false }
}

// Resolve one surge per abrupt change of momentum. Every mug loses real
// contents, but one collision can stain at most one suit and cost one eks.
function surge(state, speed, nx, nz, force, guest) {
  if (state.lesson || state.mod?.spills === false) return
  const { p, hands, t, impairment } = state
  const side = Math.sign(p.vx * nz - p.vz * nx) || 1
  if (guest && (state.eks || state.pendingEks || t - guest.wetAt < 2.5 || guest.roaming?.yielding)) return
  state.skidAt = t
  state.skidSide = side
  const risk = impairment >= 3 ? 1.28 : 1
  const strength = force * risk * clamp((speed - 3) / 3.6, 0.55, 1.25)
  let soaked = null
  for (let i = 0; i < hands.length; i++) {
    const m = hands[i]
    if (!m || i === state.pouring || m.fill < 0.12) continue
    const lost = Math.min(m.fill, strength * clamp((m.fill - 0.32) * 1.9, 0.15, 1))
    if (!soaked) {
      soaked = m
      state.splash = { hit: !!guest, rushed: true, until: t + 0.88 }
      state.wobbleAt = state.impactAt = state.sloshAt = t
    }
    m.fill -= lost
    state.spilled += lost * 0.5
    m.dx += nx * strength * 27
    m.dz += nz * strength * 27
    spray(state, i, lost, nx, nz, 2.6 + strength * 2.5, false, guest)
  }
  if (!soaked) return
  if (guest) {
    guest.wetKind = soaked.kind
    state.soak(guest, true)
  } else state.effect('splash', Math.min(1, 0.55 + strength * 2))
}

// Both guests reach the centre during the stand animation. The pair
// closes the whole width only while the alternate route is available.
export function aisleClosed(block, time) {
  return !!block && time >= block.at + 0.62 && time < block.until - 0.6
}

// Constrain the whole step to the near side of each obstacle's tangent
// plane. A dash cannot tunnel through. If a glass lands underfoot, allow
// outward movement immediately, without shoving the player into furniture.
function avoid(p, ox, oz, marks, slide) {
  let held = null
  for (const o of marks) {
    const x = ox - o.x,
      z = oz - o.z,
      dx = p.x - ox,
      dz = p.z - oz
    const inward = -(x * dx + z * dz)
    const d = Math.sqrt(x * x + z * z)
    // Inside the rim he may only step straight back out, so a push onto
    // the debris never lets him circle round to its far side.
    if (d > 1e-9 && d < stopRadius - 1e-6) {
      const out = Math.max(0, -inward) / (d * d)
      if (Math.abs(ox + x * out - p.x) + Math.abs(oz + z * out - p.z) < 1e-12) continue
      p.x = ox + x * out
      p.z = oz + z * out
      held = o
      continue
    }
    if (inward <= 0) continue
    const room = d * Math.max(0, d - stopRadius)
    if (inward <= room) continue
    held = o
    if (slide) {
      const shift = (inward - room) / (d * d)
      p.x += x * shift
      p.z += z * shift
    } else {
      p.x = ox + dx * (room / inward)
      p.z = oz + dz * (room / inward)
    }
  }
  return held
}

export function walk(state, input, dt) {
  const { p, people, helper } = state
  tickSlip(state, p)
  const drunk = state.impairment
  // Controls are in floor coordinates, independent of the animated facing.
  // Dash accelerates through the same contact solver as an ordinary step.
  let dx = input.x || 0,
    dz = input.forward || 0
  const staggered = state.t < p.stumbleUntil
  const burst = input.dash === true ? input : input.dash
  if (burst && (burst.x || burst.forward) && state.t >= p.nextDash && !staggered &&
      !state.charge && state.pouring < 0 && !state.recovery && !state.prep) {
    p.dashUntil = state.t + dashDuration
    p.nextDash = state.t + dashCooldown
    // A slight push and a full push commit to the same distance.
    const length = Math.hypot(burst.x || 0, burst.forward || 0)
    p.dashX = (burst.x || 0) / length
    p.dashZ = (burst.forward || 0) / length
    state.effect('step', 1, 0)
  }
  const dash = state.t < p.dashUntil && !state.drinking && !state.cantus?.open
  if (dash) {
    dx = p.dashX
    dz = p.dashZ
  }
  if (staggered) dx = dz = 0
  // At three glasses momentum lingers. At four, steering also lags.
  // Read the original input above for hard cuts, never a wobble alone.
  if (drunk >= 3 && !dash && !staggered && !state.drinking && !state.cantus?.open) {
    const delay = drunk === 3 ? 0.076 : 0.23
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
  const speed = (dash ? 9.8 : state.charge ? 2.45 : walkSpeed(drunk)) * (state.mod ? state.mod.speed / 100 : 1)
  let wantX = dx * speed,
    wantZ = -dz * speed
  // Bevel the two tight door corners: a straight run down either central
  // aisle brushes past the jamb. Deliberate lateral input always wins.
  if (!dash && !dx && Math.abs(p.x) < 2.12 && Math.abs(p.x) > 0.8) {
    if (dz < 0 && p.z > 4.15 && p.z < 6.65 && Math.abs(p.x) > 1.3) wantX = -Math.sign(p.x) * speed * 0.42
    if (dz > 0 && p.z < 6.26 && p.z > 3.38 && Math.abs(p.x) < 1.86) wantX = Math.sign(p.x) * speed * 0.44
  }
  if (!dash && drunk >= 3) wantX += Math.sin(state.t * 2.7) * drunk * 0.29 * Math.min(Math.abs(wantZ), 1)
  const oldYaw = p.yaw
  if (state.charge) {
    const g = state.charge.obj
    p.goal = Math.atan2(g.x - p.x, p.z - g.z)
  } else if (dx || dz) p.goal = Math.atan2(dx, dz)
  p.yaw += angle(p.goal - p.yaw) * (1 - Math.exp(-dt * (19 - 3 * drunk)))
  p.spin = clamp(angle(p.yaw - oldYaw) / dt, -10, 10)
  const inertia = drunk >= 3 ? drunk * 3.1 : 0
  const factor = 1 - Math.exp(-dt * ((dash ? 37 : dx || dz ? 18 : 24) - inertia))
  const ox = p.x, oz = p.z
  p.vx += (wantX - p.vx) * factor
  p.vz += (wantZ - p.vz) * factor
  const incomingX = p.vx,
    incomingZ = p.vz
  p.x += p.vx * dt
  p.z += p.vz * dt
  if (state.shards.length) avoid(p, ox, oz, state.shards, true)
  const puddle = state.puddles.length && avoid(p, ox, oz, state.puddles, true)
  let contact = collide(p, people, helper)
  const block = state.block
  if (aisleClosed(block, state.t) && Math.abs(p.x - block.x) < 1.86) {
    const line = (block.pair[0].seatZ + block.pair[1].seatZ) * 0.5
    // Close the entire gap from table to table, even when dashing diagonally.
    const stop = oz < line ? Math.min(p.z, line - 0.37) : Math.max(p.z, line + 0.37)
    if (stop !== p.z && Math.abs(incomingZ) > (contact?.normal || 0)) {
      const [a, b] = block.pair
      contact = { person: Math.abs(p.x - a.x) < Math.abs(p.x - b.x) ? a : b, normal: Math.abs(incomingZ) }
    }
    p.z = stop
  }
  // A moving guest or a second barrier can push back into the first.
  // Shorten that final step along the same segment, preserving all contacts.
  let held = state.shards.length && avoid(p, ox, oz, state.shards, false)
  if (state.puddles.length) held = avoid(p, ox, oz, state.puddles, false) || held
  // Someone leaning in still moves him onto the debris. Holding him back
  // would let the body sink through him and then pop him off in one tick.
  if (held) collide(p, people, helper)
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
  // Walking, steering and the end of a clean dash never charge a spill.
  // Only the component into the obstacle counts. A hard hit ends the
  // burst immediately, so it cannot charge a second impact on the next tick.
  if (dash) {
    const incoming = Math.hypot(incomingX, incomingZ)
    const normal = contact?.normal ?? Math.hypot(incomingX - p.vx, incomingZ - p.vz)
    const person = contact?.person
    const guest = person === helper ? null : person
    const dodge = drunk === 2 && guest && (!guest.blocking || guest.roaming)
    if (puddle && !contact) {
      p.dashUntil = 0
      if (slipOnPuddle(state, p, puddle)) {
        p.vx = p.vz = 0
        if (state.charge || state.pouring >= 0 || state.recovery) state.release()
        state.effect('dashImpact')
      }
    } else if (normal > Math.max(1.5, incoming * (dodge ? 0.83 : 0.6))) {
      p.dashUntil = 0
      p.stumbleUntil = state.t + 0.35
      if (person === helper) helper.stumbleUntil = Math.max(helper.stumbleUntil || 0, p.stumbleUntil)
      state.crooked = true
      if (state.hands.some((m) => m && m.fill > 0)) state.stained = true
      state.impactAt = state.t
      state.effect('dashImpact')
      state.effect('stuk', 0.9)
      surge(state, incoming, incomingX / incoming, incomingZ / incoming, guest ? 0.29 : 0.23, guest)
      p.speed = p.vx = p.vz = 0
    } else if (person && normal > 0.25 && state.t - (state.brushAt ?? -1) > dashDuration) {
      state.brushAt = state.t
      state.brushSide = Math.sign(incomingX * (person.z - p.z) - incomingZ * (person.x - p.x)) || 1
      if (guest && !guest.order && !guest.roaming?.yielding) state.say(guest, 'Ostrożnie!', 0.8)
    }
  }
  for (let i = 0; i < state.hands.length; i++) {
    const m = state.hands[i]
    if (!m) continue
    if (state.pouring === i) continue
    m.foam = Math.max(0, m.foam - dt * 0.17)
    const s = i ? 1 : -1
    // Damped oscillator in world space. Slopes are fractions of mug depth.
    const stiffness = 144 + s * 7
    m.dx -= (stiffness * m.sx + 6.6 * m.dx) * dt
    m.dz -= (stiffness * m.sz + 6.6 * m.dz) * dt
    m.sx = clamp(m.sx + m.dx * dt, -0.45, 0.45)
    m.sz = clamp(m.sz + m.dz * dt, -0.45, 0.45)
    const surge = Math.hypot(m.sx, m.sz)
    const over = surge + m.fill - 0.99
    if (surge > 0.19 && state.t - state.wobbleAt > 1.3) state.wobbleAt = state.t
    if (!state.lesson && state.mod?.spills !== false && over > 0.004 && surge > 0.04 && m.fill > 0) {
      const lost = Math.min(m.fill, over * dt * 5.2)
      m.fill -= lost
      state.spilled += lost * 0.5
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

// Side and forward offsets in metres, back to front around the left grip.
const spillOrigins = [
  [],
  [[-0.26, 0.39]],
  [[-0.26, 0.29], [-0.184, 0.57]],
  [[-0.1, 0.19], [-0.29, 0.39], [-0.1, 0.59]],
]
export function spray(state, i, amount, nx, nz, speed, thrown, suit) {
  const { p } = state,
    si = Math.sin(p.yaw),
    co = Math.cos(p.yaw)
  const held = state.hands.filter((m, slot) => m && slot !== state.pouring)
  const rank = held.indexOf(state.hands[i])
  const [side, forward] = spillOrigins[held.length][rank]
  let x = p.x + si * forward + side * co,
    z = p.z - co * forward + side * si
  // Pressed against a wall, the mugs reach past it. Pour from his own side.
  if (acrossWall(p, { x, z })) {
    x = p.x
    z = p.z
  }
  const count = thrown ? 24 : amount >= 0.06 ? 28 : 7
  const batch = thrown ? { hit: false } : state.splash
  const spread = batch.rushed ? 1.65 : 0.83
  // Fixed collision samples belong to the simulation. A renderer may show
  // any subset of the spray without affecting landing points or wet suits.
  const sprayId = nextOpportunity(state, 'spray')
  let sample = 0
  const random = () => draw(state, 'spray', sprayId, sample++) - 0.5
  for (let k = 0; k < count; k++) {
    // At arm's length part of the fan has already reached the jacket.
    const contact = suit && k % 3 === 0
    state.drops.push({
      x: contact ? suit.x - nx * 0.35 : x,
      y: 1.43,
      born: state.t,
      offset: contact ? 0 : held.length > 1 ? -0.47 : -0.35,
      yaw: p.yaw,
      z: contact ? suit.z - nz * 0.35 : z,
      vx: p.vx * 0.48 + nx * speed + random() * spread,
      vz: p.vz * 0.48 + nz * speed + random() * spread,
      vy: (thrown ? 1.24 + p.pitch * 3 : 1.23) + random() * 0.93,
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
    if (d.reboundUntil) {
      // Already absorbed by the suit, these bright flecks cannot stain
      // another guest or leave a second pool.
      if (state.t >= d.reboundUntil) drops.splice(i, 1)
      continue
    }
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
        state.soak(hit, !!d.batch.rushed && !state.eks && !state.pendingEks)
      }
      if (d.batch.rushed && state.t - hit.wetAt < 0.28) {
        d.reboundUntil = state.t + 0.38
        d.vx = (d.x - hit.x) * 3.2 - d.vx * 0.4
        d.vz = (d.z - hit.z) * 3.2 - d.vz * 0.4
        d.vy = 0.9 + Math.abs(d.vy)
      } else drops.splice(i, 1)
    } else if (tables.some(([x, z, w, l, y]) => height >= y && d.y < y && Math.abs(d.x - x) < w / 2 && Math.abs(d.z - z) < l / 2))
      drops.splice(i, 1)
  }
}
