import { brushTail } from './fox.js'
import * as T from './vendor/three.module.min.js'
import { PI, person, packBody, sides, group, ball, cyl, box, bake, rod, panel, gold, bottleOpener } from './models.js'
import { dressArm } from './regalia.js'
import { stocking, pump, skirt } from './player-shapes.js'
import { clamp, angle } from './map.mjs'
import { motion, pulse, smooth, ease } from './motion.mjs'
import { slipImpact, slipSeconds } from './physics.mjs'
import { balance, invite, lateralPlant } from './balance.mjs'
import { shade } from './hall.js'
import { drinkLimit } from './service.mjs'
import { porcelain } from './glassware.js'

const V = T.Vector3,
  up = new V(0, 1, 0),
  mix = T.MathUtils.lerp
const cream = 0xfff3d9
const passWeight = (gesture, t) => (gesture ? pulse(t - gesture.at, 0, 0.098, 0.047, 0.246) : 0)

// The boots go first. Hang for a beat, land, then rock onto the heels.
// Sample the gameplay clock so a slow frame can't delay the recovery.
function arc(age, start, duration) {
  const u = clamp((age - start) / duration)
  return 4 * u * (1 - u)
}
function pratfall(age) {
  return {
    age,
    flat: (.24 * smooth(age / .1) + .76 * smooth((age - .13) / (slipImpact - .13))) * (1 - smooth((age - .55) / .2)),
    panic: pulse(age, 0, .1, .075, .14),
    air: arc(age, .035, slipImpact - .035),
    rebound: arc(age, slipImpact, .16),
    tuck: pulse(age, .52, .18, .008, .135),
    hop: arc(age, .758, slipSeconds - .758),
    cap: arc(age, .1, .34) + .32 * arc(age, .44, .145) + .35 * arc(age, .741, slipSeconds - .741),
  }
}

// All three orbit together in a single draw, only during the dazed beat.
function dizzyStars(parent) {
  const stars = group(parent, 0, .78, 1)
  for (let i = 0; i < 3; i++) {
    const star = group(stars, .56 * Math.sin(i * PI * 2 / 3), 0, .56 * Math.cos(i * PI * 2 / 3))
    const tip = j => {
      const a = j * PI / 5 + i
      const r = j % 2 ? .073 : .171
      return [r * Math.sin(a), 0, r * Math.cos(a)]
    }
    for (let j = 0; j < 10; j++)
      panel(star, j % 2 ? 0xffc80b : 0xfff59b, [0, .045, 0], tip(j), tip(j + 1))
  }
  bake(stars)
  stars.visible = false
  return stars
}

// Each segment is modelled on +Y. Match both ends of a sleeve or trouser
// to the actual joint positions, including during the turn and the lunge.
function segment(parent, colour, r1, r2, cuff = false, thickness = 1, fit, side) {
  const bone = group(parent),
    delta = new V()
  cyl(bone, colour, 0, 0.49, 0, r2, r1, 1.05, 9)
  bone.scale.set(thickness, 1, thickness)
  if (fit?.costume.band === 'arm') dressArm(bone, fit.costume, fit.uniform, side)
  if (cuff) {
    cyl(bone, cream, 0, 0.94, 0, r2 * 1.03, r2 * 1.065, 0.23, 10)
    ball(bone, gold, r2, 0.76, 0.015, 0.013, 0.046, 0.013)
  }
  bake(bone)
  return (a, b) => {
    delta.subVectors(b, a)
    bone.position.copy(a)
    bone.scale.y = Math.max(0.001, delta.length())
    bone.quaternion.setFromUnitVectors(up, delta.normalize())
  }
}
// Intersect two equal-length bone arcs. The bend vector chooses the side
// of the limb on which the elbow or knee sits.
function limb(parent, suit, arm, fit, side, skin) {
  const thickness = fit ? (arm ? fit.sleeve : fit.leg) : 1
  const covered = !arm && fit?.costume.model === 'woman'
  const axis = new V(), mid = new V()
  let top, bottom, hinge
  if (covered) {
    const calf = group(parent)
    stocking(calf, suit, skin)
    bake(calf)
    bottom = (a, b) => {
      axis.subVectors(a, b)
      calf.position.copy(a)
      calf.scale.set(thickness, axis.length() / 0.465, thickness)
      calf.quaternion.setFromUnitVectors(up, axis.normalize())
    }
  } else {
    top = segment(parent, suit, arm ? 0.108 : 0.126, arm ? 0.087 : 0.101, false, thickness, arm ? fit : null, side)
    bottom = segment(parent, suit, arm ? 0.089 : 0.105, arm ? 0.071 : 0.082, arm, thickness)
    hinge = group(parent)
    ball(hinge, suit, 0, 0, 0, (arm ? 0.089 : 0.106) * thickness)
    bake(hinge)
  }
  const length = (arm ? 0.337 : 0.324) * (fit ? 1 + (fit.height - 1) * 0.54 : 1)
  return (a, b, pole, fitKnee) => {
    axis.subVectors(b, a)
    const half = axis.length() * 0.5
    axis.normalize()
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    mid.lerpVectors(a, b, 0.5).addScaledVector(pole, Math.sqrt(Math.max(0.0005, length * length - half * half)))
    if (fitKnee) fitKnee(mid, -side)
    if (top) top(a, mid)
    bottom(mid, b)
    if (hinge) hinge.position.copy(mid)
    return mid
  }
}
function makeSide(parent, s, skin, suit, fit) {
  // The jacket faces -Z in play, so the studio's right sleeve is mirrored.
  const leg = limb(parent, suit, false, fit, s, skin),
    arm = limb(parent, suit, true, fit, -s)
  const boot = group(parent),
    palm = group(parent)
  boot.name = s > 0 ? 'rightBoot' : 'leftBoot'
  palm.name = s > 0 ? 'rightPalm' : 'leftPalm'
  if (fit?.costume.model === 'woman') {
    const shoe = group(boot)
    shoe.rotation.y = PI
    pump(shoe, suit)
  } else {
    ball(boot, 0x15121b, 0, -0.055, -0.065, 0.112, 0.081, 0.209)
    ball(boot, 0x30222a, 0, -0.009, -0.078, 0.109, 0.089, 0.187)
    ball(boot, 0x12141e, 0, 0.01, 0, 0.102, 0.107, 0.099)
    box(boot, 0x16121a, 0, -0.071, 0.03, 0.164, 0.063, 0.149)
    for (const z of [-0.126, -0.087]) box(boot, 0x594143, 0, 0.067, z, 0.115, 0.016, 0.018)
  }
  const shoeGeometry = bake(boot).geometry
  // The toe and the heel are separate contact points. When rolling into
  // a step, lift only as far as the lowest point on the rotated shoe.
  const plant = fit?.costume.model === 'woman' && (() => {
    const positions = shoeGeometry.attributes.position.array
    boot.updateMatrix()
    const m = boot.matrix.elements
    let height = boot.position.y
    for (let i = 0; i < positions.length; i += 3)
      height = Math.max(height, 0.002 - m[1] * positions[i] - m[5] * positions[i + 1] - m[9] * positions[i + 2])
    boot.position.y = height
  })
  ball(palm, skin, 0, 0, 0, 0.091, 0.092, 0.084)
  ball(palm, skin, -s * 0.041, 0.052, -0.05, 0.062, 0.047, 0.049)
  for (let k = 0; k < 3; k++) ball(palm, skin, s * 0.041, (k - 1) * 0.04, -0.043, 0.051, 0.035, 0.057)
  bake(palm)
  return { s, arm, leg, boot, palm, plant, hip: new V(), shoulder: new V(), pole: new V(), pickup: 1, loaded: 0 }
}
// A single instanced draw for the helper's empties, attached to his tray.
function returnTray(parent) {
  const tray = group(parent)
  box(tray, 0x793d22, 0, -0.022, 0, 0.93, 0.055, 0.48)
  for (const s of sides) box(tray, gold, 0, 0.003, s * 0.23, 0.93, 0.036, 0.024)
  bake(tray)
  const mold = new T.Group()
  for (const y of [0.02, 0.268]) {
    const point = (i) => [0.107 * Math.sin((i * PI) / 4), y, 0.107 * Math.cos((i * PI) / 4)]
    for (let i = 0; i < 8; i++) rod(mold, cream, point(i), point(i + 1), 0.012, 0.012, 4)
  }
  for (const s of sides) rod(mold, 0xb7d8db, [s * 0.105, 0.013, 0], [s * 0.105, 0.27, 0], 0.014, 0.014, 4)
  cyl(mold, 0x965324, 0, 0.04, 0, 0.106, 0.106, 0.036, 10)
  box(mold, 0xf6e6bf, 0.139, 0.14, 0, 0.07, 0.113, 0.025)
  const cups = new T.InstancedMesh(bake(mold).geometry, new T.MeshBasicMaterial({ vertexColors: true }), 8)
  const mat = new T.Matrix4()
  for (let i = 0; i < 8; i++)
    cups.setMatrixAt(
      i,
      mat.makeTranslation(((i % 3) - 1) * 0.29, Math.floor(i / 6) * 0.278, ((Math.floor(i / 3) % 2) - 0.5) * 0.216),
    )
  cups.frustumCulled = false
  tray.add(cups)
  const cup = porcelain(tray)
  cup.scale.setScalar(.91)
  return { tray, cups, cup, mat }
}

function brush(parent) {
  const tool = group(parent)
  box(tool, 0x985032, 0, 0.077, 0, 0.45, 0.065, 0.132)
  for (let i = -3; i <= 3; i++) box(tool, 0xf0af57, i * 0.066, 0.017, 0, 0.056, 0.09, 0.13).rotation.z = i * 0.047
  cyl(tool, 0xe39c4f, 0, 0.59, 0, 0.027, 0.027, 1.05, 8)
  bake(tool)
  return tool
}
export function fuks(scene, stein, helper = false) {
  const root = group(scene),
    bodyTurn = group(root),
    hip = group(bodyTurn)
  const { body, head, hat, skin, suit, mouth, eyes, banda, fit } = person(hip, 9, helper ? 'runner' : 'hero')
  const hatRest = hat.position.clone()
  const hatTilt = fit ? hat.rotation.z : -0.101
  const { width = 1, height = 1, depth = 1 } = fit ?? {}
  const shoulder = fit ? 0.86 * width * fit.shoulder : 0.256
  const rise = (height - 1) * 0.415
  body.scale.set(0.86 * width, 0.76 * height, 0.88 * depth)
  body.position.y = -0.49 * height
  body.rotation.y = PI
  if (helper) root.scale.setScalar(0.955)
  if (fit) {
    // Keep facial proportions and cap fit independent of shoulder width.
    const size = helper ? 1.025 : 1.153
    head.scale.set(size * fit.headWidth / body.scale.x, size * fit.headHeight / body.scale.y, size / body.scale.z)
  } else if (helper) head.scale.set(1.21, 1.25, 1.22)
  else head.scale.set(1.46, 1.5, 1.39)
  head.position.y = 1.585
  const blush = group(head, 0, 0.01, 0.213)
  for (const s of sides) ball(blush, 0xea6853, s * 0.127, 0, 0.012, 0.057, 0.032, 0.011)
  bake(blush)
  const delivery = helper ? returnTray(bodyTurn) : null
  const broom = brush(bodyTurn)
  const sweepTarget = new V(),
    sweepGrip = new V()
  const draught = { fill: 0.9, foam: 0.05, sx: 0, sz: 0 }
  let lastState,
    windup = 0,
    pouringSlot = -1,
    fan = 0,
    carrying = 0,
    cross = 0,
    advance = 1
  const woman = fit?.costume.model === 'woman'
  const tails = woman ? null : sides.map((s) => {
    const tail = group(hip, s * 0.122 * width, 0.132, 0.125 * depth)
    tail.scale.x = width
    box(tail, suit, 0, -0.127, 0.017, 0.24, 0.26, 0.071)
    box(tail, 0x343546, 0, -0.247, 0.018, 0.238, 0.018, 0.074)
    bake(tail)
    return tail
  })
  const lip = new V(),
    grip = new V(),
    offset = new V()
  const limbs = sides.map((s) => makeSide(bodyTurn, s, skin, suit, fit))
  // All drinks share the left grip. The right fist catches and carries empties.
  const drinks = Array.from({ length: drinkLimit }, () => stein(bodyTurn))
  const ritual = stein(bodyTurn)
  const returns = group(bodyTurn)
  const damp = group(body, -.16, 1.08, .178)
  for (const [x,y,r] of [[0,0,.1],[.04,-.09,.055],[-.045,.04,.05]]) ball(damp, 0x855b36, x,y,.008,r,.72*r,.022)
  bake(damp)
  packBody(bodyTurn, [damp, blush, delivery?.tray, broom, ritual.root, ...drinks.map((drink) => drink.root)])
  const garment = woman && skirt(body, suit)
  const toJacket = woman && new T.Matrix4()
  const toFloor = woman && new T.Matrix4()
  const knees = woman && [new V(), new V()]
  // Keep each folded knee on its own side of the skirt during a pratfall.
  const fitKnee = woman && ((knee, side) => {
    knee.applyMatrix4(toJacket)
    knee.y = Math.min(knee.y, 0.521)
    knee.x = side * Math.max(0.13, knee.x * side)
    knee.applyMatrix4(toFloor)
  })
  const snow = group(limbs[0].palm, 0, .13, -.04)
  ball(snow, 0xf6fcff, 0, 0, 0, .165, .165, .165, true)
  bake(snow)
  const plume = !helper && brushTail(hat, 0.14, 0.073, -0.164)
  const stars = dizzyStars(bodyTurn)
  const opener = !helper && bottleOpener(banda)
  if (opener) {
    const sash = ['fox', 'tricolour', 'single'].includes(fit?.costume.band ?? 'fox')
    if (sash) opener.position.set(fit?.costume.bandSide === 'left' ? -.282 : .282, .841, -.191)
    else opener.position.set(.193, .891, -.173)
  }
  const contact = shade(root, 0, 0.026, 0, 1.27, 0.91)
  const floorShadows = sides.map(() => shade(root, 0, 0.027, 0, 0.55, 0.69))
  function animate(n, m, dt) {
    const { p, t } = n
    snow.visible = !!n.snowball && !n.hands.some(Boolean) && !n.drinking && !n.toasting
    const { phase, stride, run, turn, roll, brake, rest, gulp, drinkTime, brace, cough, wash, sweep } = m
    // Keep the final collapse and the reduced-motion fall separate.
    const slipAge = p.slip?.until > t ? t - p.slip.at : -1
    const flop = slipAge >= 0 && !m.reduced && !m.fall ? pratfall(slipAge) : null
    const slip = flop ? flop.flat : pulse(slipAge, 0, 0.22, 0.29, slipSeconds - 0.51)
    const fall = Math.max(m.fall, slip)
    const gait = balance(n, m)
    const sip = gait.toast ? gait.sip : m.sip
    if (lastState !== n) {
      lastState = n
      carrying = windup = cross = 0
      advance = 1
      pouringSlot = -1
      fan = 0
      for (const limb of limbs) {
        limb.pickup = 1
        limb.loaded = 0
      }
    }
    const amount = m.reduced ? 0.32 : 1
    if (plume) {
      plume.visible = !!n.borrowedTail
      plume.rotation.set(-1.22 + 0.5 * run + 0.09 * stride * Math.sin(phase), -0.47 + amount * (turn * 0.5 + 0.34 * Math.sin(t * 4)), 0, 'YXZ')
    }
    const { flourish } = m
    const tip = gait.toast ? 0.21 + 0.41 * gait.tilt : m.tip
    const fidget = Math.sin(t * 3.79)
    const posing = n.photoPose || 0
    const carryingTray = !!n.tray
    const setAside = Math.max(smooth(sweep / 0.62), slip)
    carrying += ((carryingTray ? 1 : 0) - carrying) * ease(18, dt)
    const catching = pulse(t - (n.catchAt ?? -Infinity), 0, 0.085, 0.045, 0.36)
    if (n.pouring >= 0) pouringSlot = n.pouring
    let carried = 0
    for (let i = 0; i < n.hands.length; i++) {
      if (n.hands[i] && i !== n.pouring) carried++
    }
    const holding = carried > 0 || n.pouring >= 0
    fan = carried > 1 ? 1 : fan * (1 - ease(21, dt))
    const age = t - (n.wobbleAt ?? -Infinity)
    const teeter = pulse(age, 0, 0.135, 0.035, 0.68) * amount
    const stumble = teeter ? Math.sin(11 * age) * teeter : 0
    const hiccup = pulse(t - (n.hiccupAt ?? -Infinity), 0, 0.055, 0.025, 0.21) * amount
    const wobble = n.impairment * 0.024 * Math.sin(t * 3.96) * amount * (1 - sip) + 0.22 * stumble
    let serving = 0, gesture
    for (const g of n.gestures) {
      const weight = passWeight(g, t)
      if (weight > serving) {
        serving = weight
        gesture = g
      }
    }
    const shift = Math.cos(phase - 0.85) * stride
    // Dip into heel strike, stretch in flight, then let the head and hat
    // follow the torso with a small phase offset.
    const bob = (0.046 + 0.066 * run) * Math.sin(phase - 0.24) ** 2 * stride
    const swing = Math.cos(phase) * stride,
      bounce = amount * (bob - 0.032 * stride + 0.012 * fidget) + 0.042 * gait.bounce * Math.sin(2 * phase)
    const land = flop ? pulse(slipAge, slipImpact - .055, .055, 0, .075) : pulse(t - n.lostAt, 0.56, 0.11, 0.015, 0.32)
    const victory =
      n.midnight && n.phase === 'play' && !holding && !n.drinking && !n.recovery && !serving
        ? pulse(t, 300, 0.21, 0.56, 0.27)
        : 0
    windup += ((n.charge ? smooth((t - n.charge.at) / 0.4) : 0) - windup) * ease(n.charge ? 23 : 32, dt)
    const dash = p.dashUntil > t ? Math.sin(((p.dashUntil - t) * PI) / 0.16) * amount : 0
    const scrub = wash + sweep
    const scrubStroke = Math.sin(t * 15)
    const prep = n.prep ? pulse(t - n.prep.at, 0, n.prep.total * 0.2, n.prep.total * 0.55, n.prep.total * 0.25) : 0
    const hipY =
      0.61 +
      bounce -
      (0.113 + 0.025 * scrubStroke) * wash -
      0.137 * sweep -
      0.086 * windup -
      0.068 * dash +
      0.094 * Math.sin(PI * m.focus) -
      0.19 * rest -
      0.113 * serving -
      0.071 * Math.min(1, Math.abs(brake)) * amount -
      (0.145 + 0.035 * gait.catch) * catching -
      gait.drop -
      0.075 * cough -
      0.043 * brace +
      0.072 * hiccup +
      0.054 * gulp +
      0.065 * victory
    const stretch = m.focus
    root.position.set(mix(p.x, m.tapX - 0.47, stretch), 0, mix(p.z, 8.845, stretch))
    root.rotation.y = -p.yaw + angle(PI - 0.248 + p.yaw) * stretch
    if (!helper) {
      banda.rotation.z = n.crooked ? -.085 : 0
      opener.visible = !!n.hasOpener
      if (opener.visible) {
        const swing = amount * (.31 * stride * Math.cos(phase - .52) + .19 * turn)
        opener.rotation.set(.32 + swing, -.56, .04 - swing * .43, 'YXZ')
      }
    }
    damp.visible = !helper && !!n.stained
    bodyTurn.rotation.y = m.pose
    const twist = -serving * 0.31 + 0.23 * windup
    hip.position.set(
      (0.045 * shift - 0.072 * roll + 0.062 * turn) * amount - 0.076 * stumble + 0.24 * gait.lean,
      mix(hipY + rise, 0.215 - 0.031 * land, fall),
      0.021 * stride - 0.067 * serving,
    )
    hip.rotation.set(
      mix(
        -0.115 * stride -
          0.18 * run +
          0.14 * windup -
          0.21 * dash -
          0.28 * serving -
          0.14 * m.focus +
          0.14 * brake +
          (0.06 + 0.17 * tip) * sip -
          0.43 * flourish +
          0.15 * rest -
          0.19 * scrub -
          0.21 * catching +
          0.13 * gulp -
          0.33 * cough -
          0.077 * hiccup +
          gait.pitch,
        1.49 + 0.146 * land,
        fall,
      ),
      (0.14 * Math.sin(phase - 0.31) * stride + 0.225 * turn + 0.17 * sweep * scrubStroke) * amount +
        twist +
        0.16 * gait.bounce * swing +
        0.16 * gait.raise -
        gait.dodge * 0.24,
      amount * (roll * 0.21 + 0.058 * shift) - wobble - gait.lean - 0.079 * gulp + (0.071 + 0.107 * gait.catch) * catching,
      'YXZ',
    )
    head.rotation.set(
      0.043 * fidget -
        0.24 +
        0.049 * n.impairment * Math.sin(t * 3.1) * amount * (1 - sip) +
        0.22 * stretch -
        (0.12 + 0.38 * tip) * sip +
        0.75 * flourish -
        0.21 * gulp +
        0.27 * cough +
        0.18 * scrub +
        0.15 * catching +
        0.12 * serving +
        0.26 * rest -
        0.14 * hiccup -
        0.087 * gait.swagger +
        0.084 * gait.trip +
        0.077 * gait.brake -
        0.087 * gait.raise +
        (n.salute || 0) * (0.05 + 0.12 * Math.sin(t * 8)),
      -0.36 * turn + 0.086 * Math.sin(2.4 * t) + 0.21 * m.sideways - twist * 0.67,
      0.075 * swing - 0.13 * roll + 0.18 * gulp + wobble * 0.6 - 0.13 * cough + 0.48 * gait.lean + 0.081 * gait.raise,
    )
    head.position.y =
      1.61 + amount * (0.024 * Math.cos(2 * phase - 0.69) * stride + 0.017 * fidget + 0.038 * brake + 0.048 * gulp - 0.05 * cough)
    hat.rotation.x =
      -0.01 + amount * (0.079 * stride * Math.cos(phase * 2 - 0.99) + 0.111 * brake + 0.087 * land - 0.129 * gulp + 0.135 * cough)
    hat.rotation.z = hatTilt + amount * (0.11 * roll - 0.043 * swing + 0.16 * stumble)
    mouth.scale.y = 0.74 + run * 0.85 + gulp * 1.8 + cough * 2.35 + hiccup * 1.25 + 0.8 * teeter + 1.08 * gait.raise
    blush.visible = n.impairment > 0 || (drinkTime >= 0 && m.progress > 0.3)
    blush.scale.y = 0.39 + n.impairment * 0.22
    eyes.scale.y = fall > 0.5 || gulp > 0.4 || cough > 0.38 || rest > 0.9 || t % 3.8 < 0.085 ? 0.09 : 1 + 0.43 * teeter
    hat.position.copy(hatRest)
    stars.visible = false
    if (flop) {
      const { panic, air, rebound, tuck, hop, cap } = flop
      hip.position.y += .18 * air + .115 * rebound - .19 * tuck + .055 * hop
      hip.position.z -= .15 * panic + .085 * air
      hip.rotation.x += .13 * panic - .21 * rebound - .51 * tuck + .105 * hop
      hip.rotation.z += .19 * panic - .125 * rebound + .085 * tuck
      head.rotation.x += .33 * slip + .22 * tuck - .21 * hop
      head.rotation.z += .23 * panic - .21 * rebound
      // The cap keeps going as its owner changes direction. Local +Z
      // points up once the fuks is flat on his back.
      hat.position.x -= .41 * cap
      hat.position.y += .39 * cap * (1 - .51 * slip)
      hat.position.z += .19 * cap * slip
      hat.rotation.z += .48 * cap - .27 * rebound - .23 * tuck
      mouth.scale.y += 2.45 * panic + 1.45 * slip
      eyes.scale.y = land > .1 ? .09 : 1 + .83 * panic + .44 * rebound
      const dazed = pulse(slipAge, slipImpact, .066, .153, .078)
      if (dazed > 0) {
        stars.visible = true
        stars.rotation.y = (slipAge - slipImpact) * 9
        stars.scale.setScalar(dazed)
      }
    }
    contact.scale.set(1.24 - bounce, 1.03 + fall * 0.85, 1)
    contact.position.z = fall * 0.32
    if (delivery) {
      const { tray, cups, cup, mat } = delivery
      tray.visible = carryingTray
      if (carryingTray) {
        cups.count = Math.min(8, n.tray)
        cup.visible = !!n.porcelainTray
        if (cup.visible) {
          cups.getMatrixAt(--cups.count, mat)
          cup.position.setFromMatrixPosition(mat)
          cup.position.z += Math.sign(cup.position.z) * .045
          cup.rotation.y = -Math.sign(cup.position.z) * PI / 2
        }
        tray.position.set(
          mix(-roll * 0.06, -0.67, setAside),
          mix(0.95 + bounce * 0.55, 0.089, setAside),
          mix(-0.482, -0.21, setAside),
        )
        tray.rotation.set(0.085 * brake, 0, 0.12 * roll + 0.105 * stumble)
      }
    }
    broom.visible = n.recovery?.type === 'sweep'
    if (broom.visible) {
      const target = n.recovery.obj
      sweepTarget.set(target.x, 0.074, target.z)
      bodyTurn.worldToLocal(sweepTarget)
      sweepTarget.x += scrubStroke * 0.329
      sweepGrip.set(0.137 + 0.147 * scrubStroke, 1.003 + 0.053 * Math.cos(t * 15), -0.417)
    }
    if (posing) {
      head.rotation.z += 0.276 * posing
      head.rotation.x += 0.12
      mouth.scale.y = 2.31
      eyes.scale.y = 1.27
      hip.rotation.z += 0.073 * posing
      delivery.tray.position.y += 0.045
      carrying = 1
    }
    hip.updateMatrix()
    body.updateMatrix()
    if (woman) toJacket.copy(toFloor.multiplyMatrices(hip.matrix, body.matrix)).invert()
    head.updateMatrix()
    lip.set(0, -0.071, 0.266).applyMatrix4(head.matrix).applyMatrix4(body.matrix).applyMatrix4(hip.matrix)
    // Work in the actor's current basis, not its final target angle. This
    // lets the feet step sideways and back while aiming mid-run.
    const facing = p.yaw - m.pose
    if (p.speed > 0.2) {
      const blend = ease(21, dt)
      cross += ((p.vx * Math.cos(facing) + p.vz * Math.sin(facing)) / p.speed - cross) * blend
      advance += ((p.vx * Math.sin(facing) - p.vz * Math.cos(facing)) / p.speed - advance) * blend
    }
    for (let i = 0; i < 2; i++) {
      const l = limbs[i],
        { arm, leg, boot, palm, pole, s } = l
      const step = phase + i * PI
      // The ground stroke tracks actual travel. The toe stays behind for a
      // moment as the heel lifts, then the knee drives the boot forward.
      const support = 0.41 - 0.148 * run
      const u = (step / (2 * PI)) % 1
      const recovery = clamp((u - support) / (1 - support))
      const high = Math.sin(PI * recovery) * stride
      const reach = m.stepLength * support * stride
      const stroke = u < support ? (2 * u) / support - 1 : 1 - 2 * smooth(recovery) + 0.33 * run * Math.sin(recovery * 2 * PI)
      const kick = high * (0.132 + 0.183 * run + 0.108 * gait.bounce) * (0.69 + 0.31 * Math.cos(recovery * PI))
      const pivot = Math.max(0, turn * s) * (1 - stride) * amount
      const footZ = stroke * reach + 0.053 * high
      const correction = Math.max(0, gait.side * s) * Math.max(0, gait.brake)
      const plant = s * windup * 0.165 + (i ? 1 : -1) * 0.177 * serving + correction * 0.18
      const stance = 0.139 + 0.038 * stride + 0.042 * teeter + 0.045 * catching + 0.076 * correction + 0.105 * gait.trip
      boot.position.set(
        lateralPlant(s, stance, cross * stride, footZ) + 0.081 * stumble,
        0.134 + (kick + 0.078 * pivot) * (1 - fall) + 0.106 * land + 0.203 * Math.sin(PI * stretch) * (0.65 + 0.35 * s),
        mix(advance * footZ - plant - 0.286 * rest - 0.101 * pivot - 0.096 * s * scrub, -0.5, fall),
      )
      boot.rotation.set(
        -high * (0.56 + 0.83 * run) * Math.max(0, stroke) + 0.24 * high * Math.max(0, -stroke) + 0.91 * fall,
        -s * (0.128 + 0.28 * high * gait.bounce) - 0.31 * cross * stride + 0.25 * turn,
        s * 0.056 * high + s * 0.24 * fall,
      )
      l.hip.set(s * 0.132 * width, 0.018, 0).applyMatrix4(hip.matrix)
      if (flop) {
        const { age, tuck } = flop
        const out = pulse(age, .026 + i * .055, .11, .38 - i * .055, .18)
        const kick = .55 + s * .49 * Math.sin((age - .19) * 23)
        boot.position.lerp(offset.set(
          s * (.26 + .105 * kick), l.hip.y + .52 * Math.sin(kick), l.hip.z - .53 * Math.cos(kick),
        ), out)
        boot.position.z -= .16 * tuck
        boot.rotation.x = mix(boot.rotation.x, .93 + kick, out)
        boot.rotation.z += s * .28 * out
      }
      if (woman) {
        // A heel must stay below the hem even when the actor tumbles
        // backwards. Resolve this in jacket space before floor contact.
        boot.position.applyMatrix4(toJacket)
        boot.position.y = Math.min(boot.position.y, 0.258)
        boot.position.applyMatrix4(toFloor)
        l.plant()
      }
      const knee = leg(l.hip, boot.position, pole.set(s * 0.214, 0.33, -1), fitKnee)
      if (woman) knees[1 - i].copy(knee).applyMatrix4(toJacket)
      floorShadows[i].position.copy(boot.position).applyAxisAngle(up, m.pose)
      floorShadows[i].position.y = 0.031
      floorShadows[i].scale.setScalar(0.54 - 0.23 * high)
      if (tails) {
        tails[i].rotation.x = -0.25 - 0.64 * run - 0.25 * stride - 0.23 * serving + amount * 0.23 * stride * Math.sin(step - 0.57)
        tails[i].rotation.z = 0.085 * s + 0.24 * roll
      }
      const pass = i === 0 ? serving : 0
      const cast = gesture?.kind === 'throw' ? pass : 0
      const pour = i === 0 && n.pouring >= 0
      const hold = i === 0 && holding
      const drinkingHand = i === 1 && (drinkTime >= 0 || gait.toast)
      const empties = i === 1 && n.dirty > 0 && !drinkingHand
      const loaded = hold || drinkingHand || empties || (i === 0 && snow.visible)
      const raised = drinkingHand ? sip : 0
      l.pickup += ((pour ? 0 : 1) - l.pickup) * ease(15, dt)
      const swingArm = (0.323 + 0.16 * run + 0.042 * gait.swagger) * stride * Math.cos(step + 0.31)
      let x = s * (0.416 + 0.052 * stride),
        y = 0.604 + bounce + 0.24 * Math.abs(swingArm) + 0.117 * run,
        z = 0.038 + swingArm
      x += s * (0.076 * gait.swagger + 0.177 * gait.trip + 0.19 * Math.abs(gait.brake))
      y += 0.12 * gait.bounce + 0.33 * gait.trip + 0.16 * Math.abs(gait.dodge)
      // Carry arms counteract most of the vertical stride. Keep an empty
      // hand available to windmill when the liquid reaches the rim.
      l.loaded += ((loaded || pass || (windup > 0.04 && !i) ? 1 : 0) - l.loaded) * ease(21, dt)
      if (l.loaded > 0.001) {
        x = mix(x, s * (0.415 + 0.052 * run + 0.021 * Math.sin(t * 4.3 + i) + 0.103 * teeter) - 0.074 * roll, l.loaded)
        y = mix(
          y,
          1.016 +
            0.033 * stride +
            0.084 * run +
            amount * (bounce * 0.39 + 0.037 * swing * s + 0.043 * roll * s) +
            (wobble * 0.57 - 0.27 * gait.lean) * s +
            0.066 * gait.bounce * swing * s,
          l.loaded,
        )
        z = mix(z, -0.382 + 0.069 * swing * s + 0.094 * turn * s - 0.083 * teeter, l.loaded)
      }
      if (hold) x -= 0.147 * fan
      if (empties) {
        x += 0.183
        y -= 0.103
      }
      if (teeter && !loaded) {
        x = mix(x, s * 0.81, teeter)
        y = mix(y, 1.139 + 0.407 * Math.sin(10 * age + i * PI), teeter)
        z = mix(z, 0.355 * Math.cos(10 * age + i * PI), teeter)
      }
      if (catching && !pour && !n.charge) {
        const reaching = i === 1
        x = mix(x, s * (reaching ? 0.396 + 0.074 * gait.catch : 0.631), catching)
        y = mix(y, reaching ? 0.807 - 0.09 * gait.catch : 1.196 + 0.131 * gait.catch, catching)
        z = mix(z, reaching ? -0.707 : -0.082, catching)
      }
      if ((hold || empties) && !pour) {
        x = mix(x, s * 0.63, stretch)
        y = mix(y, 1.235, stretch)
        z = mix(z, 0.086, stretch)
      }
      if (pour || l.pickup < 0.996) {
        x = mix(s * 0.262, x, l.pickup)
        y = mix(1.28, y, l.pickup)
        z = mix(-0.68, z, l.pickup)
      }
      if (i === 0) {
        z += 0.47 * windup
        x += 0.065 * s * windup
        y -= 0.13 * windup
      }
      x = mix(x, s * 0.265, pass)
      z = mix(z, -0.79, pass)
      y = mix(y, (gesture?.kind === 'set' ? 0.65 : 1.21) + cast * 0.22, pass)
      if (drinkingHand) {
        if (gait.toast) {
          x = mix(x, 0.54, gait.raise)
          y = mix(y, 1.49, gait.raise)
          z = mix(z, -0.372, gait.raise)
        }
        x = mix(x, s * 0.19, raised)
        z = mix(z, -0.496, raised)
        y = mix(y, 1.42 + 0.022 * Math.cos(t * 23) * amount, raised)
        // Lead the empty mug away from the face before inverting it.
        x = mix(x, 0.32, flourish)
        y = mix(y, 1.62, flourish)
        z = mix(z, -0.527, flourish)
      } else if (drinkTime >= 0 && !hold) {
        x = mix(x, s * (0.455 + 0.149 * cough), smooth(drinkTime / 0.26))
        z = mix(z, -0.21, smooth(drinkTime / 0.26))
        y += 0.277 * brace + 0.417 * gulp + 0.406 * cough
        x += s * 0.25 * flourish
      }
      if (victory) {
        x = mix(x, s * 0.63, victory)
        y = mix(y, 1.71, victory)
        z = mix(z, -0.21, victory)
      }
      if (n.salute && i && !carryingTray && !scrub && !drinkingHand) {
        x = mix(x, 0.486 + 0.115 * Math.sin(t * 10) * amount, n.salute)
        y = mix(y, 1.48, n.salute)
        z = mix(z, -0.294, n.salute)
      }
      if (scrub > 0.001 && !hold) {
        z = mix(z, -0.464 - 0.126 * Math.sin(t * 15 + i * PI), wash)
        x = mix(x, s * 0.188 + 0.094 * Math.cos(t * 15), wash)
        y = mix(y, 1.126 + 0.054 * Math.sin(t * 15 + 0.4), wash)
        // Plant the right hand near the top. An unladen left arm
        // follows the same handle lower down, towards the brush head.
        if (broom.visible) {
          const point = grip.lerpVectors(sweepGrip, sweepTarget, i ? 0 : 0.285)
          x = mix(x, point.x, sweep)
          y = mix(y, point.y, sweep)
          z = mix(z, point.z, sweep)
        }
      }
      if (prep && !loaded) {
        x = mix(x, s * 0.183, prep)
        y = mix(y, 1.229 + 0.078 * s, prep)
        z = mix(z, -0.511 + 0.081 * s, prep)
      }
      if (delivery && carrying > 0.001) {
        const tray = delivery.tray
        const supporting = carrying * (1 - setAside)
        x = mix(x, tray.position.x + 0.435 * s, supporting)
        y = mix(y, tray.position.y - 0.039 + 0.435 * s * tray.rotation.z, supporting)
        z = mix(z, tray.position.z, supporting)
      }
      x = mix(x, s * 0.65, fall)
      y = mix(y, 0.19 + 0.18 * land + (hold ? 0.19 * slip : 0), fall)
      z = mix(z, 0.42, fall)
      palm.position.set(x, y, z)
      if ((pour || l.pickup < 0.996) && hold) {
        const special = n.hands[pouringSlot]?.porcelain
        const target = bodyTurn.worldToLocal(grip.set(m.tapX - 0.32 - s * (special ? .24 : .176), special ? 1.28 : 1.255, 9.58))
        palm.position.lerp(target, (1 - l.pickup) * stretch)
      }
      const tilt = (0.05 * stride + 0.067 * roll * s + 0.088 * brake) * amount
      const angleX = tilt + raised * (0.36 + 1.29 * tip + 0.08 * gulp)
      if (drinkingHand) {
        ritual.root.rotation.set(mix(angleX, PI, flourish), 0, 0.029 + tilt * 0.53)
        // The right hand grips the +X handle on this side of the glass.
        // Mirroring it would force the forearm across the face.
        offset.set(-0.2, -0.166, 0).applyQuaternion(ritual.root.quaternion)
        grip.set(0, 0.361, 0.117).applyQuaternion(ritual.root.quaternion).add(offset)
        palm.position.lerp(grip.negate().add(lip), raised)
      }
      palm.rotation.set(drinkingHand ? angleX : 0.19 + swingArm * (1 - l.loaded), 0.23 * s, -0.07 * s)
      l.shoulder.set(s * shoulder, 0.468 * height, 0).applyMatrix4(hip.matrix)
      if (flop && !carryingTray && !drinkingHand) {
        // Windmill the free hand. The absurd priority is saving the beer.
        const wave = Math.sin(flop.age * 28) * s
        const reach = pulse(flop.age, 0, .1, .46, .22)
        const save = hold || empties
        offset.set(s * (.42 + .14 * wave), save ? .49 : .19 + .37 * wave, save ? -.08 : .32 * Math.cos(flop.age * 28))
        offset.clampLength(0, .65).add(l.shoulder)
        offset.y = Math.max(.11, offset.y)
        palm.position.lerp(offset, reach)
      }
      // Protect the shoulder during abrupt reversals, without moving
      // the glass away from a fixed spout or the drinker's lips.
      if (!pour && !drinkingHand && !broom.visible && !carryingTray && !fall) {
        const d = palm.position.distanceTo(l.shoulder)
        if (d > 0.711) palm.position.lerp(l.shoulder, 1 - 0.711 / d)
      }
      arm(l.shoulder, palm.position, pole.set(0.58 * s, -1, 0.641))
      if (i === 0) {
        let visible = 0
        for (let slot = 0; slot < drinks.length; slot++) {
          const glass = drinks[slot],
            mug = n.hands[slot]
          glass.root.visible = !!mug && n.pouring !== slot && m.fall < 0.05
          if (!glass.root.visible) continue
          // Fan by visible position so serving any slot closes the gap.
          const rank = visible++
          // At the tap the third glass is fixed under the spout. Turn the other two clear of it.
          const pairYaw = (rank ? -1.29 : 0.352) + (carried === 2 ? 0.75 * stretch : 0)
          const yaw = carried === 3 ? 1.48 - rank * 1.63 : fan * pairYaw
          glass.root.rotation.set(tilt, yaw, -0.029 - tilt * 0.53, 'ZXY')
          glass.root.scale.setScalar(1.073)
          offset.set(mug.porcelain ? -.26 : -.2, mug.porcelain ? -.22 : -.164, 0).applyQuaternion(glass.root.quaternion)
          glass.root.position.copy(offset).add(palm.position)
          if (slot === pouringSlot && l.pickup < 0.99) {
            const away = 1 - l.pickup
            glass.root.position.lerp(bodyTurn.worldToLocal(grip.set(m.tapX - 0.32, 1.08, 9.58)), away)
            glass.root.position.y += 0.36 * 4 * away * (1 - away)
          }
          glass.fill(mug, facing - yaw)
        }
        continue
      }
      // The glassware batch consumes the actual right wrist transform.
      // Set the empties down to sweep or raise the eks.
      returns.position.copy(palm.position)
      returns.rotation.set(tilt, 0.12 * roll, tilt * -0.6)
      returns.position.x = mix(returns.position.x, 0.64, setAside)
      returns.position.y = mix(returns.position.y, 0.16, setAside)
      returns.position.z = mix(returns.position.z, 0.06, setAside)
      if (drinkingHand || fall > 0.05) {
        returns.position.set(0.57, 0.16, 0.06)
        returns.rotation.set(0, 0, 0)
      }
      ritual.root.visible = drinkingHand && fall < 0.05
      if (ritual.root.visible) {
        const glass = ritual
        glass.root.scale.setScalar(1.073)
        glass.root.position.copy(offset).add(palm.position)
        if (m.slip > 0) {
          // The last empty mug escapes the fingers. Let it bounce onto its
          // side in the close-up before the fuks hits the floor himself.
          const u = clamp(m.slip / 0.48)
          const bounce = pulse(m.slip, 0.48, 0.095, 0, 0.13)
          glass.root.position.lerp(
            grip.set(0.13 - 0.24 * u, 1.32 - 1.18 * u * u + 0.09 * bounce, -0.51 - 0.42 * u - 0.11 * bounce),
            smooth(u / 0.23),
          )
          glass.root.rotation.x = mix(glass.root.rotation.x, PI / 2 + 0.22 * bounce, smooth(u))
        }
        const { hits, hitAt } = n.eks || {}
        const progress = gait.toast
          ? 0.64 * smooth((t - n.toastAt - 0.64) / 0.52)
          : (n.eks.progress ?? (hits ? (hits - 1 + smooth((t - hitAt) / 0.217)) / 5 : 0))
        draught.fill = 0.9 * (1 - progress)
        // Counter the mug's rotation in its local frame. Clamp the slope so
        // the far edge stays inside the rim when there is very little left.
        const slope = raised * Math.min(0.34, draught.fill, 1 - draught.fill, 0.4 * angleX)
        draught.sx = -Math.sin(facing) * slope
        draught.sz = Math.cos(facing) * slope
        glass.fill(draught, facing)
      }
    }
    if (garment) garment.drape(knees[0], knees[1], toFloor)
    if (broom.visible) {
      broom.position.copy(sweepTarget)
      offset.subVectors(limbs[1].palm.position, sweepTarget)
      broom.scale.set(sweep, offset.length() / 0.933, sweep)
      broom.quaternion.setFromUnitVectors(up, offset.normalize())
    }
  }
  return { root, animate, returns, hat, body, opener }
}

// The other fuks uses the same joints and foot timing on his existing circuit.
export function helper(scene, stein) {
  const update = motion()
  let previousState, standIn
  const actor = {
    p: { pitch: 0, spin: 0 },
    impairment: 0,
    gestures: [null, null],
    hands: [null, null],
    pouring: -1,
    lostAt: Infinity,
  }
  // Keep the helper's real route and job frozen. Only create a second
  // skeleton when he steps into a group portrait for the first time.
  const poseState = { ...actor, p: { ...actor.p }, tray: 4, gestures: [null, null], hands: [null, null] }
  const poseMotion = motion()
  return (state, visible, dt, reduced, rig) => {
    const extra = state?.finder?.extra
    if (standIn) standIn.root.visible = !!extra
    if (extra) {
      rig.root.visible = false
      standIn ??= fuks(scene, stein, true)
      poseState.p.x = extra.x
      poseState.p.z = extra.z
      poseState.p.yaw = PI - extra.yaw
      poseState.p.speed = (1 - extra.amount) * 2.12
      poseState.p.vx = poseState.p.vz = 0
      poseState.t = state.finder.time
      poseState.photoPose = extra.side
      const step = Math.max(0, poseState.t - state.finder.last)
      standIn.animate(poseState, poseMotion(step, poseState, reduced), step)
      return
    }
    rig.root.visible = visible
    if (!state) return
    if (state.partner) {
      const other = state.partner
      const pose = update(dt, other, reduced)
      if (visible) rig.animate(other, pose, dt)
      return
    }
    const f = state.helper,
      p = actor.p
    if (previousState !== state) {
      actor.gestures[0] = null
      actor.hands[0] = null
      actor.tray = 0
      actor.wobbleAt = -Infinity
      p.yaw = PI - f.yaw
      previousState = state
    }
    actor.t = state.t
    actor.pouring = state.lesson?.demo ? 0 : -1
    actor.salute = f.split || f.job?.helpUntil > state.t || f.waving ? 1 : invite(state, f)
    actor.recovery = f.sweep
    actor.eks = f.eks
    actor.drinking = !!f.eks?.active
    if (actor.hands[0] && !f.job?.m) actor.gestures[0] = { kind: 'serve', at: state.t }
    if (!actor.tray && f.job?.dirty) actor.wobbleAt = state.t
    actor.tray = f.job?.dirty || 0
    actor.porcelainTray = state.personalMug === f.job
    actor.hands[0] = state.lesson?.demo || f.job?.m
    p.x = f.x
    p.z = f.z
    p.slip = f.slip
    const facing = PI - f.yaw
    p.spin = angle(facing - p.yaw) / Math.max(dt, 0.001)
    if (f.rushUntil > state.t && f.rushUntil !== actor.rushUntil) {
      actor.rushUntil = f.rushUntil
      actor.wobbleAt = state.t
    }
    p.yaw = facing
    p.speed = state.fiducit ? 0 : f.speed
    p.vx = Math.sin(p.yaw) * p.speed
    p.vz = -Math.cos(p.yaw) * p.speed
    const pose = update(dt, actor, reduced)
    if (visible) rig.animate(actor, pose, dt)
  }
}
