import { cues } from './reactions.js'
import { invite } from './balance.mjs'
import { liquidColor, porcelain, porcelainFoam } from './glassware.js'
import { recipes } from './service.mjs'
import * as T from './vendor/three.module.min.js'
import { rapier, shade } from './hall.js'
import { concertBeat, concertSeconds, ground } from './garden.mjs'
import { person, bake, tankard, group, rod, ball, box, gold, PI } from './models.js'
import { angle, clamp, distance, slidePoint } from './map.mjs'
import { smooth, pulse, ease, passOrigin } from './motion.mjs'
import { attending, towards } from './attention.mjs'

const V = T.Vector3,
  lerp = T.MathUtils.lerp
const hand = new V(),
  origin = new V()
export function guest(scene, g, preview = null) {
  const actor = person(scene, g.model, false, preview)
  actor.body.userData.guestModel = g.model
  actor.body.position.set(g.x, 0, g.z)
  actor.body.rotation.y = g.look
  actor.home = new V(
    g.x + 0.25 * Math.cos(g.look) + 0.79 * Math.sin(g.look),
    0.886,
    g.z - 0.25 * Math.sin(g.look) + 0.79 * Math.cos(g.look),
  )
  actor.beer = tankard(scene, 0, 0, 0)
  actor.liquid = bake(actor.beer)
  actor.cup = porcelain(actor.beer)
  porcelainFoam(actor.cup)
  actor.lift = actor.height = actor.cheer = actor.fury = 0
  actor.beat = cues()
  actor.shadow = shade(scene, 0, .027, 0, 1.22, .87)
  actor.shadow.visible = false
  actor.lookAtFuks = false
  if (g.role === 'olderman') {
    // The guard sits just past the fingers. Swing the blade about the grip.
    actor.saber = group(scene)
    rapier(actor.saber, 0, .158, 0, 0, .86)
    rod(actor.saber, 0xf3eece, [0,.16,0], [0,1.02,0], .032, .014)
    bake(actor.saber)
    actor.saber.visible = false
  }
  actor.entering = true
  return actor
}

// Two rigid sleeves meet at the outside of the elbow. Keeping the palm's
// orientation independent lets the wrist wave while the shoulder stays put.
const upper = new V(0.195, -0.27, 0.152),
  lower = new V(0.083, 0.348, 0.23)
const humerus = upper.length(),
  forearm = lower.length()
upper.normalize()
lower.normalize()
const reach = new V(),
  bend = new V(),
  target = new V()
const rotation = new T.Quaternion(),
  joint = new T.Quaternion(),
  wrist = new T.Euler()
function rightArm(a, x, y, z, pitch, roll, blend, yaw) {
  reach.set(x, y, z)
  const length = clamp(reach.length(), 0.12, humerus + forearm - 0.002)
  reach.normalize()
  bend.set(1, -0.26, -0.43)
  bend.addScaledVector(reach, -bend.dot(reach)).normalize()
  const along = (humerus * humerus - forearm * forearm + length * length) / (2 * length)
  bend.multiplyScalar(Math.sqrt(Math.max(0, humerus * humerus - along * along))).addScaledVector(reach, along)
  target.copy(reach).multiplyScalar(length).sub(bend).normalize()
  rotation.setFromUnitVectors(upper, bend.normalize())
  a.arm.quaternion.slerp(rotation, blend)
  const elbow = joint.setFromUnitVectors(lower, target)
  a.elbow.quaternion.slerp(rotation.invert().multiply(elbow), blend)
  rotation.setFromEuler(wrist.set(pitch, yaw, roll, 'YXZ'))
  a.hand.quaternion.slerp(elbow.invert().multiply(rotation), blend)
}

function toast(a, g, age, cheer, time, sway) {
  const beer = a.beer
  if (!beer.visible) return
  const duration = g.toastFrom?.duration || 0.29
  const pose = g.roaming?.angry ? 1 : lerp(1, cheer, smooth((age - duration - 0.57) / 0.44))
  beer.position.copy(a.home)
  if (pose > 0) {
    hand.set(0.13, -0.32, 0.565)
    a.other.localToWorld(hand)
    const reach = a.cup.visible ? .238 : .174
    hand.x += reach * Math.cos(a.body.rotation.y)
    hand.z -= reach * Math.sin(a.body.rotation.y)
    hand.y -= a.cup.visible ? .2 : .151
    beer.position.lerp(hand, pose)
  }
  if (g.dropped && age > duration + 0.48) {
    const u = clamp((age - duration - 0.48) / 0.56)
    beer.position.x = lerp(beer.position.x, g.dropped.x, u)
    beer.position.z = lerp(beer.position.z, g.dropped.z, u)
    beer.position.y = 1.12 + 0.34 * u - 1.42 * u * u
    beer.rotation.set(u * 4.7, g.look, u * 1.8)
    return
  }
  const transfer = clamp(age / duration)
  let arc = 0
  if (g.toastFrom && transfer < 1) {
    const from = g.toastFrom
    passOrigin(origin, from)
    const catchY = beer.position.y
    const release = smooth(transfer / 0.26)
    const catchUp = smooth((transfer - 0.66) / 0.34)
    const point = slidePoint(origin, g, beer.position, smooth(transfer), from.long)
    beer.position.x = point.x
    beer.position.z = point.z
    arc = 4 * release * (1 - release)
    beer.position.y = lerp(0.89, catchY, catchUp) + arc * 0.235
  }
  beer.rotation.set(
    0.26 * arc,
    g.look + angle(a.body.rotation.y - g.look) * pose + PI * pose,
    pose * 0.082 * Math.sin(time * 8) * sway,
  )
}

const stainTint = new T.Color()
function wetJacket(a, g, age, wipe) {
  a.stain.visible = age >= 0 && g.wetAt >= 0
  if (!a.stain.visible) return
  const shade = recipes[g.wetKind]?.color ?? 0xb15b15
  if (a.lastShade !== shade) {
    const color = a.stain.children[0].geometry.attributes.color
    stainTint.setHex(shade).multiplyScalar(g.wetKind === 'tea' ? 0.8 : 0.66)
    for (let j = 0; j < color.count; j++) color.setXYZ(j, stainTint.r, stainTint.g, stainTint.b)
    color.needsUpdate = true
    a.lastShade = shade
  }
  const spread = smooth(age / 0.18)
  a.stain.scale.set(spread, spread * (1 + 0.26 * smooth(age / 0.8) - 0.16 * wipe), 1)
}

// Rotate about the hips while keeping both feet on the floor. A seated
// guest folds at the knees, a walker swings each foot below its own hip.
const downAxis = new V(0, -1, 0),
  upAxis = new V(0, 1, 0),
  deltaLeg = new V(),
  flat = new T.Quaternion(),
  pivot = new V()
const tableNormal = new V()
function plant(a, g, step) {
  const b = a.body,
    h = 0.661 * b.scale.y
  const stand = smooth((a.height - 0.08) / 0.227)
  const aisle = g.roaming?.party ? 1 : g.blocking ? smooth((Math.abs(g.x - g.seatX) - 0.17) / 0.44) : 0
  const shift = (1 - aisle) * stand * 0.095
  pivot.set(0, h, 0).applyQuaternion(b.quaternion)
  const hipY = b.position.y + h
  b.position.x += Math.sin(b.rotation.y) * shift - pivot.x
  b.position.z += Math.cos(b.rotation.y) * shift - pivot.z
  b.position.y = hipY - pivot.y
  flat.copy(b.quaternion).invert()
  tableNormal.copy(upAxis).applyQuaternion(flat).multiply(b.scale)
  flat.multiply(rotation.setFromAxisAngle(upAxis, b.rotation.y))
  for (let j = 0; j < 2; j++) {
    const leg = a.legs[j],
      upper = a.thighs[j],
      stride = j ? step : -step
    const z = lerp(0.418 - 0.089 * stand, 0.075 - 0.164 * stride, aisle)
    const y = 0.625 - 0.085 * stand + 0.053 * Math.max(0, stride)
    leg.position
      .set(upper.position.x * b.scale.x, y - hipY, z)
      .applyQuaternion(flat)
      .divide(b.scale)
    leg.position.y += 0.661
    upper.scale.y = deltaLeg.subVectors(leg.position, upper.position).length() / 0.4
    upper.quaternion.setFromUnitVectors(downAxis, deltaLeg.normalize())
    deltaLeg
      .set(0, 0.122 + 0.104 * Math.max(0, stride) - y, -0.023 - 0.11 * stride)
      .applyQuaternion(flat)
      .divide(b.scale)
    leg.scale.y = deltaLeg.length() / 0.465
    leg.quaternion.setFromUnitVectors(downAxis, deltaLeg.normalize())
  }
}

// Preserve the interpolated live pose, including any airborne delivery.
// The finder is free to move and animate without nudging that pose forward.
function keepPose(a) {
  const transforms = [a.body, a.head, a.arm, a.elbow, a.hand, a.other, a.eyes, a.mouth, a.beer, ...a.legs, ...a.thighs].map(
    (o) => [o, o.position.clone(), o.quaternion.clone(), o.scale.clone()],
  )
  const flags = {}
  for (const key of ['entering', 'posed', 'inGame', 'height', 'lift', 'fury', 'cheer', 'lookAtFuks', 'nod']) flags[key] = a[key]
  return () => {
    Object.assign(a, flags)
    for (const [object, pos, q, scale] of transforms) {
      object.position.copy(pos)
      object.quaternion.copy(q)
      object.scale.copy(scale)
    }
  }
}

// All three impacts use the same timeline as the sound. At the bottom
// of the swing, solve the blade angle against the green tabletop.
function strikeTable(a, elapsed) {
  const fall = pulse(elapsed, 2.93, .22, .052, .33)
    + pulse(elapsed, 3.73, .22, .052, .33)
    + pulse(elapsed, 4.53, .22, .052, .38)
  const raise = smooth((elapsed - 2.34) / .48) * (1 - smooth((elapsed - 5.26) / .54))
  const up = raise * (1 - fall)
  rightArm(a, .04 + .14 * up, -.47 + .66 * up, .39 - .08 * up, 1.25 - up, .13, 1, 0)
  const blade = a.saber
  a.hand.getWorldPosition(blade.position)
  const dip = clamp((.895 - blade.position.y) / 1.02, -.7, 0)
  const y = lerp(dip, .91, up)
  const forward = Math.sqrt(1 - y * y)
  const arc = -.76 + up * 1.22
  blade.quaternion.setFromUnitVectors(upAxis, target.set(Math.sin(arc) * forward, y, Math.cos(arc) * forward))
  a.head.rotation.x = .18 * fall - .12 * up
  a.head.rotation.y = .12
  a.mouth.scale.y = .74 + 1.6 * fall
}

// The shoulder camera has no line of sight from the back rooms. Cut on
// the last count and hold a close view of the hand, face and tabletop.
export function closingShot(camera, elapsed, reduced) {
  const push = reduced ? 0 : .23 * smooth((elapsed - 3) / 1.95)
  camera.position.set(.49 - .16 * push, 2.06, -2.72 - push)
  camera.lookAt(-1.28, 1.673, -5.25)
  camera.near = .045
  camera.fov = Math.max(43, 2 * Math.atan(.308 / camera.aspect) * 180 / PI)
}

export function celebrate(a, g, i, state, time, dt, portrait, sway, visible) {
  const b = a.beat
  const photo = !!state?.photographing
  if (photo && !a.restore) {
    a.frozenBeer = a.beer.visible
    a.restore = keepPose(a)
  } else if (!photo && a.restore) {
    a.restore()
    a.restore = null
  }
  const p = state?.p,
    t = state?.t ?? 0
  const closing = Number.isFinite(state?.closing)
  const ceremony = closing && state.closing >= 3
  const master = a.saber && closing && state.closing >= 2.34
  if (a.saber) a.saber.visible = visible && !!master
  a.body.visible = visible
  a.shadow.visible = !!(visible && g.roaming?.party)
  if (a.shadow.visible) a.shadow.position.set(g.x, state.outside ? ground(g.z) + .038 : .027, g.z)
  a.beer.visible = visible && !ceremony && !master && (!p || g.glass > t)
  a.cup.visible = state?.personalMug === g
  a.liquid.visible = !a.cup.visible
  if (!visible) {
    a.entering = true
    return
  }
  if (a.beer.visible && a.liquid.visible) liquidColor(a.liquid, g.kind)
  const snap = a.entering || a.inGame !== !!p || photo || a.posed
  a.posed = photo
  a.entering = false
  a.inGame = !!p
  const glide = snap ? 1 : ease(10, dt)
  const quick = snap ? 1 : ease(21, dt)
  const o = g.order,
    proud = !p && i === 2
  const elder = g.rank === 'filister',
    reserved = g.corporation === 'arkonia'
  const story = state?.story?.g === g
  const talking = p && g.until > t
  const reply = talking && state.afterparty && g.chatAt > (g.snowHitAt ?? -Infinity) ? g.reply : null
  const bow = reply === 'bow' ? pulse(t - g.chatAt, .12, .29, .28, .42) : 0
  const hello = reply === 'wave' ? pulse(t - g.chatAt, .1, .2, .92, .32) : 0
  const sleeping = !closing && g.sleepUntil > t && !g.dropped && !b.cup
  a.nod = lerp(a.nod || 0, sleeping ? 1 : 0, snap ? 1 : ease(4, dt))
  const down = a.nod * (1 - 0.98 * b.sing)
  const hosting = p && !sleeping ? invite(state, g) : 0
  const hostMug = hosting && g.glass > t
  const singing = (state?.singingUntil > t || g.chorusUntil > t) && !sleeping
  const ovation = state?.ovationUntil > t && !sleeping
  const applause = g.applaudUntil > t && !sleeping && !o && !g.blocking
  const celebrating = !sleeping && (state?.cheerUntil > t || ovation || applause)
  const wetAge = p ? t - g.wetAt : Infinity
  const toastAge = p ? t - g.toastAt : Infinity
  const sendAge = p ? t - (g.slideAt ?? -10) : Infinity
  const send = pulse(sendAge, -0.36, 0.27, 0.12, 0.43)
  const flick = pulse(sendAge, -0.09, 0.16, 0.03, 0.24)
  const snowAge = t - (g.snowHitAt ?? -Infinity)
  const flinch = pulse(snowAge, 0, .088, .14, .52)
  const shock = Math.max(flinch, b.innocent ? 0 : pulse(wetAge, 0, 0.1, 0.24, 0.63))
  const wipe = Math.max(pulse(snowAge, .49, .19, .46, .28), b.innocent ? 0 : pulse(wetAge, 0.73, 0.23, 0.74, 0.36))
  const clink = toastAge - (g.toastFrom?.duration || 0.29)
  const toastPose = pulse(clink, -0.055, 0.23, 0.34, 0.49)
  const breath = Math.sin(time * 1.93 + i * 3)
  const beat = Math.sin(time * 6.28 + i * 0.38)
  const eks = state?.eks?.active && !sleeping ? state.eks : null
  const gait = (g.roaming || g.closingWindow) ? clamp(g.walkSpeed / 1.4) * sway : 0
  const step = gait ? Math.sin(g.walkPhase) * gait : 0
  const laugh =
    !sleeping && state?.laughAtRoom !== undefined
      ? pulse(t - state.laughAtRoom, 0.044 * (g.x + 5.4) + 0.074 * ((i * 11) % 5), 0.17, 0.37 + 0.1 * (i % 4), 0.58)
      : 0
  const chuckle = laugh * Math.sin(time * (17 + (i % 5) * 1.8) + i)
  // Fingers hit the tabletop on the accented beat, followed by a recoil.
  // A few people start the knock. More join with each swallow.
  const joins = eks && (i + (eks.knocks || 0)) % 5 <= 1 + eks.hits
  const strike = joins && !ovation && !g.roaming ? pulse(t - eks.knockAt, 0.018 * (i % 5), 0.043, 0.024, 0.21) : 0
  const jab = !!o && o.level > 0 && !eks ? Math.pow(Math.max(0, Math.cos(time * (elder ? 5.2 : 7.8) + i)), 5) : 0
  const calling = state?.singer?.g === g
  const hail = o?.at ?? (calling ? state.singer.at : null)
  const shout = hail === null ? 0 : pulse(t - hail, 0, 0.105, 0.055, 0.34)
  const scold = story || (g.blocking && !g.roaming) ? Math.sin(time * 5.2 + i) : 0
  const evening = state?.ambience || 0
  const energy = elder ? 0.54 : reserved ? 0.74 : 1
  // A pair of neighbours trade a remark. Stagger the pairs so the whole
  // room never gestures at once. Keep these low and clear of raised hands.
  const idle = !hosting && !sleeping && !o && !calling && !story && !talking && !g.blocking
  const social = p && idle && !eks && !celebrating && !singing && !send
  const turn = (t + Math.floor(i / 2) * 3.78 - (i % 2) * 2.3 + 13) % 13
  const chat = social ? pulse(turn, 0, 0.32, 0.96, 0.48) * energy * evening : 0
  const gesture = chat * (0.65 + 0.35 * Math.sin(turn * 7))
  // Share the downbeat, with a slight delay between neighbouring singers.
  const cadence = (g.roaming?.approach ? PI * (t - state.concertAt) / (2 * concertBeat) : 4.81 * t) - (i % 5) * 0.12
  const songSway = singing && !o && !g.blocking ? Math.sin(cadence) * energy * (0.89 + 0.44 * evening) : 0
  const downbeat = singing && !o ? Math.max(0, Math.cos(cadence * 2)) ** 4 : 0
  const knock = applause ? Math.max(0, Math.cos((g.applaudUntil - t) * 13.6 - (i % 4) * 0.13)) ** 5 : 0
  const tipHat = bow || (social && state.borrowedTail && !g.roaming && distance(p, g) < 3.6
    ? pulse((t + i * 2.37) % 9, 0, 0.26, 0.47, 0.32) : 0)
  const cheer = Math.max(
    hostMug ? hosting * 0.94 : 0,
    b.clear * 0.79,
    b.guard,
    (singing || celebrating || (eks && i % 2)) && g.glass > t && !o ? 0.88 : 0,
  )
  a.cheer = lerp(a.cheer, cheer, glide)

  a.lookAtFuks = !!reply || attending(state, g, { cup: b.cup, eks, hosting, calling })
  const look = master ? 0 : ceremony ? towards(g, state.people[0]) : snowAge < 1.28 ? towards(g, p)
    : (g.roaming || g.closingWindow) ? g.walkYaw : g.blocking ? (Math.sign(g.debate) * PI) / 2 : a.lookAtFuks ? towards(g, p) : g.look
  // A nearby photographer gets a posed portrait. In service idle guests
  // keep their attention on the table and reserve hand signals for orders.
  const cameraAngle = photo ? angle(Math.atan2(p.x - g.x, p.z - g.z) - g.look) : 0
  const pose = a.profile.pose
  const posing = photo && !sleeping && !g.blocking && distance(p, g) < 4.2 && Math.abs(cameraAngle) < 1.76
  const yaw = posing ? g.look + cameraAngle * 0.44 : a.body.rotation.y + angle(look - a.body.rotation.y) * glide
  const flourish =
    social && !shock && !wipe && !g.glass && !g.buzz ? (posing ? 1 : pulse((t + i * 3.1) % 12, 1, 0.38, 0.84, 0.42) * sway) : 0
  const wait = (!!o || calling || state?.greeter === g) && !eks
  const stand = g.stand || (ovation && !b.cup) || (closing && state.closing >= (i * .23) % 1.85)
  a.height = lerp(a.height, stand ? 0.307 : wait ? 0.095 : 0, glide)
  a.lift = lerp(a.lift, !b.cup && (wait || ovation || shock > 0.25) ? 1 : hostMug ? 0 : hosting, quick)
  a.fury = lerp(a.fury, wait && o?.level === 2 ? 1 : 0, glide)
  const lift = a.lift
  const wave = Math.sin(time * (elder ? 4.1 : reserved ? 5.3 : 7.2) + i * 2.39)
  const jump = shock ? Math.max(0, Math.sin(((flinch ? snowAge : wetAge) * PI) / 0.4)) ** 2 : 0
  const bounce =
    0.23 * jump +
    0.086 * shout +
    0.061 * toastPose +
    0.048 * Math.abs(songSway) -
    0.057 * (jab + strike + knock) +
    0.022 * gesture +
    0.051 * chuckle
  // Match seated hand height to the tabletop and plant standing shoes.
  const seat = (1 - a.profile.height) * (1 - clamp(a.height / 0.307))
  a.body.position.set(g.x, seat + a.height + bounce * sway + 0.043 * step * step, g.z)
  a.body.rotation.set(
    (0.32 * bow - 0.29 * shock + 0.12 * wipe + 0.07 * shout + 0.09 * (strike + jab + knock) + 0.08 * gesture + 0.145 * send - 0.14 * laugh) *
      sway -
      (0.26 * b.startle + 0.16 * b.gasp + 0.18 * b.clear + 0.19 * b.guard) * sway,
    yaw + 0.1 * step + b.away * (i % 2 ? 0.54 : -0.54),
    (songSway * 0.105 +
      shock * 0.105 * wave +
      0.046 * scold +
      0.06 * lift * wave -
      0.065 * send +
      0.245 * b.lean +
      0.14 * b.guard +
      0.068 * b.angle * b.wave) *
      sway,
    'YXZ',
  )
  wetJacket(a, g, wetAge, wipe)
  const glance = (0.27 + evening * 0.11) * Math.sin(0.84 * time + i * 2.7) * (1 - lift) + 0.26 * gesture
  const headTurn = posing ? cameraAngle * 0.56 : a.lookAtFuks ? clamp(angle(look - yaw), -0.48, 0.48) : glance * sway
  a.head.rotation.set(
    (photo
      ? clamp(Math.atan2(a.body.position.y + 1.61 * a.profile.height - p.y, Math.max(0.7, distance(p, g))), -0.18, 0.29)
      : p
        ? -0.31 - 0.15 * lift + (elder ? 0.09 : reserved ? -0.075 : 0)
        : proud
          ? -0.052
          : 0.015) +
      sway *
        (0.038 * breath +
          0.13 * scold +
          0.16 * shout +
          0.15 * jab +
          0.19 * (strike + knock) +
          0.1 * (downbeat + gesture) +
          0.57 * wipe -
          0.24 * shock -
          0.31 * laugh +
          0.13 * chuckle -
          0.1 * songSway +
          0.32 * send),
    (p ? headTurn : proud ? (portrait ? 0.2 : 0.59) : i === 1 ? 0.59 : 0) + sway * (0.24 * shock * wave + 0.21 * wipe * beat),
    (pose === 'swagger' ? -0.14 : pose === 'chin' ? 0.16 : pose === 'specs' ? 0.09 : 0) * flourish +
      sway * (0.038 * breath + 0.153 * shock - 0.127 * toastPose + 0.09 * songSway - 0.08 * lift * wave),
  )
  a.head.position.y = 1.55 + sway * (0.008 * breath + 0.053 * jump + 0.035 * shout + 0.022 * chuckle)
  a.eyes.scale.y = !posing && sway && ((time + i * 1.11) % 4.85 < 0.137 || laugh > 0.64 || wipe > 0.65) ? 0.095 : 1 + shock * 0.85
  const voice = Math.sin(time * 18 + i * 2.5)
  a.mouth.scale.y =
    shock > 0.1 || laugh > 0.24
      ? 3.6 + voice * 0.5
      : talking || singing || eks || celebrating || chat > 0.27
        ? 1.94 + voice * 1.09
        : 0.805
  if (posing && !talking && !singing && !sleeping) a.mouth.scale.y = pose === 'swagger' ? 1.65 : 1
  a.head.rotation.y += b.away * (i % 2 ? 0.55 : -0.55) - b.lean * 0.32 + b.innocent * 0.37
  a.head.rotation.x += 0.21 * b.primp - 0.22 * b.startle - 0.135 * b.gasp - 0.12 * b.wave + 0.13 * b.wipe
  a.head.rotation.z += 0.17 * b.lean + 0.105 * b.wring * beat
  a.eyes.scale.y += 0.62 * b.gasp + 1.12 * b.startle + 0.43 * b.innocent
  a.mouth.scale.y += 2.06 * b.gasp + 3.1 * b.startle + 1.13 * b.wave
  // The head lags the shoulder sway. After a drop the guest folds towards the table.
  if (g.buzz >= 2 && !sleeping && !closing) {
    const phase = t * 2.45 + i
    const tip = Math.sin(phase) * sway
    const dip = (0.5 + 0.5 * Math.sin(phase * 2 - 0.8)) * sway
    a.body.rotation.z += 0.255 * tip
    a.body.rotation.x += 0.12 * dip
    a.head.rotation.z += 0.3 * Math.sin(phase - 0.75) * sway
    a.head.rotation.x += 0.21 * dip
  }
  if (a.nod > 0.005) {
    a.body.rotation.x += 0.93 * down
    a.body.position.y -= down * (0.012 + 0.007 * breath * sway)
    a.head.rotation.x += down * 0.84
    a.head.rotation.z += down * 0.26
    a.eyes.scale.y = 1 - 0.96 * down
    a.mouth.scale.y = 0.7 + 0.3 * breath + 4.3 * b.sing
    a.head.rotation.x -= 0.33 * b.sing
  }
  if (master) a.body.rotation.set(0, 0, 0)
  plant(a, g, step)
  const atTable = p && !g.roaming && !g.blocking
  if (!p) {
    // Leave the opening portrait arranged around the raised hand.
    const flail = proud ? 0.095 * wave * sway : 0
    a.arm.rotation.set(proud ? -0.91 : 0.941, proud ? 0.19 + flail : -0.61, proud ? 0.51 + flail : 0.023)
    a.elbow.quaternion.identity()
    a.hand.rotation.set(proud ? 0.4 : -0.815, flail, flail * 1.6)
  } else {
    const rest = eks
      ? 0.34 * (1 - strike)
      : applause
        ? 0.33 * (1 - knock)
        : singing
          ? 0.12 * energy * (1 - downbeat)
          : 0.064 * breath + 0.15 * scold + 0.235 * gesture
    const waveX = 0.22 + sway * (0.225 * wave + 0.08 * shock)
    const waveY = 0.674 + sway * (0.046 * Math.cos(time * 12.8 + i * 4.78) - 0.105 * jab)
    const swipe = wipe ? Math.sin(((snowAge < 1.6 ? snowAge : wetAge) - 0.7) * 13) * sway : 0
    target.set(lerp(0.008, waveX, lift), lerp(-0.286 + rest * sway - a.height, waveY, lift), lerp(0.477, 0.135, lift))
    // Small habits break up a row of identical resting poses. The waving,
    // wiping, walking and throwing targets always take precedence.
    let wristPitch = 0,
      wristRoll = 0,
      wristYaw = 0
    if (flourish) {
      switch (pose) {
        case 'specs':
          target.lerp(hand.set(-0.066, 0.2, 0.252), flourish)
          wristPitch = -0.08
          wristRoll = 0.38
          wristYaw = 1.05
          break
        case 'chin':
          target.lerp(hand.set(-0.132, -0.065, 0.286), flourish)
          wristPitch = -0.18
          wristRoll = 0.71
          wristYaw = 0.45
          break
        case 'swagger':
          if (a.id === 2) {
            target.lerp(hand.set(0.083, 0.341, 0.213), flourish)
            wristRoll = -0.44
          } else {
            target.lerp(hand.set(-0.145, -0.075, 0.31), flourish)
            wristPitch = -0.25
            wristRoll = 1.11
          }
          break
        case 'sigh':
          target.lerp(hand.set(0.023, 0.192, 0.096), flourish)
          wristRoll = 0.43
          wristYaw = 1.15
          break
        case 'piano':
          target.lerp(hand.set(-0.12 + 0.18 * beat, -0.25 + 0.057 * wave, 0.576), flourish)
          wristPitch = 1.5
          break
        default:
          target.lerp(hand.set(-0.033, -0.155, 0.406), flourish)
          wristPitch = 0.35
          wristRoll = -0.13
      }
    }
    if (g.roaming && !o) target.set(0.09, -0.55 + 0.08 * Math.abs(step) + .36 * gesture, 0.18 + 0.32 * step + .14 * gesture)
    if (hello) target.lerp(hand.set(waveX, waveY, .135), hello)
    else if (singing && g.roaming) target.lerp(hand.set(.19 + .15 * songSway * sway, .24 + .17 * downbeat * sway, .42), .92)
    if (flinch) target.lerp(hand.set(.18, .42, .325), flinch)
    if (wipe) target.lerp(hand.set(-0.42 + 0.128 * swipe, -0.16 + 0.065 * swipe, 0.317), wipe)
    if (send) {
      // Draw the hand back, then push along the table in the actual slide direction.
      if (sendAge <= 0 || a.slideAt !== g.slideAt) {
        for (const e of state.empties)
          if (e.guest === g && e.slide) {
            a.slideAt = g.slideAt
            a.slideX = e.slide.dx * Math.cos(g.look) - e.slide.dz * Math.sin(g.look)
            break
          }
      }
      const throwX = -0.05 + (a.slideX ?? 1) * (0.31 * flick - 0.094)
      target.lerp(hand.set(throwX, -0.2, 0.613 + 0.106 * flick), send)
    }
    // Express the beats in the shoulder's local coordinates so wrists
    // follow the sleeve and keep their original delivery and catch IK.
    if (tipHat) target.lerp(hand.set(-0.15, 0.49, 0.22), tipHat)
    const extra = Math.max(hello, tipHat, b.primp, b.wave, b.wring, b.wipe, b.cup, b.innocent)
    if (b.primp) target.lerp(hand.set(-0.176 + 0.064 * b.angle, 0.114, 0.302), b.primp)
    if (b.wave) target.lerp(hand.set(0.132 + 0.163 * b.angle, 0.527, 0.249), b.wave)
    if (b.innocent) target.lerp(hand.set(-0.149, -0.111, 0.317), b.innocent)
    if (b.cup) target.lerp(hand.set(0.117, 0.044 + 0.2 * b.startle, 0.533), b.cup)
    if (b.clear) target.lerp(hand.set(0.23, 0.193, 0.235), b.clear)
    if (b.clap) target.lerp(hand.set(-0.249, 0.108, 0.484), b.clap)
    if (b.wring) target.lerp(hand.set(-0.468 + 0.045 * swipe, -0.16, 0.464), b.wring)
    if (b.offer) target.lerp(hand.set(0.184, 0.088, 0.554), b.offer)
    if (b.wipe) {
      const age = clink
      const dab = smooth((age - 1.77) / 0.57)
      target.lerp(hand.set(lerp(0.308, -0.191, dab) + 0.05 * wave, lerp(-0.22, 0.096, dab), lerp(0.625, 0.408, dab)), b.wipe)
    }
    const pitch = lerp(lerp(1.48, wristPitch, flourish), -0.41, lift) - 0.81 * wipe
    if (down) target.lerp(hand.set(0.045, 0.469, 0.293), down)
    // Keep the palm above the actual tabletop when a tipsy guest leans
    // sideways or stands up. Only the shoulder target changes.
    if (atTable) {
      const gap = 0.946 - a.body.position.y - tableNormal.dot(hand.addVectors(a.arm.position, target))
      if (gap > 0) target.addScaledVector(tableNormal, gap / tableNormal.lengthSq())
    }
    rightArm(
      a,
      target.x,
      target.y,
      target.z,
      lerp(lerp(pitch, -0.195, extra), 0.46, down),
      -0.46 * lift * wave * sway +
        0.98 * wipe +
        wristRoll * flourish +
        0.695 * b.primp +
        0.51 * b.wipe -
        0.39 * b.wave * b.angle +
        0.47 * b.wring * swipe,
      quick,
      wristYaw * flourish + 1.33 * b.primp + 1.04 * b.wipe + 1.38 * b.cup,
    )
  }
  // Hands start high, whip down onto the table and rebound on the next beat.
  const salute = Math.max(a.cheer, toastPose, shock)
  const hammer = Math.max(a.fury, ovation ? 1 : 0)
  const liftOther = lerp(-salute * (1.09 + (0.085 * beat + 0.14 * songSway) * sway), -1.96 + 2.54 * jab * sway, hammer)
  const rotationX = g.roaming && !g.glass ? 0.78 + 0.48 * step : liftOther - 0.126 * scold * sway + 0.15 * send
  a.other.rotation.set(
    lerp(a.other.rotation.x, lerp(rotationX - 0.26 * b.wring - 0.49 * b.clap, -1.56, down), quick),
    lerp(a.other.rotation.y, -0.23 * toastPose + 0.39 * wipe - 0.57 * b.guard - 0.42 * b.wring + 0.28 * b.clap, quick),
    lerp(a.other.rotation.z, -0.81 * shock - 0.36 * toastPose - 0.71 * hammer * (1 - jab * sway) + 0.24 * wipe, quick),
  )
  if (atTable) {
    hand.set(0.13, -0.32, 0.565).applyQuaternion(a.other.quaternion).add(a.other.position)
    const gap = 0.947 - a.body.position.y - tableNormal.dot(hand)
    if (gap > 0) a.other.rotation.x -= Math.min(0.46, gap / 0.49)
  }
  if (master) strikeTable(a, state.closing)
  if (!photo || !g.toastFrom || toastAge >= g.toastFrom.duration || !a.frozenBeer) toast(a, g, toastAge, a.cheer, time, sway)
}

// The back window is a baked part of the house. Dress its opening only
// when the Olderman is called, and reuse the hall's animated sleeve joints.
function conductor(scene) {
  const bay = group(scene, -1.5, 5.08, -7.69)
  bay.rotation.y = PI
  box(bay, 0x51241f, 0, 1.07, 0, 1.5, 2.01, .04)
  box(bay, 0xf6a545, 0, 1.09, .04, 1.36, 1.9, .04)
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const top = sign * (.43 + j * .102)
      const loop = [sign * .69, .79, .16]
      const silk = j === 1 ? 0x8e2533 : 0xb33832
      rod(bay, silk, [top, 1.96, .12], loop, .104, .054)
      rod(bay, silk, loop, [sign * (.55 + j * .066), .1, .14], .05, .095)
    }
    box(bay, gold, sign * .67, .82, .18, .18, .058, .14)
  }
  box(bay, 0xffebbe, 0, .03, .29, 1.93, .165, .62)
  bake(bay)
  const a = person(bay, 0)
  for (const limb of [...a.thighs, ...a.legs]) limb.scale.setScalar(.001)
  const baton = group(a.hand, 0, .04, .045)
  rod(baton, gold, [0, -.16, 0], [0, .13, 0], .033)
  rod(baton, 0xfff5cc, [0, .13, 0], [0, .72, 0], .024, .012)
  ball(baton, gold, 0, .72, 0, .028)
  bake(baton)
  return (age, reduced) => {
    bay.visible = age >= 0 && age < concertSeconds
    if (!bay.visible) return
    const phase = age * PI / (2 * concertBeat)
    const accent = .5 + .5 * Math.cos(phase * 2)
    const sweep = Math.sin(phase) * (reduced ? .24 : 1)
    a.body.position.set(0, -.52, .28)
    a.body.rotation.set(.16, -.09 * sweep, -.04 * sweep)
    a.head.rotation.set(.08 + .13 * accent, .16 * sweep, .055 * sweep)
    a.eyes.scale.y = age % 2.95 < .09 ? .1 : 1
    a.mouth.scale.y = 1.3 + .8 * accent
    a.other.rotation.set(-.86 - .34 * sweep, -.5, .15)
    rightArm(a, .19 + .2 * sweep, .36 - .45 * accent, .55, .28 + .96 * accent, -.24 - .75 * sweep, 1, .04)
  }
}

// Keep outdoor people in the garden scene, so cameras and postcards
// include the same walkers. A subsequent timed night has an empty garden.
export function gardenGuests(scene) {
  const crowd = group(scene)
  const visitors = []
  let conduct
  return (walk, dt, reduced) => {
    if (walk.conductAt != null) conduct ??= conductor(scene)
    conduct?.(walk.t - walk.conductAt, reduced)
    crowd.visible = !!walk.afterparty
    if (!crowd.visible || !walk.visitors) return
    for (const [i, g] of walk.visitors.entries()) {
      if (!visitors[i]) {
        const actor = guest(crowd, g)
        actor.shadow.rotation.x += Math.atan(-ground(1))
        visitors.push(actor)
      }
      const a = visitors[i]
      const d = distance(walk.p, g)
      a.setDistant(d > 4)
      celebrate(a, g, g.id, walk, walk.t, dt, false, reduced ? 0 : 1, d < 24)
      if (a.body.visible) a.body.position.y += ground(g.z)
    }
  }
}

// Small foam bursts on impact and glints at the rim on a clean hand-off.
// One instanced draw, using event ages so a pause also freezes the particles.
export function accents(scene) {
  const dots = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), 240)
  const dummy = new T.Object3D(),
    color = new T.Color()
  dots.frustumCulled = false
  dots.setColorAt(0, color)
  scene.add(dots)
  const scuffs = []
  let last
  return (n, players, reduced, movement) => {
    dots.count = 0
    if (!n || reduced) return
    function add(x, y, z, w, h, shade, spin) {
      if (dots.count >= 240) return
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, -n.p.yaw, spin, 'YXZ')
      dummy.scale.set(w, h, w)
      dummy.updateMatrix()
      dots.setColorAt(dots.count, color.setHex(shade))
      dots.setMatrixAt(dots.count++, dummy.matrix)
    }
    if (n !== last) {
      last = n
      scuffs.length = 0
    }
    // Little puffs trail the shoe that just struck the floor.
    if (movement.step >= 0 && movement.run > 0.42 && n.phase === 'play') {
      const { x, z, yaw } = n.p,
        s = movement.step === 0 ? -1 : 1
      scuffs.push({ x: x + s * 0.19 * Math.cos(yaw), z: z + s * 0.19 * Math.sin(yaw), at: n.t, yaw, s })
    }
    while (scuffs[0]?.at < n.t - 0.34) scuffs.shift()
    for (const mark of scuffs) {
      const u = (n.t - mark.at) / 0.34
      for (let i = 0; i < 4; i++) {
        const w = Math.sin(u * PI) * (0.038 + 0.012 * i)
        const x = mark.x + Math.cos(mark.yaw) * mark.s * u * (i + 1) * 0.135
        const z = mark.z + Math.sin(mark.yaw) * mark.s * u * (i + 1) * 0.135
        add(x, 0.064 + (0.32 * u * i) / 3, z, w, w * 0.685, i % 2 ? 0xe0ae74 : 0xffe6bb, u * 2)
      }
    }
    if (n.eks?.active) {
      const age = n.t - n.eks.missAt
      if (age < 0.56) {
        // A cough throws foam down the fuks's shirt. It never creates a
        // second gameplay spill or penalty while he's at the wall.
        for (let i = 0; i < 29; i++) {
          const x = n.p.x + 0.32 + age * (0.12 + (i % 7) * 0.21)
          const z = n.p.z + age * 0.54 * Math.sin(i * 2.4)
          const y = 1.31 + age * ((i % 5) * 0.28 - 5.3 * age)
          const r = 0.032 * (1 - smooth(age / 0.56))
          add(x, y, z, r, r * 1.65, i % 3 ? 0xffb03d : 0xffefb5, i)
        }
      }
    }
    for (const g of n.people) {
      const a = players[g.id]
      if (!a.body.visible) continue
      const elapsed = n.t - g.wetAt
      if (elapsed < 0.86) {
        const splash = recipes[g.wetKind]?.color ?? 0xffae22
        for (let i = 0; i < 41; i++) {
          const theta = i * 2.4,
            r = 0.23 + elapsed * (0.7 + 0.154 * (i % 9))
          const x = g.x + Math.sin(theta) * r,
            z = g.z + Math.cos(theta) * r
          const y = 1.41 + elapsed * (2.1 + (i % 7) * 0.61 - 7.4 * elapsed)
          const size = (0.073 + 0.011 * (i % 4)) * (1 - smooth(elapsed / 0.86))
          if (y > 0.17) add(x, y, z, size * 0.68, size * (1.2 + elapsed), i % 3 ? splash : 0xfff1d8, theta + elapsed * 4.8)
        }
      }
      const age = n.t - g.toastAt - (g.toastFrom?.duration || 0.29)
      if (age < 0 && n.t >= g.toastAt) {
        const { x, y, z } = a.beer.position
        const u = (n.t - g.toastAt) * 21
        for (let i = 0; i < 5; i++) {
          add(
            x + Math.sin(u + i * 3) * 0.146,
            y + 0.32 + Math.cos(u + i) * 0.078,
            z + Math.cos(u + i * 3) * 0.146,
            0.035,
            0.067,
            0xffefb5,
            u,
          )
        }
      }
      if (age >= 0 && age < 0.56) {
        const { x, y, z } = a.beer.position
        const rise = smooth(age / 0.56)
        for (let i = 0; i < 6; i++) {
          const theta = (PI * i) / 3 + 0.16,
            r = 0.25 + 0.42 * rise
          const w = (g.toastFrom?.perfect ? 0.047 : 0.026) * Math.sin(PI * rise)
          const X = x + Math.sin(theta) * r,
            Z = z + Math.cos(theta) * r,
            Y = y + 0.29 + rise * 0.35 + 0.145 * (i % 2)
          add(X, Y, Z, w, w * 3, 0xffdb68, 0.25)
          add(X, Y, Z, w * 0.68, w * 2.4, 0xfffcd3, 1.82)
        }
      }
    }
    if (dots.count) {
      dots.instanceMatrix.needsUpdate = true
      dots.instanceColor.needsUpdate = true
    }
  }
}
