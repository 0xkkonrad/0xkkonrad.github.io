import { Color } from './vendor/three.module.min.js'
import { ball, box, cyl, gold, group, panel, rod, sides } from './models.js'

// All scenery shares the character renderer's flat shading and vertex fog.
// These colours compensate for the glow lost in the distant façade.
const wood = 0x482937,
  iron = 0x212235,
  stone = 0xdfbb95
const light = new Color(5.2, 2.8, 0.62),
  pale = new Color(3.2, 1.15, 0.33)
const brass = new Color(gold).multiplyScalar(2.4)

// hall.js collects these markers into the same instanced glow pass it
// uses for candles. Positions are local to the individual window or post.
function halo(p, x, y, z, width, height, intensity) {
  const marker = group(p, x, y, z)
  marker.userData.glow = { color: new Color(0xff9e4e), intensity }
  marker.scale.set(width, height, 1)
}

function windowBay(p, x, y, z, width = 0.8, height = 1.18, arch = false) {
  const frame = group(p, x, y, z)
  frame.scale.set(width, height, 1)
  halo(frame, 0, 0.12, 0.42, 3 * width, 2.8 * height, 0.58)
  box(frame, wood, 0, 0, 0, 1, 1, 0.14)
  box(frame, pale, 0, 0, 0.08, 0.84, 0.88, 0.04)
  box(frame, light, 0, 0.27, 0.105, 0.84, 0.34, 0.02)
  box(frame, wood, 0, 0, 0.13, 0.053, 0.93, 0.04)
  box(frame, wood, 0, 0.1, 0.13, 0.93, 0.048, 0.04)
  box(frame, stone, 0, -0.5, 0.1, 1.18, 0.08, 0.28)
  if (arch) {
    for (const [c, width, z] of [
      [wood, 0.5, 0.07],
      [light, 0.39, 0.1],
    ]) {
      panel(frame, c, [-width, 0.48, z], [0, 0.48 + width * 0.63, z], [width, 0.48, z])
    }
  } else box(frame, stone, 0, 0.5, 0.07, 1.1, 0.085, 0.19)
}

function block(p, x, z, width, height, color, depth = 3.8) {
  box(p, color, x, height / 2, z - depth / 2, width, height, depth)
  box(p, stone, x, 0.19, z - depth / 2, width + 0.12, 0.38, depth + 0.16)
  box(p, wood, x, height, z - depth / 2, width + 0.26, 0.17, depth + 0.28)
}

function hip(p, x, z, width, y, height, inset, color) {
  const d = 2.2,
    half = width / 2
  for (const side of sides) {
    const low = (sx, sz) => [x + sx * half, y, z + sz * d]
    const high = (sx, sz) => [x + sx * (half - inset), y + height, z + sz * (d - inset)]
    panel(p, color, low(-1, side), low(1, side), high(1, side), high(-1, side))
    panel(p, color, low(side, -1), low(side, 1), high(side, 1), high(side, -1))
  }
  box(p, color, x, y + height, z, width - 2 * inset, 0.11, 2 * (d - inset))
  const seam = new Color(color).multiplyScalar(0.57)
  // Rows of tiles follow the changing width of the front pitch.
  for (let i = 1; i < 7; i++) {
    const t = i / 7
    box(p, seam, x, y + height * t, z + d - inset * t, width - 2 * inset * t, 0.024, 0.033)
  }
}

function gable(p, x, z, w, y, height, wall, roof) {
  panel(p, wall, [x - w, y, z], [x, y + height, z], [x + w, y, z])
  for (const s of sides) {
    const peak = [x, y + height + 0.1, z + 0.21]
    const edge = [x + s * (w + 0.27), y - 0.14, z + 0.21]
    rod(p, wood, edge, peak, 0.117)
    panel(p, roof, edge, peak, [x, peak[1], z - 3.75], [edge[0], edge[1], z - 3.75])
  }
}

function timber(p) {
  const plaster = 0xf6bd82,
    roof = 0xa0403a
  block(p, 0, -0.5, 11.6, 4.1, 0xef996b)
  hip(p, 0, -2.42, 12.35, 4.1, 1.42, 1.59, roof)
  block(p, 0, 0, 5.25, 4.2, plaster)
  gable(p, 0, 0, 2.65, 4.2, 2.18, plaster, roof)
  box(p, wood, 0, 2.33, -0.36, 11.75, 0.14, 0.18)
  box(p, wood, 0, 5.28, 0.08, 2.84, 0.12, 0.14)
  box(p, wood, 0, 5.32, 0.08, 0.13, 2.27, 0.14)
  box(p, 0xbc6c55, 4.12, 5.13, -1.08, 0.54, 1.57, 0.91)
  box(p, stone, 4.12, 5.91, -1.08, 0.72, 0.17, 1.12)
  for (const s of sides) {
    for (const x of [3.42, 5.05]) {
      windowBay(p, s * x, 1.34, -0.49)
      for (const t of sides) box(p, 0x355d50, s * x + 0.56 * t, 1.34, -0.4, 0.2, 1.15, 0.08)
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (2.65 + i * 1.52)
      box(p, wood, x, 3.24, -0.4, 0.13, 1.7, 0.14)
      if (i < 2) rod(p, wood, [x, 2.34, -0.4], [x + 1.52 * s, 4.05, -0.4], 0.091)
    }
    box(p, wood, s * 2.54, 2.25, 0.065, 0.18, 4.13, 0.18)
    rod(p, wood, [s * 2.49, 4.22, 0.08], [s * 1.25, 5.28, 0.08], 0.088)
    windowBay(p, s * 1.84, 1.36, 0.04)
    windowBay(p, s * 1.86, 3.28, 0.04)
    windowBay(p, s * 0.5, 4.77, 0.02, 0.54, 0.73)
  }
}

function gothic(p) {
  const ashlar = 0xcda78d,
    slate = 0x46475e
  block(p, 0, -0.63, 11, 3.98, 0x967673)
  hip(p, 0, -2.48, 11.72, 4, 1.21, 1.46, slate)
  block(p, -3.76, 0, 4.68, 4, ashlar)
  for (let i = 0; i < 5; i++) {
    const w = 4.66 - i * 0.93
    box(p, ashlar, -3.76, 4.18 + i * 0.38, -0.22, w, 0.4, 0.52)
    box(p, stone, -3.76, 4.36 + i * 0.38, -0.22, w + 0.11, 0.08, 0.67)
  }
  for (const x of [-5.19, -3.76, -2.33]) {
    windowBay(p, x, 1.38, 0, 0.74, 1.31, true)
    windowBay(p, x, 3.1, 0, 0.84, 1.34, true)
  }
  for (const x of [-4.18, -3.34]) windowBay(p, x, 4.7, 0.11, 0.41, 0.84, true)
  block(p, 4.45, 0.1, 2.85, 5.65, ashlar, 2.9)
  for (const y of [2.26, 4.07, 5.63]) box(p, stone, 4.45, y, -1.35, 3.06, 0.17, 3.2)
  for (const x of [3.92, 4.98]) {
    for (const y of [1.32, 3.12, 4.84]) windowBay(p, x, y, 0.12, 0.54, 0.94, true)
  }
  for (let i = 0; i < 4; i++) {
    box(p, ashlar, 3.21 + 0.83 * i, 5.91, 0.01, 0.51, 0.5, 0.46)
    box(p, 0x8c7669, 3.21 + 0.83 * i, 5.91, -2.7, 0.51, 0.5, 0.46)
    for (const x of [3.21, 5.7]) {
      if (i === 1 || i === 2) box(p, ashlar, x, 5.91, -0.91 * i, 0.51, 0.5, 0.46)
    }
  }
  for (const y of [1.36, 3.12]) windowBay(p, 2.1, y, -0.61, 0.79, 1.1, true)
  block(p, 0, 0, 2.64, 4, 0xd1a691, 1)
}

function villa(p) {
  const plaster = 0xf6c999,
    roof = 0x486074
  block(p, 0, -0.2, 11.68, 4.14, plaster)
  hip(p, 0, -2.12, 12.46, 4.18, 1.36, 0.67, roof)
  hip(p, 0, -2.12, 11.12, 5.54, 0.5, 1.8, roof)
  for (const y of [2.31, 4.14]) box(p, stone, 0, y, -0.11, 12.01, 0.17, 0.3)
  for (const s of sides) {
    for (const x of [1.47, 5.55]) {
      cyl(p, stone, x * s, 2.17, 0, 0.138, 0.178, 3.83)
      for (const y of [0.47, 3.98]) box(p, stone, x * s, y, 0, 0.47, 0.21, 0.5)
    }
    for (const x of [2.32, 3.5, 4.68]) {
      for (const y of [1.35, 3.28]) windowBay(p, s * x, y, -0.16, 0.81, 1.22)
    }
    windowBay(p, s * 3.5, 4.83, 0.04, 0.79, 0.82)
    gable(p, s * 3.5, 0.16, 0.47, 5.28, 0.36, plaster, roof)
  }
  box(p, plaster, 0, 2.38, -0.13, 2.64, 4.59, 0.46)
  for (const [r, z, c] of [
    [1.63, -0.048, stone],
    [1.37, 0.002, 0xc27659],
  ]) {
    cyl(p, c, 0, 4.22, z, r, r, 0.2, 32).rotation.x = Math.PI / 2
  }
  box(p, stone, 0, 4.16, 0.26, 3.53, 0.17, 0.46)
  windowBay(p, 0, 4.82, 0.29, 0.64, 0.67)
}

function hall(p) {
  const brick = 0xc16a4e,
    tiles = 0x683846
  block(p, -1.33, -0.24, 9.16, 3.65, brick)
  hip(p, -1.33, -2.12, 10.1, 3.65, 1.65, 1.97, tiles)
  for (const y of [2.4, 3.39]) box(p, stone, -1.33, y, -0.19, 9.21, 0.14, 0.2)
  for (let i = 0; i < 5; i++) {
    const x = -5.36 + i * 0.91
    windowBay(p, x, 1.42, -0.2, 0.71, 1.63)
    windowBay(p, x, 2.9, -0.2, 0.71, 0.58)
  }
  block(p, 4.01, 0, 3.93, 4.19, brick)
  gable(p, 4, 0.1, 2.1, 4.18, 1.88, brick, tiles)
  for (const y of [2.25, 4.19]) box(p, stone, 4, y, 0.11, 4.07, 0.18, 0.24)
  for (const x of [2.89, 4, 5.11]) {
    for (const y of [1.31, 3.16]) windowBay(p, x, y, 0.04, 0.72, 1.32)
  }
  windowBay(p, 4, 4.85, 0.17, 0.63, 0.84)
  block(p, 0, 0, 2.78, 4, brick, 1.2)
  gable(p, 0, 0.07, 1.51, 4, 1.11, brick, tiles)
  for (const x of [-4.94, -4.25]) {
    box(p, brick, x, 4.82, -1.63, 0.42, 1.76, 0.77)
    box(p, stone, x, 5.74, -1.63, 0.58, 0.09, 0.97)
  }
}

// Twelve vertical slices follow the plate's rim. Each stripe spans four
// slices, so the three field colours never bleed across their boundaries.
export function escutcheon(p, config, x, y, z, scale = 1) {
  const plate = group(p, x, y, z)
  plate.scale.setScalar(scale)
  const upper = (u) => (config.shield === 3 ? 0.48 + 0.12 * u ** 2 : 0.6)
  const lower = (u) => {
    const a = Math.abs(u)
    if (config.shield === 2) return -0.6 + a * 0.49
    if (config.shield === 3) return -0.13 - 0.47 * Math.sqrt(1 - a * a)
    return -0.6 + 0.29 * a + 0.29 * (1 - Math.sqrt(1 - a * a))
  }
  for (let i = 0; i < 12; i++) {
    const a = (i - 6) / 6,
      b = (i - 5) / 6
    const c = new Color(config.colors[Math.floor(i / 4)]).multiplyScalar(2.4)
    panel(plate, c, [a / 2, upper(a), 0], [a / 2, lower(a), 0], [b / 2, lower(b), 0], [b / 2, upper(b), 0])
    for (const edge of [upper, lower]) rod(plate, brass, [a / 2, edge(a), 0], [b / 2, edge(b), 0], 0.025)
  }
  for (const s of sides) rod(plate, brass, [s / 2, upper(s), 0], [s / 2, lower(s), 0], 0.025)
  return plate
}

function entrance(p, config) {
  box(p, wood, 0, 1.28, 0.17, 1.75, 2.26, 0.15)
  for (const s of sides) {
    box(p, 0x843d35, s * 0.4, 1.07, 0.25, 0.71, 1.55, 0.1)
    box(p, pale, s * 0.4, 2.1, 0.25, 0.71, 0.31, 0.1)
    ball(p, brass, s * 0.14, 1.13, 0.32, 0.047)
    box(p, stone, s * 0.94, 1.37, 0.17, 0.14, 2.09, 0.22)
    for (const [i, color] of config.colors.entries()) {
      box(p, new Color(color).multiplyScalar(2.3), s * 1.02 + (i - 1) * 0.17, 3.17, 0.19, 0.17, 1.31, 0.07)
    }
  }
  box(p, stone, 0, 2.42, 0.17, 2.32, 0.13, 0.4)
  for (let i = 0; i < 3; i++)
    box(p, stone, 0, 0.06 + i * 0.12, 0.46 - 0.11 * i, 2.54 - i * 0.23, 0.12, 0.96 - i * 0.21)
  escutcheon(p, config, 0, 3.22, 0.31, 1.04).scale.y /= p.scale.y
}

function lamppost(p, x, z) {
  const post = group(p, x, 0, z)
  cyl(post, iron, 0, 0.25, 0, 0.13, 0.26, 0.5)
  cyl(post, iron, 0, 1.51, 0, 0.05, 0.11, 2.28)
  for (const y of [0.46, 2.18, 2.39]) cyl(post, brass, 0, y, 0, 0.114, 0.114, 0.06)
  cyl(post, iron, 0, 2.52, 0, 0.27, 0.08, 0.2)
  cyl(post, light, 0, 2.92, 0, 0.29, 0.21, 0.6, 8)
  cyl(post, iron, 0, 3.32, 0, 0.07, 0.4, 0.22)
  ball(post, brass, 0, 3.5, 0, 0.08)
  halo(post, 0, 2.94, 0.34, 3.8, 3.8, 0.9)
  halo(post, 0, 2.94, 0.34, 1.32, 1.32, 0.92)
  halo(post, 0, 0.04, 0, 3.8, 1.3, 0.4)
}

function grounds(p) {
  box(p, 0x1b3d39, 0, -0.4, 0, 48, 0.43, 42)
  box(p, 0x664a4b, 0, -0.12, -0.37, 14.15, 0.18, 11.74)
  const tiles = [0x97706b, 0x8a6260, 0x7d5756, 0x956d6c, 0x876464]
  for (let j = 0; j < 15; j++) {
    for (let i = 0; i < 14; i++) {
      const color = tiles[(i * 13 + j * 7 + ((i * j) % 3)) % tiles.length]
      box(p, color, i - 6.5, -0.045, (j - 7) * 0.72, 0.982, 0.09, 0.702)
    }
  }
  for (const s of sides) {
    box(p, stone, 0, 0.004, 2.44 * s, 11.84, 0.008, 0.083)
    box(p, stone, 5.88 * s, 0.004, 0, 0.08, 0.008, 4.86)
    box(p, 0x593442, 0, 0.004, 2.33 * s, 11.68, 0.008, 0.13)
    const lanes = s > 0 ? [-4, -2, 0, 2, 4, 5.45] : [-4, 0, 4]
    for (const x of lanes) box(p, stone, x, 0.009, 2.33 * s, 0.21, 0.005, 0.21).rotation.y = Math.PI / 4
    for (const z of [-4.47, 1.21, 5.27]) lamppost(p, 7.19 * s, z)
    for (let i = -5; i <= 5; i++) {
      box(p, 0x354545, s * 7.79, 0.24, i, 0.97, 0.82, 1)
      ball(p, i % 2 ? 0x296348 : 0x406d49, s * 7.72, 0.73, i, 0.61, 0.54, 0.77, true)
    }
    for (let i = 0; i < 9; i++) {
      const tree = group(p, s * (8.06 + (i % 3) * 1.44), 0, i * 1.92 - 10.83)
      const h = 2.4 + ((i * 7) % 5) * 0.32
      cyl(tree, wood, 0, h / 3, 0, 0.1, 0.2, h)
      for (let j = 0; j < 3; j++) {
        cyl(tree, [0x1b413f, 0x205245, 0x326055][j], 0, h * (0.53 + j * 0.23), 0, 0, 1.64 - j * 0.32, h * 0.79)
      }
    }
    // A low boundary of boxwood at the front of the serving terrace.
    box(p, 0x344636, s * 4.42, 0.03, 5.66, 5.86, 0.49, 0.51)
    for (let i = 0; i < 9; i++) {
      ball(p, i % 2 ? 0x376144 : 0x304f43, s * (1.83 + i * 0.65), 0.35, 5.7, 0.56, 0.43, 0.49)
    }
  }
  box(p, 0x645059, 0, -0.12, 11, 2.49, 0.13, 11.2)
}

// Keep all four entrances behind the order stations. The simulation owns
// movement bounds and service distances. The caller bakes the scenery once.
export function courtyard(p, config) {
  grounds(p)
  const house = group(p, 0, 0, -5.42)
  // Compress the rear roof slopes for the high orthographic game camera.
  house.scale.set(1, 0.91, 0.61)
  const build = [timber, gothic, villa, hall][config.house - 1]
  build(house)
  entrance(house, config)
  return house
}
