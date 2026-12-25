import * as T from './vendor/three.module.min.js'
import { PI, sides, group, put, box, cyl, rod, panel, ball, bake, welecja, gold } from './models.js'
import { ground, snowdrift, snowmen } from './garden.mjs'
import { smooth } from './motion.mjs'
import { shade } from './hall.js'

const snow = 0xf6fbff, holly = 0x115240, red = 0xd8273e, coal = 0x172334
const lit = new T.MeshBasicMaterial({ vertexColors: true })
const lights = [0xffdb79, 0xff6441, 0xffedb5, 0x69e7c2]

function wreath(g, bulbs) {
  for (let i = 0; i < 24; i++) {
    const a = i * PI / 12
    const x = 0.59 * Math.sin(a), y = 3.54 + 0.59 * Math.cos(a)
    ball(g, i % 2 ? holly : 0x197045, x, y, 0.81, 0.21, 0.21, 0.158)
    if (i % 3 === 0) ball(g, red, x, y, 0.98, 0.09)
    else ball(bulbs, 0xffda73, x, y, 0.96, 0.046)
  }
  for (const k of sides) {
    ball(g, red, k * 0.17, 3.02, 1, 0.23, 0.15, 0.12).rotation.z = k * 0.22
    box(g, red, k * 0.19, 2.8, 1, 0.165, 0.5, 0.072).rotation.z = k * 0.54
  }
  ball(g, gold, 0, 3.02, 1.08, 0.12)
}

function garland(g, bulbs, from, to, y, swags) {
  const count = swags * 12
  for (let i = 0; i <= count; i++) {
    const x = from[0] + (to[0] - from[0]) * i / count
    const z = from[1] + (to[1] - from[1]) * i / count
    const h = y - Math.sin(i % 12 * PI / 12) * 0.47
    ball(g, i % 2 ? holly : 0x217748, x, h, z, 0.214, 0.15, 0.214)
    if (i % 12 === 0) {
      for (const k of sides) ball(g, red, x + k * 0.145, h, z + 0.136, 0.19, 0.132, 0.175)
      ball(g, gold, x, h - 0.155, z, 0.13)
    } else if (i % 2) ball(bulbs, lights[i % 4 === 1 ? 0 : 2], x, h - 0.16, z, 0.088)
  }
}

function fir(g, bulbs, x, z, scale) {
  const tree = group(g, x, ground(z), z)
  tree.scale.setScalar(scale)
  cyl(tree, 0x57352b, 0, 0.32, 0, 0.11, 0.18, 0.79)
  for (let i = 0; i < 4; i++) {
    const r = 0.96 - 0.16 * i, y = 0.42 + i * 0.58
    cyl(tree, i % 2 ? holly : 0x176343, 0, y + 0.58, 0, 0, r, 1.16, 16)
    cyl(tree, snow, 0, y + 0.75, 0, 0, r * 0.87, 0.99, 16)
    for (let j = 0; j < 11 - i; j++) {
      const a = j * 2 * PI / (11 - i) + 1.7 * i
      const u = r * 0.96 * Math.sin(a), v = r * 0.96 * Math.cos(a)
      if (j % 2) ball(tree, j % 4 === 1 ? red : gold, u, y + 0.035, v, 0.117)
      else ball(bulbs, lights[(i + j) % 4], x + u * scale, ground(z) + y * scale, z + v * scale, scale * 0.076)
    }
  }
  const star = group(bulbs, x, ground(z) + 3.54 * scale, z)
  star.scale.setScalar(scale)
  const tip = (i) => [0.334 * Math.sin(i * PI * 0.4), 0.334 * Math.cos(i * PI * 0.4), 0]
  for (let i = 0; i < 5; i++) panel(star, 0xffda66, tip(i), tip(i + 2), tip(i + 3))
}

function drift(scene, g, matte) {
  const { x, z } = snowdrift
  const bank = group(g, x, ground(z), z)
  ball(bank, 0xe7f4ff, 0, 0.022, 0, 0.84, 0.3, 0.59, true)
  for (const k of sides) {
    ball(bank, snow, k * 0.36, 0.12, -0.084, 0.43, 0.26, 0.36, true)
    ball(bank, snow, k * 0.17, 0.319, 0.115, 0.18, 0.18, 0.18, true)
  }
  const top = group(scene, x, ground(z) + 0.57, z + 0.052)
  ball(top, snow, 0, 0, 0, 0.19, 0.19, 0.19, true)
  bake(top).material = matte
  shade(scene, x, ground(z) + 0.028, z, 2.1, 1.64).rotation.x += Math.atan(-ground(1))
  return (walk) => { top.visible = !walk.snowball }
}

// The old snowman lifts his dekiel. A robin has been wintering underneath it.
function snowman(scene, matte, obj, index) {
  const { x, z } = obj
  const figure = group(scene, x, ground(z), z)
  figure.rotation.y = index ? 1.96 : 0.83
  shade(scene, x, ground(z) + 0.028, z, 1.94, 1.67).rotation.x += Math.atan(-ground(1))
  ball(figure, snow, 0, 0.42, 0, 0.59, 0.57, 0.55, true)
  ball(figure, snow, 0, 1.04, 0, 0.433, 0.449, 0.422, true)
  for (const y of [0.83, 1.02, 1.19]) ball(figure, coal, 0, y, 0.39, 0.052)
  for (const k of sides) {
    rod(figure, 0x684636, [k * 0.32, 1.06, 0], [k * 0.82, 1.46, 0.12], 0.061, 0.024)
    rod(figure, 0x684636, [k * 0.63, 1.29, 0.077], [k * 0.64, 1.48, 0.04], 0.038, 0.019)
  }
  const wool = index ? holly : red
  cyl(figure, wool, 0, 1.354, 0, 0.33, 0.39, 0.177, 19)
  box(figure, wool, -0.19, 1.15, 0.374, 0.16, 0.5, 0.085).rotation.z = -0.23
  bake(figure).material = matte
  const head = group(figure, 0, 1.61, 0)
  ball(head, snow, 0, 0, 0, 0.359, 0.338, 0.361, true)
  rod(head, 0xff7926, [0, 0, 0.28], [0, 0.074, 0.649], 0.092, 0.003)
  for (const k of sides) ball(head, coal, k * 0.14, 0.078, 0.308, 0.048)
  for (let j = -2; j <= 2; j++) ball(head, coal, j * 0.065, j*j*0.015 - 0.138, 0.314, 0.024)
  bake(head).material = matte
  const hat = group(head, 0, 0.247, 0)
  cyl(hat, index ? red : holly, 0, 0.145, 0, 0.38, 0.312, 0.183, 20)
  ball(hat, coal, 0, 0.027, 0.285, 0.285, 0.04, 0.158)
  for (let j = 0; j < 3; j++) cyl(hat, welecja[j], 0, 0.081 - j * 0.034, 0, 0.34, 0.34, 0.035, 20)
  bake(hat).material = matte
  const robin = group(head, 0, 0.37, 0)
  ball(robin, 0x734333, 0, 0.11, 0, 0.17, 0.155, 0.182)
  ball(robin, 0xe64921, 0, 0.11, 0.11, 0.143, 0.133, 0.13)
  ball(robin, 0x573626, 0, 0.25, 0.086, 0.125)
  rod(robin, gold, [0, 0.239, 0.18], [0, 0.246, 0.322], 0.046, 0.002)
  for (const k of sides) ball(robin, coal, k * 0.077, 0.279, 0.177, 0.029)
  bake(robin).material = matte
  return (walk) => {
    const age = walk.snowSalute?.obj === obj ? walk.t - walk.snowSalute.at : Infinity
    const lift = smooth(age / 0.43) * smooth((2.6 - age) / 0.57)
    head.rotation.x = lift * 0.32
    head.rotation.y = lift * 0.38 * Math.sin(walk.t * 4)
    hat.rotation.z = lift * 0.69 - 0.12
    hat.position.set(-lift * 0.34, 0.247 + lift * 0.89, 0)
    robin.visible = lift > 0.15
    robin.scale.setScalar(lift)
    robin.rotation.y = Math.sin(walk.t * 6) * 0.73
  }
}

// Wrap a field of flakes in world space so turning the camera never moves them.
function snowfall(scene) {
  const field = new T.BufferGeometry()
  const p = new T.BufferAttribute(new Float32Array(960 * 3), 3)
  field.setAttribute('position', p)
  const flakes = put(scene, new T.Points(field, new T.PointsMaterial({
    size: 0.066, color: 0xfffaff, opacity: 0.83, transparent: true, depthWrite: false,
  })))
  flakes.frustumCulled = false
  const wrap = (n) => n - 32 * Math.round(n / 32)
  return (eye, time) => {
    for (let i = 0; i < p.count; i++) {
      const t = time * (0.6 + i % 11 * 0.046)
      const x = wrap(9.481 * i + t * 0.39 + 0.35 * Math.sin(i + t) - eye.x)
      const z = wrap(4.157 * i + 0.21 * Math.cos(3 * i + t) - eye.z)
      const y = ground(z + eye.z) + 15 - (3.321 * i + t) % 15
      const near = x*x + z*z + (y - eye.y)**2 < 2.56
      p.setXYZ(i, x + eye.x, near ? -8 : y, z + eye.z)
    }
    p.needsUpdate = true
  }
}

export function christmas(scene, matte, reduced) {
  const trim = group(scene), bulbs = group(scene)
  wreath(trim, bulbs)
  for (const z of [0.72, -8.01]) {
    garland(trim, bulbs, [-6.61, z], [6.61, z], 8.13, 5)
    garland(trim, bulbs, [-6.61, z], [6.61, z], 4.75, 5)
  }
  for (const k of sides) {
    garland(trim, bulbs, [k * 6.85, 0], [k * 6.85, -7.5], 4.75, 3)
    fir(trim, bulbs, k * 4.52, 1.03, 0.78)
    fir(trim, bulbs, k * 8.53, -25.82, 1.22)
  }
  const bank = drift(scene, trim, matte)
  const greetings = snowmen.map((obj, i) => snowman(scene, matte, obj, i))
  const flakes = !reduced && snowfall(scene)
  bake(trim).material = matte
  bake(bulbs).material = lit
  return (walk, camera, time) => {
    bank(walk)
    greetings.forEach((greet) => greet(walk))
    if (flakes) flakes(camera.position, time)
  }
}
