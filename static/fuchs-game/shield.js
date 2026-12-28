import * as T from './vendor/three.module.min.js'
import { group, panel, facets, cyl, ball } from './models.js'
import { edition } from './edition.js'

// A single cutting pattern drives both the enamel in the game and the
// downloadable artwork. All dimensions below are fractions of the width.
const metals = {
  1: ['#7a401c', '#d58a33', '#ffe28b', '#a86026', '#fff3bf'],
  2: ['#43556a', '#9eaec3', '#e4f2ff', '#64758c', '#ffffff'],
  3: ['#090c13', '#222833', '#525c6b', '#141b28', '#8e9ba8'],
}
const rim = [[1, .024], [.978, .047], [.949, .053], [.926, .047], [.908, .032]]
const studs = [-1, 1].flatMap(side => [[side * .476, .449], [side * .476, .047]])

function outline(shape) {
  const edge = [[-.5, .6]]
  if (shape === 2) edge.push([-.5, -.11], [0, -.6], [.5, -.11])
  else {
    // Sample by angle to keep the shoulders smooth where the curve turns
    // almost vertical. Keep an exact centre vertex for the pointed tip.
    for (let i = -12; i <= 12; i++) {
      const t = i * Math.PI / 24
      const u = Math.sin(t)
      const y = shape === 3 ? -.13 - .47 * Math.cos(t) : -.6 + .29 * (Math.abs(u) + 1 - Math.cos(t))
      edge.push([u / 2, y])
    }
  }
  edge.push([.5, .6])
  if (shape === 3) {
    for (let i = 7; i >= -7; i--) {
      const u = i / 8
      edge.push([u / 2, .48 + .12 * u * u])
    }
  }
  return edge
}

function clip(polygon, signedDistance) {
  const kept = []
  let a = polygon.at(-1)
  if (!a) return kept
  let d = signedDistance(...a)
  for (const b of polygon) {
    const e = signedDistance(...b)
    if ((d > 0 && e < 0) || (d < 0 && e > 0)) {
      const u = d / (d - e)
      kept.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u])
    }
    if (e >= 0) kept.push(b)
    a = b
    d = e
  }
  return kept
}

function pattern(design) {
  const edge = outline(design.shield)
  const metal = metals[design.rim] ?? metals[1]
  const colors = design.colors.map(c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#161b25')
  // Each cut is a line. Split the chevron at the apex first so the two
  // slopes terminate at exactly the same heights on the centre seam.
  const halves = design.division === 4 ? [-1, 1].map(s => clip(edge, x => s * x)) : [edge]
  const [value, lo, hi] = design.division === 2 ? [(x, y) => -y, -.2, .2]
    : design.division === 3 ? [(x, y) => -x - y, -.21, .21]
    : design.division === 4 ? [(x, y) => -y - .82 * Math.abs(x), -.37, -.043]
    : [x => x, -1 / 6, 1 / 6]
  const fields = []
  for (const half of halves) {
    const rest = clip(half, (x, y) => value(x, y) - lo)
    fields.push(
      [colors[0], clip(half, (x, y) => lo - value(x, y))],
      [colors[1], clip(rest, (x, y) => hi - value(x, y))],
      [colors[2], clip(rest, (x, y) => value(x, y) - hi)],
    )
  }
  return { edge, fields, metal }
}

export function shieldSVG(design = edition.design) {
  const { edge, fields, metal } = pattern(design)
  // No external resources, masks or per-instance ids. Adjacent inline
  // previews and an exported copy can safely share a document.
  const coord = u => Number((100 * u).toFixed(4))
  function cut(points, scale, color, join = false) {
    const path = points.map(([x, y]) => coord(x * scale) + ',' + coord(-y * scale)).join(' ')
    const seam = join ? ' stroke="' + color + '" stroke-width=".12"' : ''
    return '<polygon points="' + path + '" fill="' + color + '"' + seam + '/>'
  }
  const rings = rim.slice(0, -1).map(([s], i) => cut(edge, s, metal[i])).join('')
  const face = fields.map(([c, polygon]) => cut(polygon, rim.at(-1)[0], c, true)).join('')
  const pins = studs.map(([x, y]) =>
    '<circle cx="' + coord(x) + '" cy="' + coord(-y) + '" r="1.23" fill="' + metal[0] + '"/>' +
    '<circle cx="' + coord(x - .002) + '" cy="' + coord(-y - .002) + '" r=".85" fill="' + metal[4] + '"/>'
  ).join('')
  return '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="600" viewBox="-50 -60 100 120">' +
    rings + face + pins + '</svg>'
}

// A closed, bevelled plate. The back carries its own outward-facing
// enamel so the same colour order reads correctly from either side.
export function houseShield(parent, x, y, z, width, design = edition.design) {
  const plate = group(parent, x, y, z)
  plate.scale.setScalar(width)
  const { edge, fields, metal } = pattern(design)
  function strip(target, color, [outer, near], [inner, far]) {
    const data = []
    const point = (i, scale, depth) => [edge[i][0] * scale, edge[i][1] * scale, depth]
    for (let i = 0; i < edge.length; i++) {
      const j = (i + 1) % edge.length
      const a = point(i, outer, near), b = point(j, outer, near)
      const c = point(j, inner, far), d = point(i, inner, far)
      data.push(...a, ...b, ...c, ...a, ...c, ...d)
    }
    facets(target, color, data)
  }
  strip(plate, metal[0], [1, -rim[0][1]], rim[0])
  const [scale, depth] = rim.at(-1)
  const inlays = fields.map(([color, polygon]) => {
    const points = polygon.map(([u, v]) => new T.Vector2(u * scale, v * scale))
    const data = []
    for (const triangle of T.ShapeUtils.triangulateShape(points, []))
      for (const i of triangle) data.push(points[i].x, points[i].y, depth)
    return [color, data]
  })
  for (const angle of [0, Math.PI]) {
    const face = group(plate)
    face.rotation.y = angle
    for (let i = 1; i < rim.length; i++) strip(face, metal[i - 1], rim[i - 1], rim[i])
    for (const [color, data] of inlays) facets(face, color, data)
    for (const [u, v] of studs) {
      cyl(face, metal[0], u, v, .052, .0123, .0123, .007, 12).rotation.x = Math.PI / 2
      ball(face, metal[4], u, v, .056, .009, .009, .005)
    }
  }
  return plate
}

// Hand-cut shapes in the coordinates of the shield, from the top edge
// downwards. Baking them into the wall keeps both copies in the room light.
export function shield(parent) {
  if (!edition.classic) return houseShield(parent, 0, -0.172, 0.044, 0.456)
  const g = group(parent, 0, 0.061, 0.044)
  g.scale.setScalar(0.001)
  const ink = 0x101821, page = 0xfff9df
  const face = (colour, z, ...points) => panel(g, colour, ...points.map(([x, y]) => [x, -y, z]))
  const cut = (colour, z, points) => {
    const contour = points.map(([x, y]) => new T.Vector2(x, -y))
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(contour, []))
      face(colour, z, points[a], points[b], points[c])
  }
  // Stroke in one plane. Adjacent segments share the same two edge points.
  function stroke(colour, z, width, points) {
    let last
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i]
      const [ax, ay] = points[i - 1] || points[i]
      const [bx, by] = points[i + 1] || points[i]
      const s = width / (2 * Math.hypot(by - ay, bx - ax))
      const dx = (by - ay) * s, dy = (ax - bx) * s
      const a = [x - dx, y - dy], b = [x + dx, y + dy]
      if (last) face(colour, z, last[0], a, b, last[1])
      last = [a, b]
    }
  }

  // The diagonal is silver. The griffin and serpent need a much wider
  // coloured field than the bands on the guests' sashes.
  const outline = [[-239,0],[239,0],[211,164],[144,322],[0,458],[-144,322],[-211,164]]
  face(0xe4eff7, 0, ...outline)
  face(0x489c75, 2, [-154,0],[239,0],[211,164],[181,235])
  face(0x6bbfee, 2, [-226,76],[105,359],[0,458],[-144,322],[-211,164])
  stroke(ink, 3, 4, [[-154,0],[181,235]])
  stroke(ink, 3, 4, [[-226,76],[105,359]])
  for (const sign of [-1,1]) {
    for (const [x,y] of [[245,10],[235,85],[222,159],[194,230],[160,307],[115,366],[55,423]])
      face(page, 4, [sign*x-6,y],[sign*x,y-6],[sign*x+6,y],[sign*x,y+6])
  }

  // Griffin looking left, raised wing, tufted tail and paw on the open book.
  cut(ink, 5, [[71,75],[66,51],[92,48],[94,75],[110,105],[147,109],[156,126],[140,150],
    [149,161],[142,173],[117,173],[121,163],[131,159],[116,140],[109,125],[91,126],
    [86,151],[67,151],[70,143],[78,138],[79,119],[65,101],[52,107],[55,91]])
  cut(ink, 6, [[64,57],[49,59],[42,70],[42,50],[55,43],[75,35],[90,37],[98,23],
    [100,48],[92,62],[104,71],[91,71],[98,83],[71,74],[53,82]])
  face(page, 8, [68,47],[81,44],[77,51])
  cut(ink, 5, [[99,91],[115,64],[154,17],[153,39],[129,73],[169,32],[165,55],[141,82],
    [174,60],[169,79],[132,102],[110,104]])
  stroke(ink, 5, 6, [[146,119],[165,125],[178,116],[179,94],[188,85]])
  face(ink, 5, [176,98],[184,81],[202,76],[194,91])
  face(ink, 6, [15,76],[47,79],[80,75],[80,126],[48,130],[15,125])
  face(page, 7, [20,82],[45,85],[45,124],[20,120])
  face(page, 7, [50,85],[76,81],[76,120],[50,124])
  stroke(ink, 9, 9, [[86,72],[77,83],[57,80],[55,87]])
  // SU / UM and CU / IQ / UE, cut into the two pages.
  const letters = {
    S: [[6,0],[0,0],[0,4],[6,4],[6,8],[0,8]],
    U: [[0,0],[0,8],[6,8],[6,0]],
    M: [[0,8],[0,0],[3,4],[6,0],[6,8]],
    C: [[6,0],[0,0],[0,8],[6,8]],
    I: [[3,0],[3,8]],
    Q: [[0,0],[6,0],[6,8],[0,8],[0,0]],
    E: [[6,0],[0,0],[0,8],[6,8]],
  }
  for (const [x,y,word] of [[25,92,'SU'],[25,106,'UM'],[55,89,'CU'],[55,100,'IQ'],[55,111,'UE']]) {
    for (let i = 0; i < 2; i++) {
      const u = x + 10*i
      const char = word[i]
      stroke(ink, 8, 1.5, letters[char].map(([a,b]) => [u+a,y+b]))
      if (char === 'E') stroke(ink, 8, 1.5, [[u,y+4],[u+5,y+4]])
      if (char === 'Q') stroke(ink, 8, 1.5, [[u+3,y+5],[u+8,y+10]])
    }
  }

  // V, C, F and the exclamation mark of the cyrkiel. Broaden the strokes
  // so its two crossing loops survive the view from the tables.
  for (const points of [
    [[-26,141],[-21,145],[-10,192],[-5,198],[1,196],[12,146],[19,128],[28,126],[33,132],[28,139],[13,138],[-18,127],[-30,129],[-36,138],[-35,151],[-26,157],[-13,154],[-8,145],[-12,140],[-17,145],[-15,153],[12,177],[17,193],[11,208],[-5,218],[-29,221],[-31,216],[-25,213],[-8,219],[0,230],[0,242],[-6,249],[-12,242],[-12,230],[-4,219],[11,213],[21,214],[22,219],[13,221],[-7,217],[-24,204],[-30,189],[-28,174],[-20,165],[-5,161],[14,165],[19,175],[16,185],[8,187],[3,181],[4,175]],
    [[34,147],[32,201]],
  ]) stroke(ink, 7, 5, points.map(([x, y]) => [x - 6, y * 0.87 + 27]))
  face(ink, 7, [26,206],[31,211],[26,216],[21,211])

  // The serpent coils back on itself, with the tapered end in its jaws.
  stroke(ink, 5, 13, [[-63,270],[-41,265],[-18,270],[-4,286],[-5,310],[-19,330],[-45,338],
    [-76,335],[-95,323],[-104,301],[-99,282],[-82,270],[-64,269]])
  stroke(ink, 6, 12, [[-6,304],[-17,291],[-37,285],[-59,290],[-67,301],[-56,313],[-35,313],[-13,303]])
  face(ink, 7, [-49,260],[-68,253],[-87,264],[-74,277],[-50,275])
  face(page, 8, [-73,262],[-64,260],[-66,265],[-71,266])
  stroke(page, 8, 2.5, [[-85,267],[-68,270],[-60,268]])
}
