import { edition } from './edition.js'
import { houseShield } from './shield.js'
import * as T from './vendor/three.module.min.js'
import { PI, sides, group, put, box, cyl, gold, welecja, rod, panel, ball, bake, bottleOpener, screenPass } from './models.js'
import { plateCamera, shade } from './hall.js'
import { house, fence } from './dom-welecki.js'
import { scenery, sceneryView } from './scenery.js'
import { bell, bench, concertBeat, concertSeconds, goldenOpener, tripod, trees, ground, footHeight, path, cameraDistance } from './garden.mjs'
import { court } from './garden-court.js'
import { christmas } from './winter.js'
import { motion, smooth } from './motion.mjs'
import { foxModel } from './fox.js'
import { fuks } from './fuks.js'
import { clamp } from './map.mjs'

const matte = new T.MeshLambertMaterial({ vertexColors: true })
const slope = Math.atan(-ground(1))
function planting(scene, winter) {
  const bed = group(scene)
  const canopies = []
  const background = group(scene)
  const rear = group(scene)
  let seed = 809
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  box(bed, winter ? 0xf6faff : 0x527342, 0, ground(-6) - 0.22, -6, 80, 0.42, 88).rotation.x = slope
  const gravel = winter ? 0xb5c9e2 : 0xc3ac8b
  for (const k of sides) {
    const point = (z, side) => [k * path(z) + side * (1.29 + path(z) * 0.062), ground(z), z]
    for (let z = 2; z < 17; z += 0.5) {
      panel(bed, gravel, point(z, -1), point(z + 0.5, -1), point(z + 0.5, 1), point(z, 1))
      for (let i = 0; i < 10; i++) {
        const d = z + rand() * 0.5,
          x = path(d) + (rand() - 0.5) * 3.2
        const stone = winter ? 0xf2f9ff : i % 3 ? 0xb0997f : 0xe9d2b3
        ball(bed, stone, k * x, ground(d), d, 0.016 + rand() * 0.043, 0.023, 0.044)
      }
    }
    for (let i = -13; i < 8; i++) {
      const z = i * 2.4 + 0.7
      for (let j = 0; j < 3; j++) {
        const d = 2.75 + rand() * 2.8
        ball(background, [0x193f37, 0x32564a, 0x2d4d40][j], k * (19.5 + rand() * 3), ground(z) + d * 0.45, z, 2.35, d, 2.31)
      }
    }
  }
  for (let i = 0; i < 18; i++) ball(rear, 0x27483f, i * 2 - 17, 0.3, 21 + rand() * 3, 2.3, 1.8 + rand() * 3, 2.8)
  for (let i = 0; i < 21; i++)
    ball(background, i % 2 ? 0x315846 : 0x27483f, i * 2 - 20, 3.34 + rand() * 1.2, -34 + rand(), 2.45, 2.6 + rand() * 2.4, 2.85, true)

  function bush(x, z, scale, lilac) {
    const g = group(bed, x, ground(z), z)
    g.scale.setScalar(scale)
    for (let i = 0; i < 7; i++) {
      const a = (i * PI * 2) / 7
      const u = Math.cos(a) * 0.48,
        v = Math.sin(a) * 0.48
      const h = 0.38 + rand() * 0.21
      ball(g, [0x25543b, 0x437047, 0x547b49][i % 3], u, h * 0.57, v, 0.54, h, 0.57)
      if (winter) {
        ball(g, 0xf3f8ff, u, h * 1.21, v, 0.53, h * 0.62, 0.56)
        if (i % 3 === 1) ball(g, 0xce2136, u * 1.8, h * 1.34, v * 1.8, 0.081)
        continue
      }
      if (i % 2 !== 0) continue
      const tone = lilac ? 0xc698d2 : 0xfff4dd
      ball(g, tone, u, h * 1.5, v, 0.23, lilac ? 0.46 : 0.22, 0.23)
      for (let j = 0; j < 5; j++)
        ball(
          g,
          j % 2 ? tone : lilac ? 0x9571bd : 0xcdd4db,
          u + rand() * 0.32 - 0.16,
          h * 1.52 + rand() * (lilac ? 0.44 : 0.22),
          v + rand() * 0.3 - 0.15,
          0.104,
        )
    }
  }
  for (const k of sides) {
    for (let i = 0; i < 13; i++) {
      if (i < 3 || i === 4) continue
      const z = 1.3 + i * 1.25
      bush(k * (path(z) + 2.52 + rand() * 0.64), z, 0.73 + rand() * 0.48, i >= 4 && i < 10)
    }
    for (const z of [7.6, 9, 10.6]) bush(k * 1.22, z, 0.64, z > 8)
  }
  for (let i = 0; i < 484; i++) {
    const x = rand() * 16 - 8,
      z = 0.7 + rand() * 16.9
    if (Math.abs(Math.abs(x) - path(z)) < 1.63 || (z > 1.53 && z < 4.93) || (z < 8 && Math.abs(x) > 5.15)) continue
    const base = ground(z)
    if (winter) {
      if (i % 5 === 0) ball(bed, 0xebf4ff, x, base, z, 0.84, 0.093 + rand() * 0.14, 0.75)
      continue
    }
    const size = i % 5 ? 0.18 : 0.49
    for (let j = 0; j < 5; j++) {
      const a = j * 2.51 + x
      const h = size * (0.56 + rand() * 0.45),
        dx = Math.cos(a) * h,
        dz = Math.sin(a) * h
      panel(
        bed,
        j % 2 ? 0x80a055 : 0x547d40,
        [x, base, z],
        [x + dx * 0.49 + dz * 0.27, base + h * 0.86, z + dz * 0.49 - dx * 0.27],
        [x + dx, base + h, z + dz],
        [x + dx * 0.49 - dz * 0.27, base + h * 0.86, z + dz * 0.49 + dx * 0.27],
      )
    }
    if (i % 3 === 0) ball(bed, i % 2 ? 0xffcb67 : 0xf3ddcc, x, base + 0.16, z, 0.046)
  }
  for (const k of sides) {
    for (let i = 0; i < 4; i++) bush(k * (13.7 + rand()), -16 - i * 1.16, 1 + rand() * 0.44, i % 2)
    for (let i = 0; i < 5; i++) bush(k * (10.4 + rand() * 1.66), -22.65 - i * 1.36, 0.89 + rand() * 0.41, i % 2)
  }
  for (const [x, z, size] of trees) {
    const tree = group(scene, x, ground(z), z)
    tree.scale.setScalar(size)
    rod(tree, 0x584037, [0, -0.05, 0], [-0.22, 2.52, 0.074], 0.49, 0.265)
    for (let i = 0; i < 8; i++) {
      const a = (2 * PI * i) / 8,
        u = Math.cos(a),
        v = Math.sin(a)
      rod(tree, 0x584037, [0, 0.31, 0], [u * 0.84, -0.05, v * 0.84], 0.23, 0.055)
      rod(tree, 0x684d3c, [-0.22, 1.98, 0.07], [u * 1.54, 4.4, v * 1.54], 0.23, 0.074)
      for (let j = 0; j < 3; j++) {
        const r = 1.5 + rand() * 0.89
        const y = 4.1 + j * 0.83 + rand()
        ball(tree, winter ? 0x224444 : [0x285846, 0x3e7143, 0x6a8a40][j], u * r, y, v * r, 1.58, 1.43, 1.67, true)
        if (winter) ball(tree, 0xdce9fc, u * r, y + 0.59, v * r, 1.65, 1.16, 1.74, true)
      }
    }
    ball(tree, winter ? 0xf3f8ff : 0x537940, 0, 6.53, 0, 2.64, 1.73, 2.49, true)
    const canopy = bake(tree)
    canopy.material = matte.clone()
    canopy.material.transparent = true
    canopy.geometry.computeBoundingBox()
    canopies.push([tree, canopy.material, canopy.geometry.boundingBox.clone().applyMatrix4(tree.matrixWorld)])
    shade(scene, x, ground(z) + 0.016, z, 4.6 * size, 4.4 * size).rotation.x += slope
  }
  const seat = group(bed, bench.x, ground(bench.z), bench.z)
  const oak = 0xb86c3b,
    iron = 0x193f3e
  for (const s of sides) {
    box(seat, iron, s * 1.06, 0.22, 0, 0.095, 0.55, 0.6)
    box(seat, iron, s * 1.06, 0.65, 0.29, 0.086, 1, 0.09)
    box(seat, iron, s * 1.06, 0.69, 0, 0.093, 0.082, 0.65)
  }
  for (let i = 0; i < 4; i++) {
    box(seat, oak, 0, 0.421, i * 0.148 - 0.22, 2.42, 0.075, 0.128)
    box(seat, oak, 0, 0.575 + i * 0.151, 0.23, 2.42, 0.124, 0.068)
  }
  if (winter) box(seat, 0xe8f5ff, 0, 1.12, 0.23, 2.5, 0.088, 0.112)
  fence(background, rear)
  scenery(background, matte)
  scenery(rear, matte)
  scenery(bed, matte)
  // Long bands of light interrupted by the window bars.
  const gleam = group(scene)
  for (const x of [-4.54, 0, 4.54]) {
    for (const s of sides)
      for (const z of [2.83, 4.3]) {
        box(gleam, 0xffac4c, x + s * 0.438, ground(z) + 0.03, z, 0.79, 0.011, 1.33).rotation.x = slope
      }
  }
  bake(gleam).material = new T.MeshBasicMaterial({
    vertexColors: true,
    blending: T.AdditiveBlending,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
  })
  return (eye, p, lens, visible) => {
    background.visible = lens || (Math.abs(eye.x) < 17 && eye.z > -30)
    rear.visible = lens || eye.z < 18
    for (const [tree, material, bounds] of canopies) {
      if (!visible(bounds)) {
        tree.visible = false
        continue
      }
      const { x, z } = tree.position
      const dx = eye.x - p.x,
        dz = eye.z - p.z
      const along = clamp(((x - p.x) * dx + (z - p.z) * dz) / Math.max(0.01, dx * dx + dz * dz))
      const gap = Math.hypot(x - p.x - dx * along, z - p.z - dz * along)
      const shade = Math.hypot(p.x - x, p.z - z) / tree.scale.x
      const fade = lens ? 1 : smooth((gap - 0.74 - along * 2.55) / 0.83) * smooth((shade - 2.25) / 1.32)
      material.opacity = fade
      material.depthWrite = fade > 0.93
      tree.visible = fade > 0.02
    }
  }
}

// A red squirrel bounds across each walk, noses about for acorns, then
// turns back to its tree. The tail has its own delayed counter-swing.
function reds(scene, reduced) {
  const russet = 0xc35528, flame = 0xed8335, cream = 0xffd49b
  // The first squirrel digs on the east edge of the path if followed there.
  const stash = group(scene, 4.52, ground(5.84), 5.84)
  ball(stash, 0x633f32, 0, 0, 0, 0.63, 0.17, 0.55)
  for (let i = 0; i < 7; i++) {
    const cap = group(stash, 0.43 * Math.sin(i * 2.7), 0.14, 0.37 * Math.cos(i * 2.7))
    cap.rotation.set(i * 0.44, 0, i * 0.57)
    cyl(cap, i % 2 ? 0xb6282b : 0xf3cb54, 0, 0, 0, 0.113, 0.13, 0.061, 18)
    cyl(cap, 0xfff0bd, 0, 0.036, 0, 0.07, 0.07, 0.015)
  }
  const badge = group(stash, 0, 0.39, 0)
  badge.rotation.set(-0.49, -0.5, -0.24)
  if (edition.classic) {
    box(badge, gold, 0, 0, 0, 0.45, 0.41, 0.07)
    panel(badge, gold, [-0.225, -0.2, 0], [0, -0.37, 0], [0.225, -0.2, 0])
    for (const k of sides) for (let i = 0; i < 3; i++)
      box(badge, welecja[i], 0, 0.118 - i * 0.117, k * 0.041, 0.382, 0.118, 0.02)
  } else houseShield(badge, 0, 0, 0, 0.45)
  bake(stash).material = matte
  const squirrels = [[0, 5.84, 3.8], [-9.49, -1.32, 2.82], [9.54, -3.4, 2.97], [2, -11.2, 4], [-5.24, -23.7, 3.4]]
    .map(([x, z, reach]) => {
      const root = group(scene)
      const body = group(root)
      ball(body, russet, 0, 0.289, 0, 0.183, 0.237, 0.291)
      ball(body, cream, 0, 0.3, 0.148, 0.144, 0.171, 0.184)
      ball(body, flame, 0, 0.56, 0.182, 0.189, 0.182, 0.19)
      ball(body, cream, 0, 0.502, 0.332, 0.123, 0.092, 0.106)
      ball(body, 0x3e241e, 0, 0.543, 0.406, 0.044)
      for (const k of sides) {
        rod(body, russet, [k * 0.102, 0.637, 0.13], [k * 0.148, 0.857, 0.049], 0.08, 0.016)
        ball(body, 0x192429, k * 0.126, 0.59, 0.284, 0.058)
        ball(body, 0xffffff, k * 0.149, 0.614, 0.324, 0.017)
        ball(body, russet, k * 0.139, 0.15, -0.07, 0.11, 0.148, 0.166)
        ball(body, 0x813b29, k * 0.133, 0.045, 0.026, 0.066, 0.049, 0.123)
        ball(body, russet, k * 0.141, 0.345, 0.241, 0.065, 0.058, 0.147)
      }
      ball(body, 0x904930, 0, 0.33, 0.325, 0.093)
      ball(body, 0x583228, 0, 0.392, 0.325, 0.09, 0.042, 0.094)
      bake(body).material = matte
      const tail = group(root, 0, 0.178, -0.137)
      for (let i = 0; i < 7; i++) {
        const a = i * 0.47
        ball(tail, i === 6 ? cream : i > 2 ? flame : russet, 0, i * 0.112, -0.41 * Math.sin(a), 0.12 + i * 0.009, 0.17, 0.204)
      }
      bake(tail).material = matte
      const shadow = shade(scene, x, ground(z) + 0.03, z, 0.82, 0.67)
      shadow.rotation.x += slope
      return { x, z, reach, root, body, tail, shadow }
    })
  // Two acorn drummers appear only for the pavilion concert.
  const drummers = sides.map(side => {
    const root = group(scene)
    const body = squirrels[0].body.clone(), tail = squirrels[0].tail.clone()
    root.add(body, tail)
    const shadow = shade(root, 0, .014, 0, .8, .65)
    const departure = concertSeconds - (side > 0 ? .6 : .38)
    return { root, body, tail, shadow, side, departure }
  })
  return (time, walk) => {
    const { p } = walk
    const age = walk.t - walk.concertAt
    for (const { root, body, tail, shadow, side, departure } of drummers) {
      root.visible = age > 0 && age < departure + 1.6
      if (!root.visible) continue
      const enter = smooth(age / .55)
      const beat = age / concertBeat
      const away = clamp((age - departure) / 1.6)
      const size = .89 * enter * smooth((1 - away) / .28)
      if (size < .001) { root.visible = false; continue }
      const hit = beat >= 3.5 && beat <= 34.5 ? Math.max(0, Math.cos(beat * PI)) : 0
      const x = bell.x + side * (.28 + enter * .8 + away * 5.5)
      let z = bell.z + .36 + enter * .28 + away * away * .52
      // Make room for a fuks ringing from the side of the pavilion.
      const gap = Math.hypot(p.x - x, p.z - z)
      if (gap < .68) z += .68 - gap
      const yaw = side * (-.46 + smooth(away * 8) * 1.94)
      const hop = away ? Math.abs(Math.sin(away * PI * 6)) : Math.sin(PI * enter)
      const nod = away ? .12 + .4 * hop : .08 + hit * .66
      const floor = Math.hypot(x - bell.x, z - bell.z) < 3.28 ? .084 : 0
      const rise = (reduced ? .04 : .2) * hop
      root.position.set(x, ground(z) + floor + .023 + rise, z)
      root.rotation.y = yaw
      root.scale.setScalar(size)
      body.rotation.x = nod * (reduced ? .25 : 1)
      tail.rotation.x = -.52 * nod
      tail.rotation.z = .24 * Math.sin(time * 6 + (side > 0 ? 3 : 4))
      shadow.position.y = .012 - rise / size
      shadow.rotation.set(-PI / 2 + slope * Math.cos(yaw), slope * Math.sin(yaw), 0)
    }
    squirrels.forEach(({ x, z, reach, root, body, tail, shadow }, i) => {
      const age = time * (0.95 + i * 0.024) + i * 3.7
      const t = age % 5.8
      const stride = clamp(t / 2.7)
      const side = Math.floor(age / 5.8) % 2 ? -1 : 1
      const u = x + side * reach * (2 * stride - 1)
      const v = z + Math.sin(stride * PI) * (i % 2 ? -0.73 : 0.81)
      const hop = Math.abs(Math.sin(stride * PI * 7))
      const turn = smooth((t - 5.2) / 0.6)
      root.position.set(u, ground(v) + 0.026 + 0.22 * hop, v)
      root.rotation.y = side * PI * (0.5 - turn)
      body.rotation.x = stride < 1 ? 0.42 * hop : 0.08 + 0.112 * Math.sin(time * 11)
      const close = Math.hypot(p.x - u, p.z - v) < 3
      if (close && stride === 1 && t < 5.2) {
        if (i === 0 && side === 1 && walk.dig == null) walk.dig = walk.t
        if (i === 0 && walk.t - walk.dig < 1.15) body.rotation.x = 0.68 + Math.sin(time * 17) * 0.33
        else root.rotation.y = Math.atan2(p.x - u, p.z - v)
      }
      tail.rotation.x = -0.54 * hop + 0.12 * Math.sin(time * 8 + i)
      tail.rotation.z = Math.cos(age * 5.2) * 0.23
      shadow.position.set(u, ground(v) + 0.032, v)
    })
    stash.visible = walk.dig != null
    if (stash.visible) stash.scale.setScalar(smooth((walk.t - walk.dig) / 0.87))
  }
}

function wildlife(scene) {
  const birds = [-1, 1, -1, 1].map((s) => {
    const bird = group(scene)
    const color = s > 0 ? 0x212433 : 0x705048
    ball(bird, color, 0, 0.16, 0, 0.112, 0.12, 0.184)
    ball(bird, color, 0, 0.27, 0.135, 0.097)
    rod(bird, 0xffb94a, [0, 0.263, 0.209], [0, 0.25, 0.314], 0.047, 0.008)
    for (const k of sides) {
      ball(bird, 0xecc04c, k * 0.076, 0.292, 0.174, 0.017)
      rod(bird, 0x704526, [k * 0.05, 0, 0.021], [k * 0.05, 0.087, 0], 0.013)
    }
    box(bird, color, 0, 0.213, -0.19, 0.098, 0.034, 0.27).rotation.x = 0.28
    bake(bird).material = matte
    return bird
  })
  const butterflies = [0xffb340, 0xf6d9fc, 0x8acbf5, 0xf68b52, 0xfce9a0].map((c) => {
    const body = group(scene)
    for (const s of sides) {
      const wing = group(body)
      ball(wing, c, s * 0.087, 0, 0, 0.11, 0.014, 0.095)
      ball(wing, c, s * 0.061, 0, -0.1, 0.063, 0.016, 0.061)
      bake(wing).material = matte
    }
    // In December the same stillness secret lands a snow crystal on his cap.
    const flake = group(body)
    for (let j = 0; j < 3; j++) box(flake, 0xebfbff, 0, 0, 0, 0.25, 0.028, 0.029).rotation.z = j * PI / 3
    bake(flake).material = matte
    return body
  })
  const perch = new T.Vector3()
  let still = 0
  return (t, dt, walk, hero, lens) => {
    still = clamp(still + (lens || walk.p.speed > 0.1 ? -dt * 10 : dt), 0, 6)
    birds.forEach((bird, i) => {
      if (i >= 2) {
        const tick = (walk.t - walk.concertAt) / concertBeat
        const trill = tick >= 4 && tick < 36 ? Math.max(0, Math.sin((tick / 2 + i) * PI)) : 0
        bird.position.set(i === 2 ? -0.47 : 0.47, ground(bell.z) + 2.21 + 0.15 * trill, bell.z)
        bird.rotation.set(-trill * 0.72, i === 2 ? 0.74 : -0.74, 0)
        return
      }
      const a = t * 0.61 + i * PI,
        z = 5 + i * 8 + Math.cos(a) * 0.84
      bird.position.set(Math.sin(a) * 1.57, ground(z) + 0.02 + Math.max(0, Math.sin(t * 7 + i)) * 0.17, z)
      bird.rotation.y = a + PI / 2
      bird.rotation.x = Math.max(0, Math.cos(t * 7 + i)) * 0.53
    })
    butterflies.forEach((body, i) => {
      body.children[0].visible = body.children[1].visible = !walk.winter
      body.children[2].visible = !!walk.winter
      const z = 4 + i * 2.35 + Math.cos(t * 0.95 + i) * 0.63
      body.position.set(
        (i % 2 ? -1 : 1) * (path(z) + 1.62 + Math.sin(t + i * 32)),
        ground(z) + 1.17 + Math.sin(t * 3 + i) * 0.29,
        z,
      )
      const land = i < 3 ? smooth((still - 1.7 - i * 0.84) / 1.94) : 0
      if (land > 0) {
        if (!i) hero.hat.localToWorld(perch.set(-0.11, 0.16, 0.05))
        else hero.body.localToWorld(perch.set(i === 1 ? 0.33 : -0.33, 1.35, 0))
        body.position.lerp(perch, land)
        body.position.y += 3 * land * (1 - land)
      }
      body.rotation.y = i + t * 1.52
      if (land === 1) body.rotation.y = i
      body.children[0].rotation.z = -(body.children[1].rotation.z = 0.42 + land * 0.34 + Math.sin(t * 18 + i) * (0.79 - land * 0.65))
    })
  }
}

// A glint on the rim, then a short spin above the cap and down to the
// moving sash. Both seasons use the same prop, even on a mid-walk switch.
function hiddenOpener(scene, hero, reduced) {
  const tool = bottleOpener(scene)
  const glint = group(scene)
  for (const a of [0, PI / 2]) ball(glint, 0xfffcd3, 0, 0, 0, .035, .188, .035).rotation.z = a
  bake(glint).material = new T.MeshBasicMaterial({ vertexColors: true })
  const stud = new T.Vector3(), rotation = new T.Quaternion()
  const { x, z, y, yaw } = goldenOpener
  const dx = Math.cos(yaw), dz = -Math.sin(yaw)
  return (walk, camera, lens) => {
    const age = walk.t - (walk.openerAt ?? -Infinity)
    const lifting = walk.hasOpener && age < 1.12 && !reduced && !lens
    tool.visible = !walk.hasOpener || lifting
    if (!tool.visible) {
      glint.visible = false
      return
    }
    const height = ground(z) + y - (walk.winter ? 0 : .045)
    tool.position.set(x - .31 * dx, height, z - .31 * dz)
    tool.rotation.set(-PI / 2, PI / 2 + yaw, 0, 'YXZ')
    tool.scale.setScalar(1.58)
    if (lifting) {
      hero.opener.visible = false
      hero.opener.getWorldPosition(stud)
      const rise = smooth(age / .36), drop = smooth((age - .72) / .4)
      tool.position.lerp(stud, rise)
      tool.position.y += rise * (1 - drop) * 1.98
      tool.rotation.set(-PI / 2 * (1 - rise), (PI / 2 + yaw) * (1 - rise) + rise * (PI * 2 + walk.p.orbit), 0, 'YXZ')
      tool.quaternion.slerp(hero.opener.getWorldQuaternion(rotation), drop)
      tool.scale.setScalar(1.58 + rise * .57 - drop * 1.33)
    }
    const size = lifting ? Math.sin(PI * age / 1.12) : reduced ? .55 : Math.max(0, Math.cos(walk.t * 3.1)) ** 8
    glint.visible = size > .03
    if (glint.visible) {
      glint.scale.setScalar(size)
      glint.quaternion.copy(camera.quaternion)
      glint.position.copy(tool.position)
      if (!lifting) {
        glint.position.x += .47 * dx
        glint.position.z += .47 * dz
      }
      glint.position.y += .065
    }
  }
}

// Built on the first walk only. Reuse the game's GL context and camera, but
// keep all indoor objects, characters and time out of the exterior scene.
export function gardenScene(stein, reduced) {
  const scene = new T.Scene()
  scene.background = new T.Color(0xf6ad8e)
  scene.fog = new T.FogExp2(0xc8938c, 0.018)
  const fill = put(scene, new T.HemisphereLight(0xfff2ea, 0x9ca5c3, 1.85), 0, 1, 0)
  const key = put(scene, new T.DirectionalLight(0xffd5a5, 1.47), -8, 11, 5)
  const sky = new T.SphereGeometry(45, 28, 24)
  const colors = new T.BufferAttribute(new Float32Array(sky.attributes.position.count * 3), 3)
  sky.setAttribute('color', colors)
  const dome = put(
    scene,
    new T.Mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false })),
  )
  // Build just the selected season. A later switch keeps the same camera,
  // character rigs, animals and WebGL context, including in the viewfinder.
  const seasons = new Map()
  let season
  function selectSeason(winter) {
    if (season) season.root.visible = false
    if (!seasons.has(winter)) {
      const root = group(scene)
      seasons.set(winter, {
        root, winter,
        flag: house(root, matte, winter),
        cutaway: planting(root, winter),
        court: court(root, matte, winter),
        holiday: winter && christmas(root, matte, reduced),
        select: sceneryView(root),
      })
    }
    season = seasons.get(winter)
    season.root.visible = true
    scene.fog.color.set(winter ? 0x7183ae : 0xc8938c)
    fill.color.set(winter ? 0xcbdfff : 0xfff2ea)
    key.color.set(winter ? 0xffebce : 0xffd5a5)
    const horizon = new T.Color(winter ? 0x927c9f : 0xffc096)
    const dusk = new T.Color(winter ? 0x384879 : 0x7474ab)
    const night = new T.Color(winter ? 0x111f43 : 0x293950)
    const color = new T.Color()
    for (let i = 0; i < colors.count; i++) {
      const h = sky.attributes.position.getY(i) / 45
      color.lerpColors(horizon, dusk, smooth(h * 2.4)).lerp(night, smooth(h * 2 - 0.64))
      colors.setXYZ(i, color.r, color.g, color.b)
    }
    colors.needsUpdate = true
  }
  const animals = wildlife(scene)
  const squirrels = reds(scene, reduced)
  const rig = group(scene, 0, ground(tripod.z), 0)
  const apparatus = plateCamera(rig, rig, tripod)
  apparatus.rotation.y = PI + 0.27
  bake(rig).material = matte
  const hero = fuks(scene, stein)
  const opener = hiddenOpener(scene, hero, reduced)
  const fox = foxModel(scene, reduced)
  const animate = motion()
  let wind = 0
  function frame(dt, walk, camera, lens) {
    const { p } = walk
    if (season?.winter !== !!walk.winter) selectSeason(!!walk.winter)
    camera.far = 56
    camera.near = 0.045
    screenPass.value = true
    hero.root.visible = rig.visible = !lens
    wind += reduced ? dt * 0.15 : dt
    season.flag(wind)
    squirrels(wind, walk)
    if (lens) {
      camera.position.set(lens.x, ground(lens.z) + lens.y, lens.z)
      camera.rotation.set(lens.pitch, lens.yaw, 0, 'YXZ')
      camera.fov = lens.fov
    } else {
      const m = animate(dt, walk, reduced)
      hero.animate(walk, m, dt)
      const height = footHeight(walk)
      hero.root.position.y = height
      hero.root.position.z += m.rest * 0.56
      const narrow = clamp((1.2 - camera.aspect) * 1.42)
      const vista = walk.arrival ? smooth((p.z - 4.5) / 5.4) : smooth((p.z - 6) / 9)
      const panorama = vista * smooth((Math.cos(p.orbit) - 0.58) / 0.42)
      const approach = smooth((-p.z - 8.1) / 4.7) * smooth((p.z + 20) / 5.6)
      const offset = cameraDistance(p, 5.45 + 1.5 * narrow)
      const z = p.z + Math.cos(p.orbit) * offset
      camera.position.set(p.x + Math.sin(p.orbit) * offset - 0.51 * m.rest, height + 5.14 - 2.85 * panorama - 1.27 * approach, z)
      const lead = Math.max(0, 1.75 - offset)
      camera.lookAt(p.x - Math.sin(p.orbit) * lead, height + 0.72 + (walk.arrival ? 2.11 : 1.8) * panorama + 1.04 * approach, p.z - Math.cos(p.orbit) * lead)
      camera.fov = 52 + 11 * narrow + 9 * approach + (walk.arrival ? 10 * panorama : 0)
      // The window faces the pavilion behind the player's usual view.
      // Cut on the third strike without changing the walking camera's orbit.
      if (walk.windowShot) {
        camera.position.set(-1.06, 5.38, -11.85)
        camera.lookAt(-1.5, 6.05, -7.88)
        camera.fov = Math.max(39, 2 * Math.atan(.326 / camera.aspect) * 180 / PI)
      }
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    opener(walk, camera, lens)
    fox(walk, camera, lens)
    animals(wind, dt, walk, hero, lens)
    season.cutaway(camera.position, p, !!lens, season.select(camera))
    season.court(wind, walk, !!lens)
    if (season.holiday) season.holiday(walk, camera, wind)
    dome.position.copy(camera.position)
  }
  return { scene, frame, hero, dome }
}
