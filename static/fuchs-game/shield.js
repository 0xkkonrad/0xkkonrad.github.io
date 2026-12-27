import * as T from './vendor/three.module.min.js'
import { group, panel, gold, rod, sides, welecja } from './models.js'
import { edition } from './edition.js'

// A shared shield for wall carvings, the house entrance and found objects.
// The three stripes use the same cuts as the SVG in the editor.
export function houseShield(parent, x, y, z, width) {
  const plate = group(parent, x, y, z)
  plate.scale.setScalar(width)
  const shape = edition.design.shield
  const upper = (u) => shape === 3 ? 0.48 + 0.12 * u ** 2 : 0.6
  const lower = (u) => {
    const a = Math.abs(u)
    if (shape === 2) return -0.6 + a * 0.49
    if (shape === 3) return -0.13 - 0.47 * Math.sqrt(1 - a * a)
    return -0.6 + 0.29 * a + 0.29 * (1 - Math.sqrt(1 - a * a))
  }
  for (let i = 0; i < 12; i++) {
    const a = (i - 6) / 6, b = (i - 5) / 6
    panel(plate, welecja[Math.floor(i / 4)], [a / 2, upper(a), 0], [a / 2, lower(a), 0],
      [b / 2, lower(b), 0], [b / 2, upper(b), 0])
    for (const edge of [upper, lower]) rod(plate, gold, [a / 2, edge(a), 0], [b / 2, edge(b), 0], 0.025)
  }
  for (const s of sides) rod(plate, gold, [s / 2, upper(s), 0], [s / 2, lower(s), 0], 0.025)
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
