import { edition } from './edition.js'
import { shield } from './shield.js'
import { interiorColors, timberColors } from './hall-design.js'
import { rows, guests, clamp, stations, foyerRug } from './map.mjs'
import { heatSeconds, boilSeconds, potFor, secondPot } from './tea.mjs'
import { drinks } from './service.mjs'
import * as T from './vendor/three.module.min.js'
import {
  PI,
  screenPass,
  gold,
  silver,
  black,
  welecja,
  sides,
  group,
  put,
  ball,
  box,
  cyl,
  rod,
  panel,
  line,
  bake,
  person,
} from './models.js'

const room = edition.classic ? null : interiorColors(edition.design)
const { wood, oak, walnut, boards, underlay: seams, tabletop } = timberColors(room)
const linen = 0xffe7ac
const brown = 0x663822, umber = 0x372021
const square = new T.PlaneGeometry()
function radial(shadow = false) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [x, a] of shadow
    ? [
        [0, 1],
        [0.5, 0.65],
        [1, 0],
      ]
    : [
        [0, 1],
        [0.1, 0.7],
        [0.32, 0.27],
        [0.65, 0.08],
        [1, 0],
      ])
    g.addColorStop(x, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
const soft = radial(),
  dark = radial(true)
const contact = new T.MeshBasicMaterial({ map: dark, color: 0x160b16, transparent: true, opacity: 0.73, depthWrite: false })
const shine = new T.MeshBasicMaterial({ color: 0xfff0b5 })
export function shade(p, x, y, z, w, d) {
  const o = put(p, new T.Mesh(square, contact), x, y + 0.002, z)
  o.rotation.x = -PI / 2
  o.scale.set(w, d, 1)
  return o
}
function glow(p, x, y, z, size, color = 0xff8a30, intensity = 0.72) {
  const s = group(p, x, y, z)
  s.userData.glow = { color: new T.Color(color), intensity }
  s.scale.setScalar(size)
  return s
}
function lit(p, x, y, z, w, h, d) {
  const f = put(p, new T.Mesh(new T.IcosahedronGeometry(1, 0), shine), x, y, z)
  f.scale.set(w, h, d)
}
// The shafts, bands and joins are hidden inside neighbouring surfaces.
function band(p, c, y, rt, rb, h, n = 6) {
  const part = put(p, new T.Mesh(new T.CylinderGeometry(rt, rb, h, n, 1, true)), 0, y, 0)
  part.userData.tint = new T.Color(c)
}
function candle(p, x, y, z, h, lights) {
  shade(p, x, y, z, 0.32, 0.28)
  const base = group(p, x, y, z)
  cyl(base, gold, 0, 0.027, 0, 0.063, 0.1, 0.041, 8)
  band(base, oak, 0.09, 0.018, 0.042, 0.11, 4)
  ball(base, gold, 0, 0.091, 0, 0.041)
  cyl(base, gold, 0, 0.154, 0, 0.068, 0.026, 0.057, 8)
  cyl(base, linen, 0, 0.173 + h / 2, 0, 0.036, 0.038, h, 7)
  const fy = 0.223 + h
  lit(base, 0, fy, 0, 0.026, 0.065, 0.026)
  lights.push(glow(base, 0, fy, 0.01, 0.77))
  glow(base, 0, fy, 0.019, 0.24, 0xffcf61)
  glow(base, 0, 0.017, 0, 0.62, 0xff952c, 0.42).scale.y = 0.14
}
function bottle(p, x, y, z, c) {
  shade(p, x, y, z, 0.24, 0.21)
  const b = group(p, x, y, z)
  // Bottle bands share a six-sided profile. Only the lip needs a cap.
  band(b, c, 0.137, 0.061, 0.061, 0.274)
  band(b, c, 0.309, 0.028, 0.061, 0.073)
  band(b, c, 0.384, 0.027, 0.027, 0.093)
  cyl(b, gold, 0, 0.43, 0, 0.033, 0.031, 0.023, 7)
  band(b, linen, 0.156, 0.064, 0.064, 0.124)
  ball(b, 0x972d22, 0, 0.16, 0.063, 0.033, 0.042, 0.004)
  box(b, 0xb38a51, -0.036, 0.256, 0.049, 0.008, 0.068, 0.006)
}
function book(p, x, y, z, open = true, onTable = true) {
  const b = group(p, x, y, z)
  b.rotation.y = 0.23
  if (onTable) shade(b, 0, 0, 0, 0.91, 0.55)
  box(b, 0x421f1a, 0, 0.013, 0, open ? 0.56 : 0.28, 0.02, 0.4)
  for (const s of open ? sides : [0]) {
    const page = group(b, s * 0.139, 0.037, 0)
    page.rotation.z = s * 0.07
    box(page, linen, 0, 0, 0, 0.26, 0.033, 0.378)
    for (let i = 0; i < 11; i++) {
      const row = put(page, new T.Mesh(square), 0, 0.018, 0.127 - i * 0.024)
      row.rotation.x = -PI / 2
      row.scale.set(i % 4 ? 0.188 : 0.124, 0.005, 1)
      row.userData.tint = new T.Color(brown)
    }
  }
  if (!open) {
    box(b, 0x123a31, 0, 0.057, 0, 0.28, 0.012, 0.4)
    for (const z of [-0.137, 0.137]) box(b, gold, 0, 0.064, z, 0.21, 0.001, 0.009)
  }
}
// A carved version of the armorial bearings between the flags.
function hallBadge(parent, x, y, z, w, h) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(Math.min(w / 0.84, h))
  const ink = 0x11232a,
    steel = 0x819aaa
  const [first, white, blue] = welecja
  const plume = edition.classic ? 0x269261 : new T.Color(first).multiplyScalar(1.4)
  const tip = edition.classic ? 0x457ba9 : new T.Color(blue).multiplyScalar(0.7)
  const plate = (colour, depth, ...points) => panel(g, colour, ...points.map(([u, v]) => [u, v, depth]))
  box(g, ink, 0, 0, 0, 0.795, 0.95, 0.01)

  // Folded mantling, a three-feather crest and a barred helm.
  for (const s of sides) {
    const leaf = (colour, depth, ...points) => plate(colour, depth, ...points.map(([u, v]) => [s * u, v]))
    leaf(0xd38c32, 0.01, [0.03, 0.09], [0.21, 0.23], [0.33, 0.225], [0.37, 0.145], [0.27, 0.16], [0.18, 0.07])
    leaf(0xffda73, 0.015, [0.11, 0.13], [0.21, 0.23], [0.33, 0.225], [0.245, 0.197])
    leaf(0xcc842d, 0.01, [0.18, 0.04], [0.295, 0.118], [0.37, 0.01], [0.332, -0.09])
    leaf(0xffda73, 0.013, [0.251, 0.053], [0.295, 0.118], [0.332, -0.09])
    leaf(gold, 0.011, [0.243, -0.045], [0.333, -0.127], [0.218, -0.257], [0.264, -0.14])
    leaf(0xd38c32, 0.011, [0.136, -0.272], [0.256, -0.244], [0.188, -0.355])
    leaf(s < 0 ? plume : blue, 0.021, [0.015, 0.246], [0.078, 0.391], [0.168, 0.425], [0.204, 0.385], [0.12, 0.355])
    leaf(s < 0 ? first : tip, 0.023, [0.015, 0.246], [0.106, 0.379], [0.187, 0.398], [0.12, 0.349])
    leaf(gold, 0.055, [0, 0.211], [0.086, 0.272], [0.07, 0.2], [0, 0.189])
  }
  plate(white, 0.024, [0, 0.24], [-0.038, 0.399], [0, 0.456], [0.038, 0.399])
  plate(steel, 0.026, [0, 0.24], [0, 0.456], [0.038, 0.399])
  ball(g, silver, 0, 0.144, 0.035, 0.102, 0.112, 0.048, true)
  plate(ink, 0.085, [-0.088, 0.177], [0.088, 0.177], [0.059, 0.115], [-0.059, 0.115])
  for (const i of [-1, 0, 1]) box(g, white, i * 0.04, 0.145, 0.089, 0.013, 0.066, 0.005)
  plate(gold, 0.058, [0, 0.296], [0.05, 0.209], [0, 0.19], [-0.05, 0.209])

  if (!edition.classic) return shield(g)

  // Bevel the shield with a narrow brass rim. Keep the diagonal fields
  // broad enough to read behind the guests at the head table.
  const rim = [
    [-0.27, 0.09], [0.27, 0.09], [0.239, -0.112], [0.16, -0.293],
    [0, -0.444], [-0.16, -0.293], [-0.239, -0.112],
  ]
  plate(gold, 0.034, ...rim)
  plate(ink, 0.039, ...rim.map(([u, v]) => [u * 0.965, v * 0.965 - 0.005]))
  shield(g)
}
function frame(p, x, y, z, w, h, badge = false) {
  box(p, walnut, x, y, z, w + 0.14, h + 0.14, 0.087)
  box(p, gold, x, y, z + 0.046, w + 0.085, h + 0.085, 0.03)
  box(p, wood, x, y, z + 0.068, w + 0.039, h + 0.039, 0.025)
  box(p, 0xe4c99c, x, y, z + 0.081, w, h, 0.008)
  if (badge) {
    hallBadge(p, x, y, z + 0.093, w, h)
  } else {
    box(p, 0x193533, x, y, z + 0.092, w * 0.84, h * 0.88, 0.013)
    ball(p, brown, x, y + 0.05, z + 0.102, w * 0.185, h * 0.26, 0.012)
    ball(p, 0xac8157, x, y + 0.038, z + 0.107, w * 0.138, h * 0.192, 0.011)
    ball(p, umber, x, y - h * 0.271, z + 0.109, w * 0.32, h * 0.185, 0.013)
  }
}
function flag(p, x, h, s) {
  const g = group(p, x, h, -4.04)
  rod(g, oak, [0.49 * s, -2.36, 0], [0, 0, 0], 0.02)
  ball(g, gold, 0, 0.03, 0, 0.054)
  cyl(g, gold, 0, 0.106, 0, 0.005, 0.051, 0.094, 6)
  // Cloth hangs from an inclined staff. Follow the folds across all three fields.
  const fold = [0, 0.075, 0.039, 0.136, 0.096, 0.018, 0.114, 0.037, 0.006]
  const point = (i, j) => [
    s * (i * 0.069 - 0.034 * j),
    -0.091 * i - 0.51 * j - (0.06 * Math.sin(i * 1.9) * j) / 3,
    fold[i] + j * 0.039,
  ]
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 3; j++) panel(g, welecja[j], point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1))
  for (let i = 0; i < 8; i++) panel(g, linen, point(i, 3), point(i + 1, 3), point(i + 1, 3.025), point(i, 3.025))
}
export function rapier(p, x, y, z, angle, length = 1.46) {
  const g = group(p, x, y, z)
  g.rotation.z = angle
  rod(g, silver, [0, 0.02, 0], [0, length, 0], 0.024, 0.004)
  rod(g, black, [0, -0.243, 0], [0, 0, 0], 0.033)
  for (let i = 0; i < 7; i++) band(g, gold, -0.04 - i * 0.03, 0.035, 0.035, 0.007)
  ball(g, gold, 0, -0.27, 0, 0.049)
  rod(g, silver, [-0.17, 0, 0], [0.17, 0, 0], 0.017)
  // A rounded three-colour basket, with metal ribs and knuckle bow.
  for (let i = 0; i < 3; i++) cyl(g, welecja[i], 0, -0.012 - 0.05 * i, 0, 0.157 - i * 0.022, 0.136 - i * 0.022, 0.051)
  for (let i = 0; i < 8; i++) {
    const t = group(g)
    t.rotation.y = (PI * i) / 4
    rod(t, silver, [0.16, 0, 0], [0.093, -0.159, 0], 0.009)
  }
  line(
    g,
    silver,
    [
      [0.15, 0, 0],
      [0.152, -0.165, 0],
      [0.1, -0.23, 0],
      [0, -0.24, 0],
    ],
    0.013,
  )
  return g
}
// A folding plate camera with a walnut case, leather bellows, a bright
// brass lens and a silver flash reflector. The tripod stays when picked up.
export function plateCamera(scene, hall, { x, y, z } = stations.camera) {
  const stand = group(hall, x, 0, z)
  shade(stand, 0, 0.027, 0, 0.91, 0.92)
  for (let i = 0; i < 3; i++) {
    const leg = group(stand)
    leg.rotation.y = (Math.PI * 2 * i) / 3
    rod(leg, oak, [0, 1.17, 0], [0, 0.032, 0.31], 0.046, 0.032, 5)
    rod(leg, gold, [0, 0.11, 0.286], [0, 0.01, 0.314], 0.038, 0.03, 6)
    rod(leg, gold, [0, 0.52, 0.177], [0, 0.49, 0], 0.013)
  }
  cyl(stand, gold, 0, 1.18, 0, 0.142, 0.137, 0.075)
  const camera = group(scene, x, y, z)
  camera.rotation.y = -1.24
  camera.rotation.x = -0.12
  const plum = 0x41232a
  box(camera, walnut, 0, 0, -0.077, 0.556, 0.402, 0.228)
  box(camera, black, 0, 0, -0.19, 0.47, 0.302, 0.038)
  for (const s of sides) {
    box(camera, gold, 0.255 * s, 0, -0.068, 0.022, 0.409, 0.25)
    box(camera, gold, 0, 0.171 * s, -0.074, 0.566, 0.014, 0.242)
    cyl(camera, gold, 0.208 * s, 0.219, -0.063, 0.041, 0.039, 0.037, 10)
    rod(camera, gold, [0.215 * s, -0.174, 0.02], [0.215 * s, -0.174, 0.3], 0.02)
    rod(camera, silver, [0.215 * s, 0.079, 0.014], [0.215 * s, -0.163, 0.28], 0.012)
  }
  for (let i = 0; i < 6; i++) box(camera, i % 2 ? plum : black, 0, 0, 0.04 + i * 0.034, 0.356 - i * 0.014, 0.3 - i * 0.008, 0.038)
  box(camera, gold, 0, 0, 0.245, 0.31, 0.277, 0.027)
  box(camera, black, 0, 0, 0.259, 0.29, 0.26, 0.017)
  for (const [color, r, d] of [
    [gold, 0.121, 0.277],
    [walnut, 0.1, 0.314],
    [gold, 0.107, 0.342],
    [black, 0.089, 0.37],
    [0x203c51, 0.065, 0.388],
  ]) {
    cyl(camera, color, 0, 0, d, r, r, 0.043, 18).rotation.x = PI / 2
  }
  ball(camera, 0xe9f9ff, -0.028, 0.027, 0.41, 0.018)
  for (let i = 0; i < 12; i++) {
    const ring = group(camera, 0, 0, 0.299)
    ring.rotation.z = (i * PI) / 6
    box(ring, black, 0, 0.104, 0, 0.01, 0.017, 0.007)
  }
  rod(camera, gold, [0.117, 0.18, 0], [0.117, 0.364, 0], 0.022)
  const flash = group(camera, 0.117, 0.357, 0.026)
  flash.rotation.x = PI * 0.37
  cyl(flash, silver, 0, 0, 0, 0.147, 0.05, 0.101, 12)
  cyl(flash, linen, 0, 0.052, 0, 0.127, 0.13, 0.01, 12)
  ball(flash, 0xfffcf4, 0, 0.082, 0, 0.051, 0.056, 0.051)
  line(
    camera,
    oak,
    [
      [-0.127, 0.2, 0],
      [-0.111, 0.278, 0],
      [0.025, 0.278, 0],
      [0.035, 0.2, 0],
    ],
    0.017,
  )
  bake(camera)
  return camera
}
function piano(p, lights) {
  const g = group(p, -1.26, 0, -4.03)
  box(g, wood, 0, 0.66, 0, 1.9, 1.32, 0.44)
  for (const y of [0.08, 0.87, 1.32]) box(g, walnut, 0, y, 0, 2, 0.07, 0.55)
  box(g, black, 0, 0.82, 0.34, 1.941, 0.07, 0.34)
  for (let i = 0; i < 40; i++) {
    box(g, linen, (i - 19.5) * 0.046, 0.871, 0.346, 0.044, 0.048, 0.29)
    if (i % 7 !== 2 && i % 7 !== 6) box(g, black, (i - 19) * 0.046, 0.91, 0.303, 0.026, 0.046, 0.2)
  }
  for (const s of sides) {
    box(g, walnut, s * 0.923, 0.391, 0.411, 0.077, 0.79, 0.08)
    box(g, linen, s * 0.123, 1.09, 0.254, 0.239, 0.323, 0.016)
    candle(g, s * 0.7, 1.36, 0, 0.225, lights)
  }
}
function clock(p) {
  const g = group(p, -2.84, 2.1, -4.12)
  box(g, wood, 0, -0.19, 0, 0.534, 0.946, 0.18)
  box(g, walnut, 0, -0.238, 0.09, 0.455, 0.782, 0.06)
  box(g, gold, 0, -0.287, 0.127, 0.013, 0.415, 0.012)
  ball(g, gold, 0, -0.48, 0.133, 0.079, 0.077, 0.015)
  for (const [r, c, z] of [
    [0.28, walnut, 0.12],
    [0.236, gold, 0.157],
    [0.214, linen, 0.18],
  ])
    cyl(g, c, 0, 0, z, r, r, 0.041, 24).rotation.x = PI / 2
  for (let i = 0; i < 12; i++) {
    const t = group(g)
    t.rotation.z = (i * PI) / 6
    box(t, black, 0, 0.179, 0.206, 0.014, 0.042, 0.01)
  }
  const minute = group(g),
    hour = group(g)
  rod(minute, black, [0, 0, 0.214], [0, 0.166, 0.214], 0.01)
  rod(hour, black, [0, 0, 0.22], [0, 0.119, 0.22], 0.014)
  bake(minute)
  bake(hour)
  return { minute, hour }
}
function lamp(room, x, z, rotation = 0) {
  const g = group(room, x, 2.38, z)
  g.rotation.y = rotation
  box(g, walnut, 0, -0.04, 0.04, 0.14, 0.42, 0.09)
  rod(g, gold, [0, -0.14, 0.04], [0, -0.14, 0.28], 0.033)
  cyl(g, gold, 0, -0.059, 0.275, 0.14, 0.046, 0.16)
  lit(g, 0, 0.128, 0.275, 0.153, 0.211, 0.153)
  glow(g, 0, 0.175, 0.332, 1.94, 0xffaa44, 0.96)
  glow(g, 0, 0.2, 0.17, 2.4, 0xffa750, 0.46)
}
function gardenFoyer(side, floor) {
  const z = stations.garden.z
  const doors = group(side, 7.52, 0, z)
  doors.rotation.y = -PI / 2
  // Recess the glazed doors beyond the main wall. Keep the runner visible
  // when the east wall cuts away to follow the player.
  portal(doors, 0, -0.01, 2.45)
  box(doors, oak, 0, 0, 0.53, 2.61, 0.05, 1.07)
  for (const s of sides) {
    roomWall(doors, 1.31 * s, 0.48, 1.04, -s * PI / 2)
    box(doors, walnut, s * 1.25, 1.84, 0.62, 0.1, 0.21, 0.75)
    for (const d of [0.42, 0.75]) {
      rod(doors, gold, [1.21 * s, 1.82, d], [1.08 * s, 1.91, d], 0.026)
      ball(doors, gold, 1.08 * s, 1.91, d, 0.047)
    }
  }
  const rug = group(floor, foyerRug.x, 0.034, foyerRug.z)
  rug.scale.x = 0.82
  // The guide identifies the garden door by this green rug in every language.
  const green = 0x11634c
  box(rug, green, 0, 0, 0, 2.42, 0.016, 1.74)
  box(rug, gold, 0, 0.01, 0, 2.28, 0.005, 1.6)
  box(rug, green, 0, 0.014, 0, 2.2, 0.005, 1.52)
  for (const s of sides) {
    for (let i = -10; i <= 10; i++) box(rug, linen, s * 1.24, 0, i * 0.08, 0.08, 0.009, 0.036)
    for (const t of sides) box(rug, gold, s * 0.98, 0.018, t * 0.64, 0.12, 0.005, 0.12).rotation.y = PI / 4
  }
  box(doors, walnut, 0, 1.35, 0, 2.42, 2.7, 0.1)
  // Twilight and the white hydrangeas through the panes.
  box(doors, 0x8cadd6, 0, 1.59, 0.059, 2.22, 2.06, 0.03)
  for (const s of sides) {
    ball(doors, 0xf6baa1, s * 0.55, 1.37, 0.087, 0.58, 0.52, 0.01)
    for (let i = 0; i < 7; i++) {
      const x = s * (0.18 + i * 0.129)
      ball(doors, i % 2 ? 0x35735d : 0x275547, x, 0.99, 0.12, 0.18, 0.37 + i * i * 0.021, 0.03)
      ball(doors, 0xf0f0db, x, 0.74 + 0.15 * Math.sin(i * 43), 0.15, 0.103, 0.116, 0.03)
    }
    box(doors, oak, s * 0.57, 0.28, 0.086, 0.93, 0.37, 0.08)
    box(doors, gold, s * 0.12, 1.12, 0.23, 0.05, 0.37, 0.062)
  }
  for (let i = -2; i <= 2; i++) box(doors, wood, i * 0.565, 1.34, 0.177, i ? 0.056 : 0.141, 2.68, 0.07)
  for (const y of [0.55, 1.24, 1.94, 2.61]) box(doors, wood, 0, y, 0.17, 2.29, 0.066, 0.07)
}
function roomWall(p, x, z, length, rotation, color = 0x465854) {
  const g = group(p, x, 0, z)
  g.rotation.y = rotation
  const paint = room?.wall ?? color
  box(g, paint, 0, 1.77, 0, length, 3.54, 0.145)
  box(g, walnut, 0, 0.525, 0.083, length, 1.05, 0.061)
  const n = Math.ceil(length / 0.49),
    w = length / n
  for (let i = 0; i < n; i++) box(g, wood, (i + 0.5) * w - length / 2, 0.516, 0.12, w - 0.025, 0.847, 0.051)
  for (const y of [0.054, 1.047, 3.32, 3.475]) {
    box(g, wood, 0, y, 0.136, length, 0.104, 0.129)
    box(g, oak, 0, y + 0.045, 0.21, length, 0.021, 0.036)
  }
  return g
}
const [hallSign, clubSign, kitchenSign] = {
  de: ['FESTSAAL', 'CLUBZIMMER', 'KÜCHE'],
  pl: ['SALA KOMERSZOWA', 'SALA KLUBOWA', 'KUCHNIA'],
  en: ['GREAT HALL', 'CLUB ROOM', 'KITCHEN'],
  lv: ['LIELĀ ZĀLE', 'KLUBA TELPA', 'VIRTUVE'],
  et: ['SUUR SAAL', 'KLUBITUBA', 'KÖÖK'],
}[edition.classic ? 'pl' : edition.lang]
function portal(p, x, z, width, name) {
  for (const s of sides) box(p, wood, x + (s * width) / 2, 1.4, z, 0.15, 2.8, 0.29)
  box(p, room?.wall ?? 0x405250, x, 3.14, z, width + 0.18, 0.79, 0.153)
  box(p, oak, x, 2.742, z, width + 0.25, 0.091, 0.31)
  if (!name) return
  for (const s of sides) {
    const sign = group(p, x, 3.057, z)
    sign.rotation.y = s === 1 ? 0 : PI
    box(sign, gold, 0, 0, 0.112, 2.017, 0.424, 0.058)
    box(sign, 0x11342b, 0, 0, 0.149, 1.986, 0.389, 0.036)
    const c = document.createElement('canvas')
    c.width = 640
    c.height = 120
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#ffde9e'
    ctx.font = 'bold 54px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillText((s > 0) === (z < 0) ? name : hallSign, 320, 79, 602)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    const text = put(sign, new T.Mesh(square, new T.MeshBasicMaterial({ map, transparent: true })), 0, 0, 0.17)
    text.scale.set(1.95, 0.36, 1)
  }
}
function chandelier(p, x, z) {
  const g = group(p, x, 3.02, z)
  rod(g, walnut, [0, 0, 0], [0, 0.51, 0], 0.021)
  cyl(g, 0xbd8145, 0, 0.037, 0, 0.274, 0.47, 0.128, 10)
  cyl(g, gold, 0, -0.03, 0, 0.488, 0.488, 0.033, 10)
  lit(g, 0, -0.037, 0, 0.397, 0.088, 0.397)
  glow(g, 0, -0.153, 0, 1.74, 0xffb450, 0.6)
}
function couch(p, x, z, rotation, length) {
  const g = group(p, x, 0, z)
  g.rotation.y = rotation
  box(g, walnut, 0, 0.26, 0, length, 0.34, 1.073)
  box(g, 0x502520, 0, 0.69, -0.383, length, 0.98, 0.327)
  const n = Math.round(length / 0.9)
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) * length) / n - length / 2
    box(g, 0x79402c, u, 0.478, 0.088, length / n - 0.022, 0.152, 0.839)
    ball(g, 0x713625, u, 0.831, -0.312, (length / n) * 0.731, 0.471, 0.205, true)
    for (const s of sides) ball(g, 0xb17a4f, u + s * 0.19, 0.894, -0.123, 0.023)
  }
  for (const s of sides) {
    box(g, wood, (s * length) / 2, 0.519, 0, 0.22, 0.676, 1.027)
    ball(g, 0x86513a, (s * length) / 2, 0.849, 0.005, 0.174, 0.123, 0.656, true)
  }
  shade(g, 0, 0.021, 0.083, length * 1.53, 1.83)
}
// The open ledger and feather face the entrance. The songbook stays on
// its own coffee table on the other side of the green room.
function writingStand(p) {
  const { x, z } = stations.guestbook
  const desk = group(p, x, 0, z)
  shade(desk, 0, 0.03, 0, 1.93, 1.1)
  for (const s of sides) {
    box(desk, walnut, 0.49 * s, 0.09, 0, 0.25, 0.15, 0.65)
    box(desk, oak, 0.49 * s, 0.54, 0, 0.141, 0.87, 0.15)
    for (const y of [0.2, 0.85]) box(desk, gold, 0.49 * s, y, 0, 0.17, 0.046, 0.18)
  }
  box(desk, wood, 0, 0.64, -0.035, 0.94, 0.53, 0.06)
  box(desk, gold, 0, 0.64, 0, 0.27, 0.27, 0.027).rotation.z = PI / 4
  box(desk, 0x124b3e, 0, 0.64, 0.02, 0.22, 0.22, 0.027).rotation.z = PI / 4
  const top = group(desk, 0, 1.04, 0)
  top.rotation.x = 0.34
  box(top, walnut, 0, 0, 0, 1.41, 0.104, 0.8)
  box(top, oak, 0, 0.057, 0, 1.36, 0.02, 0.76)
  box(top, gold, 0, 0.075, 0.363, 1.4, 0.069, 0.036)
  const ledger = group(top, -0.116, 0.07, 0)
  ledger.rotation.y = -0.23
  ledger.scale.setScalar(1.62)
  book(ledger, 0, 0, 0, true, false)
  box(top, 0xaa2628, -0.116, 0.155, 0.05, 0.052, 0.009, 0.5)
  const ink = group(desk, 0.526, 1.106, -0.078)
  cyl(ink, 0x1d2742, 0, 0.08, 0, 0.068, 0.11, 0.145)
  cyl(ink, gold, 0, 0.163, 0, 0.071, 0.065, 0.044)
  // Split the vanes with a gold shaft and leave two nicks in the long edge.
  const plume = group(ink, 0, 0.16, 0)
  plume.rotation.z = -0.46
  panel(plume, linen, [0, 0.17, 0], [-0.104, 0.41, 0], [-0.076, 0.67, 0], [0.032, 0.83, 0])
  panel(plume, 0xfff8d7, [0, 0.17, 0], [0.118, 0.4, 0], [0, 0.473, 0])
  panel(plume, 0xfff8d7, [0, 0.31, 0], [0.12, 0.47, 0], [0.086, 0.668, 0], [0.032, 0.83, 0])
  rod(plume, gold, [0, 0, 0.01], [0.025, 0.747, 0.01], 0.018, 0.004)
}
const clubGreen = 0x39603e
function lounge(p, lights, back) {
  roomWall(back, 0, -11.33, 13.3, 0, clubGreen)
  for (const [x, w] of [
    [-1.73, 9.78],
    [5.975, 1.29],
  ])
    box(p, wood, x, 0.37, -6.76, w, 0.74, 0.15)
  // A separate nap corner on the quiet side of the lounge.
  writingStand(p)
  couch(p, -4.7, -10.51, 0, 2.95)
  box(p, 0x184137, -4.7, 0.027, -9.68, 3.53, 0.009, 2.23)
  for (const z of [-8.71, -8.81]) box(p, gold, -4.7, 0.034, z, 3.3, 0.007, 0.027)
  const pillow = group(p, -5.58, 0.72, -10.51)
  pillow.rotation.set(-0.37, 0.14, 0.12)
  ball(pillow, 0xffe6bc, 0, 0, 0, 0.42, 0.23, 0.33, true)
  box(p, room?.cloth ?? 0x184137, -4.13, 0.575, -10.36, 1.08, 0.078, 0.804)
  box(p, room?.cloth ?? 0x184137, -4.13, 0.407, -9.957, 1.08, 0.42, 0.05)
  for (const x of [-4.47, -3.79]) {
    box(p, gold, x, 0.62, -10.36, 0.043, 0.015, 0.805)
    box(p, gold, x, 0.407, -9.928, 0.043, 0.42, 0.01)
  }
  couch(p, 2.12, -10.51, 0, 3.55)
  couch(p, -0.26, -9.27, PI / 2, 2.6)
  couch(p, 5.49, -9.66, -PI / 2, 2.07)
  box(p, 0x592220, 2.5, 0.027, -9.43, 5.7, 0.009, 3.48)
  for (const s of sides) box(p, 0xb78b49, 2.5, 0.034, -9.43 + 1.57 * s, 5.45, 0.006, 0.028)
  box(p, wood, 2.12, 0.475, -8.87, 1.47, 0.082, 0.73)
  for (const s of sides) for (const t of sides) box(p, walnut, 2.12 + s * 0.58, 0.231, -8.87 + t * 0.24, 0.083, 0.46, 0.081)
  candle(p, 2.1, 0.526, -8.87, 0.256, lights)
  bottle(p, 2.56, 0.524, -8.84, umber)
  for (const x of [-4.6, 2.14]) {
    frame(back, x, 2.2, -11.217, 0.815, 1.047, x > 0)
    for (const s of sides) lamp(back, x + s * 1.19, -11.21)
  }
  for (let i = 0; i < 5; i++) {
    box(back, walnut, -1.84, 0.185 + i * 0.472, -10.95, 2.48, 0.079, 0.52)
    for (let j = 0; j < 20; j++) {
      const h = 0.29 + Math.sin(j * 39 + i) * 0.067
      box(
        back,
        [0x53242a, 0x223843, 0x184137, 0x93492b][j % 4],
        -2.94 + j * 0.116,
        0.222 + i * 0.472 + h / 2,
        -10.92,
        0.109,
        h,
        0.301,
      )
    }
  }
}
function frameTurn(p, x, y, z, rot) {
  const g = group(p, x, y, z)
  g.rotation.y = rot
  frame(g, 0, 0, 0, 0.75, 0.9)
}
function songbooks(club) {
  const table = group(club, 1.63, 0.526, -8.84)
  book(table, 0, 0, 0, false)
  table.scale.setScalar(1.43)
  bake(table)
  const reader = person(club, 11)
  const { body, head, arm, other, hand, eyes, mouth, legs } = reader
  body.position.set(5.49, -0.032, -9.66)
  body.rotation.y = -PI / 2
  for (const leg of legs) leg.rotation.x = -0.64
  arm.rotation.set(0.38, -0.82, 0.03)
  hand.rotation.x = -0.77
  other.rotation.x = -0.23
  const volume = group(body, 0, 1.15, 0.56)
  book(volume, 0, 0, 0, true, false)
  volume.scale.setScalar(1.12)
  volume.rotation.set(-0.54, -0.23, 0)
  bake(volume)
  return (n, reduced) => {
    const q = n?.cantus
    const borrowed = q?.misplaced && !q.consulted
    table.visible = !borrowed
    body.visible = !!borrowed && n.p.z < -3
    if (!body.visible) return
    const t = reduced ? 0 : n.t
    const nod = Math.sin(t * 2.7)
    const grumble = q.grumbleUntil > n.t ? clamp((n.t - q.grumbleUntil + 2.35) * 5) : 0
    volume.position.y = 1.15 + nod * 0.012 - 0.064 * grumble
    head.rotation.set(0.57 + nod * 0.042 - grumble * (0.78 + 0.12 * Math.sin(t * 6)), 0.15 * Math.sin(t * 1.35), -0.09)
    eyes.scale.y = t % 3.6 > 3.45 ? 0.04 : 1
    mouth.scale.y = 1 + (0.25 + 0.69 * grumble) * Math.sin(t * 13) + 0.91 * grumble
  }
}
function pantry(p) {
  const g = group(p, 0, 0, 6.97)
  g.rotation.y = PI
  // The cut side of the kitchen stays low so the bar can be seen from above.
  box(g, walnut, 0, 0.28, -4.32, 13.3, 0.56, 0.17)
  box(g, oak, 0, 0.57, -4.32, 13.32, 0.06, 0.23)
  for (const s of sides) {
    box(g, walnut, 4.174 * s, 0.44, 0.21, 4.91, 0.88, 0.17)
    box(g, oak, 4.174 * s, 0.9, 0.21, 4.91, 0.06, 0.22)
  }
  box(g, wood, -4.85, 0.54, -3.1, 3.29, 1.08, 1.26)
  box(g, oak, -4.85, 1.089, -3.1, 3.379, 0.066, 1.28)
  const sink = group(g, -3.86, 1.145, -2.82)
  box(sink, silver, 0, 0.012, 0, 1.192, 0.031, 0.798)
  box(sink, 0x526475, 0, 0.029, 0, 0.97, 0.019, 0.675)
  line(
    sink,
    silver,
    [
      [0, 0, -0.303],
      [0, 0.44, -0.303],
      [0, 0.442, 0.017],
      [0, 0.367, 0.037],
    ],
    0.035,
    12,
  )
  for (const s of sides) cyl(sink, s > 0 ? 0x4275ba : 0xa33526, s * 0.143, 0.114, -0.303, 0.063, 0.029, 0.218)
}
function packagedDrink(tap, id) {
  const vessel = group(tap)
  const lid = group(vessel)
  // Bottle, blue neck label, number zero and a crown cap.
  cyl(vessel, 0x185147, 0, 0.221, 0, 0.125, 0.127, 0.442)
  cyl(vessel, 0x1b5b4b, 0, 0.49, 0, 0.054, 0.125, 0.1)
  cyl(vessel, 0x1b5b4b, 0, 0.623, 0, 0.05, 0.054, 0.176)
  cyl(vessel, 0x0e352d, 0, 0.71, 0, 0.068, 0.065, 0.046)
  cyl(vessel, 0x63c7ff, 0, 0.589, 0, 0.057, 0.057, 0.063)
  cyl(vessel, 0x3697df, 0, 0.221, 0, 0.131, 0.131, 0.236)
  for (const s of sides) {
    box(vessel, 0xffffff, 0.036 * s, 0.221, 0.131, 0.023, 0.124, 0.011)
    box(vessel, 0xffffff, 0, 0.221 + 0.062 * s, 0.131, 0.071, 0.019, 0.011)
  }
  cyl(lid, gold, 0, 0, 0, 0.075, 0.081, 0.042)
  cyl(lid, 0x48bcf8, 0, 0.022, 0, 0.065, 0.064, 0.009)
  bake(lid)
  bake(vessel)
  const mouthX = 0, mouthY = .733, mouthZ = 0
  let last = 0,
    tilt = 0
  return (n, reduced) => {
    const pouring = n.pouring >= 0 && !n.pourFix?.high && n.tapKind === id
    const preparing = n.prep?.kind === id
    const u = preparing ? clamp((n.t - n.prep.at) / n.prep.total) : 0
    const pop = clamp((u - 0.18) / 0.82)
    lid.visible = !pouring && n.prepared !== id && pop < 0.98
    lid.position.set(mouthX + 0.35 * pop, mouthY + 1.35 * pop * (1 - pop), mouthZ + 0.1 * pop)
    lid.rotation.z = 6 * pop
    const amount = reduced ? 0.18 : 1
    const shake = amount * Math.sin(PI * u)
    if (n.t < last) tilt = 0
    const dt = clamp(n.t - last, 0, 0.22)
    last = n.t
    tilt += ((pouring ? 1 : 0) - tilt) * (1 - Math.exp(-dt * 24))
    // Rotate about the opening, bringing it to the same point as the stream.
    const a = -1.94 * tilt
    vessel.rotation.z = a
    vessel.position.set(
      mouthX + (0.32 - mouthX) * tilt - mouthX * Math.cos(a) + mouthY * Math.sin(a),
      mouthY +
        (0.523 - mouthY) * tilt -
        mouthY * Math.cos(a) -
        mouthX * Math.sin(a) +
        0.3 * shake +
        0.16 * Math.sin(PI * tilt),
      (0.238 - mouthZ) * tilt,
    )
  }
}
const firelight = new T.MeshBasicMaterial({ vertexColors: true })
function kettleModel(tap, station) {
  box(tap, 0x263936, 0, .048, 0, .68, .095, .57)
  cyl(tap, 0x543b32, 0, .105, 0, .255, .255, .045, 18)
  cyl(tap, gold, 0, .265, 0, .266, .255, .028, 20)
  ball(tap, gold, 0, .56, 0, .063, .055, .063)
  line(tap, walnut, [[-.215,.39,0],[-.215,.69,0],[0,.765,0],[.215,.69,0],[.215,.39,0]], .039, 8)
  rod(tap, gold, [.324,.409,.09], [.37,.51,.093], .065, .047)

  // Only the enamel changes colour. Each hob has its own clock and vertex colours.
  const enamel = group(tap)
  const cold = new T.Color(0x246459), hot = new T.Color(0xff2112), tint = cold.clone()
  cyl(enamel, cold, 0, .516, 0, .191, .217, .048, 18)
  ball(enamel, cold, 0, .335, 0, .275, .233, .245, true)
  rod(enamel, cold, [.155,.284,.054], [.324,.409,.09], .093, .062)
  const colors = bake(enamel).geometry.attributes.color
  let previousHeat = 0

  const fire = group(tap, 0, .115, 0)
  for (let i = 0; i < 10; i++) {
    const a = i * PI / 5
    const x = .29 * Math.cos(a), z = .28 * Math.sin(a)
    const h = i % 2 ? .52 : .32
    rod(fire, 0xff5914, [x,0,z], [x*1.25,h,z*1.25], .098, .002)
    rod(fire, 0xffdf55, [x*1.2,0,z*1.2], [x*1.28,h*.6,z*1.28], .072, .002)
  }
  bake(fire).material = firelight

  const steam = group(tap, .37, .52, .09)
  for (const i of [-1, 0, 1]) {
    const x = i * .13
    line(steam, 0xfff9e3, [[x*.3,0,0],[x-.03,.19,0],[x+.07,.4,0],[x,.63,0],[x+.075,.82-.16*Math.abs(i),0]], .035, 10)
  }
  bake(steam).material = firelight
  const mess = group(tap)
  for (const [x,z,r] of [[-.19,.18,.17],[.15,.22,.21],[.29,.135,.16]]) ball(mess, 0xb96832, x, .104, z, r, .013, r*.64)
  bake(mess)
  bake(tap)
  return (n, reduced) => {
    const pot = potFor(n, station)
    if (!pot) return
    const ready = pot.phase === 'ready'
    const heating = pot.phase === 'heating'
    const heat = ready ? 1 : heating ? clamp(1 - (pot.readyAt - n.t) / heatSeconds, 0, 1) : 0
    if (heat !== previousHeat) {
      tint.lerpColors(cold, hot, heat)
      for (let i = 0; i < colors.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b)
      colors.needsUpdate = true
      previousHeat = heat
    }
    const risk = ready ? clamp(1 - (pot.boilAt - n.t) / boilSeconds, 0, 1) : 0
    const t = reduced ? 0 : n.t
    fire.visible = heating || ready
    fire.scale.y = (.36 + .64 * heat + .55 * risk) * (1 + .11 * Math.sin(13 * t))
    steam.visible = ready || pot.phase === 'steeped'
    steam.scale.setScalar(ready ? 1 + .55 * risk + .08 * Math.sin(6 * t) : .65)
    steam.rotation.z = .08 * Math.sin(4 * t)
    mess.visible = pot.phase === 'dirty'
  }
}

function counter(g, lights) {
  // The bottle and the syrup spout have room to the left of the two beer taps.
  box(g, wood, 0.36, 0.51, -2.92, 6.62, 1.02, 1.23)
  box(g, walnut, 0.36, 0.972, -2.92, 6.73, 0.18, 1.29)
  box(g, oak, 0.36, 1.054, -2.92, 6.72, 0.037, 1.286)
  for (let i = 0; i < 9; i++) box(g, oak, (i - 3.5) * 0.72, 0.504, -2.268, 0.607, 0.72, 0.036)
  candle(g, -2.85, 1.075, -3.28, 0.37, lights)
  return [...drinks, secondPot].map((d) => {
    const tap = group(g, -d.x, 1.074, -2.847)
    const handle = group(tap, 0, 0.63, 0.184)
    let animate
    if (d.id === 'tea') {
      animate = kettleModel(tap, d)
    } else if (d.id === 'zero') {
      animate = packagedDrink(tap, d.id)
    } else {
      const syrup = d.id === 'berry'
      if (syrup) {
        cyl(tap, 0x91253f, 0, 0.21, 0, 0.133, 0.139, 0.42)
        cyl(tap, 0xc63655, 0, 0.47, 0, 0.06, 0.133, 0.1)
        cyl(tap, linen, 0, 0.21, 0, 0.14, 0.141, 0.198)
        for (const s of sides) ball(tap, 0xe0215e, s * 0.031, 0.231, 0.141, 0.041)
        ball(tap, 0xc61942, 0, 0.185, 0.141, 0.041)
        ball(tap, 0x2a844d, 0.016, 0.273, 0.141, 0.043, 0.023, 0.02)
        cyl(tap, silver, 0, 0.57, 0, 0.046, 0.067, 0.107)
        cyl(handle, d.rim, 0, 0.043, -0.184, 0.103, 0.103, 0.065)
      } else {
        cyl(tap, gold, 0, 0.05, 0, 0.139, 0.174, 0.104)
        cyl(tap, oak, 0, 0.391, 0, 0.082, 0.107, 0.622)
        for (const h of [0.111, 0.553, 0.702]) cyl(tap, gold, 0, h, 0, 0.121, 0.121, 0.06)
        ball(tap, gold, 0, 0.618, 0.04, 0.109)
        cyl(tap, d.rim, 0, 0.43, 0, 0.118, 0.116, 0.22)
        rod(handle, gold, [0, 0, 0], [0, 0.193, 0], 0.019)
        ball(handle, d.rim, 0, 0.229, 0, 0.084, 0.124, 0.084)
      }
      const pipe = syrup ? silver : gold
      rod(tap, pipe, [0, 0.627, 0], [0.32, 0.627, 0.251], 0.051)
      rod(tap, pipe, [0.32, 0.627, 0.238], [0.32, 0.523, 0.238], 0.038)
      bake(handle)
      bake(tap)
    }
    const flow = group(tap)
    cyl(flow, d.color, 0.32, 0.252, 0.238, 0.024, 0.024, 0.522)
    bake(flow)
    return { root: tap, handle, flow, id: d.id, station: d, animate }
  })
}

function banquet(g, lights, head = false) {
  const table = group(g, 0, 0.865, 0)
  const k = head ? 0 : 1
  box(table, walnut, 0, -0.059, 0, 5.37, 0.104, 1.079)
  for (let i = 0; i < 6; i++) box(table, tabletop[i % 3 === 1 ? 0 : 1], 0, -0.008, (i - 2.5) * 0.181, 5.365, 0.029, 0.18)
  for (const s of sides) {
    for (const q of sides) box(table, walnut, s * 2.52, -0.472, q * 0.427, 0.087, 0.932, 0.088)
    for (const x of head ? [0.8, 2.39] : [0.86, 2.39]) {
      candle(table, x * s, 0.016, -0.016, 0.303 + (x > 2 ? 0.08 : 0), lights)
      bottle(table, x * s - 0.198, 0.016, -0.256, umber)
      if (x > 2 || k) bottle(table, x * s + 0.09, 0.016, -0.305, 0x254228)
    }
    book(table, s * 1.01, 0.016, 0.275, s === -1)
  }
  if (!k) {
    box(table, room?.cloth ?? 0x00614b, 0, -0.003, 0, 5.391, 0.034, 1.103)
    box(table, room ? new T.Color(room.cloth).multiplyScalar(0.58) : 0x064733, 0, -0.403, 0.548, 5.398, 0.823, 0.029)
    for (const s of sides) {
      const blade = rapier(table, s * 0.723, 0.164, 0.351 + s * 0.07, (s * PI) / 2)
      blade.rotation.y = -0.115 * s
      blade.rotation.x = 0.038 * s
    }
  }

  shade(g, 0, 0.024, 0, 6.39, 1.83)
}
// Keep candle flicker on the GPU. Each room uses one transparent draw
// for all its glows, with camera-facing quads expanded in view space.
function lightMaterial() {
  return new T.ShaderMaterial({
    uniforms: { halo: { value: soft }, seconds: { value: 0 }, warmth: { value: 1 }, screenPass },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      attribute vec3 tint;
      attribute vec4 glow;
      attribute vec3 center;
      uniform float seconds;
      uniform float warmth;
      uniform bool screenPass;
      varying vec2 coord;
      varying vec4 rgba;
      void main(){
        coord=uv;
        float flicker=glow.w<0.?0.:.075*sin(seconds*7.+glow.w*2.)+.032*sin(seconds*11.+glow.w);
        // All texels have the same tint. Apply the transfer once per corner.
        vec3 light=screenPass?sqrt(tint)*1.12-.12*tint:tint;
        rgba=vec4(light,(glow.z+flicker)*warmth);
        vec4 v=modelViewMatrix*vec4(center,1.);
        v.xy+=position.xy*glow.xy;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      uniform sampler2D halo;
      varying vec2 coord;
      varying vec4 rgba;
      void main(){
        gl_FragColor=vec4(rgba.rgb,rgba.a*texture2D(halo,coord).a);
      }`,
  })
}
function batchFixtures(root, material, lights) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  const halos = [],
    planes = [],
    bulbs = []
  root.traverse((o) => {
    if (o.userData.glow) halos.push(o)
    if (o.material === contact) planes.push(o)
    if (o.material === shine) bulbs.push(o)
  })
  for (const parts of [planes, bulbs]) {
    if (!parts.length) continue
    const mesh = new T.InstancedMesh(parts[0].geometry, parts[0].material, parts.length)
    parts.forEach((part, i) => {
      mesh.setMatrixAt(i, part.matrixWorld.premultiply(inverse))
      part.removeFromParent()
    })
    root.add(mesh)
  }
  if (!halos.length) return
  const center = [],
    tint = [],
    glow = []
  for (const part of halos) {
    const data = part.userData.glow
    const point = new T.Vector3().setFromMatrixPosition(part.matrixWorld).applyMatrix4(inverse)
    center.push(...point.toArray())
    tint.push(...data.color.toArray())
    glow.push(part.scale.x, part.scale.y, data.intensity, lights.indexOf(part))
    part.removeFromParent()
  }
  const geo = new T.InstancedBufferGeometry()
  geo.index = square.index
  geo.setAttribute('position', square.attributes.position)
  geo.setAttribute('uv', square.attributes.uv)
  for (const [name, values, n] of [
    ['center', center, 3],
    ['tint', tint, 3],
    ['glow', glow, 4],
  ]) {
    geo.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(values), n))
  }
  geo.instanceCount = halos.length
  const mesh = new T.Mesh(geo, material)
  mesh.frustumCulled = false
  root.add(mesh)
}
function chairs(furniture) {
  const seat = new T.Group()
  box(seat, wood, 0, 0.88, -0.274, 0.678, 0.75, 0.08)
  box(seat, walnut, 0, 1.213, -0.274, 0.728, 0.082, 0.114)
  box(seat, room?.cloth ?? 0x481d17, 0, 0.926, -0.22, 0.58, 0.452, 0.061)
  box(seat, wood, 0, 0.515, 0, 0.666, 0.085, 0.653)
  for (const s of sides) for (const t of sides) box(seat, wood, s * 0.245, 0.29, t * 0.23, 0.064, 0.589, 0.063)
  const { geometry } = bake(seat)
  // Bake the lighting in the chair's frame and keep all 18 seats in one draw.
  const { color, normal } = geometry.attributes
  for (let i = 0; i < color.count; i++) {
    const light = 0.46 + 0.44 * normal.getY(i) + 0.08 * normal.getZ(i)
    color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light)
  }
  const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ vertexColors: true }), guests.length)
  furniture.add(mesh)
  function position(i, u = 0, block) {
    const g = guests[i]
    const dx = u ? (block.x - g.x) * u : 0
    const dz = u ? ((block.pair[0].z + block.pair[1].z) / 2 - g.z) * u : 0
    seat.position.set(g.x + dx, 0, g.z + dz)
    seat.rotation.y = g.look + u * 1.35
    seat.updateMatrix()
    mesh.setMatrixAt(i, seat.matrix)
  }
  guests.forEach((g, i) => {
    position(i)
    shade(furniture, g.x, 0.023, g.z, 1.235, 0.96)
  })
  let moved = -1
  return (n) => {
    const block = n?.block,
      id = block?.pair[0].id ?? -1
    if (moved >= 0 && moved !== id) {
      position(moved)
      mesh.instanceMatrix.needsUpdate = true
    }
    moved = id
    if (!block) return
    const u = clamp(Math.min((n.t - block.at - 0.42) / 0.58, (block.until - n.t) / 0.6))
    position(id, u * u * (3 - 2 * u), block)
    mesh.instanceMatrix.needsUpdate = true
  }
}

function householdFixtures(scene) {
  const fixtures = group(scene)
  const fixture = (station, facing) => {
    const part = group(fixtures, station.x, 0, station.z)
    part.rotation.y = facing
    return part
  }
  const window = fixture(stations.window, PI / 2)
  box(window, walnut, 0, 1.64, -.04, 1.6, 1.36, .12)
  box(window, 0x294e55, 0, 1.64, .04, 1.41, 1.19, .035)
  for (const [x,y] of [[-.36,1.95],[.27,1.77],[.03,2.1]]) ball(window, linen,x,y,.07,.02,.02,.008)
  box(window, oak, 0, .93, .12, 1.78, .08, .28)
  const casement = group(window, -.72, 1.64, .08)
  for (const y of [-.6,0,.6]) box(casement, linen, .72,y,0,1.45,.05,.06)
  for (const x of [0,.72,1.44]) box(casement, linen,x,0,0,.052,1.25,.06)
  box(casement, gold, 1.32,-.02,.04,.04,.2,.05)
  bake(casement)
  bake(window)
  const mirror = fixture(stations.mirror, -PI / 2)
  box(mirror, walnut, 0,1.5,0,.95,1.76,.11)
  box(mirror, gold, 0,1.5,.065,.87,1.66,.08)
  box(mirror, 0x9cb4bb,0,1.5,.12,.76,1.54,.025)
  for (const x of [-.22,.04]) rod(mirror,0xc0d4ca,[x,1.56,.14],[x+.26,1.87,.14],.01)
  bake(mirror)
  const cabinet = fixture(stations.cupboard, PI)
  box(cabinet, walnut, 0, 0.69, -0.47, 2.56, 1.35, 1.54)
  for (const side of sides) {
    box(cabinet, oak, side * 0.62, 0.69, 0.305, 1.18, 1.15, 0.048)
    box(cabinet, wood, side * 0.62, 0.69, 0.337, 1.01, 0.93, 0.018)
    ball(cabinet, gold, side * 0.13, 0.75, 0.38, 0.042)
  }
  box(cabinet, gold, 0, 1.38, -0.47, 2.59, 0.045, 1.57)
  box(cabinet, oak, 0, 1.405, -0.47, 2.55, 0.03, 1.52)
  // Closed doors and a raised rail frame the two emergency mugs.
  for (const side of sides) box(cabinet, walnut, side * 1.2, 1.52, -0.47, 0.08, 0.22, 1.5)
  box(cabinet, walnut, 0, 1.52, -1.19, 2.4, 0.22, 0.08)
  const cloth = group(cabinet, -0.83, 1.423, -0.54)
  box(cloth, linen, 0, 0.02, 0, 0.43, 0.04, 1.13)
  for (const z of [-0.38, 0.38]) box(cloth, room?.cloth ?? 0x185745, 0, 0.043, z, 0.43, 0.007, 0.043)
  bake(cabinet)
  const reserve = group(cabinet, 0, 1.42, -0.09)
  for (const side of sides) {
    const x = side * 0.23
    cyl(reserve, 0xc1dbce, x, 0.17, 0, 0.16, 0.14, 0.34, 12)
    cyl(reserve, gold, x, 0.34, 0, 0.165, 0.165, 0.026, 12)
    cyl(reserve, 0x426064, x, 0.354, 0, 0.136, 0.136, 0.01, 12)
    line(reserve, gold, [[x * 1.5, 0.26, 0], [x * 2.15, 0.26, 0], [x * 2.15, 0.09, 0], [x * 1.5, 0.09, 0]], 0.026, 7)
  }
  bake(reserve)
  return (n) => {
    fixtures.visible = !!n
    if (!n) return
    casement.rotation.y = n.windowOpen ? -1.02 : 0
    reserve.visible = !n.reserveUsed
  }
}

export function hall(scene) {
  const lights = []
  const floor = group(scene)
  for (let i = 0; i < 48; i++) {
    for (let j = 0; j < 6; j++) {
      // Keep the staggered seams, with a straight edge at both cutaway walls.
      const start = -12.63 + 4.32 * j + (i % 2) * 1.1
      const near = Math.max(-11.38, start)
      const far = Math.min(11.38, start + 4.32)
      const board = put(floor, new T.Mesh(square), i * 0.28 - 6.58, 0.0215, (near + far) / 2)
      board.userData.tint = new T.Color(boards[(i * 7 + j) % 4])
      board.rotation.x = -PI / 2
      board.scale.set(0.28, far - near, 1)
    }
  }
  // Board ends meet a neighbour's long edge mid-span, and rasterisation leaves
  // pinholes along those seams. Show dark wood through them, not the background.
  const underlay = put(floor, new T.Mesh(square), 0, 0.016, 0)
  underlay.userData.tint = new T.Color(seams)
  underlay.rotation.x = -PI / 2
  underlay.scale.set(13.44, 22.76, 1)
  const ceiling = group(scene)
  box(ceiling, 0x816956, 0, 3.58, 0, 13.35, 0.143, 23)
  box(ceiling, walnut, 7, 3.5, stations.garden.z, 1.05, 0.1, 2.61)
  const sidesOfRoom = []
  const hall = group(scene),
    north = group(scene)
  roomWall(north, -1.72, -6.7, 9.82, 0)
  roomWall(north, 5.98, -6.7, 1.31, 0)
  for (const s of sides) {
    box(hall, wood, 4.19 * s, 0.43, 6.7, 4.96, 0.86, 0.14)
    const side = group(scene)
    side.userData.side = s
    sidesOfRoom.push(side)
    if (s === 1) {
      const start = stations.garden.z - 1.31, end = stations.garden.z + 1.31
      roomWall(side, 6.6, (start - 6.765) / 2, start + 6.765, -PI / 2)
      roomWall(side, 6.6, (end + 6.765) / 2, 6.765 - end, -PI / 2)
      gardenFoyer(side, floor)
    } else roomWall(side, -6.6, 0, 13.53, PI / 2)
    for (const z of [-5.64, s === 1 ? -0.94 : -1.58, 2, s === 1 ? 6.18 : 5.49]) lamp(side, 6.462 * s, z, (-s * PI) / 2)
    for (const z of s === 1 ? [0.05] : [0.05, 3.773]) frameTurn(side, 6.45 * s, 2.052, z, (-s * PI) / 2)
    roomWall(side, 6.6 * s, -9, 4.7, (-s * PI) / 2, clubGreen)
    roomWall(side, 6.6 * s, 9.02, 4.7, (-s * PI) / 2, 0x868579)
    if (s < 0) {
      for (const z of [-8, -10]) frameTurn(side, -6.452, 2.1, z, PI / 2)
      const arms = group(side, -6.29, 0, -3.35)
      arms.rotation.y = PI / 2
      for (const end of sides) rapier(arms, end * 0.625, 1.541, 0, end * 0.88, 1.72)
    }
    bake(side)
    for (const z of [-2.56, 2.37, 5.17]) chandelier(ceiling, s * 2.65, z)
  }
  bake(floor)
  portal(north, 4.269, -6.7, 2.235, clubSign)
  for (const s of sides) box(hall, gold, s * 1.72, 0.52, 6.7, 0.15, 1.04, 0.26)
  const crest = group(north, 0, 0, -2.33)
  frame(crest, 0, 2.28, -4.198, 1.13, 1.33, true)
  for (const s of sides) for (let i = 0; i < 4; i++) flag(crest, s * (0.743 + 0.466 * i), 3.037 - 0.114 * i, s)
  for (const x of [-5.33, -3.49]) frame(crest, x, 2.11, -4.164, 0.764, 0.914)
  lamp(crest, -2.86, -4.183)
  const music = group(hall, 2.18, 0, -1.98)
  music.rotation.y = -PI / 2
  piano(music, lights)
  const apparatus = plateCamera(scene, hall)
  for (const s of sides) frame(music, s * 0.45 - 1.26, 2.16, -4.25, 0.567, 0.705)
  const clockwork = clock(music)
  bake(music)
  const sideboard = group(hall)
  box(sideboard, walnut, -6.241, 0.55, 0.7, 0.52, 1.09, 4.62)
  for (let i = 0; i < 15; i++) bottle(sideboard, -6.16, 1.1, -1.16 + i * 0.272, i % 2 ? brown : 0x193429)
  bake(sideboard)
  const furniture = group(scene)
  const highTable = group(furniture, 0, 0, -4.88)
  banquet(highTable, lights, true)
  bake(highTable)
  for (const x of rows) {
    const row = group(furniture, x, 0, 0.7)
    row.rotation.y = PI / 2
    banquet(row, lights)
    bake(row)
  }
  const seats = chairs(furniture)
  bake(hall)
  bake(north)
  bake(ceiling)
  const club = group(scene),
    kitchen = group(scene)
  const back = group(scene)
  lounge(club, lights, back)
  bake(back)
  bake(club)
  pantry(kitchen)
  const bar = group(scene, 0, 0, 6.97)
  bar.rotation.y = PI
  const taps = counter(bar, lights)
  bake(bar)
  bake(kitchen)
  // Wall ornaments share their wall's visibility as the camera orbits.
  const halos = lightMaterial()
  const chunks = []
  const joints = new Set([clockwork.minute, clockwork.hour, ...taps.flatMap((t) => [t.handle, t.flow])])
  for (const tap of taps) if (tap.animate) tap.root.traverse((o) => joints.add(o))
  for (const part of [hall, club, kitchen, bar, furniture, north, back, ceiling, floor, ...sidesOfRoom]) {
    batchFixtures(part, halos, lights)
    part.updateWorldMatrix(true, true)
    part.traverse((o) => {
      if (joints.has(o)) return
      o.matrixAutoUpdate = false
      if (!o.isMesh || o.isInstancedMesh || !o.frustumCulled || o.geometry.attributes.position.count < 600) return
      // The room's walls are long enough that bounding spheres touch almost
      // every view. Cache tight world boxes for the fixed architectural runs.
      o.geometry.computeBoundingBox()
      chunks.push([o, o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)])
      o.frustumCulled = false
    })
  }
  // The cutaway architecture needs its missing walls and ceiling when
  // viewed from inside the room. Keep those surfaces out of gameplay.
  const enclosure = group(scene)
  roomWall(enclosure, 0, 11.33, 13.3, PI, 0x868579)
  for (const s of sides) roomWall(enclosure, s * 4.19, 6.7, 4.96, PI)
  portal(enclosure, 0, 6.7, 3.42, kitchenSign)
  bake(enclosure)
  function cutaway(p, camera, frustum, finder = false) {
    enclosure.visible = finder
    apparatus.visible = !finder && !!p
    for (const [mesh, bounds] of chunks) mesh.visible = frustum.intersectsBox(bounds)
    for (const wall of sidesOfRoom) wall.visible = camera.position.x * wall.userData.side < 6.45
    bar.visible = kitchen.visible = finder || (!!p && p.z > 1.65)
    club.visible = finder || (!!p && p.z < 0)
    back.visible = club.visible && camera.position.z > -11.15
    furniture.visible = hall.visible = finder || !p || p.z < 10.8
    ceiling.visible = finder || !p
    north.visible = finder || !p || (p.z > -5.7 && camera.position.z > -6.55)
  }
  const fixtures = householdFixtures(scene)
  const books = songbooks(club)
  function props(n, reduced) {
    fixtures(n)
    seats(n)
    books(n, reduced)
    if (!n || !kitchen.visible) return
    for (const tap of taps) tap.animate?.(n, reduced)
  }
  return { halos, taps, clockwork, cutaway, props }
}
