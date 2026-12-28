import { PI, sides, group, box, cyl, rod, panel, ball, gold } from './models.js'
import { houseShield } from './shield.js'

// All eight elevations retain the original building envelope, eight-step
// stair, photographer's window, sight lines and garland attachment points.
// The different roof structures are above the walking camera.
export const finishes = {
  1: { plaster: 0xf0cd91, roof: 0x984338, seam: 0x702c28 },
  2: { plaster: 0xc2a188, roof: 0x414457, seam: 0x282938 },
  3: { plaster: 0xffe6bc, roof: 0x496777, seam: 0x2d4556 },
  4: { plaster: 0xb65f42, roof: 0x6f3741, seam: 0x4e2c34 },
  5: { plaster: 0xe8cfaa, roof: 0x546170, seam: 0x394856, trim: 0xfff2d6 },
  6: { plaster: 0xf4dfbb, roof: 0x61372c, seam: 0x41231d, trim: 0x98532e },
  7: { plaster: 0xf9f8ee, roof: 0x3c5262, seam: 0x273b47, trim: 0x255978 },
  8: { plaster: 0xc38a55, roof: 0x344853, seam: 0x21333d, trim: 0x774731 },
}

const timber = 0x502e29, snow = 0xf2f7ff
const eaves = 8.19
const hex = (choice, fallback) => /^#[0-9a-f]{6}$/i.test(choice) ? choice : '#' + fallback.toString(16).padStart(6, '0')

export function exteriorColors(design) {
  const defaults = finishes[design.house] ?? finishes[1]
  return {
    plaster: hex(design.plaster, defaults.plaster),
    roof: hex(design.roof, defaults.roof),
    trim: hex(design.trim, defaults.trim ?? 0xffe9bd),
  }
}

// One palette for the entrance, all elevations, the roof and the
// architectural details. Roof courses follow the chosen tile colour.
export function houseFinish(design) {
  const { plaster, roof, trim } = exteriorColors(design)
  const pigment = hex => parseInt(hex.slice(1), 16)
  const tile = pigment(roof)
  const defaults = finishes[design.house] ?? finishes[1]
  const seam = tile === defaults.roof ? defaults.seam :
    [16, 8, 0].reduce((c, s) => c | (Math.round(((tile >> s) & 255) * .71) << s), 0)
  return { plaster: pigment(plaster), roof: tile, trim: pigment(trim), seam }
}

function gable(wall, winter, x, half, rise, { plaster, roof, seam }) {
  const top = eaves + rise
  // Return both cheeks into the main roof so the gable reads from the path
  // at either side of the house as well as from the front gate.
  for (const z of [0.58, -7.76]) {
    const forward = Math.sign(z)
    const cap = z + 0.18 * forward
    panel(wall, plaster, [x - half, eaves, z], [x, top, z], [x + half, eaves, z])
    for (const side of sides) {
      const edge = x + (half + 0.18) * side
      const apex = [x, top + 0.15, cap]
      const foot = [edge, eaves - 0.09, cap]
      const join = -3.58
      panel(wall, winter ? snow : roof, foot, apex, [x, apex[1], join], [edge, foot[1], join])
      rod(wall, timber, foot, apex, 0.142)
      if (winter) rod(wall, snow, [edge, eaves + 0.025, cap], [x, top + 0.27, cap], 0.099)
    }
  }
  // Return the tile courses over the cross-gable too. The lower courses
  // disappear under the main hip, leaving a continuous ridge in the round.
  box(wall, winter ? snow : seam, x, top + .161, -3.59, .119, .108, 8.74)
  if (!winter) for (const s of sides) {
    for (let i = 1; i < 13; i++) {
      const t = i / 13
      box(wall, seam, x + s * (half + .18) * t, top + .15 - (rise + .24) * t, -3.59, .055, .05, 8.63)
    }
  }
}

function rose(wall, light, x, y, z, radius, trim) {
  const ring = (p, colour, r, depth) => {
    cyl(p, colour, x, y, z + depth, r, r, 0.09, 28).rotation.x = PI / 2
  }
  ring(wall, trim, radius, 0)
  ring(wall, timber, radius * 0.86, 0.05)
  ring(light, 0xffc66b, radius * 0.74, 0.09)
  for (let i = 0; i < 4; i++) {
    box(wall, timber, x, y, z + 0.15, 1.5 * radius, 0.055, 0.045).rotation.z = i * PI / 4
  }
  ball(wall, gold, x, y, z + 0.16, 0.085)
}

function halfTimber(wall, light, winter, finish) {
  gable(wall, winter, 0, 3.17, 3.47, finish)
  for (const side of sides) {
    for (const x of [2.55, 3.42, 5.67, 6.46]) {
      box(wall, timber, side * x, 4.77, x < 3 ? 0.38 : 0.047, 0.16, 6.9, 0.12)
    }
    for (const y of [1.38, 4.76]) {
      for (const x of [2.69, 5.74]) {
        rod(wall, timber, [side * x, y, 0.09], [side * (x + 0.71), y + 3.13, 0.09], 0.09)
      }
    }
    for (const x of [1.06, 1.99]) {
      const h = 3.42 - x * 1.07
      for (const z of [0.63, -7.81]) box(wall, timber, x * side, eaves + h / 2, z, 0.14, h, 0.1)
    }
    for (const z of [0.64, -7.82])
      rod(wall, timber, [side * 3.04, eaves, z], [side * 1.07, eaves + 1.48, z], 0.089)
  }
  for (const y of [1.39, 4.76, 7.99]) box(wall, timber, 0, y, 0.26, 13.45, 0.16, 0.12)
  for (const z of [0.63, -7.81]) {
    box(wall, timber, 0, eaves + 1.72, z, 0.16, 3.47, 0.12)
    box(wall, timber, 0, eaves + 1.52, z, 3.65, 0.14, 0.12)
  }
  rose(wall, light, 0, 8.98, 0.72, 0.61, finish.trim)
}

function gothic(wall, light, winter, { plaster: ashlar, trim, roof }) {
  const cap = winter ? snow : trim
  // A stepped west gable and an eastern watch tower. Depth lets the player
  // see the crenellations turn the corner from the orchard.
  for (let i = 0; i < 5; i++) {
    const width = 5.3 - i * 1.05
    const y = eaves + i * 0.56
    box(wall, ashlar, -3.93, y + 0.28, 0.05, width, 0.57, 1.04)
    box(wall, cap, -3.93, y + 0.55, 0.05, width + 0.14, 0.112, 1.24)
  }
  rose(wall, light, -3.93, 9.2, 0.7, 0.68, trim)
  const x = 4.75, z = -1.42
  box(wall, ashlar, x, 9.74, z, 3.63, 3.82, 3.81)
  for (const y of [8.14, 10.97, 11.57]) box(wall, trim, x, y, z, 3.92, 0.18, 4.07)
  box(wall, winter ? snow : roof, x, 11.69, z, 3.57, 0.066, 3.73)
  for (const s of sides) {
    for (let i = -2; i <= 2; i++) {
      const merlon = (u, v) => {
        box(wall, ashlar, u, 11.97, v, 0.49, 0.66, 0.49)
        box(wall, cap, u, 12.32, v, 0.54, 0.093, 0.54)
      }
      merlon(x + 0.84 * i, z + 1.75 * s)
      if (Math.abs(i) < 2) merlon(x + 1.68 * s, z + 0.88 * i)
    }
    const u = x + 0.56 * s
    for (const face of sides) {
      const faceZ = z + face * 1.927
      const glass = faceZ + face * .073
      box(wall, timber, u, 9.39, faceZ, 0.81, 1.52, 0.12)
      box(light, 0xf8ac60, u, 9.39, glass, 0.55, 1.3, 0.05)
      panel(light, 0xffbf5c, [u - 0.275, 10.04, glass], [u, 10.52, glass], [u + 0.275, 10.04, glass])
      box(wall, timber, u, 9.39, glass + face * .03, 0.05, 1.43, 0.05)
      for (const k of sides) rod(wall, trim, [u + k * 0.41, 10.06, glass], [u, 10.65, glass], 0.072)
    }
    for (const v of [z - 0.64, z + 0.64]) {
      box(wall, timber, x + s * 1.82, 9.47, v, 0.15, 1.32, 0.32)
      box(light, 0xffaf68, x + s * 1.9, 9.47, v, 0.04, 1.23, 0.14)
    }
    for (const u of [2.68, 6.43]) {
      for (let i = 0; i < 13; i++) {
        box(wall, i % 2 ? trim : ashlar, s * u, 1.63 + i * 0.49, 0.18, i % 2 ? 0.37 : 0.54, 0.45, 0.16)
      }
    }
  }
}

function mansard(wall, light, winter, { plaster, roof, trim }) {
  // A curved pediment above the projecting central bay. The centre
  // dormers are replaced with a single circular fanlight.
  for (let i = 0; i < 24; i++) {
    function arc(j, z) {
      const a = PI * j / 24
      return [2.57 * Math.cos(a), eaves + 2.08 * Math.sin(a), z]
    }
    panel(wall, plaster, [0, eaves, 0.71], arc(i, 0.71), arc(i + 1, 0.71))
    panel(wall, winter ? snow : roof, arc(i, 0.71), arc(i + 1, 0.71), arc(i + 1, -1.57), arc(i, -1.57))
    rod(wall, trim, arc(i, 0.77), arc(i + 1, 0.77), 0.117)
  }
  rose(wall, light, 0, 9.07, 0.81, 0.7, trim)
  for (const s of sides) {
    for (const x of [2.51, 6.21]) {
      cyl(wall, trim, s * x, 4.64, 0.34, 0.125, 0.167, 6.48)
      for (const y of [1.48, 4.76, 7.77]) box(wall, trim, s * x, y, 0.37, 0.49, 0.25, 0.45)
    }
    for (const x of [1.96, 2.47]) {
      cyl(wall, trim, s * x, 8.59, 0.66, 0.08, 0.12, 0.81)
      ball(wall, gold, s * x, 9.06, 0.66, 0.17)
    }
  }
}

function baltic(wall, light, winter, finish) {
  const { plaster: brick, trim } = finish
  gable(wall, winter, 3.66, 3.08, 3.05, finish)
  for (const s of sides) {
    const x = 3.66 + s * 0.48
    for (const face of sides) {
      const z = face > 0 ? .63 : -7.81
      box(wall, trim, x, 9.06, z, 0.79, 1.39, 0.14)
      box(light, 0xfdb85c, x, 9.06, z + face * .08, 0.6, 1.16, 0.03)
      box(wall, timber, x, 9.27, z + face * .12, 0.66, 0.062, 0.04)
    }
  }
  for (const y of [1.7, 4.43, 7.53]) {
    box(wall, trim, 0, y, 0.045, 13.2, 0.113, 0.1)
    box(wall, trim, 0, y, 0.41, 5.2, 0.113, 0.1)
    for (const s of sides) box(wall, trim, s * 6.61, y, -3.72, 0.08, 0.113, 7.44)
  }
  for (let i = 0; i < 39; i++) {
    box(wall, i % 2 ? trim : brick, (i - 19) * 0.341, 7.74, 0.43, 0.31, 0.16, 0.11)
  }
  for (const y of [2.95, 6.17]) {
    for (const s of sides) {
      const x = -4.54 + 1.36 * s
      box(wall, trim, x, y, 0.018, 0.72, 2.28, 0.14)
      box(light, 0xffb862, x, y, 0.096, 0.54, 2.07, 0.04)
      for (const dy of [0.23, 0.98]) box(wall, timber, x, y + dy, 0.125, 0.58, 0.071, 0.047)
    }
  }
}

// A broad, fluted hanging with separate folds in each stripe, a pointed
// hem, metallic piping and a tassel. Keep the cloth clear of the masonry.
function hanging(wall, x, colors, anchor = .02) {
  const width = 1.02, count = 18
  const point = (i, bottom) => {
    const u = i / count - .5
    const fold = .067 * Math.cos(i * PI / 3)
    return [x + width * u, bottom ? 4.93 + .86 * Math.abs(u) : 7.59, .507 + fold * (bottom ? 1 : .65)]
  }
  rod(wall, timber, [x - .63, 7.67, .5], [x + .63, 7.67, .5], .049)
  for (const s of sides) {
    ball(wall, gold, x + s * .635, 7.67, .5, .079)
    rod(wall, timber, [x + s * .41, 7.67, anchor], [x + s * .41, 7.67, .5], .04)
    const i = s > 0 ? count : 0
    rod(wall, gold, point(i, false), point(i, true), .021)
  }
  for (let i = 0; i < count; i++) {
    const a = point(i, false), b = point(i + 1, false)
    const c = point(i + 1, true), d = point(i, true)
    panel(wall, colors[Math.floor(3 * i / count)], a, b, c, d)
    rod(wall, gold, d, c, .019)
    if (i % 3 === 1) box(wall, gold, a[0], 7.625, a[2], .062, .159, .054)
  }
  const [u, y, z] = point(count / 2, true)
  ball(wall, gold, u, y - .035, z, .048)
  cyl(wall, gold, u, y - .141, z, .03, .075, .16)
}

export function houseDetails(wall, light, design, winter, finish) {
  const style = design.house
  const decorate = [halfTimber, gothic, mansard, baltic][style - 1]
  decorate?.(wall, light, winter, finish)
  // The portico's inner column stands in front of the usual plaque.
  if (style === 5) houseShield(wall, 2.43, 3.04, .565, .62, design)
  else houseShield(wall, 2.09, 3.04, .43, .62, design)
  if (design.banners === 3) return
  // Hang outside the chalet's balustrade and the projecting modern glazing.
  const rail = style >= 6 ? group(wall, 0, style === 6 ? .08 : 0, style === 6 ? .48 : .22) : wall
  for (const s of sides) {
    if (style === 4 && s < 0) continue // Leave the narrow hall windows clear.
    const x = s * (style === 5 ? 3.26 : 3.03)
    if (design.banners === 2) {
      hanging(rail, x, design.colors, rail === wall ? .02 : -.5)
      continue
    }
    if (style >= 5) rod(rail, timber, [x, 7.21, -.5], [x, 7.21, .24], .042)
    box(rail, timber, x, 7.21, 0.24, 0.78, 0.08, 0.11)
    for (let i = 0; i < 3; i++) {
      const u = x + (i - 1) * 0.187
      box(rail, design.colors[i], u, 6.34, 0.238, 0.187, 1.69, 0.058)
      panel(rail, design.colors[i], [u - 0.094, 5.5, 0.25], [u, 5.29, 0.25], [u + 0.094, 5.5, 0.25])
    }
  }
}
