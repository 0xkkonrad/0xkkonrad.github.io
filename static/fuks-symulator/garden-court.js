import * as T from './vendor/three.module.min.js'
import { PI, sides, group, put, box, cyl, rod, panel, ball, bake, gold } from './models.js'
import { basins, bell, bust, concertBeat, concertSeconds, fountain, ground } from './garden.mjs'
import { clamp, angle } from './map.mjs'
import { shade } from './hall.js'
import { scenery } from './scenery.js'

const bronze = 0x254942, sandstone = 0xe9c597, dark = 0x957367, amber = 0xffc164
const turn = PI * 2
const slope = Math.atan(-ground(1))
const lit = new T.MeshBasicMaterial({ vertexColors: true })
const circle = (a, r, h) => [Math.sin(a) * r, h, Math.cos(a) * r]

function promenade(scene, matte, winter) {
  const bed = group(scene)
  const glow = group(scene)
  // Use one gravel colour where the strips meet on the incline.
  function path(points, radius = 1.41) {
    const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
    const count = Math.ceil(curve.getLength() * 1.15)
    let previous
    for (let i = 0; i <= count; i++) {
      const p = curve.getPointAt(i / count)
      const d = curve.getTangentAt(i / count)
      const line = [-radius, radius].map((r) => {
        const z = p.z + d.x * r
        return [p.x - d.z * r, ground(z) + 0.01, z]
      })
      if (previous) panel(bed, winter ? 0xb5c9e2 : 0xc3ac8b, previous[0], line[0], line[1], previous[1])
      for (let j = 0; j < 3; j++) {
        const r = Math.sin(i * 426 + j * 7) * radius * 0.95
        const z = p.z + d.x * r
        const stone = winter ? 0xf2f9ff : j % 2 ? 0xb49b77 : 0xd7bf9c
        ball(bed, stone, p.x - d.z * r, ground(z) + 0.014, z, 0.038, 0.014, 0.031)
      }
      previous = line
    }
  }
  for (const k of sides) {
    const route = (pts, width) => path(pts.map(([x, z]) => [x * k, z]), width)
    route([[0, 3.28], [5.4, 3.22], [8.98, 1.83], [9.56, -4.4], [8.9, -9.72], [3.7, -11.6], [0, -11.8]])
    route([[4.16, 8.5], [8.5, 6.46], [12.26, 4], [12.6, -2.72], [9.56, -5.9]], 0.91)
    route([[0, -11.8], [3.43, -13.27], [4.93, -17.5], [3.47, -21.54], [0, -23.2]])
    route([[4.87, -17.5], [8.66, -17.5], [10.18, -20.5], [5.61, -24.86], [0, -25.4]], 1.07)
    route([[8.8, -9.1], [10.3, -11.77], [8.66, -17.5]], 1)
  }

  function lamp(x, z, h) {
    const post = group(bed, x, ground(z), z)
    cyl(post, bronze, 0, h / 2, 0, 0.043, 0.078, h)
    for (const y of [0.08, h - 0.15, h + 0.38]) cyl(post, bronze, 0, y, 0, 0.16, 0.22, 0.15, 8)
    cyl(post, bronze, 0, h + 0.52, 0, 0.04, 0.24, 0.15, 8)
    ball(post, gold, 0, h + 0.64, 0, 0.047)
    if (winter) {
      ball(post, 0xe9f3ff, 0, h + 0.56, 0, 0.26, 0.134, 0.26)
      for (let i = 0; i < 7; i++)
        ball(post, i === 3 ? 0xc52330 : 0x126340, ...circle(i * turn / 7, 0.11, h - 0.35), 0.105)
    }
    cyl(glow, 0xffdc92, x, ground(z) + h + 0.13, z, 0.17, 0.12, 0.43, 8)
    for (const s of sides) for (const t of sides)
      rod(post, bronze, [s * 0.085, h - 0.09, t * 0.085], [s * 0.117, h + 0.36, t * 0.117], 0.018)
  }
  for (const k of sides) {
    // Tall tapered hornbeams, swept hedges and borders of old pink roses.
    for (const [x, z] of [[11.7, 1.35], [7.54, -3.4], [7.84, -8.45], [5.02, -14.1], [3.13, -22.74], [14.78, -18.48]])
      lamp(k * x, z, z < -10 ? 1.77 : 1.38)
    for (let i = 0; i < 10; i++) {
      const z = -27.3 + i * 4.7
      const x = k * (15.63 + 0.47 * Math.cos(i * 7))
      const h = 2.67 + 1.17 * Math.cos(i * 19.8)
      cyl(bed, 0x4c3a2f, x, ground(z) + 0.47, z, 0.11, 0.13, 1.09)
      ball(bed, 0x21493d, x, ground(z) + h * 0.58, z, 0.85, h * 0.52, 0.86)
      ball(bed, 0x386049, x, ground(z) + h * 0.88, z, 0.63, h * 0.51, 0.67)
      if (winter) ball(bed, 0xe2edff, x, ground(z) + h * 1.16, z, 0.67, h * 0.33, 0.68)
    }
    const row = (x, z, i) => {
      const h = ground(z)
      ball(bed, i % 2 ? 0x2d5941 : 0x346245, x, h + 0.23, z, 0.6, 0.58, 0.59)
      if (winter) {
        ball(bed, 0xf5f8ff, x, h + 0.64, z, 0.592, 0.36, 0.59)
        if (i % 3 === 1) ball(bed, 0xea223d, x, h + 0.49, z + 0.54, 0.081)
        return
      }
      for (let j = 0; j < 6; j++) {
        const a = i * 6.43 + j * 2.39
        const u = x + Math.sin(a) * 0.33, v = z + Math.cos(a) * 0.33
        ball(bed, [0xf8a29e, 0xf57874, 0xffdba8, 0xd95167][(j + i) % 4], u, h + 0.69 + Math.cos(a) * 0.1, v, 0.117)
      }
    }
    for (let i = 0; i < 17; i++) {
      const a = (i / 16) * PI
      if (i > 6 && i < 13) row(k * (8.4 + 5.34 * Math.sin(a)), -17.5 + 6.37 * Math.cos(a), i)
      row(k * (13.8 + Math.sin(a * 2) * 0.63), -8.2 + i * 1.3, i)
    }
    for (let i = 0; i < 8; i++) {
      row(k * (2.12 + i * 0.62), -9.16, i)
      row(k * (1.43 + i * 0.86), -28.35, i)
    }
    for (let i = 0; i < 8; i++) {
      row(k * (4.38 + i * 0.39), -13.27 - i * 0.28, i)
      const x = k * (6.2 + 1.28 * Math.sin(i * 0.39))
      const z = -22.05 + i * 0.427
      const y = ground(z)
      ball(bed, 0x2b5740, x, y + 0.14, z, 0.62, 0.33, 0.58)
      if (winter) {
        ball(bed, 0xe6f1ff, x, y + 0.38, z, 0.63, 0.24, 0.61)
        continue
      }
      for (let j = 0; j < 5; j++) {
        const a = i + j * 2.4
        ball(bed, j % 3 ? 0xb69ce6 : 0xe7d2fa, x + Math.sin(a) * 0.3, y + 0.41, z + Math.cos(a) * 0.31, 0.089, 0.25, 0.092)
      }
    }
    for (let i = 0; i < 23; i++) {
      const a = i / 22 * PI
      const x = k * 3.09 * Math.sin(a), z = -17.5 + Math.cos(a) * 3.11
      box(bed, 0xb59975, x, ground(z) + 0.04, z, 0.405, 0.086, 0.44).rotation.y = k * a
    }
  }
  scenery(bed, matte)
  scenery(glow, lit)
}

// Two mirrored lily bowls and a larger, two-tier fountain. Each line of
// water is a ballistic arc with droplets falling at different phases.
function waterworks(scene, matte, winter) {
  const bases = group(scene)
  const arcs = group(scene)
  const jets = []
  for (const b of basins) {
    const scale = b === fountain ? 1 : 0.61
    const base = group(bases, b.x, ground(b.z), b.z)
    const water = group(arcs, b.x, ground(b.z), b.z)
    water.scale.setScalar(scale)
    base.scale.setScalar(scale)
    shade(scene, b.x, ground(b.z) + 0.018, b.z, 7.6 * scale, 7.6 * scale).rotation.x += slope
    cyl(base, dark, 0, 0, 0, 2.22, 2.24, 0.39, 32)
    const bowl = (y, r) => {
      cyl(base, dark, 0, y - 0.29, 0, r - 0.09, r * 0.88, 0.52, 32)
      cyl(base, sandstone, 0, y - 0.054, 0, r, r - 0.09, 0.14, 32)
      cyl(base, 0x42a9b5, 0, y + 0.023, 0, r - 0.18, r - 0.18, 0.04, 32)
      for (let j = 0; j < 19; j++) {
        const a = j * 2.4
        const glint = ball(base, j % 2 ? 0x72d9ca : 0x68bbd6, ...circle(a, (r - 0.36) * (0.74 + Math.cos(a * 2) * 0.18), y + 0.044), 0.166, 0.013, 0.041)
        glint.rotation.y = a
      }
      for (let i = 0; i < 20; i++) {
        const a = (turn * i) / 20
        const rim = box(base, i % 2 ? 0xe7be96 : 0xdab792, ...circle(a, r - 0.066, y + 0.061), r * 0.305, 0.106, 0.17)
        rim.rotation.y = a
        if (winter) box(base, 0xe1f2ff, ...circle(a, r - 0.066, y + 0.143), r * 0.31, 0.08, 0.21).rotation.y = a
      }
    }
    bowl(0.52, 2.33)
    cyl(base, 0xb1a78f, 0, 1, 0, 0.24, 0.57, 1.02, 16)
    bowl(1.69, 0.97)
    cyl(base, bronze, 0, 1.88, 0, 0.15, 0.32, 0.38)
    ball(base, gold, 0, 2.15, 0, 0.2)
    for (let i = 0; i < 12; i++) {
      const angle = turn * i / 12
      const upper = i % 2
      const point = (t) => circle(angle, upper ? t * 0.68 : 0.9 + t * 0.87,
        (upper ? 2.27 - 0.53 * t : 1.74 - 1.16 * t) + 4 * (upper ? 0.78 : 0.44) * t * (1 - t))
      for (let j = 0; j < 9; j++)
        rod(water, upper ? 0xa2e4ff : 0x71d2e8, point(j / 9), point((j + 1) / 9), 0.021, 0.027, 5)
      const [x, y, z] = point(1)
      ball(water, 0xbcecff, x, y, z, 0.137, 0.039, 0.117)
      jets.push({ point, b, scale })
    }
  }
  scenery(bases, matte)
  const stream = scenery(arcs, lit.clone())
  const spray = new T.InstancedMesh(new T.OctahedronGeometry(0.043), new T.MeshBasicMaterial({ color: 0xf5ffff }), jets.length * 3)
  spray.frustumCulled = false
  scene.add(spray)
  const pose = new T.Matrix4()
  const coin = group(scene)
  cyl(coin, gold, 0, 0, 0, 0.155, 0.155, 0.04, 18)
  cyl(coin, 0xffe399, 0, 0, 0, 0.127, 0.127, 0.05, 18)
  bake(coin).material = lit
  const fish = group(scene)
  ball(fish, 0xffae33, 0, 0, 0, 0.25, 0.38, 0.63, true)
  ball(fish, 0xffd770, 0, -0.15, 0, 0.201, 0.265, 0.49)
  for (const k of sides) {
    ball(fish, 0xf67425, 0, k * 0.16, -0.63, 0.054, 0.17, 0.31).rotation.x = k * 0.57
    ball(fish, 0xff7c1b, k * 0.26, -0.12, -0.05, 0.18, 0.047, 0.24).rotation.z = k * 0.56
    ball(fish, 0xfff6da, k * 0.197, 0.091, 0.33, 0.085)
    ball(fish, 0x2e2527, k * 0.24, 0.098, 0.38, 0.054)
  }
  ball(fish, 0xff7953, 0, -0.03, 0.62, 0.075, 0.069, 0.064)
  bake(fish).material = matte
  return (time, walk) => {
    const age = walk.coin ? walk.t - walk.coin.at : Infinity
    coin.visible = age < 0.76
    if (coin.visible) {
      const t = age / 0.76
      const x = walk.coin.x, z = walk.coin.z
      const reach = 1 - 1.54 / Math.hypot(x, z - fountain.z)
      coin.position.set(x * (1 - t * reach), ground(z) + 1.28 + t * (ground(fountain.z) - ground(z) - 0.54) + t * (1 - t) * 6,
        z + (fountain.z - z) * t * reach)
      coin.rotation.x = age * 22
    }
    const lucky = age >= 0.76 && age < 7.1
    stream.material.color.setRGB(lucky ? 4 : 1, 1, lucky ? 0.2 : 1)
    fish.visible = lucky
    if (lucky) {
      const t = ((age - 0.76) / 2.12) % 1
      const a = Math.atan2(walk.coin.x, walk.coin.z - fountain.z)
      const u = -1.42 + t * 2.84
      fish.position.set(u * Math.cos(a) + 1.26 * Math.sin(a), ground(fountain.z) + 0.44 + 10 * t * (1 - t),
        fountain.z + 1.26 * Math.cos(a) - u * Math.sin(a))
      // Every second coin is refused. Turn to the thrower at the apex.
      const refund = walk.coin.toss % 2 === 0 && age < 2.88
      const turn = refund ? clamp(1 - Math.abs(age - 1.82) * 3) : 0
      fish.rotation.set(-Math.atan2(10 * (1 - 2 * t), 2.84), a + PI / 2 * (1 - turn), 0, 'YXZ')
      if (refund && age > 1.82 && age < 2.62) {
        const f = (age - 1.82) / 0.8
        coin.visible = true
        coin.position.set(1.95 * Math.sin(a), ground(fountain.z) + 2.92, fountain.z + 1.95 * Math.cos(a))
        coin.position.lerp(new T.Vector3(walk.coin.x, ground(walk.coin.z) + 1.3, walk.coin.z), f)
        coin.position.y += f * (1 - f) * 3.6
        coin.rotation.x = age * 29
      }
    }
    spray.visible = stream.visible
    if (!spray.visible) return
    for (let i = 0; i < jets.length; i++) {
      const { b, point, scale } = jets[i]
      for (let j = 0; j < 3; j++) {
        const t = (time * 1.28 + i * 0.169 + j / 3) % 1
        const [x, y, z] = point(t)
        spray.setMatrixAt(i * 3 + j, pose.makeTranslation(b.x + x * scale, ground(b.z) + y * scale, b.z + z * scale))
      }
    }
    spray.instanceMatrix.needsUpdate = true
  }
}

function pavilion(scene, matte, winter) {
  const frame = group(scene, bell.x, ground(bell.z), bell.z)
  const roof = group(frame)
  const sections = []
  const radius = 3.1
  const facet = turn / 8
  const stage = group(frame)
  stage.rotation.x = slope
  cyl(stage, dark, 0, 0, 0, 3.34, 3.4, 0.118, 12)
  cyl(stage, 0xb37951, 0, 0.056, 0, 3.18, 3.2, 0.027, 12)
  for (let i = 0; i < 16; i++) {
    const a = i * turn / 16
    panel(stage, i % 2 ? 0xcc9960 : 0x905330, [0, 0.073, 0], circle(a, i % 2 ? 1.11 : 2.54, 0.073),
      circle(a + turn / 16, i % 2 ? 2.54 : 1.11, 0.073))
  }
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * facet
    const section = group(frame)
    const post = group(section, ...circle(a, radius, 0))
    const lights = group(section)
    cyl(post, bronze, 0, 1.47, 0, 0.091, 0.106, 3.32)
    for (const h of [0.12, 0.72, 2.81, 3.14]) cyl(post, gold, 0, h, 0, 0.14, 0.14, 0.096)
    rod(roof, bronze, circle(a, radius, 3.05), circle(a + facet, radius, 3.05), 0.107)
    const rim = circle(a, 3.55, 3.11), end = circle(a + facet, 3.55, 3.11)
    const rib = circle(a, 1.7, 3.74), next = circle(a + facet, 1.7, 3.74)
    panel(roof, winter ? 0xebf5ff : i % 2 ? 0x26605a : 0x204e50, rim, end, next, rib)
    panel(roof, winter ? 0xbecde9 : 0x31645b, rib, next, [0, 5.41, 0])
    rod(roof, gold, rim, end, 0.035)
    rod(roof, gold, rim, rib, 0.036)
    rod(roof, gold, rib, [0, 5.41, 0], 0.036)
    for (let j = 0; j < 5; j++) {
      const h = 2.99 - Math.sin(j * PI / 5) * 0.289
      rod(section, bronze, circle(a + facet * j / 5, radius, h),
        circle(a + facet * (j + 1) / 5, radius, 2.99 - Math.sin((j + 1) * PI / 5) * 0.289), 0.028)
      ball(lights, amber, ...circle(a + facet * j / 5, radius, h), 0.091)
    }
    bake(lights).material = lit
    bake(section).material = matte
    sections.push([section, a])
  }
  ball(roof, gold, 0, 5.42, 0, 0.17)
  rod(roof, gold, [0, 5.5, 0], [0, 6.01, 0], 0.035)
  bake(roof).material = matte
  cyl(frame, bronze, 0, 0.58, 0, 0.21, 0.39, 1.19)
  for (const s of sides) cyl(frame, bronze, s * 0.54, 1.55, 0, 0.045, 0.045, 1.21)
  box(frame, bronze, 0, 2.17, 0, 1.23, 0.083, 0.12)
  bake(frame).material = matte
  const chime = group(frame, 0, 2.14, 0)
  cyl(chime, gold, 0, -0.31, 0, 0.16, 0.32, 0.48)
  cyl(chime, 0xf8c370, 0, -0.55, 0, 0.33, 0.415, 0.126)
  ball(chime, 0x713724, 0, -0.67, 0, 0.078)
  bake(chime).material = matte
  const points = new Float32Array(3 * 142)
  const flies = new T.BufferGeometry()
  flies.setAttribute('position', new T.BufferAttribute(points, 3))
  const swarm = put(scene, new T.Points(flies, new T.PointsMaterial({ size: 0.083, color: 0xfff69e })), bell.x, ground(bell.z), bell.z)
  swarm.frustumCulled = false
  return (time, walk, lens) => {
    const age = walk.t - walk.concertAt
    const dist = Math.hypot(walk.p.x - bell.x, walk.p.z - bell.z)
    roof.visible = lens || dist > 5.35
    for (const [section, a] of sections)
      section.visible = lens || dist > 4.65 || Math.cos(a + facet / 2 - walk.p.orbit) < 0
    const tick = age / concertBeat
    chime.rotation.z = age < concertSeconds ? Math.cos(tick * Math.PI / 2) * (0.46 + .32 * Math.exp(-age * 3)) * clamp((40 - tick) / 5) : 0
    const awake = clamp(1 - Math.abs(age - 4.4) / 4.4)
    swarm.visible = awake > 0
    if (!swarm.visible) return
    const rise = clamp(awake * 3)
    for (let j = 0; j < points.length; j += 3) {
      const a = j * 1.147 + time
      const r = (2.55 + Math.cos(j) * 0.62) * rise
      points[j] = Math.sin(a) * r
      points[j + 1] = 0.38 + rise * (1.66 + Math.cos(j * 3 + time * 2) * 1.23)
      points[j + 2] = Math.cos(a) * r
    }
    flies.attributes.position.needsUpdate = true
  }
}

// A stern stone filister follows the fuks, freezing whenever he looks back.
function monument(scene, matte) {
  const base = group(scene, bust.x, ground(bust.z), bust.z)
  const stone = 0xe7d2ab, patina = 0x908679
  box(base, dark, 0, 0.1, 0, 1.22, 0.33, 1.22)
  box(base, sandstone, 0, 0.79, 0, 0.84, 1.12, 0.84)
  box(base, bronze, 0, 0.86, 0.43, 0.6, 0.32, 0.04)
  for (const s of sides) for (const k of sides)
    ball(base, gold, s * 0.25, 0.86 + k * 0.11, 0.46, 0.025)
  box(base, stone, 0, 1.36, 0, 1.1, 0.15, 1.1)
  cyl(base, stone, 0, 1.65, 0, 0.65, 0.4, 0.47).scale.z = 0.64
  ball(base, stone, 0, 1.88, 0, 0.67, 0.26, 0.39)
  bake(base).material = matte
  const head = group(base, 0, 2.29, 0)
  ball(head, stone, 0, 0, 0, 0.41, 0.51, 0.42, true)
  cyl(head, patina, 0, 0.43, 0, 0.47, 0.38, 0.19).rotation.z = 0.13
  ball(head, patina, 0, 0.32, 0.31, 0.36, 0.04, 0.26)
  ball(head, stone, 0, 0, 0.42, 0.09, 0.15, 0.103)
  for (const k of sides) {
    ball(head, bronze, k * 0.17, 0.07, 0.373, 0.046)
    ball(head, patina, k * 0.17, 0.16, 0.37, 0.146, 0.032, 0.066).rotation.z = k * 0.22
    ball(head, patina, k * 0.14, -0.13, 0.39, 0.185, 0.077, 0.091).rotation.z = k * 0.24
  }
  bake(head).material = matte
  let previous = 0
  return ({ p, t }, lens) => {
    const dt = clamp(t - previous, 0, 0.1)
    previous = t
    const x = p.x - bust.x, z = p.z - bust.z
    if (lens || Math.hypot(x, z) > 8 || x * Math.sin(p.yaw) - z * Math.cos(p.yaw) < 0) return
    head.rotation.y += angle(Math.atan2(x, z) - head.rotation.y) * dt * 6
  }
}

export function court(scene, matte, winter) {
  const watch = monument(scene, matte)
  promenade(scene, matte, winter)
  const spray = waterworks(scene, matte, winter)
  const chimes = pavilion(scene, matte, winter)
  return (time, walk, lens) => {
    watch(walk, lens)
    spray(time, walk)
    chimes(time, walk, lens)
  }
}
