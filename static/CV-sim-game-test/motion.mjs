import { angle, clamp } from './map.mjs'

export const smooth = (x) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
export const pulse = (age, start, rise, hold, fall) =>
  smooth((age - start) / rise) * (1 - smooth((age - start - rise - hold) / fall))

// A pass winds up on the left even when the second drink is selected.
// Keep the dotted aiming line and the flight of the mug in sync.
export function passOrigin(out, p) {
  const x = Math.cos(p.yaw),
    z = Math.sin(p.yaw)
  out.x = p.x - 0.55 * x + 0.15 * z
  out.z = p.z - 0.55 * z - 0.15 * x
  return out
}

// Pose and framing only. The gameplay clock and the input basis are independent
// of the anticipation, follow-through and camera moves here.
export function motion() {
  let last,
    vx = 0,
    vz = 0,
    turn = 0,
    roll = 0,
    brake = 0,
    speed = 0,
    pose = 0,
    leadX = 0,
    leadZ = 0,
    phase = 0,
    focus = 0,
    tapX = 0,
    rest = 0,
    wash = 0,
    sweep = 0
  return (dt, n, reduced = false) => {
    const { p, t } = n
    const reset = last !== n
    last = n
    if (reset) {
      vx = p.vx
      vz = p.vz
      turn = roll = brake = pose = phase = focus = rest = 0
      wash = sweep = 0
      speed = p.speed
      leadX = leadZ = 0
      tapX = n.spout?.x || 0
    }
    const si = Math.sin(p.yaw),
      co = Math.cos(p.yaw)
    const forward = p.vx * si - p.vz * co,
      across = p.vx * co + p.vz * si
    const travel = n.phase === 'fall' || n.phase === 'lost' || n.drinking ? 0 : p.speed
    const fall = smooth((t - n.lostAt - 0.09) / 0.68)
    // The wrist follows actual tilt. The helper's scripted drink only
    // provides a gulp count, so his mug lifts once per swallow instead.
    const eks = n.eks?.active ? n.eks : null
    // A second eks is called on the spot. Hold the wall shot, mug lowered, while it is announced.
    const drinkTime = eks ? Math.max(0, t - (eks.started ?? t)) : n.eks?.repeat ? 0 : -1
    const hitAge = t - (eks?.hitAt ?? -Infinity)
    const gulp = pulse(hitAge, 0, 0.112, 0.071, 0.23)
    const cough = pulse(t - (eks?.missAt ?? -Infinity), 0, 0.077, 0.05, 0.29)
    const brace = eks && !reduced ? pulse(t - (eks.knockAt ?? -Infinity), 0, 0.06, 0, 0.16) : 0
    const finish = eks?.hits === 5 ? smooth((hitAge - 0.16) / 0.3) : 0
    const flourish = eks?.last ? 0 : finish * (1 - smooth((hitAge - 0.89) / 0.38))
    const slip = eks?.last && eks.hits === 5 ? Math.max(0, hitAge - 0.24) : 0
    const tip = eks?.tilt ?? 0.27 + 0.44 * gulp
    const sip = smooth(drinkTime / 0.39) * (1 - finish) * (1 - 0.83 * cough)
    const impact = (vx - p.vx) * si - (vz - p.vz) * co
    const side = (vx - p.vx) * co + (vz - p.vz) * si
    const fast = ease(14, dt)
    turn += ((fall ? 0 : clamp(p.spin / 6, -1, 1)) - turn) * fast
    roll += (clamp(side * 0.118 + turn * 0.59, -1, 1) - roll) * ease(11, dt)
    const recoil = (14 / (14 - 8)) * (Math.exp(-8 * dt) - Math.exp(-14 * dt))
    brake = brake * (1 - fast) + clamp(impact * 0.23, -1, 1) * recoil
    vx += (p.vx - vx) * ease(8, dt)
    vz += (p.vz - vz) * ease(8, dt)
    speed += (travel - speed) * ease(travel > speed ? 21 : 15, dt)
    const lead = reduced || n.charge || eks ? 0 : 0.105
    leadX += (vx * lead - leadX) * ease(9, dt)
    leadZ += (vz * lead - leadZ) * ease(9, dt)
    const atTap = n.pouring >= 0 && !n.hands[n.pouring]?.water
    if (atTap) tapX += ((n.spout?.x || 0) - tapX) * (focus < 0.03 ? 1 : ease(17, dt))
    focus += ((atTap ? 1 : 0) - focus) * ease(atTap ? 10 : 15, dt)
    rest += ((n.recovery?.type === 'sofa' ? 1 : 0) - rest) * ease(6, dt)
    wash += ((n.recovery?.wash ? 1 : 0) - wash) * fast
    sweep += ((n.recovery?.type === 'sweep' ? 1 : 0) - sweep) * fast

    // Advance the feet using actual travel. Stepping slows on contact with a
    // table, even when the player is still holding the run button down.
    const run = smooth((speed - 2.85) / 3.75)
    const stepLength = 0.53 + 0.345 * smooth(speed / 3.6) + 0.365 * run
    const previous = Math.floor(phase / Math.PI)
    phase += (dt * Math.min(travel, 8.2) * Math.PI) / stepLength
    const step = Math.floor(phase / Math.PI) !== previous && travel > 1.8 ? Math.floor(phase / Math.PI) % 2 : -1
    const carry = n.hands.some(Boolean) || n.tray
    // A quick change of direction pivots the feet first. Clamping the twist
    // prevents a sudden 180 degree turn when stopping or doubling back.
    const desired = travel > 0.32 && !n.charge ? clamp(-across / Math.max(2.4, forward), -0.92, 0.92) : 0
    pose += ((carry ? desired * 0.54 : desired) - pose) * ease(14, dt)
    return {
      step,
      phase,
      turn,
      roll,
      brake,
      speed,
      pose,
      leadX,
      leadZ,
      focus,
      tapX,
      rest,
      wash,
      sweep,
      fall,
      drinkTime,
      gulp,
      cough,
      brace,
      sip,
      tip,
      flourish,
      slip,
      progress: eks?.progress ?? 0,
      stride: smooth(speed / 1.55),
      run,
      stepLength,
      reduced,
      sideways: clamp(across / 6.6, -1, 1),
    }
  }
}

export function screenMotion(p, x, forward) {
  const c = Math.cos(p.orbit),
    s = Math.sin(p.orbit)
  return { x: x * c - forward * s, forward: x * s + forward * c }
}

export function view(p, m, aspect) {
  const narrow = clamp((1.22 - aspect) / 0.76)
  const speed = m.reduced ? 0 : m.run
  const zoom = m.focus * (m.reduced ? 0.4 : 1)
  const blend = (a, b) => a + (b - a) * zoom
  const orbit = p.orbit || 0,
    elevation = p.elevation || 0
  // Cut to the fuks in profile with the room behind his shoulder. Keep
  // the shot independent of the player's zoom and restore it on exit.
  if (m.drinkTime >= 0) {
    const push = m.reduced ? 0 : m.progress
    const yaw = 2.67 + 0.17 * push
    const pull = m.reduced ? 0 : m.flourish
    const drop = m.reduced ? 0 : smooth(m.slip / 0.6)
    const offset = (1 - narrow) * 0.39 + (0.1 + 0.18 * pull) * narrow
    const radius = 2.33 + 0.58 * narrow - 0.17 * push + 0.32 * pull + 0.94 * drop
    return {
      x: p.x + radius * Math.sin(yaw) - offset * Math.cos(yaw),
      z: p.z + radius * Math.cos(yaw) + offset * Math.sin(yaw),
      y: 1.46 - 0.09 * push,
      yaw,
      pitch: -0.13 + 0.042 * push + 0.077 * pull - 0.11 * drop,
      bank: -0.12 * drop,
      fov: 47 + 13 * narrow,
      near: 0.16,
    }
  }
  const follow = (blend(3.64, 2.1) * Math.cos(0.94 + elevation)) / Math.cos(0.94)
  const pitch = blend(0.94, 0.985) + elevation
  const height = blend(6.65 + narrow * 0.86 + speed * 0.22, 4.55) + elevation * blend(3.64, 2.1)
  const wide = (51 + 14 * narrow + 2.4 * speed - zoom * 4) * (p.zoom || 1)
  return {
    x: blend(p.x + m.leadX, m.tapX - 0.32) + follow * Math.sin(orbit),
    z: blend(p.z + m.leadZ, 9.21) + follow * Math.cos(orbit),
    y: height,
    yaw: orbit,
    pitch: -pitch,
    bank: 0,
    fov: wide,
    near: 0.23,
  }
}
