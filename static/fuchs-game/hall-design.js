import * as T from './vendor/three.module.min.js'
import { PI, sides, gold, silver, group, box, cyl, rod, panel, ball, line, bake } from './models.js'
import { houseShield } from './shield.js'
import { houses } from './config.js'

const floorDefault = '#915532', woodDefault = '#663822'
export function interiorColors(design = {}) {
  return {
    wall: design.wall ?? houses[0].wall,
    floor: design.floor ?? floorDefault,
    wood: design.wood ?? woodDefault,
    cloth: design.cloth ?? design.colors?.[0] ?? houses[0].colors[0],
  }
}

const tone = (color, fraction) => new T.Color(color).multiplyScalar(fraction)
const highlight = (color, fraction) => new T.Color(color).lerp(new T.Color(0xffdfac), fraction)

// Keep the original game swatches exactly, including their board variations.
// One stain picker controls recesses, flat panels and the raised mouldings.
export function timberColors(room) {
  const floor = room?.floor ?? floorDefault, wood = room?.wood ?? woodDefault
  const pine = floor.toLowerCase() === floorDefault
  const original = wood.toLowerCase() === woodDefault
  return {
    boards: pine ? [0x864c2c, 0x915532, 0x975934, 0x995d38]
      : [tone(floor, .79), floor, highlight(floor, .022), highlight(floor, .042)],
    underlay: pine ? 0x80482a : tone(floor, .57),
    wood: original ? 0x663822 : wood,
    oak: original ? 0xa66637 : highlight(wood, .19),
    walnut: original ? 0x372021 : tone(wood, .32),
    tabletop: original ? [0x905330, 0x9e5e37] : [highlight(wood, .09), highlight(wood, .13)],
  }
}

const linen = 0xffe7ac, brass = 0xaa6228, glint = 0xffda82

// Fade each footprint out to zero at its edge. Contact shadows and candle
// haloes share one transparent pass, without shadow maps or sprite textures.
function poolsOfLight() {
  const positions = [], colors = [], indices = []
  function pool(x, y, z, w, h, opacity, color = 0x160b16, upright = false) {
    const tint = new T.Color(color)
    const center = positions.length / 3
    positions.push(x, y, z)
    colors.push(tint.r, tint.g, tint.b, opacity)
    for (let i = 0; i < 16; i++) {
      const angle = i * PI / 8, v = h * Math.sin(angle)
      positions.push(x + w * Math.cos(angle), y + (upright ? v : 0), z - (upright ? 0 : v))
      colors.push(tint.r, tint.g, tint.b, 0)
      indices.push(center, center + 1 + i, center + 1 + (i + 1) % 16)
    }
  }
  function addTo(parent) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
    geo.setIndex(indices)
    const material = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
    parent.add(new T.Mesh(geo, material))
  }
  return { pool, addTo }
}

// A small cutaway of the long hall. Coordinates and materials follow the
// playable room, with the feast and its crest brought closer together.
export function hallModel(parent, matte, design) {
  const room = interiorColors(design)
  const { wood, oak, walnut, boards, underlay, tabletop } = timberColors(room)
  const shell = new T.Group(), glow = new T.Group()
  const { pool, addTo } = poolsOfLight()
  const back = -2.35

  // Two stepped edges and a brass pinstripe around the plinth.
  box(shell, walnut, 0, -.26, 0, 7.12, .14, 5.12)
  box(shell, wood, 0, -.15, 0, 7, .14, 5)
  box(shell, gold, 0, -.17, 0, 7.016, .025, 5.016)
  box(shell, underlay, 0, -.07, 0, 7.04, .1, 5.04)
  for (let i = 0; i < 24; i++) {
    const x = (i - 11.5) * 7 / 24
    let z = -2.5
    for (let j = 0; z < 2.5; j++) {
      const end = Math.min(2.5, z + (j ? 2.05 : .55 + (i * 3 % 5) * .32))
      const color = boards[(i * 7 + j) % 4]
      box(shell, color, x, -.015, (z + end) / 2, .284, .03, end - z - .012)
      z = end
    }
  }

  function wall(x, z, angle, width, full = true) {
    const g = group(shell, x, 0, z)
    g.rotation.y = angle
    if (full) {
      box(g, room.wall, 0, 1.8, 0, width, 3.6, .18)
      box(g, walnut, 0, 3.48, .035, width, .16, .29)
      box(g, wood, 0, 3.63, .035, width + .06, .16, .36)
      box(g, oak, 0, 3.55, .19, width, .038, .09)
      for (let i = 0; i < width / .32 - .5; i++)
        box(g, oak, .16 + i * .32 - width / 2, 3.37, .13, .1, .1, .115)
      // The reverse is visible during a full turn of the model.
      const bays = Math.round(width / 1.75), span = (width - .13) / bays
      for (const y of [.12, 1.03, 3.47]) box(g, wood, 0, y, -.12, width, .16, .08)
      for (let i = 0; i <= bays; i++) {
        const u = (i - bays / 2) * span
        box(g, wood, u, 1.8, -.118, .13, 3.6, .08)
        if (i < bays) for (const s of sides)
          box(g, wood, u + span / 2 + s * (span / 2 - .33), 3.13, -.12, .09, .89, .07).rotation.z = s * PI / 4
      }
    }
    box(g, walnut, 0, .54, .055, width, 1.08, .235)
    const n = Math.round(width / .53), step = width / n
    for (let i = 0; i < n; i++) {
      const u = (i + .5) * step - width / 2
      box(g, wood, u, .54, .18, step - .025, .86, .04)
      box(g, tone(wood, .73), u, .54, .203, step - .13, .69, .012)
      box(g, wood, u, .54, .215, step - .17, .64, .014)
    }
    for (const y of [.08, 1.04]) {
      box(g, wood, 0, y, .125, width, .12, .24)
      box(g, oak, 0, y + .068, .125, width, .036, .28)
    }
  }
  wall(0, back, 0, 6.96)
  wall(-3.39, -.36, PI / 2, 3.98)
  wall(3.39, -1.54, -PI / 2, 1.62, false)
  function post(x, z, h) {
    box(shell, wood, x, h / 2, z, .24, h, .24)
    for (const y of [.14, h - .14]) {
      box(shell, walnut, x, y, z, .31, .23, .31)
      box(shell, oak, x, y, z, .32, .096, .32)
      box(shell, gold, x, y + .067, z, .315, .017, .315)
    }
    box(shell, oak, x, h, z, .34, .075, .34)
  }
  for (const side of sides) post(side * 3.34, back + .08, 3.69)
  post(-3.34, 1.61, 3.69)
  post(3.34, -.73, 1.17)

  // Two arched windows, seen through the leaded glass at dusk.
  function windowAt(x, exterior = false) {
    const z = back + (exterior ? -.136 : .135)
    const g = group(shell, x, 1.29, z)
    const sky = group(glow, x, 1.29, z)
    if (exterior) g.rotation.y = sky.rotation.y = PI
    const radius = .43, rise = 1.27
    box(sky, 0x477da1, 0, rise / 2, 0, radius * 2, rise, .024)
    box(sky, 0x769fc1, 0, .415, .014, radius * 2, .83, .008)
    box(sky, 0xf6b473, 0, .2, .02, radius * 2, .4, .008)
    for (let i = 0; i < 9; i++) {
      const h = .08 + .11 * Math.abs(Math.sin(i * 5 + x))
      box(sky, 0x283853, (i - 4) * .095, h / 2, .03, .097, h, .01)
    }
    const arc = i => [radius * Math.cos(i * PI / 10), rise + radius * Math.sin(i * PI / 10), .012]
    for (let i = 0; i < 10; i++) {
      panel(sky, i % 2 ? 0x365985 : 0x426b91, [0, rise, .012], arc(i), arc(i + 1))
      rod(g, walnut, arc(i), arc(i + 1), .07)
      if (i % 2) rod(g, brass, [0, rise, .04], arc(i), .016)
    }
    for (const side of sides) box(g, walnut, side * radius, rise / 2, .046, .101, rise, .13)
    for (const y of [.405, .83, rise]) box(g, walnut, 0, y, .052, .87, .044, .049)
    for (const u of [-.21, 0, .21]) box(g, walnut, u, rise / 2, .055, .029, rise, .046)
    ball(g, gold, 0, rise, .091, .065)
    box(g, walnut, 0, -.04, .078, 1.09, .1, .28)
    box(g, oak, 0, .017, .085, 1.14, .046, .3)
  }

  // Pleated standards retain the three house colours even with a custom cloth.
  for (const side of sides) {
    windowAt(side * 2.48)
    windowAt(side * 2.48, true)
    const banner = group(shell, side * 1.34, 3.16, back + .215)
    rod(banner, gold, [-.47, 0, 0], [.47, 0, 0], .025)
    for (const s of sides) ball(banner, gold, s * .47, 0, 0, .053)
    const tip = i => [(i - 3) * .112, -1.39 - Math.abs(i - 3) * .095, i % 2 ? .11 : .04]
    for (let i = 0; i < 6; i++) {
      const a = tip(i), b = tip(i + 1)
      panel(banner, design.colors[i >> 1], [a[0], 0, .01], a, b, [b[0], 0, .01])
      rod(banner, gold, a, b, .014)
    }
    for (const i of [0, 6]) {
      const [x, y, z] = tip(i)
      ball(banner, gold, x, y, z, .035)
      cyl(banner, gold, x, y - .074, z, .018, .046, .103)
    }
    const hilt = group(shell, side * .65, 1.7, back + .16)
    hilt.rotation.z = side * .82
    rod(hilt, silver, [0, 0, 0], [0, 1.95, 0], .04, .008)
    rod(hilt, walnut, [0, -.25, 0], [0, 0, 0], .032)
    rod(hilt, gold, [-.17, 0, 0], [.17, 0, 0], .031)
    ball(hilt, gold, 0, -.255, 0, .059)
  }
  houseShield(shell, 0, 2.29, back + .24, 1.2, design)

  // Pendulum clock in the return wall.
  const clock = group(shell, -3.27, 2.56, -.32)
  clock.rotation.y = PI / 2
  box(clock, walnut, 0, -.36, .088, .65, 1.46, .22)
  for (const y of [.39, -.386, -1.07]) box(clock, oak, 0, y, .11, .8, .075, .31)
  rod(clock, gold, [0, -.39, .209], [.08, -.89, .209], .018)
  ball(clock, gold, .08, -.89, .21, .113, .113, .04)
  for (const [radius, color, z] of [[.33, gold, .22], [.287, linen, .248]])
    cyl(clock, color, 0, 0, z, radius, radius, .043, 28).rotation.x = PI / 2
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6
    ball(clock, brass, Math.sin(a) * .239, Math.cos(a) * .239, .272, .019)
  }
  for (const [x, y] of [[-.16, .078], [.12, .18]]) rod(clock, walnut, [0, 0, .28], [x, y, .28], .016)

  // High table, front benches and upholstered chairs.
  pool(0, .003, -.12, 3.21, 1.67, .82)
  const table = group(shell, 0, .94, 0)
  box(table, walnut, 0, -.094, 0, 4.77, .14, 1.27)
  box(table, room.cloth, 0, -.026, 0, 4.81, .052, 1.31)
  for (const side of sides) {
    for (const end of sides) {
      box(table, walnut, end * 2.2, -.51, side * .48, .14, .86, .14)
      pool(end * 2.2, .003, side * .48, .41, .32, .78)
    }
    const bench = group(shell, side * 1.31, 0, 1.37)
    pool(side * 1.31, .003, 1.37, 1.38, .52, .58)
    for (const end of sides) {
      pool(side * 1.31 + end * .71, .003, 1.37, .36, .51, .84)
      box(bench, wood, end * .71, .23, 0, .134, .46, .38)
      box(bench, walnut, end * .71, .067, 0, .19, .134, .48)
      box(bench, tabletop[end < 0 ? 0 : 1], 0, .478, end * .12, 1.93, .092, .231)
    }
    box(bench, walnut, 0, .22, 0, 1.72, .092, .083)
    box(bench, wood, 0, .403, 0, 1.89, .067, .41)
    box(bench, gold, 0, .417, .21, 1.87, .016, .015)
  }
  for (let i = -2; i <= 2; i++) {
    const seat = group(shell, i * .94, 0, -1.01)
    pool(i * .94, .003, -1.01, .79, .8, .74)
    const h = i ? 1.32 : 1.52
    box(seat, wood, 0, .51, 0, .7, .098, .63)
    box(seat, wood, 0, (h + .51) / 2, -.274, .665, h - .51, .082)
    box(seat, room.cloth, 0, h - .338, -.225, .53, .53, .092)
    box(seat, walnut, 0, h, -.274, .76, .097, .134)
    for (const s of sides) {
      ball(seat, gold, s * .297, h + .088, -.274, .054)
      for (const t of sides) box(seat, wood, s * .264, .25, t * .23, .072, .5, .072)
    }
  }
  const fold = i => [(i - 12) * .2, -.68 - Math.sin(i * PI / 6) ** 2 * .075, i % 2 ? .736 : .66]
  for (let i = 0; i < 24; i++) {
    const a = fold(i), b = fold(i + 1)
    const hem = ([x, y, z]) => [x, y + .061, z]
    panel(table, tone(room.cloth, i % 2 ? .77 : .58), [a[0], -.005, .656], a, b, [b[0], -.005, .656])
    rod(table, gold, hem(a), hem(b), .013)
  }
  box(table, gold, 0, -.074, .671, 4.8, .026, .016)
  for (let i = -2; i <= 2; i++) {
    const mark = group(table, i * .8, -.332, .713)
    for (const s of sides) {
      panel(mark, glint, [0, s * .139, 0], [.046, 0, 0], [0, 0, .023], [-.046, 0, 0])
      for (const h of [-.046, .046]) ball(mark, gold, s * .087, h, 0, .016)
    }
  }

  function candle(x, y, z, h) {
    const g = group(shell, x, y, z)
    cyl(g, brass, 0, .033, 0, .105, .156, .066)
    cyl(g, gold, 0, .16, 0, .031, .057, .21)
    cyl(g, gold, 0, .273, 0, .111, .04, .072)
    cyl(g, linen, 0, .31 + h / 2, 0, .046, .052, h)
    ball(glow, 0xff9f2f, x, y + h + .413, z, .068, .137, .068)
    ball(glow, 0xfff8b5, x, y + h + .392, z, .049, .081, .085)
    pool(x, y + h + .404, z + .027, .423, .426, .29, 0xff9625, true)
    pool(x, y + h + .404, z + .038, .223, .238, .47, 0xffbf50, true)
  }
  for (const side of sides) {
    candle(side * 2.48, 1.33, -1.985, .18)
    candle(side * 1.86, .94, -.075, .398)
    candle(side * .75, .94, -.16, .26)
    for (const [x, z] of [[1.86, -.075], [.75, -.16]]) {
      pool(side * x, .942, z, .52, .456, .26, 0xffad48)
      pool(side * x, .942, z, .252, .202, .75)
    }
    pool(side * 1.36, .942, -.32, .25, .2, .64)
    const bottle = group(table, side * 1.36, 0, -.32)
    cyl(bottle, 0x174837, 0, .194, 0, .103, .11, .388)
    cyl(bottle, 0x205d45, 0, .443, 0, .043, .103, .11)
    cyl(bottle, 0x174837, 0, .55, 0, .043, .043, .116)
    cyl(bottle, gold, 0, .62, 0, .051, .053, .049)
    cyl(bottle, linen, 0, .21, 0, .111, .113, .163)
    ball(bottle, design.colors[2], 0, .21, .11, .046, .054, .012)
    for (const offset of [1.01, 2.04]) {
      const mug = group(table, side * offset, 0, .326)
      pool(side * offset, .942, .326, .268, .231, .65)
      mug.rotation.y = side * .28 + (offset > 2 ? PI : 0)
      line(mug, glint, [[.108, .27, 0], [.214, .244, 0], [.214, .113, 0], [.105, .091, 0]], .024)
      cyl(mug, 0xd78117, 0, .16, 0, .128, .123, .31)
      for (const y of [.03, .273]) cyl(mug, glint, 0, y, 0, .136, .136, .037)
      cyl(mug, 0xfff3d9, 0, .332, 0, .134, .134, .078)
      ball(mug, 0xfff3d9, .025, .362, 0, .126, .056, .122)
      ball(mug, 0xfff3d9, -.039, .315, .121, .051, .078, .04)
    }
  }
  pool(0, .942, .216, .602, .417, .83)
  const book = group(table, 0, .022, .216)
  book.rotation.y = .215
  box(book, 0x521e15, 0, 0, 0, .758, .043, .52)
  for (const s of sides) {
    const page = group(book, s * .177, .053, 0)
    page.rotation.z = s * .123
    box(page, linen, 0, 0, 0, .343, .056, .48)
    for (let i = 0; i < 8; i++) box(page, 0x663822, 0, .03, -.153 + i * .044, i % 4 ? .224 : .148, .003, .011)
  }
  box(book, design.colors[2], .079, .091, .127, .029, .008, .333)

  const roomMesh = bake(shell), lamps = bake(glow)
  roomMesh.material = matte
  lamps.material = new T.MeshBasicMaterial({ vertexColors: true })
  parent.add(roomMesh, lamps)
  addTo(parent)
}
