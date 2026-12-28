import { edition } from './edition.js'
import { houseFinish, houseDetails } from './architecture.js'
import { elevations } from './house-exterior.js'
import * as T from './vendor/three.module.min.js'
import { PI, sides, group, put, box, cyl, rod, panel, ball, bake, gold } from './models.js'
import { colours } from './regalia.mjs'
import { ground } from './garden.mjs'
import { scenery } from './scenery.js'

const stone = 0xe9d9bd,
  limestone = 0xfff1d7,
  slate = 0x383949,
  oak = 0x573329,
  iron = 0x282837

function windowBay(wall, light, x, y, z, arch, glow, ledge) {
  const width = arch ? 1.85 : 1.48
  box(wall, oak, x, y, z, width + 0.19, 2.12, 0.12)
  box(light, glow, x, y, z + 0.062, width, 1.95, 0.025)
  if (arch) {
    for (let i = 0; i < 12; i++) {
      const rim = (j) => [x + 0.94 * Math.cos((j * PI) / 12), y + 0.96 + 0.91 * Math.sin((j * PI) / 12), z + 0.082]
      const middle = [x, y + 0.96, z + 0.082]
      panel(light, glow, middle, rim(i), rim(i + 1))
      rod(wall, ledge, rim(i), rim(i + 1), 0.105)
      if (i % 3 === 0) rod(wall, oak, middle, rim(i), 0.036)
    }
  } else box(wall, ledge, x, y + 1.13, z, width + 0.4, 0.14, 0.24)
  for (const k of sides) box(wall, ledge, x + k * (width / 2 + 0.14), y, z, 0.12, 2.18, 0.155)
  box(wall, ledge, x, y - 1.14, z, width + 0.53, 0.18, 0.36)
  for (const k of [0.23, 0.98]) box(wall, oak, x, y + k, z + 0.093, width, 0.083, 0.053)
  for (const k of sides) box(wall, oak, x + k * width * 0.162, y, z + 0.094, 0.05, 2, 0.063)
}

// A projecting centre bay, rusticated plinth and four dormers based on
// Welecja's prewar photograph. The garden elevation is an interpretation.
function originalWalls(wall, light, winter, plaster, ledge) {
  box(wall, plaster, 0, 4.4, -3.72, 13.2, 7.7, 7.44)
  box(wall, 0xa59582, 0, 0.41, -3.74, 13.32, 1.75, 7.61)
  // Return both cornices around the sides. The uphill elevation has
  // shuttered windows and flower boxes facing the old orchard.
  for (const y of [1.32, 4.74, 7.89, 8.13])
    box(wall, ledge, 0, y, -3.93, 13.55, 0.15, 7.88)
  for (const s of [-1, 0, 1]) {
    const face = (parent) => {
      const g = group(parent, s * 6.6, 0, s ? -3.72 : -7.44)
      g.rotation.y = s ? s * PI / 2 : PI
      return g
    }
    const facade = face(wall), panes = face(light)
    for (const x of s ? [-1.76, 1.76] : [-4.56, -1.5, 1.5, 4.56]) {
      windowBay(facade, panes, x, 6.15, 0.05, false, x < 0 ? 0x526581 : 0xfcb765, ledge)
      windowBay(facade, panes, x, 2.92, 0.05, !s && Math.abs(x) < 2, 0xffca70, ledge)
      box(facade, 0x29544b, x, 1.83, 0.28, 1.89, 0.35, 0.45)
      if (winter) box(facade, 0xf1f6ff, x, 2.15, 0.34, 1.98, 0.16, 0.49)
      for (let j = 0; j < 11; j++) {
        const u = x + (j - 5) * 0.16
        ball(facade, 0x38734e, u, 2.04, 0.37, 0.18, 0.14, 0.16)
        if (!winter) ball(facade, j % 3 ? 0xf18885 : 0xffe6ca, u, 2.12 + Math.sin(j * 3) * 0.08, 0.46, 0.098)
      }
      for (const k of sides) {
        const u = x + k * 1.15
        box(facade, 0x2e524b, u, 6.16, 0.11, 0.42, 2.05, 0.12)
        for (let j = 0; j < 8; j++) box(facade, 0x477061, u, 5.34 + j * 0.226, 0.186, 0.34, 0.07, 0.068)
      }
    }
  }
  box(wall, plaster, 0, 4.42, 0.16, 5.2, 7.7, 0.45)
  for (let i = 0; i < 5; i++) box(wall, 0xa59582, 0, i * 0.31 - 0.09, -0.75, 13.4, 0.294, 2.42)
  for (const y of [1.32, 4.74, 7.89, 8.13]) {
    box(wall, ledge, 0, y, -0.08, 13.6, 0.15, 0.55)
    box(wall, ledge, 0, y, 0.37, 5.44, 0.15, 0.43)
  }
}

export function house(scene, matte, winter, design = edition.classic ? null : edition.design) {
  const preview = arguments.length > 3
  const style = design?.house ?? 0
  const finish = design && houseFinish(design)
  const plaster = finish?.plaster ?? stone
  const ledge = finish?.trim ?? limestone
  const roofColor = finish?.roof ?? slate
  const wall = group(scene), light = group(scene)
  const build = elevations[style]
  if (build) build(wall, light, winter, finish, windowBay)
  else originalWalls(wall, light, winter, plaster, ledge)

  // Keep the doorway, stair rails and all eight treads aligned with the walk.
  const modern = style === 7 || style === 8
  const frame = modern ? roofColor : oak
  for (const k of sides) {
    if (!build) {
      windowBay(wall, light, k * 4.54, 2.95, 0.047, false, 0xffbc61, ledge)
      windowBay(wall, light, k * 4.54, 6.17, 0.047, false, k > 0 ? 0xf9aa63 : 0x59657d, ledge)
      windowBay(wall, light, k * 1.2, 5.78, 0.42, true, 0xffdb8d, ledge)
    }
    box(wall, frame, k * 0.666, 2.9, 0.52, 1.32, 3.08, 0.22)
    box(light, 0xffd277, k * 0.665, 3.14, 0.639, 1.08, 2.3, 0.036)
    if (modern) box(wall, frame, k * .665, 3.83, .688, 1.11, .065, .065)
    else {
      for (const y of [2.78, 3.55]) box(wall, oak, k * 0.665, y, 0.688, 1.11, 0.065, 0.065)
      box(wall, oak, k * 0.665, 3.12, 0.683, 0.054, 2.31, 0.06)
    }
    box(wall, gold, k * 0.159, 2.59, 0.732, 0.061, 0.37, 0.08)
    box(wall, ledge, k * 1.57, 2.95, 0.52, 0.31, 3.15, 0.4)
    for (const z of [0.87, 2.24]) {
      const h = z > 1 ? 1 : 2.15
      box(wall, oak, k * 1.49, h / 2, z, 0.17, h, 0.17)
      ball(wall, gold, k * 1.49, h + 0.085, z, 0.132)
    }
    rod(wall, oak, [k * 1.49, 2.16, 0.87], [k * 1.49, 1, 2.24], 0.085)
    for (let i = 0; i < 6; i++) cyl(wall, oak, k * 1.49, 0.71 + i * 0.17, 2.05 - i * 0.184, 0.041, 0.064, 0.88)
    if (build || (style === 2 && k > 0)) continue
    // Keep the chimney cap clear of the Baltic wing's higher ridge.
    const stack = style === 4 && k > 0 ? 5.28 : k * 4.12
    box(wall, 0xb9a797, stack, 9.91, -3.64, 0.84, 2.47, 1.36)
    box(wall, roofColor, stack, 11.14, -3.64, 0.99, 0.18, 1.51)
    if (winter) box(wall, 0xeef7ff, stack, 11.27, -3.64, 1.09, 0.13, 1.64)
  }
  for (let i = 0; i < 8; i++) {
    box(wall, 0x825232, 0, i * 0.195 - 0.13, 2.18 - i * 0.194, 2.96, 0.205, 0.255)
    box(wall, 0xc98e5d, 0, i * 0.195 - 0.038, 2.18 - i * 0.194, 3.07, 0.052, 0.289)
  }
  if (!modern) box(wall, ledge, 0, 4.51, 0.58, 3.71, 0.21, 0.65)
  if (!build) originalRoof(wall, light, winter, style, plaster, roofColor, finish)
  if (!design) {
    // The number tile beside the doors.
    const tile = document.createElement('canvas')
    tile.width = tile.height = 128
    const ctx = tile.getContext('2d')
    ctx.fillStyle = '#134268'
    ctx.fillRect(0, 0, 128, 128)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#fff9e3'
    ctx.font = 'bold 88px Georgia'
    ctx.fillText('4', 64, 81)
    ctx.font = 'bold 19px sans-serif'
    ctx.fillText('Fuchs!', 64, 110)
    const map = new T.CanvasTexture(tile)
    map.colorSpace = T.SRGBColorSpace
    put(wall, new T.Mesh(new T.PlaneGeometry(0.625, 0.625), new T.MeshBasicMaterial({ map })), 2.12, 3.04, 0.406)
  } else houseDetails(wall, light, design, winter, finish)
  // The garden updates its cell index on each camera change. A rotating
  // studio object has no such selector and always draws the full mesh.
  const glass = new T.MeshBasicMaterial({ vertexColors: true })
  if (preview) {
    bake(wall).material = matte
    bake(light).material = glass
  } else {
    scenery(wall, matte)
    scenery(light, glass)
  }
  return design?.flag === 3 ? () => {} : flag(scene, matte, design)
}

function originalRoof(wall, light, winter, style, plaster, roofColor, finish) {
  const roof = style && style !== 3 ? [
    [8.24, 6.97, 0.76],
    [9.44, 5.96, -1.65],
    [10.08, 5.06, -3.62],
  ] : [
    [8.24, 6.97, 0.76],
    [9.98, 6.18, -0.19],
    [10.83, 5.1, -3.62],
  ]
  for (let i = 1; i < roof.length; i++) {
    const [y, w, z] = roof[i - 1],
      [top, width, back] = roof[i]
    const tile = winter ? (i === 1 ? 0xc3d3ec : 0xf6faff) : roofColor
    panel(wall, tile, [-w, y, z], [w, y, z], [width, top, back], [-width, top, back])
    const opposite = -7.24 - z, rear = -7.24 - back
    panel(wall, tile, [-w, y, opposite], [w, y, opposite], [width, top, rear], [-width, top, rear])
    for (const k of sides)
      panel(wall, tile, [k * w, y, z], [k * w, y, opposite], [k * width, top, rear], [k * width, top, back])
    if (winter) continue
    for (let j = 0; j < 6; j++) {
      const a = j / 6
      box(wall, finish?.seam ?? 0x555061, 0, y + (top - y) * a, z + (back - z) * a, 2 * (w + a * (width - w)), 0.06, 0.067)
      box(wall, finish?.seam ?? 0x555061, 0, y + (top - y) * a, opposite + (rear - opposite) * a, 2 * (w + a * (width - w)), 0.06, 0.067)
    }
  }
  for (const x of [-4.47, -1.5, 1.5, 4.47]) {
    if (style && style !== 3) continue
    if (winter) for (const z of style && Math.abs(x) < 2 ? [-7.24] : [-7.24, 0.011])
      box(wall, 0xf4f9ff, x, 10.17, z, 1.59, 0.16, 1.79)
    box(wall, plaster, x, 9.21, -7.24, 1.24, 1.52, 1.34)
    box(wall, roofColor, x, 10.03, -7.24, 1.51, 0.16, 1.69)
    box(light, x < 0 ? 0xffb354 : 0x56637b, x, 9.27, -7.92, 0.97, 1.04, 0.03)
    box(wall, oak, x, 9.27, -7.95, 0.054, 1.14, 0.06)
    if (style && Math.abs(x) < 2) continue
    box(wall, plaster, x, 9.21, 0.011, 1.24, 1.52, 1.34)
    box(wall, roofColor, x, 10.03, 0.011, 1.51, 0.16, 1.69)
    box(light, x < 0 ? 0xffb354 : 0x56637b, x, 9.27, 0.692, 0.97, 1.04, 0.03)
    box(wall, oak, x, 9.27, 0.715, 0.054, 1.14, 0.06)
  }
}

function flag(scene, matte, design) {
  const pole = group(scene)
  if (design?.house >= 6) {
    // The new upper storeys have no projecting bay behind the flag socket.
    box(pole, iron, -2.45, 6.3, .259, .139, .146, .555)
    ball(pole, gold, -2.45, 6.3, .512, .105)
  }
  rod(pole, iron, [-2.45, 6.3, 0.5], [-2.45, 8.71, 2.23], 0.071)
  ball(pole, gold, -2.45, 8.79, 2.27, 0.116)
  bake(pole).material = matte
  const cloth = group(scene, -2.45, 8.61, 2.16)
  const colors = design?.colors ?? colours.welecja
  // Split each stripe in half for a true central notch on the fly edge.
  // Warp in the rest coordinates so neighbouring folds never split apart.
  const swallow = design?.flag === 2
  const rows = swallow ? 6 : 3
  const point = (i, j) => {
    const v = swallow ? j / 2 : j
    const length = swallow ? .2 - .068 * (1 - Math.abs(v - 1.5) / 1.5) : .2
    return [i * length, -v * .69, -v * .49]
  }
  for (let i = 0; i < 19; i++)
    for (let j = 0; j < rows; j++)
      panel(cloth, colors[Math.floor(3 * j / rows)], point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1))
  const mesh = bake(cloth)
  mesh.material = matte
  const p = mesh.geometry.attributes.position
  const flat = p.array.slice()
  return (time) => {
    const gust = 0.72 + 0.28 * Math.sin(time * 1.38)
    for (let i = 0; i < p.count; i++) {
      const x = flat[i * 3],
        y = flat[i * 3 + 1],
        z = flat[i * 3 + 2]
      const billow = gust * Math.sin(3.2 * x - time * 5 + y * 0.58)
      p.setXYZ(
        i,
        -x * (0.77 + 0.19 * gust),
        y + x * (gust * 0.28 - 0.47 + billow * 0.06),
        z + x * (0.27 + billow * 0.13),
      )
    }
    p.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  }
}

export function fence(g, rear) {
  for (const side of sides) {
    for (let i = -15; i < 9; i++) {
      const z = i * 2 + 1,
        x = 17 * side,
        base = ground(z)
      box(g, 0x978674, x, base, z, 0.31, 0.65, 2.03)
      for (const h of [0.45, 1.48]) box(g, iron, x, base + h, z, 0.05, 0.07, 2.03)
      for (let j = 0; j < 9; j++) box(g, iron, x, base + 0.93, z - 1 + (j * 2) / 9, 0.044, 1.46, 0.043)
      box(g, 0xb3a38f, x, base + 0.71, z + 1, 0.425, 1.87, 0.425)
      box(g, stone, x, base + 1.67, z + 1, 0.51, 0.11, 0.51)
    }
    const gate = group(rear, side * 1.64, ground(18), 18.37)
    for (const h of [0.31, 1.27]) box(gate, iron, 0, h, 0, 3.28, 0.06, 0.08)
    for (let j = -6; j <= 6; j++) {
      const h = 2.32 - (j * side + 6) * 0.044,
        x = j * 0.27
      box(gate, iron, x, h * 0.5, 0, 0.041, h, 0.051)
      cyl(gate, gold, x, h, 0, 0, 0.074, 0.189)
      if (j % 2 === 0) {
        const hoop = put(gate, new T.Mesh(new T.TorusGeometry(0.231, 0.022, 3, 12)), x, h - 0.44, 0)
        hoop.userData.tint = new T.Color(iron)
      }
    }
    box(gate, stone, side * 1.8, 1.08, 0, 0.4, 2.32, 0.4)
    box(gate, 0x284e44, side * 8.6, 0.85, 0, 13.48, 2.21, 1.24)
  }
  box(g, 0x384f45, 0, ground(-30) + 0.52, -30.4, 34, 1.84, 0.86)
  for (let x = -16; x <= 16; x += 2) {
    box(g, 0xb3a38f, x, ground(-30) + 0.83, -30.1, 0.44, 2.08, 0.44)
    ball(g, stone, x, ground(-30) + 2.06, -30.1, 0.24)
  }
}
