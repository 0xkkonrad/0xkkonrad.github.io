// The studio, animation rig and society guests share the same fitted meshes.
// All primitives are baked into the existing joints after dressing.
import * as T from './vendor/three.module.min.js'
import { group, ball, box, cyl, rod, panel, facets, fabric, line, sides, bake } from './models.js'
import { dressArm } from './regalia.js'

const ivory = 0xfff8e6, gold = 0xe9b35d
const shade = (color, scale) => new T.Color(color).multiplyScalar(scale)
const tint = (color, other, amount) => new T.Color(color).lerp(new T.Color(other), amount)
const tau = Math.PI * 2

export function measurements(f, faceWidth) {
  const woman = f.model === 'woman'
  const [width, depth, limb] = {
    slim: [0.86, 0.9, 0.87], regular: [1, 1, 1], broad: [1.18, 1.04, 1.11], stout: [1.15, 1.22, 1.14],
  }[f.build]
  return {
    width: width * (woman ? 0.92 : 1), depth: depth * (woman ? 0.96 : 1),
    height: { short: 0.89, medium: 1, tall: 1.12 }[f.stature],
    headWidth: (1 + (faceWidth - 1) * 0.7) * (woman ? 0.96 : 1),
    headHeight: f.jaw === 'long' ? 1.075 : f.jaw === 'round' ? 0.95 : 1,
    shoulder: woman ? 0.285 : 0.302, sleeve: limb * (woman ? 0.88 : 1), leg: limb * (woman ? 0.94 : 1),
  }
}

// A succession of elliptical cross sections. Rows run from crown to chin,
// or from collar to hem. Partial arcs allow the hair to frame the face.
function shell(parent, color, rows, n = 14, from = 0, to = tau) {
  const surface = []
  let previous
  for (const [y, w, d, z = 0] of rows) {
    const ring = Array.from({ length: n + 1 }, (_, i) => {
      const angle = from + (to - from) * i / n
      return [w * Math.sin(angle), y, z + d * Math.cos(angle)]
    })
    if (previous) for (let i = 0; i < n; i++) {
      surface.push(...previous[i], ...ring[i], ...previous[i + 1], ...ring[i], ...ring[i + 1], ...previous[i + 1])
    }
    previous = ring
  }
  facets(parent, color, surface)
}

export function jacket(body, f, suit, skin, tie) {
  const woman = f.model === 'woman', stout = f.build === 'stout'
  const waist = stout ? 0.351 : woman ? 0.259 : f.build === 'slim' ? 0.288 : 0.306
  const shoulder = woman ? 0.321 : 0.361
  const hem = woman ? 0.35 : 0.323, hemY = woman ? 0.748 : 0.596
  const lapel = shade(suit, 1.6), piping = shade(suit, 0.48)
  const metal = f.metal === 'silver' ? 0xd9e4e6 : gold
  shell(body, suit, [
    [1.41, 0.164, 0.121], [1.352, shoulder - 0.03, 0.159], [1.262, shoulder, 0.188],
    [1.16, shoulder - 0.015, 0.196], [0.947, waist, 0.182], [0.792, 0.331, 0.183],
    [hemY, hem, woman ? 0.2 : 0.177], [hemY - 0.005, 0, 0],
  ])
  cyl(body, shade(skin, 0.78), 0, 1.395, 0, 0.122, 0.132, 0.211)
  cyl(body, ivory, 0, 1.377, 0, 0.188, 0.212, 0.082).scale.z = 0.84
  panel(body, ivory, [-0.168, 1.374, 0.169], [0.168, 1.374, 0.169], [0, 0.962, 0.209])
  for (const s of sides) {
    const edge = woman ? 0.237 : 0.266
    const lap = [[s * 0.121, 1.401, 0.145], [s * edge, 1.311, 0.129], [s * 0.178, 1.278, 0.181],
      [s * (edge - 0.025), 1.235, 0.167], [0, 0.933, 0.205]]
    panel(body, lapel, ...lap)
    rod(body, piping, lap[3], lap[4], 0.005)
    panel(body, 0xffffff, [s * 0.123, 1.413, 0.103], [0, 1.33, 0.206],
      [s * 0.095, 1.25, 0.207], [s * 0.155, 1.36, 0.155])
    // The pockets and rear half-belt curve into the side seams.
    const pocket = group(body, s * 0.194, 0.811, 0.149)
    pocket.rotation.y = s * 0.39
    box(pocket, piping, 0, 0, 0, 0.174, 0.03, 0.011)
    box(pocket, lapel, 0, 0.012, 0.003, 0.17, 0.018, 0.011)
    panel(body, piping, [0, 0.937, -0.19], [s * 0.223, 0.92, -0.141],
      [s * 0.22, 0.861, -0.145], [0, 0.876, -0.195])
    ball(body, metal, s * 0.196, 0.891, -0.158, 0.018, 0.018, 0.009)
    line(body, piping, [[s * 0.113, 1.355, -0.16], [s * 0.184, 1.241, -0.17],
      [s * 0.135, 0.902, -0.172], [s * 0.17, woman ? 0.751 : 0.604, -0.159]], 0.005)
  }
  for (const y of woman ? [0.932, 0.828] : [0.932, 0.828, 0.724]) ball(body, metal, 0, y, 0.193, 0.017, 0.017, 0.009)
  const silk = shade(tie, 1.5)
  if (f.neck === 'tie') {
    panel(body, tie, [-0.021, 1.3, 0.213], [-0.045, 1.08, 0.211], [0, 1.011, 0.21],
      [0.045, 1.08, 0.211], [0.021, 1.3, 0.213])
    rod(body, metal, [-0.039, 1.157, 0.217], [0.04, 1.163, 0.217], 0.006)
  } else for (const s of sides) {
    if (f.neck === 'ribbon') {
      const tail = group(body, 0, 1.299, 0.217)
      tail.rotation.z = s * 0.28
      panel(tail, tie, [-0.023, 0, 0], [0.023, 0, 0], [0.029, -0.18, 0], [0, -0.158, 0], [-0.029, -0.18, 0])
      ball(body, tie, s * 0.062, 1.31, 0.223, 0.076, 0.039, 0.032).rotation.z = s * 0.4
    } else {
      ball(body, tie, s * 0.067, 1.299, 0.222, 0.078, 0.06, 0.036)
    }
    rod(body, silk, [s * 0.029, 1.3, 0.25], [s * 0.104, 1.321, 0.245], 0.006, 0.001)
  }
  ball(body, tie, 0, 1.299, 0.236, 0.043, 0.039, 0.032)
  if (f.neck === 'ribbon') ball(body, metal, 0, 1.299, 0.267, 0.019)
}

// Trace the healed line directly on the selected cheek and jaw. A narrow
// shadow and the lighter ridge stay flush even on a sharply tapered face.
function schmiss(face, skin, style) {
  const probe = new T.Raycaster()
  face.updateWorldMatrix(true, true)
  const direction = new T.Vector3(0, 0, -1).transformDirection(face.matrixWorld)
  const surface = [...face.children]
  const low = tint(shade(skin, 0.52), 0x883d3a, 0.21)
  const high = tint(skin, 0xffdebb, 0.44)
  function seam(s, temple, offset) {
    let last
    for (let i = 0; i <= 8; i++) {
      const t = i / 8
      const x = s * (temple ? 0.146 + t * 0.054 : 0.196 - t * 0.112)
      const y = (temple ? 0.109 - t * 0.127 : -0.042 - t * 0.11) + offset + Math.sin(t * Math.PI) * 0.008
      probe.set(face.localToWorld(new T.Vector3(x, y, 1)), direction)
      const hit = probe.intersectObjects(surface, false)[0]
      if (!hit) continue
      const z = face.worldToLocal(hit.point).z + 0.002
      const w = 0.007 * Math.sin(Math.PI * t)
      const row = [[x, y - w, z], [x, y + w * 0.25, z + 0.003], [x, y + w, z]]
      if (last) for (let j = 0; j < 2; j++) panel(face, j ? high : low, last[j], row[j], row[j + 1], last[j + 1])
      last = row
    }
  }
  seam(style === 'right' ? -1 : 1, style === 'temple', 0)
  if (style === 'pair') seam(1, false, -0.035)
}

export function complexion(face, f, skin) {
  const woman = f.model === 'woman'
  const [cheek, chin] = { square: [0.228, 0.182], round: [0.205, 0.119], sharp: [0.154, 0.055], long: [0.172, 0.1] }[f.jaw]
  const jaw = woman ? 0.88 : 1
  const blush = tint(skin, 0xcd5349, woman ? 0.3 : 0.16)
  shell(face, skin, [
    [0.231, 0.212, 0.18], [0.093, 0.248, 0.23], [-0.043, 0.251, 0.239],
    [-0.16, cheek * jaw, 0.187, 0.034], [woman ? -0.232 : -0.25, chin * jaw, 0.125, 0.067],
    [woman ? -0.246 : -0.264, 0, 0, 0.067],
  ])
  for (const s of sides) {
    ball(face, skin, s * 0.243, -0.024, 0, woman ? 0.047 : 0.057, 0.076, 0.049)
    ball(face, shade(skin, 0.66), s * 0.262, -0.026, 0.036, 0.021, 0.042, 0.017)
    ball(face, skin, s * 0.126, -0.067, 0.156, 0.084, 0.066, 0.068)
    ball(face, blush, s * 0.135, -0.066, 0.211, 0.046, 0.021, 0.01)
    if (woman) {
      ball(face, gold, s * 0.263, -0.077, 0.04, 0.017)
      rod(face, gold, [s * 0.263, -0.08, 0.04], [s * 0.264, -0.117, 0.045], 0.005)
      ball(face, ivory, s * 0.264, -0.127, 0.045, 0.023, 0.029, 0.023)
    }
  }
  if (f.scar && f.scar !== 'none') schmiss(face, skin, f.scar)
}

// A lock follows a swept path with a broad root, a raised middle and a
// tapered end. Each cross-section turns with the strand.
function lock(face, color, path, width, depth = width) {
  const vertices = path.map(p => new T.Vector3(...p))
  const points = []
  let previous, axis
  for (const [i, v] of vertices.entries()) {
    const tangent = vertices[Math.min(i + 1, vertices.length - 1)].clone().sub(vertices[Math.max(0, i - 1)]).normalize()
    axis ??= new T.Vector3(0, 0, 1)
    if (Math.abs(tangent.dot(axis)) > 0.96) axis.set(0, 1, 0)
    const right = new T.Vector3().crossVectors(tangent, axis).normalize()
    axis.crossVectors(right, tangent).normalize()
    const size = i === vertices.length - 1 ? 0.04 : i === 0 ? 0.64 : 1
    const ring = Array.from({ length: 7 }, (_, j) => v.clone()
      .addScaledVector(right, width * size * Math.cos(tau * j / 6))
      .addScaledVector(axis, depth * size * Math.sin(tau * j / 6)).toArray())
    if (previous) for (let j = 0; j < 6; j++)
      points.push(...previous[j], ...ring[j], ...previous[j + 1], ...ring[j], ...ring[j + 1], ...previous[j + 1])
    previous = ring
  }
  facets(face, color, points)
}

// Most of the crown is normally under the cap. Give uncovered heads a
// continuous comb line, or two staggered rows of curls, visible from above.
function crown(face, cut, hair, light) {
  if (cut === 'curls') {
    for (let i = 0; i < 10; i++) {
      const angle = tau * i / 10
      ball(face, i % 3 ? hair : light, 0.167 * Math.sin(angle), 0.228, 0.149 * Math.cos(angle),
        0.094, 0.072, 0.089).rotation.y = angle
    }
    for (let i = 0; i < 5; i++) {
      const angle = tau * (i + 0.25) / 5
      ball(face, i % 2 ? hair : light, 0.079 * Math.sin(angle), 0.282, 0.07 * Math.cos(angle),
        0.102, 0.067, 0.094).rotation.y = angle
    }
  } else if (cut === 'crop') {
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.053, y = 0.298 - 0.0045 * i * i, z = 0.194 - 0.005 * i * i
      lock(face, i % 2 ? hair : light, [[x, 0.179, -z], [x, y - 0.029, -z * 0.62],
        [x, y, 0], [x, y - 0.028, z * 0.62], [x - 0.025, 0.189, z]], 0.037, 0.02)
    }
  } else {
    const part = cut === 'part' || cut === 'bob' ? 0.062 : 0
    for (const s of sides) for (let i = -2; i <= 2; i++) {
      const slope = 1 - 0.058 * i * i
      const z = i * 0.071
      lock(face, i % 2 ? hair : light, [
        [part, 0.221, z], [part + s * 0.03, 0.139 + slope * 0.157, z],
        [s * 0.134 * slope + part * 0.45, 0.135 + slope * 0.147, z - 0.015],
        [s * 0.211 * slope, 0.117 + slope * 0.106, z - 0.032],
        [s * 0.249 * slope, 0.12, z - 0.044],
      ], 0.03, 0.049)
    }
  }
}

export function haircut(face, cut, hair, tie, exposed = 'none', distant = false) {
  const bob = cut === 'bob', plait = cut === 'braid', bun = cut === 'bun'
  const light = tint(shade(hair, 1.24), 0xffc48a, 0.024), dark = shade(hair, 0.68)
  const full = exposed === 'full'
  if (distant) {
    ball(face, hair, 0, 0.078, -0.082, 0.266, 0.205, 0.195, true)
    if (exposed === 'sides') ball(face, hair, 0, 0.196, 0, 0.247, 0.092, 0.204)
    if (bob) shell(face, hair, [[0.134, 0.277, 0.262], [-0.204, 0.31, 0.281]], 9, 0.98, tau - 0.98)
    if (bun) ball(face, hair, 0, 0.015, -0.29, 0.151, 0.154, 0.142)
    if (plait) for (const s of sides) {
      rod(face, hair, [s * 0.24, 0.058, 0], [s * 0.3, -0.377, 0.16], 0.068, 0.047)
      ball(face, tie, s * 0.3, -0.355, 0.16, 0.057)
    }
    return
  }
  // The upper cap covers the open skull even when a hat is removed or
  // knocked off. The temple arc overlaps it just below the crown.
  shell(face, hair, [[full ? 0.29 : 0.265, 0, 0], [full ? 0.263 : 0.245, 0.19, 0.17],
    [0.23, 0.229, 0.202], [0.182, 0.245, 0.217], [0.139, 0.25, 0.225]], 14)
  if (full) crown(face, cut, hair, light)
  shell(face, hair, [[0.185, 0.241, 0.213], [0.085, 0.268, 0.249], [-0.052, 0.258, 0.247],
    [bob ? -0.218 : -0.116, bob ? 0.278 : 0.209, bob ? 0.254 : 0.196]], 18, 1.19, tau - 1.19)
  if (!bob && cut !== 'curls') for (let i = -4; i <= 4; i++) {
    const t = i * 0.363
    const x = Math.sin(t), z = -Math.cos(t)
    lock(face, i % 2 ? light : hair, [[x * 0.232, 0.157, z * 0.218], [x * 0.261, 0.071, z * 0.245],
      [x * 0.25, -0.031, z * 0.245], [x * 0.204, -0.13, z * 0.207]], 0.031, 0.022)
  }
  for (const s of sides) {
    ball(face, hair, s * 0.218, 0.082, 0.028, 0.053, 0.116, 0.112)
    lock(face, hair, [[s * 0.21, 0.141, 0.083], [s * 0.225, 0.072, 0.11],
      [s * 0.232, 0.025, 0.096], [s * 0.219, cut === 'crop' ? 0.001 : -0.062, 0.074]], 0.028, 0.036)
  }
  if (cut === 'curls') {
    for (let i = -4; i <= 4; i++) {
      const t = i * 0.36
      ball(face, i % 2 ? hair : light, Math.sin(t) * 0.224, -0.018 + 0.023 * Math.cos(3 * i), -Math.cos(t) * 0.218,
        0.084, 0.096, 0.073).rotation.y = -t
    }
    for (let i = -2; i <= 2; i++) ball(face, i % 2 ? hair : light,
      0.073 * i, 0.152 + 0.009 * Math.cos(4 * i), 0.198 - 0.017 * i * i, 0.072, 0.049, 0.056).rotation.z = 0.42
  } else if (cut === 'crop') {
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.054, z = 0.199 - 0.007 * i * i
      lock(face, i % 2 ? hair : light, [[x, 0.208, z - 0.017], [x, 0.172, z], [x - 0.018, 0.127, z + 0.015]], 0.042, 0.021)
    }
  } else {
    const part = cut === 'part' || bob
    for (const s of sides) {
      const start = part ? 0.069 : 0
      lock(face, s > 0 ? light : hair, [[start, 0.198, 0.187], [s * 0.081, 0.158, 0.198],
        [s * 0.164, 0.14, 0.166], [s * 0.222, 0.071, 0.128]], 0.042, 0.033)
      if (full) lock(face, s > 0 ? hair : light, [[start, 0.288, 0.005], [s * 0.095, 0.264, 0.099],
        [s * 0.176, 0.199, 0.145], [s * 0.235, 0.092, 0.109]], 0.049, 0.047)
    }
    if (part) lock(face, light, [[0.077, 0.189, 0.186], [0.019, 0.156, 0.214],
      [-0.071, 0.132, 0.22], [-0.149, 0.113, 0.188], [-0.197, 0.082, 0.151]], 0.025, 0.024)
  }
  if (bob) {
    shell(face, hair, [[0.124, 0.26, 0.244], [0.019, 0.304, 0.278], [-0.163, 0.313, 0.283],
      [-0.228, 0.275, 0.244], [-0.229, 0.185, 0.169]], 16, 0.985, tau - 0.985)
    for (const s of sides) for (let i = 0; i < 6; i++) {
      const t = 0.974 + i * 0.369, x = s * Math.sin(t), z = Math.cos(t)
      lock(face, i % 3 ? hair : light, [[x * 0.253, 0.111, z * 0.252], [x * 0.304, 0.001, z * 0.275],
        [x * 0.312, -0.154, z * 0.284], [x * 0.281, -0.24 + i * 0.003, z * 0.247]], 0.035, 0.021)
    }
  } else if (plait) {
    for (const s of sides) {
      const center = t => [s * (0.237 + 0.063 * Math.sin(t * 2.45)), 0.05 - t * 0.43, -0.052 + 0.25 * t]
      for (let i = 0; i < 8; i++) {
        const [x, y, z] = center(i / 8), sign = i % 2 ? 1 : -1
        const knot = ball(face, sign > 0 ? hair : light, x + 0.013 * sign, y, z, 0.063 - i * 0.002, 0.082, 0.058, true)
        knot.rotation.set(-0.49, 0, 0.63 * sign)
      }
      const [x, y, z] = center(1)
      ball(face, tie, x, y + 0.026, z, 0.058, 0.031, 0.056)
      ball(face, gold, x, y + 0.026, z + 0.047, 0.019)
      lock(face, hair, [[x, y + 0.03, z], [x, y - 0.021, z + 0.017], [x + 0.025 * s, y - 0.096, z + 0.033]], 0.046, 0.039)
    }
  } else if (bun) {
    ball(face, dark, 0, -0.006, -0.285, 0.155, 0.143, 0.129, true)
    for (let i = 0; i < 7; i++) {
      const a = i * tau / 7
      ball(face, i % 2 ? light : hair, 0.082 * Math.cos(a), -0.015 + 0.079 * Math.sin(a), -0.345,
        0.084, 0.066, 0.071).rotation.z = a + 0.74
    }
    ball(face, hair, 0, -0.012, -0.378, 0.069, 0.069, 0.057)
    rod(face, gold, [-0.14, -0.088, -0.365], [0.158, 0.071, -0.327], 0.006, 0.012)
    ball(face, ivory, 0.161, 0.073, -0.327, 0.026)
  }
}

// The standing pose has the same local shoulder and hip anchors as the
// moving player. Pivot each baked arm at its shoulder for a greeting.
export function addStandingPose({ body, suit, skin, fit }) {
  const sleeve = fit ? fit.sleeve / fit.width : 1
  const legWidth = fit ? fit.leg / fit.width : 1
  const woman = fit?.costume.model === 'woman'
  const arms = sides.map(s => {
    const arm = group(body, s * (fit?.shoulder ?? 0.302), 1.26, 0)
    const elbow = [s * 0.103, -0.295, -0.011], cuff = [s * 0.108, -0.535, 0.105]
    ball(arm, suit, 0, 0, 0, 0.106 * sleeve)
    rod(arm, suit, [0, 0, 0], elbow, 0.108 * sleeve, 0.087 * sleeve)
    if (fit?.costume.band === 'arm') {
      const upper = group(arm)
      const axis = new T.Vector3(...elbow)
      upper.scale.set(sleeve, axis.length(), sleeve)
      upper.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize())
      dressArm(upper, fit.costume, fit.uniform, s)
    }
    ball(arm, suit, ...elbow, 0.089 * sleeve)
    rod(arm, suit, elbow, cuff, 0.089 * sleeve, 0.071 * sleeve)
    const wrist = [s * 0.107, -0.579, 0.125]
    rod(arm, ivory, cuff, wrist, 0.071 * sleeve, 0.069 * sleeve)
    ball(arm, gold, s * (0.106 + 0.068 * sleeve), -0.557, 0.108, 0.012)
    ball(arm, skin, s * 0.103, -0.633, 0.139, 0.061, 0.088, 0.063)
    for (let j = 0; j < 4; j++)
      ball(arm, skin, s * 0.098, -0.673, 0.093 + j * 0.029, 0.041, 0.045, 0.021)
    ball(arm, skin, s * 0.068, -0.618, 0.179, 0.036, 0.049, 0.033)
    bake(arm)
    return arm
  })
  const knees = []
  const legs = sides.map(s => {
    if (woman) {
      const leg = group(body, s * 0.156, 0.391, 0.014)
      knees.push(leg.position)
      const calf = group(leg)
      calf.scale.set(legWidth, (0.391 - 0.11524) / 0.465, 0.89)
      stocking(calf, suit, skin)
      const shoe = group(leg, 0, 0.11524 - 0.391, 0)
      shoe.scale.set(0.94, 0.86, 0.94)
      shoe.rotation.y = s * 0.23
      pump(shoe, suit)
      bake(leg)
      return leg
    }
    const leg = group(body, s * 0.145, 0.661, 0)
    const knee = [s * 0.021, -0.275, 0.018]
    rod(leg, suit, [0, 0, 0], knee, 0.128 * legWidth, 0.11 * legWidth)
    ball(leg, suit, ...knee, 0.116 * legWidth)
    rod(leg, suit, knee, [s * 0.041, -0.559, 0], 0.113 * legWidth, 0.099 * legWidth)
    const boot = group(leg, s * 0.041, -0.587, 0.053)
    boot.rotation.y = s * 0.19
    ball(boot, 0x221b22, 0, 0.014, 0.017, 0.118, 0.088, 0.208, true)
    ball(boot, 0x11111a, 0, -0.046, 0.021, 0.119, 0.029, 0.213, true)
    for (const z of [0.039, 0.076]) box(boot, 0x705349, 0, 0.083, z, 0.102, 0.014, 0.017)
    bake(leg)
    return leg
  })
  if (woman) skirt(body, suit).drape(...knees)
  return { arms, legs }
}

// Shoes face +Z in the studio and on seated guests. The heel and toe share
// one ground plane 0.134 below the ankle, with an open arch between them.
export function pump(parent, suit, distant = false) {
  const ink = 0x171420, leather = tint(shade(suit, 0.7), ink, 0.32)
  const patent = tint(leather, 0x8e8495, 0.17)
  const heel = group(parent, 0, 0, -0.056)
  cyl(heel, leather, 0, -0.081, 0, 0.046, 0.023, 0.091, 10)
  cyl(heel, ink, 0, -0.126, 0, 0.026, 0.028, 0.016, 10)
  if (distant) {
    ball(parent, leather, 0, -0.014, -0.015, 0.089, 0.068, 0.099)
    rod(parent, leather, [0, -0.008, 0], [0, -0.082, 0.147], 0.068, 0.056)
    ball(parent, leather, 0, -0.084, 0.153, 0.087, 0.055, 0.115)
    return
  }
  // Loft the vamp over the instep and round off the toe. The exposed
  // underside follows the insole up to the heel instead of filling the arch.
  let previous
  for (const [z, w, sole, top] of [
    [-0.109, 0.036, -0.036, 0.021], [-0.064, 0.081, -0.05, 0.044],
    [0.018, 0.077, -0.055, 0.027], [0.092, 0.079, -0.113, -0.014],
    [0.133, 0.095, -0.134, -0.027], [0.193, 0.082, -0.134, -0.039],
    [0.239, 0.042, -0.119, -0.061], [0.252, 0.008, -0.098, -0.081],
  ]) {
    const points = [
      [-w * 0.83, sole, z], [w * 0.83, sole, z], [w, sole + 0.014, z],
      [w * 0.91, top - 0.019, z], [w * 0.52, top, z], [-w * 0.52, top, z],
      [-w * 0.91, top - 0.019, z], [-w, sole + 0.014, z],
    ]
    if (!previous) panel(parent, leather, ...points)
    else for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      const color = i < 2 || i === 7 ? ink : z > 0.2 || i === 4 ? patent : leather
      panel(parent, color, previous[i], previous[j], points[j], points[i])
    }
    previous = points
  }
  panel(parent, patent, ...previous)
  rod(parent, ink, [-0.078, -0.041, 0.112], [0.078, -0.041, 0.112], 0.014)
  box(parent, gold, 0, -0.016, 0.115, 0.045, 0.015, 0.028)
  box(parent, leather, 0, -0.007, 0.115, 0.024, 0.008, 0.015)
  cyl(parent, leather, 0, 0.039, 0, 0.067, 0.068, 0.022)
}

export function stocking(parent, suit, skin, distant = false) {
  const hose = tint(tint(0x47404a, skin, 0.14), suit, 0.2)
  if (distant) return cyl(parent, hose, 0, -0.235, 0, 0.084, 0.056, 0.47, 7)
  shell(parent, hose, [
    [0.009, 0, 0], [0, 0.069, 0.071], [-0.103, 0.079, 0.088, -0.005],
    [-0.189, 0.077, 0.085, -0.009], [-0.37, 0.051, 0.055, -0.003],
    [-0.466, 0.054, 0.063], [-0.478, 0, 0],
  ], 9)
}

// The upper legs are covered by a single closed skirt. Its waist stays fixed
// inside the jacket and a continuous hem follows the two solved knees.
// A dark lining closes the underside during a fall or an overhead view.
export function skirt(body, suit) {
  const sectors = 32
  const rows = [0, 0.45, 0.9, 0.955, 1]
  const count = sectors * ((rows.length - 1) * 6 + 3)
  const geo = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const color = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const rings = rows.map(() => Array.from({ length: sectors }, () => new T.Vector3()))
  const hem = tint(shade(suit, 1.65), 0xccc1b2, 0.09)
  const lining = tint(shade(suit, 0.34), 0x18131e, 0.27)
  const folds = [0.72, 0.94, 1.01, 0.65].map(k => shade(suit, k))
  const weave = Array.from({ length: sectors }, (_, i) => {
    const a = i * tau / sectors, x = Math.sin(a)
    return { x, z: Math.cos(a), blend: Math.max(0, Math.min(1, 0.5 + x * 1.15)),
      pleat: i % 4 === 2 ? 0.905 : i % 2 ? 1 : 0.967 }
  })
  let offset = 0
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < sectors; i++) {
    const c = j === rows.length - 2 ? hem : j === rows.length - 1 ? lining : folds[i % 4]
    for (let v = 0; v < 6; v++) color.setXYZ(offset++, c.r, c.g, c.b)
  }
  while (offset < count) color.setXYZ(offset++, lining.r, lining.g, lining.b)
  geo.setAttribute('color', color)
  geo.setAttribute('position', position)
  const cloth = fabric(body, geo)
  cloth.name = 'pleatedSkirt'
  cloth.frustumCulled = false
  const centre = new T.Vector3()
  const floor = new T.Vector3()
  function place(a) {
    position.setXYZ(offset++, a.x, a.y, a.z)
  }
  function drape(left, right, frame) {
    const m = frame?.elements
    if (m) floor.set(m[1], m[5], m[9])
    const spread = Math.max(0, Math.abs(right.x - left.x) - 0.34)
    for (let i = 0; i < sectors; i++) {
      const { x, z, blend, pleat } = weave[i]
      const kx = left.x + (right.x - left.x) * blend
      const ky = left.y + (right.y - left.y) * blend
      const kz = left.z + (right.z - left.z) * blend
      const dx = (0.214 + 0.04 * spread) * x * pleat
      const dz = 0.23 * z * pleat
      for (let j = 0; j < rows.length; j++) {
        const t = rows[j]
        const curve = t * (1 - t)
        const point = rings[j][i].set(
          x * 0.318 * (1 - t) + (kx + dx) * t + x * 0.024 * curve,
          0.766 * (1 - t) + (ky - 0.036) * t + z * kz * 0.56 * curve,
          z * 0.168 * (1 - t) + (kz + dz) * t + z * 0.088 * curve,
        )
        if (m) {
          const height = floor.dot(point) + m[13]
          if (height < 0.009) point.addScaledVector(floor, (0.009 - height) / floor.lengthSq())
        }
      }
    }
    offset = 0
    for (let j = 1; j < rows.length; j++) {
      const a = rings[j - 1], b = rings[j]
      for (let i = 0; i < sectors; i++) {
        const k = (i + 1) % sectors
        place(a[i]); place(b[i]); place(a[k])
        place(b[i]); place(b[k]); place(a[k])
      }
    }
    const edge = rings[rows.length - 1]
    centre.lerpVectors(left, right, 0.5)
    centre.y -= 0.017
    for (let i = 0; i < sectors; i++) {
      place(edge[i]); place(centre); place(edge[(i + 1) % sectors])
    }
    position.needsUpdate = true
    geo.computeVertexNormals()
  }
  return { cloth, drape }
}

// Guests transition between a chair and the aisle. Update the cloth and the
// heel anchors after the party rig sets its leg joints, before the draw.
export function guestSkirt(body, legs, suit) {
  const { cloth, drape } = skirt(body, suit)
  const shoes = sides.map(() => {
    const shoe = group(body)
    pump(shoe, suit)
    bake(shoe)
    return shoe
  })
  const up = new T.Vector3(0, 1, 0), neutral = new T.Quaternion()
  const prev = [new T.Vector3(Infinity), new T.Vector3(Infinity)]
  cloth.updateMatrix = function () {
    this.visible = legs[0].scale.y > 0.01
    neutral.copy(body.quaternion).invert().multiply(yaw.setFromAxisAngle(up, body.rotation.y))
    for (let i = 0; i < 2; i++) {
      const shoe = shoes[i], leg = legs[i]
      shoe.position.set(0, -0.465 * leg.scale.y, 0).applyQuaternion(leg.quaternion).add(leg.position)
      shoe.quaternion.copy(neutral)
      shoe.rotateY(sides[i] * 0.13)
      shoe.scale.set(1, 0.91 / body.scale.y, 1)
      if (!this.visible) shoe.scale.setScalar(0.001)
    }
    if (!prev[0].equals(legs[0].position) || !prev[1].equals(legs[1].position))
      drape(prev[0].copy(legs[0].position), prev[1].copy(legs[1].position))
    T.Mesh.prototype.updateMatrix.call(this)
  }
  const yaw = new T.Quaternion()
  cloth.updateMatrix()
  return shoes
}
