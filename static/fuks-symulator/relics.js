import * as T from './vendor/three.module.min.js'
import { sides, gold, silver, black, welecja, group, box, cyl, rod, line, ball, panel, bake, packBody } from './models.js'
import { pulse } from './motion.mjs'

// The shelf fits between the portraits, clear of the flags over the head table.
export const foxSeat = { x: -4.41, y: 2.79, z: -5.93 }
function mount(scene) {
  const shelf = group(scene, foxSeat.x, 2.25, -6.22)
  box(shelf, 0x552218, 0, -0.074, 0, 1.15, 0.115, 0.63)
  box(shelf, gold, 0, -0.032, 0.319, 1.19, 0.028, 0.027)
  for (const s of sides) {
    rod(shelf, 0x4c1e19, [s * 0.38, -0.4, -0.302], [s * 0.38, -0.097, 0.24], 0.058)
    ball(shelf, gold, s * 0.48, -0.093, 0.326, 0.033)
  }
  const rust = 0xd94e16,
    red = 0xff7121,
    cream = 0xffecd0
  // Curled brush, white tip and black stockings distinguish the taxidermy
  // silhouette even looking down at the board from behind the player.
  const tail = group(shelf, -0.14, 0.088, -0.13)
  rod(tail, rust, [0, 0, 0], [-0.31, 0.11, 0.08], 0.095, 0.138)
  rod(tail, red, [-0.31, 0.11, 0.08], [-0.47, 0.36, 0.15], 0.145, 0.126)
  rod(tail, cream, [-0.47, 0.36, 0.15], [-0.412, 0.6, 0.18], 0.131, 0.013)
  bake(tail)
  const coat = group(shelf, 0.1, 0.047, 0)
  ball(coat, rust, -0.085, 0.137, 0, 0.285, 0.228, 0.226)
  ball(coat, red, 0, 0.286, 0.066, 0.213, 0.303, 0.179)
  ball(coat, cream, 0, 0.311, 0.172, 0.145, 0.218, 0.153)
  for (const s of sides) {
    const x = s * 0.112
    rod(coat, rust, [x, 0.336, 0.16], [x, 0.094, 0.237], 0.085, 0.05)
    rod(coat, 0x442128, [x, 0.134, 0.22], [x, 0.028, 0.282], 0.059, 0.063)
    ball(coat, 0x321824, x, 0.017, 0.293, 0.074, 0.059, 0.103)
  }
  bake(coat)
  const head = group(coat, 0, 0.536, 0.136)
  ball(head, red, 0, 0, 0.026, 0.267, 0.218, 0.23, true)
  const eye = []
  for (const s of sides) {
    const x = s * 0.164
    // Black ear tips, ivory ears and long pointed cheeks.
    const tip = [s * 0.235, 0.353, 0.018]
    const outer = [s * 0.24, 0.041, 0.016],
      inner = [s * 0.04, 0.113, 0.016],
      back = [x, 0.044, -0.087]
    for (const a of [
      [outer, inner],
      [inner, back],
      [back, outer],
    ])
      panel(head, 0x331923, ...a, tip)
    panel(head, red, [s * 0.24, 0.049, 0.049], [s * 0.065, 0.096, 0.053], [s * 0.221, 0.303, 0.043])
    panel(head, 0xe29b7a, [s * 0.207, 0.11, 0.062], [s * 0.133, 0.132, 0.068], [s * 0.207, 0.242, 0.062])
    ball(head, cream, s * 0.127, -0.06, 0.116, 0.147, 0.097, 0.119).rotation.z = s * 0.23
    panel(head, cream, [s * 0.08, -0.13, 0.14], [s * 0.329, 0.018, 0.03], [s * 0.136, 0.008, 0.201])
    rod(head, black, [s * 0.06, 0.047, 0.232], [s * 0.16, 0.063, 0.193], 0.011, 0.013)
    const pupil = group(head, s * 0.107, 0.048, 0.222)
    ball(pupil, 0x341e14, 0, 0.007, 0, 0.052, 0.059, 0.027)
    ball(pupil, 0xffd351, 0, 0.006, 0.02, 0.036, 0.048, 0.018)
    ball(pupil, black, 0, 0.008, 0.034, 0.02, 0.045, 0.009)
    ball(pupil, 0xfffaef, -0.012, 0.025, 0.042, 0.011)
    bake(pupil)
    eye.push(pupil)
    for (let j = 0; j < 2; j++)
      rod(head, 0x633222, [s * 0.049, -0.08 + j * 0.025, 0.305], [s * 0.208, -0.111 + j * 0.049, 0.315], 0.003, 0.002)
  }
  rod(head, cream, [0, -0.072, 0.106], [0, -0.084, 0.352], 0.134, 0.063)
  rod(head, red, [0, 0.02, 0.101], [0, -0.059, 0.348], 0.128, 0.045)
  ball(head, black, 0, -0.066, 0.368, 0.067, 0.046, 0.054)
  ball(head, 0xe2c4ac, -0.014, -0.058, 0.416, 0.012)
  bake(head)
  bake(shelf)
  packBody(shelf, [])
  const bounds = new T.Sphere(new T.Vector3(foxSeat.x, foxSeat.y, foxSeat.z), 1.05)
  return (n, camera, frustum, peek, sway) => {
    shelf.visible = !!n && (n.photographing || (n.p.z > -5.7 && camera.position.z > -6.55)) && frustum.intersectsSphere(bounds)
    if (!shelf.visible) return
    const age = n.t - (n.lostPerfectAt ?? -10)
    const dead = pulse(age, 0, 0.23, 1.35, 0.65)
    const lean = 1 - Math.exp(-0.32 * (n.perfectRun || 0))
    coat.rotation.set(lean * 0.53 * sway, 0, (-0.95 * dead + 0.055) * sway)
    coat.position.z = lean * 0.12
    head.rotation.set(0.24 - 0.23 * lean + 0.17 * dead + 0.195 * peek, 0.223 - peek * 0.187, -0.094 - 0.31 * dead + 0.218 * peek)
    tail.rotation.z = (0.25 * lean + 0.14 * dead) * sway
    eye[0].scale.y = 0.042 + peek
    eye[1].scale.y = 0.042
  }
}

function trophy(scene) {
  const cup = group(scene),
    lid = group(cup, 0, 0.518, -0.153)
  const brass = 0xb36a24,
    enamel = 0x143d3b,
    gleam = 0xffdda1
  // Foot, turned stem, chased bowl and an articulated hinge on its far lip.
  for (const [color, y, top, bottom, h] of [
    [brass, 0.019, 0.146, 0.159, 0.036],
    [gold, 0.054, 0.072, 0.149, 0.046],
    [silver, 0.13, 0.039, 0.043, 0.115],
    [gold, 0.105, 0.068, 0.068, 0.029],
    [gold, 0.184, 0.076, 0.059, 0.041],
    [brass, 0.225, 0.129, 0.072, 0.062],
    [gold, 0.27, 0.159, 0.128, 0.045],
    [enamel, 0.371, 0.159, 0.158, 0.171],
    [gold, 0.485, 0.178, 0.157, 0.068],
    [gleam, 0.514, 0.184, 0.183, 0.017],
    [0x3c1a14, 0.524, 0.164, 0.164, 0.005],
  ])
    cyl(cup, color, 0, y, 0, top, bottom, h, 20)
  for (const s of sides) {
    line(
      cup,
      gold,
      [
        [s * 0.122, 0.237, 0],
        [s * 0.224, 0.287, 0],
        [s * 0.267, 0.423, 0],
        [s * 0.231, 0.487, 0],
        [s * 0.158, 0.46, 0],
      ],
      0.02,
      10,
    )
    ball(cup, gleam, s * 0.253, 0.478, 0, 0.027)
  }
  // Enamel in Welecja colours on the front, below the engraved nameplate.
  for (let i = 0; i < 3; i++) {
    const y = 0.446 - i * 0.049,
      x = 0.079 - i * 0.006
    panel(cup, welecja[i], [-x, y, 0.163], [x, y, 0.163], [x - 0.006, y - 0.049, 0.163], [-x + 0.006, y - 0.049, 0.163])
  }
  panel(cup, welecja[2], [-0.061, 0.301, 0.163], [0.061, 0.301, 0.163], [0, 0.27, 0.163])
  line(
    cup,
    gold,
    [
      [-0.079, 0.446, 0.173],
      [0.079, 0.446, 0.173],
      [0.061, 0.301, 0.173],
      [0, 0.27, 0.173],
      [-0.061, 0.301, 0.173],
      [-0.079, 0.446, 0.173],
    ],
    0.006,
    9,
  )
  cyl(lid, gold, 0, 0.022, 0.153, 0.127, 0.186, 0.044, 20)
  cyl(lid, brass, 0, 0.053, 0.153, 0.056, 0.127, 0.027, 20)
  ball(lid, gleam, 0, 0.098, 0.153, 0.046, 0.061, 0.046)
  cyl(lid, enamel, 0, -0.003, 0.153, 0.149, 0.149, 0.009, 20)
  for (let i = 0; i < 8; i++) {
    const a = (2 * Math.PI * i) / 8
    rod(lid, gleam, [0, -0.01, 0.153], [0.111 * Math.sin(a), -0.01, 0.153 + 0.111 * Math.cos(a)], 0.011, 0.005)
  }
  bake(lid)
  bake(cup)
  packBody(cup, [])
  let plate
  function engrave() {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 64
    const ink = canvas.getContext('2d')
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    const label = new T.Mesh(new T.PlaneGeometry(0.236, 0.062), new T.MeshBasicMaterial({ map: texture }))
    label.position.set(0, 0.485, 0.177)
    cup.add(label)
    return {
      label,
      write(value) {
        if (this.value === value) return
        this.value = value
        ink.fillStyle = '#ffdc8a'
        ink.fillRect(0, 0, 256, 64)
        ink.fillStyle = '#432211'
        ink.textAlign = 'center'
        ink.font = 'bold 54px Georgia, serif'
        ink.fillText(value, 128, 50, 239)
        texture.needsUpdate = true
      },
    }
  }
  const bounds = new T.Sphere(new T.Vector3(0.48, 1.39, -5), 0.94)
  const grip = new T.Vector3()
  return (n, frustum, holder, sway) => {
    cup.visible = !!n && frustum.intersectsSphere(bounds)
    if (!cup.visible) return
    const best = n.challenge?.best
    if (Number.isFinite(best)) {
      plate ??= engrave()
      plate.write(best)
    }
    if (plate) plate.label.visible = Number.isFinite(best)
    const lift = holder.beat.cup
    cup.position.set(0.475, 0.896, -4.88)
    if (lift > 0) {
      holder.hand.getWorldPosition(grip)
      grip.x += 0.014
      grip.y -= 0.151
      cup.position.lerp(grip, lift)
    }
    const age = n.t - (n.perfectEksAt ?? -20)
    const snap = pulse(age, 1.15, 0.055, 0.013, 0.235)
    const swing = pulse(age, 0.49, 0.393, 0.198, 0.069)
    lid.rotation.x = (-1.31 * swing - 0.16 * snap) * sway
    cup.rotation.z = (0.085 * lift - 0.196 * snap) * sway
    cup.rotation.y = n.challengeResult?.won ? 0.19 : 0
  }
}
export function relics(scene) {
  const fox = mount(scene),
    cup = trophy(scene)
  return (n, camera, frustum, players, peek, sway) => {
    fox(n, camera, frustum, peek, sway)
    cup(n, frustum, players[1], sway)
  }
}
