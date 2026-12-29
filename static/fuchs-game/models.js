import { edition } from './edition.js'
import { defaultCast, styles } from './config.js'
import * as T from './vendor/three.module.min.js'
import { affiliation, colours, bandColours, isFilister } from './regalia.mjs'
import { dressCap, dressBand } from './regalia.js'
import { measurements, jacket, haircut, complexion, guestSkirt, stocking, pump } from './player-shapes.js'
export { addStandingPose } from './player-shapes.js'

export const PI = Math.PI
export const gold = 0xe7ac53,
  silver = 0xb9cbd2,
  black = 0x12141d
// The original affiliation ids also direct guest behaviour and dialogue.
// Change only their clothing and the enamel shared with the house fixtures.
const pigment = hex => parseInt(hex.slice(1), 16)
const regalia = design => design && {
  hat: design.hat, colors: design.colors.map(pigment),
  crown: design.crown, braid: design.braid, emblem: design.emblem,
}
const house = edition.classic ? null : regalia(edition.design)
export const welecja = house?.colors ?? colours.welecja
export const sides = [-1, 1]

export function put(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
export const group = (p, ...xyz) => put(p, new T.Group(), ...xyz)
// Flat facets share a lighting value. Compute the warm key, rim, fill and
// distance haze at each vertex so the fragment shader only writes a colour.
// Direct draws use the screen transfer curve. The double-vision pass needs linear colours.
export const screenPass = { value: true }
// Late candlelight warms skin and wood without obscuring the tricolours.
export const candlelight = { value: new T.Vector3(1, 1, 1) }
const matte = new T.ShaderMaterial({
  uniforms: { screenPass, candlelight },
  vertexColors: true,
  vertexShader: `
    varying vec3 lit;
    uniform bool screenPass;
    uniform vec3 candlelight;
    void main() {
      vec4 mv=modelViewMatrix*vec4(position,1.);
      vec3 n=normalize(normalMatrix*normal);
      vec3 key=mat3(viewMatrix)*vec3(.465,.814,.349);
      vec3 rim=mat3(viewMatrix)*vec3(-.514,.514,-.686);
      float sky=dot(n,viewMatrix[1].xyz)*.5+.5;
      vec3 tone=mix(vec3(.166,.117,.15),vec3(.385,.342,.257),sky);
      tone+=max(dot(n,key),0.)*vec3(.47,.329,.212);
      tone+=max(dot(n,rim),0.)*vec3(.352,.2,.086);
      tone+=max(dot(n,vec3(-.19,.25,.95)),0.)*vec3(.214,.142,.08);
      float fog=smoothstep(6.,22.,-mv.z);
      lit=mix(color*tone*candlelight,vec3(.022,.018,.024),fog*.74);
      if(screenPass){
        vec3 a=sqrt(lit);
        lit=max(vec3(0.),a*.662+sqrt(a)*.684-sqrt(sqrt(a))*.323-.022*lit);
      }
      gl_Position=projectionMatrix*mv;
    }`,
  fragmentShader: `
    varying vec3 lit;
    void main(){
      gl_FragColor=vec4(lit,1.);
    }`,
})
const unitBox = new T.BoxGeometry()
export const fabric = (parent, geometry) => put(parent, new T.Mesh(geometry, matte))
const unitBall = new T.IcosahedronGeometry(1, 0)
const unitRound = new T.DodecahedronGeometry(1, 0)
const fleck = new T.OctahedronGeometry(1)
function shape(p, geometry, color, x, y, z, w = 1, h = 1, d = 1) {
  const mesh = put(p, new T.Mesh(geometry, matte), x, y, z)
  mesh.scale.set(w, h, d)
  mesh.userData.tint = new T.Color(color)
  return mesh
}
export const box = (p, c, x, y, z, w, h, d) => shape(p, unitBox, c, x, y, z, w, h, d)
export const ball = (p, c, x, y, z, w, h = w, d = w, round = false) =>
  shape(p, Math.max(w, h, d) < 0.068 ? fleck : round ? unitRound : unitBall, c, x, y, z, w, h, d)
// Posts, glasses and sleeves repeat within a build. Share their source
// geometry until the synchronous build finishes, then release the cache.
const cylinders = new Map()
export function cyl(p, c, x, y, z, rt, rb, h, n = 12) {
  const sides = Math.max(4, Math.ceil(n * 0.65))
  const key = `${rt}/${rb}/${h}/${sides}`
  let geometry = cylinders.get(key)
  if (!geometry) {
    if (!cylinders.size) queueMicrotask(() => cylinders.clear())
    geometry = new T.CylinderGeometry(rt, rb, h, sides)
    cylinders.set(key, geometry)
  }
  return shape(p, geometry, c, x, y, z)
}
export function rod(p, c, a, b, r, r2 = r, n = 8) {
  const from = new T.Vector3(...a),
    to = new T.Vector3(...b)
  const mid = from.clone().lerp(to, 0.5)
  const mesh = cyl(p, c, ...mid.toArray(), r2, r, from.distanceTo(to), n)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
  return mesh
}
export function line(p, c, points, r, n = 5) {
  const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)))
  return shape(p, new T.TubeGeometry(curve, Math.min(n, 10), r * 1.14, 3), c, 0, 0, 0)
}
export function panel(p, c, ...points) {
  const pos = []
  for (let i = 2; i < points.length; i++) pos.push(...points[0], ...points[i - 1], ...points[i])
  // A banner or folded collar can be seen from either side.
  for (let i = pos.length - 3; i >= 0; i -= 3) pos.push(pos[i], pos[i + 1], pos[i + 2])
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  return shape(p, geo, c, 0, 0, 0)
}
// Merge once in the local coordinates of each rigid part. Keep joints, lights,
// transparent layers and texture planes independent.
export function bake(root) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  const remove = []
  let count = 0
  root.traverse((o) => {
    if (!o.userData.tint) return
    count += o.geometry.index?.count ?? o.geometry.attributes.position.count
    remove.push(o)
  })
  // Fill the final GPU buffers directly. Large garden beds used to build
  // two growing arrays of doubles and copy both into typed arrays afterwards.
  const pos = new Float32Array(count * 3)
  const rgb = new Float32Array(count * 3)
  const m = new T.Matrix4()
  let offset = 0
  for (const o of remove) {
    m.multiplyMatrices(inverse, o.matrixWorld)
    const {
      index,
      attributes: { position },
    } = o.geometry
    const { r, g, b } = o.userData.tint
    const t = m.elements
    // Affine transforms have a constant homogeneous divisor. Keep the
    // original matrix precision even when the inverse rounds just off 1.
    const w = 1 / t[15]
    const source = position.array
    const size = index?.count ?? position.count
    for (let i = 0; i < size; i++) {
      const j = (index ? index.array[i] : i) * 3
      const x = source[j], y = source[j + 1], z = source[j + 2]
      pos[offset] = (t[0] * x + t[4] * y + t[8] * z + t[12]) * w
      pos[offset + 1] = (t[1] * x + t[5] * y + t[9] * z + t[13]) * w
      pos[offset + 2] = (t[2] * x + t[6] * y + t[10] * z + t[14]) * w
      rgb[offset] = r
      rgb[offset + 1] = g
      rgb[offset + 2] = b
      offset += 3
    }
    let a = o.parent
    o.removeFromParent()
    while (a !== root && a.isGroup && !a.children.length) {
      const parent = a.parent
      a.removeFromParent()
      a = parent
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
  geo.setAttribute('normal', new T.BufferAttribute(flatNormals(pos), 3))
  return put(root, new T.Mesh(geo, matte))
}

// Each unindexed triangle shares one normal. Round the cross product to
// float32 just as Three does when it writes the intermediate normal buffer.
function flatNormals(p) {
  const n = new Float32Array(p.length)
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 6] - p[i + 3], ay = p[i + 7] - p[i + 4], az = p[i + 8] - p[i + 5]
    const bx = p[i] - p[i + 3], by = p[i + 1] - p[i + 4], bz = p[i + 2] - p[i + 5]
    const x = Math.fround(ay * bz - az * by)
    const y = Math.fround(az * bx - ax * bz)
    const z = Math.fround(ax * by - ay * bx)
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] = n[i + 3] = n[i + 6] = x * scale
    n[i + 1] = n[i + 4] = n[i + 7] = y * scale
    n[i + 2] = n[i + 5] = n[i + 8] = z * scale
  }
  return n
}

// Flat embroidery only needs a strip on the crown.
function stitch(p, c, points, width, segments) {
  const path = new T.CatmullRomCurve3(points.map((point) => new T.Vector3(...point)))
  const data = []
  let last
  for (let i = 0; i <= segments; i++) {
    const point = path.getPoint(i / segments),
      tangent = path.getTangent(i / segments)
    const edge = new T.Vector3(tangent.z, 0, -tangent.x).multiplyScalar(width)
    const left = point.clone().sub(edge),
      right = point.add(edge)
    if (last)
      data.push(
        ...last.left.toArray(),
        ...left.toArray(),
        ...right.toArray(),
        ...last.left.toArray(),
        ...right.toArray(),
        ...last.right.toArray(),
      )
    last = { left, right }
  }
  facets(p, c, data)
}

// The otok follows the temples. The cloth above it has a rolled seam and
// shallow folds, with a flat centre for the embroidery. All parts bake into
// the existing head mesh (or the moving hat joint on a fuks).
function capCloth(cap, kind, distant, uniform) {
  const [colour, middle, bottom] = uniform?.colors ?? colours[kind]
  const capStyle = uniform?.hat
  const fuks = kind === 'fuks'
  const n = distant ? 10 : 20
  const rim = (width, depth, y, lift, folds = 0) =>
    Array.from({ length: n }, (_, i) => {
      const t = (i * 2 * PI) / n
      const front = Math.max(0, Math.cos(t))
      const crease = folds * (0.006 * Math.sin(5 * t + 0.6) + 0.004 * Math.cos(7 * t))
      return [(width + crease) * Math.sin(t), y + lift * front ** 2 + crease * 0.66, (depth + crease) * Math.cos(t)]
    })
  let last = rim(0.252, 0.258, -0.035, 0.053)
  const lining = []
  for (let i = 0; i < n; i++) lining.push(...last[(i + 1) % n], ...last[i], 0, 0.012, 0)
  facets(cap, 0x101018, lining)
  const band = (c, next) => {
    const data = []
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      data.push(...last[i], ...last[j], ...next[i], ...next[i], ...last[j], ...next[j])
    }
    facets(cap, c, data)
    last = next
  }
  if (uniform) {
    let centre
    if (capStyle === 4) {
      // The Stürmer folds forward over its strap. Tilt the crown as it
      // rises and shift its centre toward the peak of the visor.
      const ivory = uniform.crownColor ?? 0xfff0d7
      const fold = (radius, depth, y, z, slope) =>
        rim(radius, depth, y, 0).map(([x, h, d]) => [x, h - slope * d, d + z])
      band(ivory, rim(0.253, 0.263, 0.056, 0.034))
      band(ivory, fold(0.23, 0.245, 0.145, 0.011, 0.2))
      band(ivory, fold(0.229, 0.209, 0.19, 0.114, 0.4))
      band(ivory, fold(0.214, 0.181, 0.201, 0.133, 0.45))
      band(colour, fold(0.201, 0.169, 0.206, 0.131, 0.45))
      band(ivory, fold(0.184, 0.154, 0.211, 0.129, 0.45))
      centre = [0, 0.211, 0.129]
    } else {
      band(bottom, rim(0.255, 0.262, 0.012, 0.048))
      band(middle, rim(0.256, 0.263, 0.04, 0.042))
      if (capStyle === 1) {
        // The Teller overhang is in the crown only. A wider visor would
        // leave daylight between its ends and the sides of the head.
        band(uniform.braidColor ?? gold, rim(0.259, 0.266, 0.046, 0.042))
        band(colour, rim(0.342, 0.346, 0.089, 0.018))
        band(colour, rim(0.339, 0.343, 0.133, 0))
        band(colour, rim(0.327, 0.332, 0.146, 0))
        centre = [0, 0.146, 0]
      } else {
        band(colour, rim(0.263, 0.27, 0.049, 0.042, 0.3))
        band(colour, rim(0.261, 0.267, 0.096, 0.019, 0.8))
        band(colour, rim(0.242, 0.249, 0.122, 0.009, 1))
        band(uniform.braidColor ?? gold, rim(0.235, 0.242, 0.126, 0.008, 1))
        band(colour, rim(0.206, 0.211, 0.138, 0))
        centre = [0, 0.138, 0]
      }
    }
    const top = []
    for (let i = 0; i < n; i++) top.push(...last[i], ...last[(i + 1) % n], ...centre)
    facets(cap, capStyle === 4 ? (uniform.crownColor ?? 0xfff7e6) : colour, top)
    return
  }
  band(bottom, rim(0.255, 0.262, 0.017, 0.047))
  band(middle, rim(0.256, 0.263, 0.037, 0.045))
  if (!distant) {
    band(colour, rim(0.263, 0.27, 0.049, 0.042, 0.3))
    band(colour, rim(0.261, 0.267, 0.096, 0.019, 0.8))
    band(colour, rim(0.242, 0.249, 0.122, 0.009, 1))
    band(fuks ? 0x393941 : 0xd7e2e8, rim(0.235, 0.242, 0.126, 0.008, 1))
  }
  band(colour, rim(0.206, 0.211, 0.138, 0))
  const top = []
  for (let i = 0; i < n; i++) top.push(...last[i], ...last[(i + 1) % n], 0, 0.138, 0)
  facets(cap, colour, top)
}

export function facets(p, colour, data) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(data, 3))
  shape(p, geo, colour, 0, 0, 0)
}

// A crescent of patent leather, bent down over the forehead. The ends
// disappear into the cloth instead of leaving a disc across the eyebrows.
function capPeak(cap, distant) {
  const n = distant ? 6 : 14
  const leather = [],
    edge = [],
    shine = []
  let previous
  for (let i = 0; i <= n; i++) {
    const t = (i / n - 0.5) * 2.4
    const x = Math.sin(t),
      z = Math.cos(t)
    const drop = Math.max(0, Math.cos(t * 1.31))
    const y = -0.035 + 0.053 * z * z
    const a = [0.24 * x, y, 0.246 * z]
    const b = [0.256 * x, y - 0.055 * drop, 0.258 * z + 0.082 * drop]
    const c = [b[0], b[1] - 0.009, b[2]]
    if (previous) {
      const [u, v, w] = previous
      const material = !distant && i === 4 ? shine : leather
      material.push(...u, ...v, ...a, ...a, ...v, ...b)
      edge.push(...v, ...w, ...b, ...b, ...w, ...c, ...u, ...a, ...w, ...a, ...c, ...w)
    }
    previous = [a, b, c]
  }
  facets(cap, 0x1b1b24, leather)
  facets(cap, 0x080a12, edge)
  if (shine.length) facets(cap, 0x464958, shine)
}

function rosette(parent, colour, distant = false) {
  const loop = [
    [0, 0, -0.011],
    [0.026, 0, 0.093],
    [0.026, 0, 0.134],
    [0, 0, 0.151],
    [-0.026, 0, 0.134],
    [-0.026, 0, 0.093],
    [0, 0, -0.011],
  ]
  for (let i = 0; i < 6; i++) {
    const petal = group(parent)
    petal.rotation.y = (i * PI) / 3
    stitch(petal, colour, loop, distant ? 0.009 : 0.006, distant ? 6 : 12)
  }
}

// The pointed star dips across each rounded loop. The loops cross again
// around an open hexagon in the middle of the Polonia barwówka.
function poloniaRosette(crown, distant) {
  const cord = 0xfff6df
  const width = distant ? 0.0058 : 0.0039
  for (let i = 0; i < 6; i++) {
    const sector = group(crown)
    sector.rotation.y = (i + 0.5) * PI / 3
    const tip = 0.193
    const z = tip * Math.cos(PI / 6)
    stitch(sector, cord, [
      [-tip / 2, 0, z], [-0.052, 0, 0.135], [0, 0, 0.122], [0.052, 0, 0.135], [tip / 2, 0, z],
    ], width, distant ? 4 : 8)
    stitch(sector, cord, [
      [-0.0554, 0, 0.032], [-0.039, 0, 0.071], [-0.024, 0, 0.139], [-0.018, 0, 0.173],
      [0, 0, 0.187], [0.018, 0, 0.173], [0.024, 0, 0.139], [0.039, 0, 0.071], [0.0554, 0, 0.032],
    ], width, distant ? 8 : 16)
  }
}

function embroideredStar(cap, [, fill, centre]) {
  const crown = group(cap, 0, 0.14, 0)
  const tip = (i) => {
    const radius = i % 2 ? 0.082 : 0.186
    return [Math.sin((i * PI) / 8) * radius, 0, Math.cos((i * PI) / 8) * radius]
  }
  for (let i = 0; i < 16; i++) {
    panel(crown, fill, [0, 0, 0], tip(i), tip(i + 1))
    stitch(crown, gold, [tip(i), tip(i + 1)], 0.005, 1)
  }
  cyl(crown, gold, 0, 0.003, 0, 0.05, 0.05, 0.004)
  cyl(crown, centre, 0, 0.006, 0, 0.04, 0.04, 0.004)
}

function flourish(p, colour) {
  stitch(
    p,
    colour,
    [
      [-0.08, 0, -0.02],
      [-0.118, 0, -0.085],
      [0.07, 0, -0.085],
      [0, 0, 0.025],
      [-0.039, 0, 0.101],
      [0.016, 0, -0.048],
      [0.064, 0, 0.007],
      [0.1, 0, 0.065],
    ],
    0.008,
    32,
  )
  stitch(
    p,
    colour,
    [
      [-0.09, 0, 0.05],
      [0.112, 0, -0.06],
    ],
    0.007,
    1,
  )
}

function barrelCap(cap, distant, { colors, bare, braidColor = gold }) {
  const drum = group(cap, 0, 0.073, -0.046)
  drum.rotation.x = -0.12
  const n = distant ? 12 : 28
  colors.forEach((c, i) => cyl(drum, c, 0, (2.5 - i) * 0.036, 0, 0.184, 0.184, 0.036, n))
  for (const y of [0, 0.108]) cyl(drum, braidColor, 0, y, 0, 0.187, 0.187, 0.007, n)
  cyl(drum, colors[0], 0, 0.112, 0, 0.171, 0.171, 0.005, n)
  if (!bare) flourish(group(drum, 0, 0.117, 0), braidColor)
}

function cords(cap, colors) {
  // Drape three cords along the front strap between the two brass studs.
  for (const s of sides) ball(cap, gold, s * 0.263, 0.057, 0, 0.023)
  colors.forEach((c, i) => {
    const path = Array.from({ length: 11 }, (_, j) => {
      const t = (j * PI) / 10
      return [0.261 * Math.cos(t), 0.069 - i * 0.017 + Math.sin(t) * 0.01, 0.272 * Math.sin(t)]
    })
    line(cap, c, path, 0.008)
  })
  const fold = group(cap, 0, 0.218, 0.129)
  fold.rotation.x = Math.atan(0.45)
  flourish(fold, gold)
}

export function dekiel(p, kind, x, y, z, distant = false, uniform = house) {
  if (uniform?.crown || uniform?.braid || uniform?.emblem) {
    const cap = dressCap(p, {}, uniform)
    cap.position.set(x, y, z)
    return cap
  }
  const cap = group(p, x, y, z)
  if (uniform?.hat === 3) {
    barrelCap(cap, distant, uniform)
    return cap
  }
  capCloth(cap, kind, distant, uniform)
  capPeak(cap, distant)
  if (uniform) {
    if (!uniform.bare && uniform.hat === 2) embroideredStar(cap, uniform.colors)
    if (!uniform.bare && uniform.hat === 4) cords(cap, uniform.colors)
    return cap
  }
  if (kind === 'welecja') rosette(group(cap, 0, 0.141, 0), 0xe1eaf2, distant)
  if (kind === 'polonia') poloniaRosette(group(cap, 0, 0.141, 0), distant)
  if (kind === 'arkonia') {
    const tip = (i) => [0.197 * Math.sin((2 * PI * i) / 7), 0, 0.197 * Math.cos((2 * PI * i) / 7)]
    const crown = group(cap, 0, 0.141, 0)
    for (let i = 0; i < 7; i++) stitch(crown, 0xfffdfa, [tip(i), tip(i + 2)], 0.008, 1)
  }
  return cap
}

// The same head proportions and signature details drive close-ups, the crowd
// mesh and the order tickets. Keep this order in sync with the portrait atlas.
const cast = [
  // Hair, dinner jacket, tie, whiskers, frames, complexion.
  [0x823b23, 0x263344, 0xa92e39, 'beard', null, 0xffb77e], // Olderman
  [0xd8c6ad, 0x31343b, 0x24432b, 'walrus', 'gold', 0xffc19b],
  [0x402121, 0x18283c, 0xb1243b, 'handlebar', null, 0xffb584],
  [0xc96529, 0x39353c, 0xa2352a, null, 'round', 0xfcc398],
  [0x251919, 0x403544, 0x1e514b, 'goatee', 'monocle', 0xd18d67],
  [0x9f4620, 0x2d3e43, 0x343448, 'horseshoe', null, 0xffbf94],
  [0x292533, 0x323346, 0x386486, 'shovel', 'square', 0xeeb080],
  [0xbfb5ac, 0x412c27, 0xb08a4d, 'chops', null, 0xe6a075],
  [0xe8a04a, 0x283344, 0x38467a, null, null, 0xffbc8b],
  [0x613224, 0x242532, 0x20232b, null, null, 0xf6ac76], // Fuks
  [0x23242e, 0x42383c, 0x343e88, 'curl', null, 0xe29d78],
  [0xf3e9d8, 0x25394a, 0x862d24, 'fork', 'pince', 0xe2a276],
  [0x643423, 0x414332, 0x2d1f24, 'pencil', 'square', 0xd18c66],
  [0xd67932, 0x433041, 0xe0a143, 'beard', 'round', 0xf2bb8a],
  [0x441e19, 0x2a2a3b, 0x9f2526, null, 'cat', 0xc17a56],
  [0x913617, 0x343e4c, 0x355548, 'curl', 'monocle', 0xffbd8b],
  [0xf3ece0, 0x684d39, 0x7d2222, 'walrus', null, 0xffb787],
  [0x27232c, 0x252835, 0xc88d39, null, null, 0xffc7a9],
  [0x25191b, 0x282737, 0xb02329, 'pencil', 'gold', 0xedb081], // Pianist
]
const characters = [
  // Shoulders, stature, head width, jaw, gaze, smile, nose, cap tilt, mannerism.
  [1.08, 1.03, 1.04, 'square', 'firm', 'grin', 'hawk', -0.1, 'nod'],
  [1.18, 0.94, 1.16, 'round', 'worried', 'o', 'red', 0.08, 'specs'],
  [1.06, 1.05, 1.08, 'round', 'cocky', 'laugh', 'button', -0.12, 'swagger'],
  [0.83, 1.11, 0.86, 'long', 'startled', 'gap', 'button', 0.18, 'specs'],
  [0.92, 1.08, 0.93, 'sharp', 'arch', 'smirk', 'hawk', -0.07, 'chin'],
  [1.19, 0.92, 1.18, 'square', 'merry', 'grin', 'red', 0.16, 'swagger'],
  [1.16, 1.11, 1.08, 'square', 'firm', 'frown', 'chisel', 0.02, 'nod'],
  [1.12, 0.96, 1.02, 'square', 'arch', 'frown', 'hawk', -0.12, 'chin'],
  [0.9, 1.04, 0.91, 'sharp', 'sleepy', 'smirk', 'chisel', 0.15, 'sigh'],
  [1, 1, 1, 'round', 'merry', 'grin', 'button', 0.095, 'nod'],
  [1.13, 0.94, 1.19, 'round', 'startled', 'o', 'button', -0.17, 'nod'],
  [0.87, 1.07, 0.89, 'long', 'worried', 'frown', 'red', 0.11, 'specs'],
  [0.89, 0.96, 0.9, 'sharp', 'firm', 'grin', 'chisel', -0.13, 'specs'],
  [1.19, 1.03, 1.15, 'round', 'merry', 'laugh', 'red', 0.09, 'swagger'],
  [1.05, 0.92, 1.13, 'square', 'cocky', 'smirk', 'button', -0.14, 'specs'],
  [0.84, 1.14, 0.86, 'long', 'arch', 'smirk', 'hawk', 0.18, 'chin'],
  [1.21, 0.95, 1.19, 'round', 'firm', 'frown', 'red', -0.045, 'sigh'],
  [0.95, 0.94, 0.98, 'round', 'merry', 'gap', 'button', 0.19, 'swagger'],
  [0.93, 1.06, 0.96, 'long', 'sleepy', 'o', 'hawk', -0.12, 'piano'],
].map(([build, height, width, jaw, gaze, smile, nose, tilt, pose]) => ({
  build,
  height,
  width,
  jaw,
  gaze,
  smile,
  nose,
  tilt,
  pose,
}))

// Follow the forehead, cheeks, jaw and chin with rings of flat facets. A
// pointed chin and a broad square jaw read differently even in profile.
function skull(face, skin, jaw) {
  const [cheek, chin] = {
    square: [0.231, 0.181],
    round: [0.207, 0.124],
    sharp: [0.15, 0.052],
    long: [0.166, 0.103],
  }[jaw]
  const points = []
  let previous
  for (const [y, w, d, z] of [
    [0.232, 0.21, 0.18, 0],
    [0.091, 0.248, 0.227, 0],
    [-0.043, 0.252, 0.237, 0],
    [-0.174, cheek, 0.183, 0.03],
    [-0.249, chin, 0.125, 0.067],
    [-0.263, 0, 0, 0.067],
  ]) {
    const ring = Array.from({ length: 10 }, (_, i) => [w * Math.sin((i * PI) / 5), y, z + d * Math.cos((i * PI) / 5)])
    if (previous)
      for (let i = 0; i < 10; i++) {
        const j = (i + 1) % 10
        points.push(...previous[i], ...ring[i], ...previous[j])
        if (w) points.push(...ring[i], ...ring[j], ...previous[j])
      }
    previous = ring
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape(face, geo, skin, 0, 0, 0)
}

function noseShape(face, kind, skin, distant, model) {
  const [w, h, d, tint] = {
    red: [0.071, 0.058, 0.067, 0xe96550],
    hawk: [0.042, 0.079, 0.08, 0xeb8656],
    button: [0.047, 0.043, 0.05, 0xfe986a],
    chisel: [0.042, 0.065, 0.055, 0xdc7a4e],
  }[kind]
  if (!distant) {
    const size = model === 'woman' ? 0.78 : 1
    const tip = model ? new T.Color(skin).lerp(new T.Color(tint), kind === 'red' ? 0.58 : 0.21) : tint
    rod(face, skin, [0, 0.041, 0.225], [0, -0.032, 0.265], 0.022 * size, w * 0.9 * size)
    shape(face, unitBall, tip, 0, -0.035, 0.27, w * size, h * size, d * size).rotation.x = -0.42
  } else shape(face, fleck, tint, 0, -0.036, 0.268, w, h, d)
}

function spectacles(face, type, s, distant) {
  if (!type || (type === 'monocle' && s < 0)) return
  const gilt = ['monocle', 'gold', 'pince'].includes(type)
  const tint = gilt ? 0xffcb65 : type === 'cat' ? 0x711935 : black
  const square = type === 'square'
  const wire = group(face, s * 0.097, type === 'pince' ? -0.018 : 0.008, 0.272)
  wire.rotation.set(0, s * 0.16, type === 'cat' ? s * 0.28 : 0)
  wire.scale.y = type === 'pince' ? 0.57 : square || type === 'cat' ? 0.8 : 1
  const rim = distant
    ? new T.RingGeometry(0.064, 0.092, square ? 4 : 9)
    : new T.TorusGeometry(0.081, gilt ? 0.009 : 0.015, 3, square ? 4 : 12)
  const frame = shape(wire, rim, tint, 0, 0, 0)
  if (square) {
    frame.rotation.z = PI / 4
    frame.scale.setScalar(1.37)
  }
  if (distant) return
  if (type === 'monocle') {
    line(
      face,
      gold,
      [
        [0.154, -0.042, 0.265],
        [0.209, -0.147, 0.203],
        [0.21, -0.268, 0.146],
        [0.179, -0.345, 0.109],
      ],
      0.005,
      6,
    )
  } else {
    if (s === 1) rod(face, tint, [-0.022, 0.02, 0.287], [0.022, 0.02, 0.287], 0.01)
    if (type !== 'pince') rod(face, tint, [s * 0.175, 0.017, 0.262], [s * 0.25, 0.042, 0], 0.008)
  }
}

function grin(mouth, smile, shirt, lip) {
  const round = smile === 'o',
    frown = smile === 'frown'
  const width = round ? 0.04 : smile === 'laugh' ? 0.112 : frown ? 0.07 : 0.089
  const h = round || smile === 'laugh' ? 0.036 : frown ? 0.014 : 0.026
  if (smile === 'smirk') mouth.rotation.z = 0.19
  if (lip) shape(mouth, unitBall, lip, 0, -0.004, -0.005, width * 1.1, h + 0.011, 0.019)
  shape(mouth, unitBall, 0x542029, 0, 0, 0, width, h, 0.019)
  if (frown || round) return
  for (const s of sides) {
    const gap = smile === 'gap' ? 0.008 : 0
    panel(
      mouth,
      shirt,
      [s * gap, 0.013, 0.021],
      [s * width * 0.88, 0.018, 0.012],
      [s * width * 0.54, 0.001, 0.02],
      [s * gap, -0.005, 0.021],
    )
  }
  if (smile === 'laugh') ball(mouth, 0xf57872, 0, -0.019, 0.014, 0.046, 0.009, 0.009)
}

// Eye whites, brows and the unblinking glasses sit on separate joints.
// A monocle should stay on the face even during a theatrical blink.
function expression(face, eyes, hair, f, s, distant) {
  const [size, arch, pitch] = {
    worried: [1.03, 0.008, -0.38],
    firm: [0.78, -0.003, 0.25],
    cocky: [1, 0.003, 0.05],
    startled: [1.25, 0.022, -0.18],
    arch: [0.8, 0.003, -0.18],
    merry: [0.93, 0.005, -0.12],
    sleepy: [0.59, -0.009, -0.04],
  }[f.gaze]
  const raised = (f.gaze === 'arch' && s === 1) || (f.gaze === 'cocky' && s === -1)
  const eye = group(eyes, s * 0.095, 0, 0)
  eye.rotation.y = s * 0.3
  eye.scale.y = raised ? 1.12 : size
  const mesh = distant ? fleck : unitBall
  shape(eye, mesh, 0xfff9e6, 0, 0, 0, 0.069, 0.052, 0.024)
  const pupil = f.gaze === 'cocky' ? 0.009 : -s * 0.006
  shape(eye, mesh, black, pupil, 0, 0.022, distant ? 0.036 : 0.026, 0.034, 0.013)
  if (!distant) shape(eye, fleck, 0xffffff, pupil - 0.007, 0.014, 0.035, 0.009, 0.01, 0.004)
  const brow = shape(
    face,
    mesh,
    hair,
    s * 0.095,
    0.078 + arch + (raised ? 0.028 : 0),
    0.22,
    0.081,
    f.gaze === 'firm' ? 0.029 : 0.021,
    0.021,
  )
  brow.rotation.set(0, s * 0.33, s * (raised ? -0.3 : pitch))
  if (f.model === 'woman') {
    brow.scale.y *= 0.58
    eye.scale.y *= 1.08
    eye.scale.x *= 1.05
    const ink = 0x3e2425
    line(eye, ink, [[-s * 0.049, 0.026, 0.009], [0, 0.044, 0.012], [s * 0.057, 0.024, 0.014]], 0.006, 5)
    rod(eye, ink, [s * 0.046, 0.028, 0.012], [s * 0.082, 0.046, 0.009], 0.008, 0.001)
    rod(eye, ink, [s * 0.054, 0.021, 0.012], [s * 0.086, 0.029, 0.008], 0.006, 0.001)
  }
}

function whiskers(face, hair, style, s, distant) {
  if (!style) return
  const tuft = (x, y, z, w, h, d, r = 0) => {
    const mesh = shape(face, distant ? fleck : unitBall, hair, s * x, y, z, w, h, d)
    mesh.rotation.z = s * r
    return mesh
  }
  if (style === 'chops') {
    tuft(0.19, -0.071, 0.117, 0.074, 0.148, 0.092, -0.18)
    tuft(0.137, -0.125, 0.18, 0.094, 0.078, 0.052, -0.22)
    return
  }
  if (['fork', 'beard', 'shovel'].includes(style)) {
    if (!distant) rod(face, hair, [s * 0.211, 0.014, 0.078], [s * 0.124, -0.207, 0.128], 0.035, 0.112)
    tuft(0.123, -0.176, 0.144, 0.092, 0.11, 0.088, -0.31)
    if (style === 'fork') tuft(0.067, -0.247, 0.153, 0.074, 0.157, 0.084, -0.17)
    else if (style === 'shovel') box(face, hair, s * 0.088, -0.21, 0.143, 0.177, 0.168, 0.153)
    else if (s === 1) tuft(0, -0.226, 0.15, 0.156, 0.094, 0.097)
  }
  if (style === 'goatee' && s === 1) {
    cyl(face, hair, 0, -0.235, 0.171, 0.088, 0.018, 0.193, 10).rotation.x = -0.16
  }
  if (style === 'pencil') {
    tuft(0.069, -0.094, 0.243, 0.075, 0.015, 0.013, -0.17)
    return
  }
  if (style === 'walrus' || style === 'horseshoe') {
    tuft(0.076, -0.109, 0.236, 0.103, 0.047, 0.047, -0.38)
    tuft(0.129, -0.145, 0.219, 0.046, style === 'walrus' ? 0.075 : 0.105, 0.04, style === 'walrus' ? 0.52 : 0.13)
    return
  }
  const big = style === 'handlebar'
  tuft(0.068, -0.092, 0.247, 0.092, big ? 0.043 : 0.032, 0.039, -0.18)
  if (style === 'curl' || big) {
    if (distant) tuft(big ? 0.177 : 0.14, -0.071, 0.223, 0.103, 0.03, 0.03, 0.54)
    else {
      const curve = line(
        face,
        hair,
        [
          [s * 0.074, -0.095, 0.251],
          [s * 0.141, -0.114, 0.246],
          [s * 0.199, -0.087, 0.222],
          [s * 0.196, -0.047, 0.224],
          [s * 0.169, -0.051, 0.235],
        ],
        big ? 0.024 : 0.015,
        9,
      )
      curve.scale.x = big ? 1.19 : 0.87
    }
  }
}

// The stud is the pivot. Leave a real opening between the lip and the tooth
// so the cap lifter reads against both the water and the black jacket.
export function bottleOpener(parent) {
  const tool = group(parent)
  const brass = 0xffb016, shine = 0xffeb82
  box(tool, brass, 0, -.119, 0, .084, .247, .04)
  cyl(tool, brass, 0, 0, 0, .05, .05, .043, 14).rotation.x = PI / 2
  cyl(tool, shine, 0, 0, 0, .024, .024, .053, 12).rotation.x = PI / 2
  box(tool, shine, -.028, -.126, 0, .012, .16, .044)
  for (const s of sides) {
    rod(tool, brass, [s * .028, -.218, 0], [s * .081, -.268, 0], .032, .025)
    rod(tool, brass, [s * .081, -.263, 0], [s * .06, -.378, 0], .026, .024)
  }
  box(tool, shine, 0, -.26, 0, .137, .036, .037)
  box(tool, brass, 0, -.375, 0, .15, .043, .048)
  box(tool, shine, 0, -.35, 0, .074, .031, .042)
  bake(tool)
  return tool
}

// One continuous fold over the right shoulder and round the opposite hip.
// The black fuks cap has its own palette, separate from the green band.
function sash(body, id, distant = false, uniform = house) {
  const stripe = uniform?.colors ?? bandColours[affiliation(id)]
  const width = id === 9 ? 0.111 / stripe.length : id === 1 ? 0.059 : 0.042
  const path = distant
    ? [
        [-0.296, 1.334, 0.215],
        [0.299, 0.829, 0.217],
      ]
    : [
        [-0.237, 1.391, 0],
        [-0.252, 1.336, 0.158],
        [-0.145, 1.222, 0.224],
        [0.125, 0.977, 0.226],
        [0.268, 0.84, 0.16],
        [0.327, 0.799, 0],
      ]
  for (const side of sides) {
    for (let i = 1; i < path.length; i++) {
      const point = ([x, y, z], h) => [x + h * (z ? 0.65 : x > 0 ? 0 : 1), y + h * (z ? 0.76 : x > 0 ? 1 : 0), z * side]
      stripe.forEach((col, j) => {
        const h = width * (stripe.length / 2 - j)
        panel(body, col, point(path[i - 1], h), point(path[i], h), point(path[i], h - width), point(path[i - 1], h - width))
      })
    }
  }
}

const bowTie = id => [2, 6, 3, 18, 11, 9].includes(id)

export function faceDefaults(id, model = 'man') {
  const [hair, , tie, beard, glasses, skin] = cast[id]
  const { build, height, jaw, nose, gaze, smile, tilt, pose } = characters[id]
  const hex = color => '#' + color.toString(16).padStart(6, '0')
  const woman = model === 'woman'
  const bow = bowTie(id)
  const hairstyle = woman ? ['bob', 'bun', 'braid', 'braid', 'bob', 'bun'][id % 6]
    : isFilister(id) ? 'crop' : pose === 'swagger' || id === 3 || id === 8 ? 'part' : 'curls'
  return {
    model, jaw, nose, gaze, smile, hairstyle, bow,
    tilt: styles.tilt.reduce((a, b) => Math.abs(tilt - a) <= Math.abs(tilt - b) ? a : b),
    build: build < 0.93 ? 'slim' : build < 1.06 ? 'regular' : build < 1.18 ? 'broad' : 'stout',
    stature: height < 0.97 ? 'short' : height > 1.065 ? 'tall' : 'medium',
    neck: woman ? 'ribbon' : bow ? 'bow' : 'tie',
    hair: hex(hair), tie: hex(tie), skin: hex(skin), scar: 'none',
    beard: woman ? 'none' : beard ?? 'none', glasses: glasses ?? 'none',
  }
}

function playable(p, role, costume, uniform, seatedHeight = null) {
  const id = costume.id ?? 9
  const f = { ...faceDefaults(id, costume.model), ...costume }
  const hair = pigment(f.hair), skin = pigment(f.skin), tie = pigment(f.tie)
  const suit = pigment(f.jacket ?? defaultCast[role].jacket)
  const fit = measurements(f, characters[id].width)
  fit.uniform = uniform
  fit.costume = costume
  const body = group(p)
  const head = group(body, 0, 1.55, 0)
  body.scale.set(fit.width, seatedHeight ?? fit.height, fit.depth)
  head.scale.set(fit.headWidth / fit.width, fit.headHeight / body.scale.y, 1 / fit.depth)
  jacket(body, f, suit, skin, tie)
  const banda = seatedHeight ? body : group(body)
  dressBand(banda, costume, uniform)
  if (!seatedHeight) bake(banda)

  const face = group(head, 0, 0.06, 0)
  complexion(face, f, skin)
  const hat = dressCap(face, costume, uniform)
  hat.position.y += hat.userData.raise ?? 0
  hat.rotation.set(-0.035, 0, f.tilt)
  haircut(face, f.hairstyle, hair, tie, hat.userData.exposed)
  const eyes = group(face, 0, 0.012, 0.223)
  const mouth = group(face, 0, -0.145, 0.235)
  const lip = f.model === 'woman' && new T.Color(skin).lerp(new T.Color(0x9d3440), 0.75)
  grin(mouth, f.smile, 0xfff8e6, lip)
  for (const s of sides) {
    expression(face, eyes, hair, f, s, false)
    if (f.glasses !== 'none') spectacles(face, f.glasses, s, false)
    if (f.beard !== 'none') whiskers(face, hair, f.beard, s, false)
  }
  noseShape(face, f.nose, skin, false, f.model)
  if (!seatedHeight) for (const part of [eyes, mouth, hat, head, body]) bake(part)
  return { body, head, eyes, mouth, hat, suit, skin, banda, fit }
}

// The preview can try on any house's colours without changing the current game.
export function person(p, id, player = false, preview = null) {
  const role = player === 'hero' ? 0 : player === 'runner' ? 1 : -1
  const uniform = preview ? regalia(preview.design) : house
  const costume = uniform && role >= 0 ? preview?.profile ?? edition.cast?.[role] ?? defaultCast[role] : null
  if (costume) return playable(p, role, costume, uniform)
  const society = edition.pack?.society
  if (!player && !edition.classic && (preview?.profile || society === 'women' || (society === 'mixed' && id % 2))) {
    const member = preview?.profile ?? { id, model: 'woman', jacket: '#' + cast[id][1].toString(16).padStart(6, '0'), band: 'tricolour' }
    return guestLimbs(id, playable(p, 0, member, uniform, characters[id].height), member.model === 'woman')
  }
  const [hair, suit, tie, style, specs, skin] = cast[id]
  const f = characters[id]
  const kind = affiliation(id),
    elder = isFilister(id)
  const fuks = id === 9,
    bow = bowTie(id)
  const body = group(p),
    head = group(body, 0, 1.55, 0)
  const { r, g, b } = new T.Color(skin)
  const shadow = new T.Color(r * 0.86, g * 0.65, b * 0.64)
  const lapel = new T.Color(suit).multiplyScalar(1.7)
  const shirt = 0xfff8e6
  // Tailored jacket and folded lapels.
  cyl(body, suit, 0, 0.98, 0, 0.37, 0.31, 0.76, 10).scale.z = 0.55
  cyl(body, suit, 0, 1.36, 0, 0.19, 0.37, 0.105, 10).scale.z = 0.55
  cyl(body, shadow, 0, 1.362, 0, 0.126, 0.135, 0.18)
  panel(body, shirt, [-0.17, 1.37, 0.175], [0.17, 1.37, 0.175], [0, 0.94, 0.198])
  for (const s of sides) {
    panel(
      body,
      lapel,
      [s * 0.14, 1.4, 0.15],
      [s * 0.278, 1.31, 0.132],
      [s * 0.19, 1.263, 0.19],
      [s * 0.249, 1.22, 0.182],
      [0, 0.916, 0.208],
    )
    panel(body, 0xffffff, [s * 0.116, 1.406, 0.107], [0, 1.334, 0.206], [s * 0.095, 1.26, 0.209], [s * 0.16, 1.362, 0.16])
    if (bow) ball(body, tie, s * 0.065, 1.299, 0.217, 0.078, 0.064, 0.033)
  }
  ball(body, tie, 0, 1.297, 0.229, 0.043, 0.039, 0.037)
  if (!bow)
    panel(body, tie, [-0.021, 1.29, 0.213], [-0.045, 1.08, 0.211], [0, 1.013, 0.21], [0.045, 1.08, 0.211], [0.021, 1.29, 0.213])
  ball(body, gold, 0.19, 1.224, 0.204, 0.021, 0.022, 0.008)
  panel(body, shirt, [0.181, 1.13, 0.185], [0.229, 1.179, 0.183], [0.286, 1.128, 0.175])
  const banda = player === 'hero' ? group(body) : body
  sash(banda, id, false, uniform)
  if (banda !== body) bake(banda)
  body.scale.set(f.build, f.height, 1)
  head.scale.set(f.width / f.build, (f.jaw === 'long' ? 1.09 : f.jaw === 'round' ? 0.95 : 1) / f.height, 1)
  const face = group(head, 0, 0.06, 0)
  skull(face, skin, f.jaw)
  // The brimless Tönnchen leaves the top of the original open face visible.
  if (uniform?.hat === 3) ball(face, hair, 0, 0.197, 0, 0.236, 0.076, 0.199, true)
  ball(face, hair, 0, 0.079, -0.078, 0.257, 0.207, 0.192, true)
  const eyes = group(face, 0, 0.012, 0.223)
  const mouth = group(face, 0, -0.145, 0.235)
  grin(mouth, f.smile, shirt)
  for (const s of sides) {
    ball(face, skin, s * 0.244, -0.026, 0, 0.059, 0.083, 0.048)
    ball(face, shadow, s * 0.26, -0.022, 0.032, 0.024, 0.046, 0.021)
    ball(face, hair, s * 0.208, 0.081, 0.017, 0.056, elder ? 0.09 : 0.13, 0.105)
    ball(face, hair, s * 0.222, 0.017, 0.078, 0.028, 0.078, 0.034)
    shape(face, unitBall, skin, s * 0.128, -0.065, 0.161, 0.086, 0.069, 0.065)
    ball(face, shadow, s * 0.137, -0.065, 0.215, 0.045, 0.021, 0.011)
    expression(face, eyes, hair, f, s, false)
    spectacles(face, specs, s, false)
    whiskers(face, hair, style, s, false)
  }
  noseShape(face, f.nose, skin, false)
  const forelock = f.pose === 'swagger' || id === 3 || id === 8
  if (!elder)
    for (let i = -1; i <= 1; i++) {
      ball(face, hair, 0.071 * i, 0.162 + (forelock ? 0.025 * i : 0), 0.175, 0.087, 0.047, 0.04).rotation.z = forelock
        ? 0.62
        : 0.28
    }
  const hat = dekiel(face, kind, 0, 0.171, -0.015, false, uniform)
  hat.rotation.set(-0.035, 0, f.tilt)
  if (player) {
    // The player is seen mostly from the back. Give the collar, jacket seam
    // and curls a silhouette of their own.
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.415
      const curl = ball(
        face,
        player === 'runner' ? 0x381e19 : i % 2 ? 0x753622 : 0x8e4828,
        Math.sin(a) * 0.214,
        -0.017 + 0.023 * Math.cos(i * 3),
        -Math.cos(a) * 0.221,
        0.084,
        0.093,
        0.069,
      )
      curl.rotation.y = -a
    }
    cyl(body, shirt, 0, 1.38, 0, 0.238, 0.253, 0.088).scale.z = 0.88
    box(body, 0x151723, 0, 0.96, -0.201, 0.014, 0.61, 0.013)
    box(body, 0x171728, 0, 0.792, -0.208, 0.49, 0.079, 0.023)
    for (const s of sides) {
      ball(body, gold, s * 0.186, 0.795, -0.221, 0.021, 0.022, 0.008)
      rod(body, 0x424254, [s * 0.04, 1.285, -0.177], [s * 0.26, 1.215, -0.129], 0.009)
    }
    for (const part of [eyes, mouth, hat, head, body]) bake(part)
    return { body, head, eyes, mouth, hat, suit, skin, banda }
  }
  return guestLimbs(id, { body, head, eyes, mouth, suit, skin })
}

function guestLimbs(id, { body, head, eyes, mouth, suit, skin }, woman = false) {
  const shirt = 0xfff8e6
  const arm = group(body, 0.314, 1.26, 0.013)
  // Elbow and wrist positions are local to the raised arm.
  rod(arm, suit, [0, 0, 0], [0.195, -0.27, 0.152], 0.102, 0.088)
  ball(arm, suit, 0.195, -0.27, 0.152, 0.093)
  const elbow = group(arm, 0.195, -0.27, 0.152),
    lower = group(elbow, -0.195, 0.27, -0.152)
  rod(lower, suit, [0.195, -0.27, 0.152], [0.255, -0.026, 0.33], 0.09, 0.071)
  rod(lower, shirt, [0.255, -0.026, 0.33], [0.265, 0.008, 0.356], 0.07)
  rod(lower, skin, [0.265, 0.008, 0.356], [0.278, 0.078, 0.382], 0.054)
  const hand = group(lower, 0.278, 0.078, 0.382)
  ball(hand, skin, 0, 0, 0, 0.081, 0.098, 0.048)
  for (let i = -1.5; i < 2; i++) {
    rod(hand, skin, [i * 0.032, 0.034, 0], [i * 0.047, 0.176 - Math.abs(i) * 0.029, 0], 0.023, 0.017)
    ball(hand, skin, i * 0.047, 0.176 - Math.abs(i) * 0.029, 0, 0.017)
  }
  rod(hand, skin, [0.041, -0.028, 0], [0.117, 0.06, 0], 0.035, 0.026)
  const other = group(body, -0.3, 1.264, 0)
  rod(other, suit, [0, 0, 0], [-0.121, -0.306, 0.235], 0.122, 0.094)
  ball(other, suit, -0.118, -0.302, 0.235, 0.097)
  rod(other, suit, [-0.121, -0.306, 0.235], [0.036, -0.32, 0.477], 0.092, 0.075)
  rod(other, shirt, [0.035, -0.32, 0.477], [0.072, -0.32, 0.513], 0.076)
  ball(other, skin, 0.13, -0.32, 0.565, 0.109, 0.063, 0.078)
  // The coffee-room reader starts seated too. Keep his knees in front
  // of the seat even when he isn't receiving live crowd animation.
  const thighs = sides.map((s) => {
    const thigh = group(body, s * 0.147, 0.661, 0)
    if (woman) return thigh
    cyl(thigh, suit, 0, -0.2, 0, 0.133, 0.114, 0.413, 8)
    thigh.rotation.x = -1.43
    bake(thigh)
    return thigh
  })
  const legs = sides.map((s) => {
    const leg = group(body, s * 0.147, 0.605, 0.396)
    if (woman) stocking(leg, suit, skin)
    else {
      cyl(leg, suit, 0, -0.227, 0, 0.114, 0.092, 0.466, 8)
      ball(leg, suit, 0, 0, 0, 0.114)
      ball(leg, black, 0, -0.465, 0.073, 0.127, 0.097, 0.207)
    }
    bake(leg)
    return leg
  })
  const stain = group(body, 0, 1.11, 0.243)
  for (const [x, y, w, h] of [
    [-0.172, 0.037, 0.13, 0.115],
    [-0.086, -0.063, 0.075, 0.106],
    [-0.241, 0.131, 0.045, 0.053],
    [-0.213, -0.086, 0.034, 0.105],
    [0.034, 0.05, 0.025, 0.033],
  ]) {
    ball(stain, 0x864523, x, y, 0.007, w, h, 0.014)
  }
  bake(stain)
  stain.visible = false
  for (const part of [eyes, mouth, head, hand, elbow, arm, other, body]) bake(part)
  const joints = woman ? guestSkirt(body, legs, suit) : thighs
  const skinMesh = packJoints(body, [body, head, eyes, mouth, hand, elbow, arm, other, ...legs, ...joints])
  const detail = skinMesh.geometry
  const crowd = crowdGeometry(id, affiliation(id), woman)
  const setDistant = (distant) => {
    skinMesh.geometry = distant ? crowd : detail
  }
  return { id, profile: characters[id], body, head, eyes, mouth, arm, other, hand, elbow, legs, thighs, stain, setDistant }
}

// Share the live skeleton between both meshes. Keep the distinctive hair,
// moustache, spectacles, bands, crest and waving hand even at table distance.
// The limbs use local coordinates of the same joints as the close mesh.
function crowdGeometry(id, kind, woman) {
  const [hair, suit, tie, style, specs, skin] = cast[id]
  const f = woman ? faceDefaults(id, 'woman') : characters[id]
  const parts = Array.from({ length: 12 }, () => new T.Group())
  const [body, head, eyes, mouth, hand, elbow, arm, other] = parts
  const limb = (p, colour, from, to, w, end = w) => rod(p, colour, from, to, w, end, 5)
  const facet = (p, colour, x, y, z, w, h, d) => shape(p, fleck, colour, x, y, z, w, h, d)
  if (woman) cyl(body, suit, 0, 1.073, 0, 0.32, 0.35, 0.65, 12).scale.z = 0.56
  else cyl(body, suit, 0, 0.999, 0, 0.365, 0.324, 0.797, 9).scale.z = 0.56
  panel(body, 0xfff8e6, [-0.17, 1.37, 0.175], [0.17, 1.37, 0.175], [0, 0.94, 0.198])
  facet(body, tie, 0, 1.296, 0.211, 0.104, 0.059, 0.051)
  sash(body, id, true)
  const face = group(head, 0, 0.06, 0)
  ball(face, skin, 0, -0.016, 0, 0.269, 0.295, 0.242)
  if (woman) haircut(face, f.hairstyle, hair, tie, house.hat === 3 ? 'sides' : 'none', true)
  else ball(face, hair, 0, 0.076, -0.073, 0.254, 0.215, 0.198)
  for (const s of sides) {
    facet(face, skin, s * 0.241, -0.015, 0, 0.058, 0.085, 0.051)
    expression(face, eyes, hair, f, s, true)
    spectacles(face, specs, s, true)
    if (!woman) whiskers(face, hair, style, s, true)
  }
  noseShape(face, f.nose, skin, true)
  facet(mouth, 0x552325, 0, 0, 0, 0.081, 0.028, 0.021)
  const cap = dekiel(face, kind, 0, 0.171, -0.015, true)
  cap.rotation.set(-0.035, 0, f.tilt)
  limb(arm, suit, [0, 0, 0], [0.195, -0.27, 0.152], 0.114, 0.101)
  limb(elbow, suit, [0, 0, 0], [0.083, 0.348, 0.23], 0.108, 0.065)
  ball(hand, skin, 0, 0.047, 0, 0.087, 0.165, 0.052)
  facet(hand, skin, 0.089, 0.031, 0, 0.049, 0.059, 0.035)
  limb(other, suit, [0, 0, 0], [-0.121, -0.306, 0.235], 0.128, 0.102)
  limb(other, suit, [-0.121, -0.306, 0.235], [0.072, -0.32, 0.513], 0.104, 0.079)
  ball(other, skin, 0.13, -0.32, 0.565, 0.108, 0.065, 0.079)
  for (let j = 0; j < 2; j++) {
    const leg = parts[8 + j]
    if (woman) {
      stocking(leg, suit, skin, true)
      pump(parts[10 + j], suit, true)
      continue
    }
    limb(parts[10 + j], suit, [0, 0, 0], [0, -0.424, 0], 0.136, 0.118)
    limb(leg, suit, [0, 0.039, 0], [0, -0.465, 0], 0.117, 0.098)
    facet(leg, black, 0, -0.465, 0.071, 0.147, 0.105, 0.207)
  }
  for (const part of parts) bake(part)
  return jointGeometry(parts)
}

export function tankard(p, x, y, z, handle = true) {
  const mug = group(p, x, y, z)
  // Amber facets through the fluted glass, bright bevels and a foam crown.
  cyl(mug, 0xe2dbbb, 0, 0.015, 0, 0.125, 0.121, 0.03, 14)
  cyl(mug, 0x914019, 0, 0.046, 0, 0.117, 0.119, 0.038, 14)
  cyl(mug, 0xe88816, 0, 0.155, 0, 0.115, 0.118, 0.185, 14)
  cyl(mug, 0xffbd36, 0, 0.257, 0, 0.116, 0.115, 0.038, 14)
  cyl(mug, 0xfff8d5, 0, 0.297, 0, 0.117, 0.116, 0.062, 14)
  for (let i = 0; i < 10; i++) {
    const a = (PI * i) / 5
    const r = group(mug)
    r.rotation.y = a
    panel(
      r,
      i % 4 === 0 ? 0xfff0a2 : 0xffae33,
      [-0.005, 0.034, 0.118],
      [0.005, 0.034, 0.118],
      [0.005, 0.278, 0.118],
      [-0.005, 0.278, 0.118],
    )
    ball(r, 0xfff3ce, 0, 0.324, 0.082, 0.043, 0.026 + 0.019 * Math.cos(i * 13), 0.04)
    if (i % 3 === 0) ball(r, 0xffedb5, 0.024, 0.198 + 0.037 * Math.sin(i), 0.113, 0.007)
  }
  ball(mug, 0xfffbda, 0, 0.335, 0, 0.092, 0.053, 0.092)
  ball(mug, 0xfdf6dc, 0.046, 0.274, 0.109, 0.025, 0.085, 0.016)
  if (!handle) return mug
  line(
    mug,
    silver,
    [
      [0.104, 0.257, 0],
      [0.186, 0.245, 0],
      [0.193, 0.157, 0],
      [0.181, 0.091, 0],
      [0.11, 0.07, 0],
    ],
    0.02,
    10,
  )
  line(
    mug,
    0xfff4d0,
    [
      [0.107, 0.267, 0.015],
      [0.185, 0.25, 0.019],
      [0.195, 0.191, 0.02],
    ],
    0.006,
  )
  return mug
}

// Pack permanently visible body parts only. A hand-held mug, tray or
// broom keeps independent visibility and materials.
export function packBody(root, accessories) {
  const joints = []
  function visit(node) {
    if (accessories.includes(node)) return
    if (node.children.some((child) => child.material === matte)) joints.push(node)
    for (const child of node.children) if (child.isGroup) visit(child)
  }
  visit(root)
  packJoints(root, joints)
}
// A single draw per guest. Keep the articulated transform hierarchy and
// index the rigid part from each vertex. Stains and drinks stay independent.
function jointGeometry(joints) {
  const parts = joints.map((j) => j.children.find((o) => o.isMesh && o.material === matte))
  const count = parts.reduce((sum, o) => sum + o.geometry.attributes.position.count, 0)
  const geo = new T.BufferGeometry()
  for (const name of ['position', 'normal', 'color']) {
    const values = new Float32Array(count * 3)
    let offset = 0
    for (const part of parts) {
      const attr = part.geometry.attributes[name]
      values.set(attr.array, offset)
      offset += attr.array.length
    }
    geo.setAttribute(name, new T.BufferAttribute(values, 3))
  }
  const indices = new Uint8Array(count)
  let offset = 0
  for (const [index, part] of parts.entries()) {
    const end = offset + part.geometry.attributes.position.count
    indices.fill(index, offset, end)
    offset = end
    part.removeFromParent()
    part.geometry.dispose()
  }
  geo.setAttribute('joint', new T.BufferAttribute(indices, 1))
  return geo
}
function packJoints(body, joints) {
  const geo = jointGeometry(joints)
  const shader = matte.clone()
  const bones = joints.map(() => new T.Matrix4())
  shader.uniforms = { screenPass, candlelight, bones: { value: bones } }
  shader.vertexShader =
    'attribute float joint;uniform mat4 bones[' +
    joints.length +
    '];\n' +
    matte.vertexShader
      .replace('vec4 mv=modelViewMatrix', 'mat4 transform=bones[int(joint)]; vec4 mv=transform')
      .replace('normalMatrix*normal', 'mat3(transform)*normal')
  const mesh = put(body, new T.Mesh(geo, shader))
  mesh.frustumCulled = false
  // Do this product once per visible joint instead of once per vertex.
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    for (let i = 0; i < joints.length; i++) bones[i].multiplyMatrices(camera.matrixWorldInverse, joints[i].matrixWorld)
  }
  return mesh
}
