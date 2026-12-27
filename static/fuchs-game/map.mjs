// Positions in metres. North (negative Z) is the green room.
import { affiliation, isFilister } from './regalia.mjs'
export const drinks = [
  { id: 'light', x: 0, color: 0xef971a, rim: '#ffbd40' },
  { id: 'dark', x: 1.16, color: 0x552015, rim: '#8b4126' },
  { id: 'zero', x: -1.42, color: 0xe6bc4c, rim: '#44bffd' },
  { id: 'berry', x: -2.94, color: 0xd32359, rim: '#f74478' },
  { id: 'tea', x: 2.32, color: 0xb85a16, rim: '#f1b85d' },
]
const PI = Math.PI
export const rows = [-4, 0, 4]
export const stations = {
  tap: drinks[0],
  window: { x: -6.31, z: -4.65, y: 1.55, reach: 1.65 },
  mirror: { x: 6.28, z: -7.76, y: 1.48, reach: 1.75 },
  cupboard: { x: -5.05, z: 9.55, y: 1.46, reach: 2.15 },
  sink: { x: 3.86, z: 9.57, y: 1.24, reach: 2.25 },
  sofa: { x: -4.7, z: -10.51, y: 0.85, reach: 1.75 },
  guestbook: { x: -2.03, z: -10.23, y: 1.26, reach: 1.75 },
  piano: { x: 6.04, z: -3.24, y: 1.19, reach: 2.3 },
  camera: { x: 6.22, z: -1.82, y: 1.42, reach: 1.65 },
  garden: { x: 6.84, z: 4.65, y: 1.4, reach: 1.8 },
  rapier: { x: -6.29, z: -3.35, y: 2, reach: 2.15 },
}
export const foyerRug = { x: 5.6, z: stations.garden.z }
export const guests = [
  { x: -1.61, z: -5.68, look: 0, model: 0, role: 'olderman' },
  { x: 0, z: -5.68, look: 0, model: 1, role: 'filister' },
  { x: 1.61, z: -5.68, look: 0, model: 2, role: 'barwiarz' },
]
// Seat the two old friends across the aisle, close enough to start an argument.
const faces = [3, 7, 10, 4, 11, 8, 6, 5, 12, 13, 14, 15, 16, 17]
for (const x of rows)
  for (const z of x === 0 ? [-1, 0.68, 2.4] : [-0.76, 2.15]) {
    for (const s of [-1, 1]) {
      const model = faces.shift()
      const role = isFilister(model) ? 'filister' : model === 5 ? 'thirsty' : 'barwiarz'
      guests.push({ x: x + s * 0.855, z, look: (-s * PI) / 2, model, role })
    }
  }
guests.push({ x: 5.07, z: -3.96, look: 1.02, model: 18, role: 'pianist' })

for (const g of guests) {
  g.present = true
  g.corporation = affiliation(g.model)
  g.rank = isFilister(g.model) ? 'filister' : 'barwiarz'
}
// x, z, width, depth, top. The same surfaces support collision and placing mugs.
export const tables = [
  [0, -4.88, 5.4, 1.08, 0.88],
  ...rows.map((x) => [x, 0.7, 1.04, 5.2, 0.88]),
  [-0.36, 9.89, 6.72, 1.28, 1.07],
  [2.12, -8.87, 1.47, 0.73, 0.52],
]
export const solids = [
  ...tables,
  [stations.cupboard.x, stations.cupboard.z + 0.47, 2.56, 1.54],
  [-1.72, -6.7, 9.82, 0.22],
  [6, -6.7, 1.3, 0.22],
  [-4.18, 6.7, 4.92, 0.22],
  [4.18, 6.7, 4.92, 0.22],
  [6.22, -3.24, 0.8, 2.09],
  [stations.camera.x, stations.camera.z, 0.44, 0.46],
  [-6.23, 0.7, 0.63, 4.6],
  [2.12, -10.51, 3.55, 1.16],
  [-4.7, -10.51, 2.95, 1.16],
  [stations.guestbook.x, stations.guestbook.z, 1.41, 0.8],
  [-0.26, -9.27, 1.16, 2.6],
  [5.49, -9.66, 1.17, 2.07],
  [4.84, 10.05, 3, 1.24],
]
export const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function acrossWall(p, g) {
  for (const [z, x, w] of [
    [6.7, 0, 1.72],
    [-6.7, 4.27, 1.17],
  ]) {
    if ((p.z - z) * (g.z - z) < 0 && Math.abs(p.x + ((g.x - p.x) * (z - p.z)) / (g.z - p.z) - x) > w) return true
  }
  return false
}
export function collide(p, people) {
  let contact = null
  function push(x, z, r, person) {
    const dx = p.x - x,
      dz = p.z - z,
      d = Math.hypot(dx, dz)
    if (d >= r) return
    // A shoulder scrape removes little forward momentum. Keep the strongest
    // normal contact, even if a single step touches two people.
    const normal = d ? -(p.vx * dx + p.vz * dz) / d : 0
    if (normal > (contact?.normal || 0)) contact = { person, normal }
    if (!d) {
      p.x += r
      return
    }
    p.x += (dx * (r - d)) / d
    p.z += (dz * (r - d)) / d
  }
  for (const a of people) if (a.present) push(a.x, a.z, a.stand ? 0.75 : 0.65, a)

  for (const [x, z, w, d] of solids) {
    const west = p.x - x + w / 2,
      east = x + w / 2 - p.x,
      north = p.z - z + d / 2,
      south = z + d / 2 - p.z
    const depth = Math.min(west, east, north, south)
    // A shove can carry the centre inside. Leave through the nearest face,
    // never across the whole table or along a wall.
    if (depth < 0) push(clamp(p.x, x - w / 2, x + w / 2), clamp(p.z, z - d / 2, z + d / 2), 0.225)
    else if (depth === west) p.x -= west + 0.225
    else if (depth === east) p.x += east + 0.225
    else if (depth === north) p.z -= north + 0.225
    else p.z += south + 0.225
  }
  p.x = clamp(p.x, -6.14, 6.14)
  p.z = clamp(p.z, -11, 11)
  return contact
}

export const gardenSeats = [-4, 0, 4].map((x, i) => ({ x, z: -4, model: [1, 5, 7][i], look: 0 }))
export const seats = (outside) => (outside ? gardenSeats : guests)
export function tapPoint(outside, i) {
  return { x: outside ? [-2, 0, 2, -4, 4, 5.45][i] : (drinks[i]?.x ?? stations.sink.x), z: outside ? 2.45 : 8.36 }
}
export function place(outside, id) {
  if (id < 6) return tapPoint(outside, id)
  const g = seats(outside)[id - 6]
  if (!g) return null
  if (outside) return { x: g.x, z: -2.45 }
  if (id < 9) return { x: g.x, z: -3.62 }
  if (id === 23) return { x: 4.15, z: -3.14 }
  return { x: g.x - Math.sign(g.look) * 0.99, z: g.z }
}

// Reuse the hall's collision geometry for keyboard movement and click-to-run.
// The compact static graph is built once. Dynamic targets resolve on arrival.
let graph
function floor() {
  const nodes = []
  const columns = 49
  for (let j = 0; j <= 88; j++)
    for (let i = 0; i < columns; i++) {
      const x = (i - 24) / 4,
        z = (j - 44) / 4
      const test = { x, z, vx: 0, vz: 0 }
      collide(test, guests)
      nodes.push(Math.hypot(x - test.x, z - test.z) < 0.001 ? { x, z, links: [] } : null)
    }
  nodes.forEach((v, i) => {
    if (!v) return
    for (const k of [-columns, columns, -1, 1, -columns - 1, -columns + 1, columns - 1, columns + 1]) {
      const w = nodes[i + k]
      if (w && distance(v, w) < 0.36) v.links.push(i + k)
    }
  })
  return nodes
}
export function path(from, to, outside = false) {
  if (outside) return [to]
  graph ??= floor()
  function nearest(p) {
    let pick,
      best = Infinity
    graph.forEach((n, i) => {
      if (!n) return
      const d = (n.x - p.x) ** 2 + (n.z - p.z) ** 2
      if (d < best) {
        pick = i
        best = d
      }
    })
    return pick
  }
  const start = nearest(from),
    end = nearest(to)
  const parent = new Int32Array(graph.length).fill(-1)
  parent[start] = start
  const queue = [start]
  for (let i = 0; i < queue.length && parent[end] === -1; i++) {
    const a = queue[i]
    for (const b of graph[a].links)
      if (parent[b] === -1) {
        parent[b] = a
        queue.push(b)
      }
  }
  if (parent[end] < 0) return []
  const route = []
  for (let i = end; i !== start; i = parent[i]) {
    const { x, z } = graph[i]
    route.push({ x, z })
  }
  return route.reverse()
}
