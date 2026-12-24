import { passOrigin } from './motion.mjs'
import { wall } from './eks.mjs'
import * as T from './vendor/three.module.min.js'
import {
  stations,
  counter,
  canPhotograph,
  canSign,
  distance,
  clamp,
  slidePoint,
  passReach,
  hazardRadius,
  poolCapacity,
  aisleClear,
} from './map.mjs'
import { inventory, drinkHand, recipes } from './service.mjs'

// A single strip of four nameplates sits on the lip of the cabinet.
// Redraw only on a change of drink or selection, even with a moving camera.
function counterLabels(scene) {
  const panel = document.createElement('canvas')
  panel.width = 768
  panel.height = 72
  const ctx = panel.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const map = new T.CanvasTexture(panel)
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = T.LinearFilter
  map.generateMipmaps = false
  const labels = new T.Mesh(
    new T.PlaneGeometry(counter.spacing * 4, 0.39),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  labels.rotation.x = -Math.PI / 2
  labels.position.set(counter.x, 1.206, counter.z + 0.625)
  scene.add(labels)
  const kinds = []
  let previous
  return (n, aim) => {
    labels.visible = !!n && n.p.z > 5.85 && n.p.x < 0 && n.pouring < 0
    if (!labels.visible) return
    const active = aim?.type === 'slot' ? aim.obj : null
    if (active === previous && n.slots.every((s, i) => s.m?.kind === kinds[i])) return
    previous = active
    ctx.clearRect(0, 0, panel.width, panel.height)
    for (const [i, slot] of n.slots.entries()) {
      const centre = 96 + 192 * i
      const kind = (kinds[i] = slot.m?.kind)
      const name = kind ? recipes[kind].label : String(i + 1)
      ctx.fillStyle = slot === active ? (kind ? '#75eeff' : '#fff4c8') : '#072526'
      ctx.fillRect(centre - 87, 0, 174, 72)
      ctx.fillStyle = slot === active ? '#072526' : kind ? '#fffaeb' : '#f2c877'
      const split = name.lastIndexOf(' ')
      const lines = name.length > 10 && split > 0 ? [name.slice(0, split), name.slice(split + 1)] : [name]
      ctx.font = 'bold ' + (lines.length > 1 ? 34 : 50) + 'px jost, sans-serif'
      lines.forEach((text, j) => ctx.fillText(text, centre, 38 + (j - (lines.length - 1) / 2) * 34, 160))
    }
    map.needsUpdate = true
  }
}

// Wayfinding lives on the floor, leaving the tables and people's faces clear.
export function guides(scene, reduced) {
  const labels = counterLabels(scene)
  const paint = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide, depthWrite: false })
  const glint = paint(0xffda73)
  const ring = new T.Mesh(new T.RingGeometry(0.91, 1, 44), glint)
  ring.rotation.x = -Math.PI / 2
  scene.add(ring)
  const arrow = new T.Shape()
  arrow.moveTo(-0.26, 0.14)
  arrow.lineTo(0, -0.055)
  arrow.lineTo(0.26, 0.14)
  arrow.lineTo(0.26, 0.026)
  arrow.lineTo(0, -0.18)
  arrow.lineTo(-0.26, 0.026)
  const arrows = new T.InstancedMesh(new T.ShapeGeometry(arrow), paint(0xffdc86), 12)
  const trail = new T.InstancedMesh(new T.OctahedronGeometry(0.052), paint(0xffda73), 13)
  const cue = new T.Object3D()
  const origin = {}
  for (const item of [arrows, trail]) {
    item.frustumCulled = false
    scene.add(item)
  }
  function mark(mesh, x, y, z, rotation = 0, scale = 1) {
    cue.position.set(x, y, z)
    cue.rotation.set(-Math.PI / 2, 0, rotation)
    cue.scale.setScalar(scale)
    cue.updateMatrix()
    mesh.setMatrixAt(mesh.count++, cue.matrix)
  }
  const ping = new T.InstancedMesh(new T.RingGeometry(0.265, 0.318, 24), paint(0x9fe5fa), 36)
  const shelf = new T.InstancedMesh(new T.RingGeometry(0.193, 0.292, 24), paint(0xffffff), 4)
  const swatch = new T.Color()
  const hazard = new T.InstancedMesh(
    new T.RingGeometry(hazardRadius - 0.055, hazardRadius, 24),
    paint(0xff9f48),
    poolCapacity + inventory,
  )
  const spot = new T.InstancedMesh(new T.RingGeometry(0.78, 1, 36), paint(0xfff4c8), 3)
  shelf.setColorAt(0, swatch)
  for (const m of [ping, hazard, shelf, spot]) {
    m.frustumCulled = false
    scene.add(m)
  }
  // A ring sits around the chair, on the bar or the counter, or on the floor.
  const isPerson = (type) => ['person', 'helper', 'toast', 'singer'].includes(type)
  const level = (type, obj) =>
    isPerson(type)
      ? 0.981
      : type === 'tap' || type === 'sink'
        ? 1.09
        : ['loose', 'empty', 'catch', 'slot'].includes(type)
          ? obj.y + 0.02
          : 0.08
  const girth = (type) => (type === 'slot' ? 0.44 : type === 'tap' ? 0.446 : isPerson(type) ? 0.615 : 0.53)
  let lastPool, lastGlass
  return (n, aim, trip) => {
    labels(n, aim)
    ring.visible = false
    ping.count = trail.count = arrows.count = shelf.count = spot.count = 0
    hazard.visible = !!n
    if (
      n &&
      (hazard.count !== n.shards.length + n.puddles.length || lastPool !== n.puddles.at(-1) || lastGlass !== n.shards.at(-1))
    ) {
      hazard.count = 0
      for (const o of n.shards) mark(hazard, o.x, 0.063, o.z)
      for (const o of n.puddles) mark(hazard, o.x, 0.063, o.z)
      lastPool = n.puddles.at(-1)
      lastGlass = n.shards.at(-1)
      if (hazard.count) hazard.instanceMatrix.needsUpdate = true
    }
    if (!n || n.phase !== 'play' || n.drinking || n.pouring >= 0) return
    const t = reduced ? 0 : n.t
    const { p } = n
    if (trip?.phase === 'go') {
      // Where a tap or a click is taking the fuks: the spot he will stop
      // on, closing in, and the thing he will use once he stands there.
      const { goal, obj, type } = trip
      const size = obj ? 0.2 : 0.27
      mark(spot, goal.x, 0.052, goal.z, 0, size)
      mark(spot, goal.x, 0.051, goal.z, 0, size + (reduced ? 0.2 : 0.44 * (1 - ((n.t * 1.7) % 1))))
      if (obj && aim?.obj !== obj) {
        const z = obj.z + (type === 'guestbook' ? 0.95 : 0)
        mark(spot, obj.x, level(type, obj), z, 0, girth(type) * 1.1 + 0.03 * Math.sin(t * 6))
      }
      spot.instanceMatrix.needsUpdate = true
    }
    // Repeat the tap colours under parked drinks, especially the blue
    // of 0,0%. Keep a separate outer ring for the current action.
    if (p.z > 5.85 && p.x < 0) {
      for (const slot of n.slots) {
        if (!slot.m) continue
        mark(shelf, slot.x, slot.y + 0.009, slot.z)
        shelf.setColorAt(shelf.count - 1, swatch.set(recipes[slot.m.kind].rim))
      }
      if (shelf.count) shelf.instanceMatrix.needsUpdate = shelf.instanceColor.needsUpdate = true
    }
    if (aim?.type === 'sweep') {
      ring.visible = true
      ring.position.set(aim.obj.x, 0.073, aim.obj.z)
      glint.color.setHex(0xffedb5)
      const progress = n.recovery ? (n.t - n.recovery.at) / n.recovery.total : 0
      ring.scale.setScalar(hazardRadius - 0.55 * progress)
      return
    }
    if (n.eks || (n.cantus?.answer === null && !n.cantus.consulted && aim?.type !== 'person')) {
      const dest = n.eks ? wall : n.book
      ring.visible = true
      ring.position.set(dest.x, n.eks?.active === false ? 0.06 : dest.y, dest.z)
      glint.color.setHex(0xffda73)
      ring.scale.setScalar((n.eks ? 1 : 0.53) + 0.045 * Math.sin(t * 7))
      return
    }
    for (const e of n.empties) {
      mark(ping, e.x, 0.927, e.z, 0, e.slide ? 1.27 + 0.17 * Math.sin(t * 12) : 0.92)
      if (!e.slide) continue
      const { landing, toX, toZ } = e.slide
      mark(ping, landing.x, 0.068, landing.z, 0, 2.88 + 0.24 * Math.cos(t * 9))
      mark(ping, landing.x, 0.069, landing.z, 0, 2.07 + 0.24 * Math.cos(t * 9))
      for (let i = 1; i <= 8; i++) {
        const s = i / 8
        mark(ping, e.x + (toX - e.x) * s, 0.98, e.z + (toZ - e.z) * s, 0, 0.12 + 0.035 * Math.cos(i - t * 10))
      }
    }
    if (canPhotograph(n) && distance(n.p, stations.camera) < 3.65 && aim?.type !== 'camera') {
      mark(ping, stations.camera.x, 0.06, stations.camera.z, 0, 1.28 + 0.085 * Math.sin(t * 5))
    }
    if (p.z < -6.75 && canSign(n) && aim?.type !== 'guestbook') {
      mark(ping, stations.guestbook.x, 0.06, stations.guestbook.z + 0.95, 0, 1.28 + 0.085 * Math.sin(t * 5))
    }
    if (ping.count) ping.instanceMatrix.needsUpdate = true
    if (n.cantus?.answer === null && p.z < -6.7) return
    // Do not point towards the hall after just the base of a mixed drink.
    const waiting = n.waiting
    const loaded = n.hands.some(Boolean) && waiting.some((g) => drinkHand(n.hands, g.order, true) >= 0)
    if (!loaded && waiting.length && p.z < 7.6 && p.z > -6.7) {
      let lane = n.block ? -Math.sign(n.block.x) : p.x < 0 ? -1 : 1
      if (!n.block && !aisleClear(n, 2 * lane) && aisleClear(n, -2 * lane)) lane *= -1
      // The first aisle leads into the double doors. Later trips only
      // need the two brass chevrons at the threshold.
      const start = n.intro ? -1.12 : 5.1
      for (let z = start; z < 7.1; z += 0.74) {
        if (z < p.z + 0.45 || z > p.z + 4.4) continue
        const x = lane * (1.94 - 1.6 * clamp((z - 3.75) / 2.95))
        mark(arrows, x, 0.04, z, z > 3.75 && z < 6.56 ? -lane * 0.48 : 0, 0.74 + 0.16 * Math.cos(z * 4.18 - t * 6))
      }
    } else if (loaded && p.z > 6.36) {
      for (const s of n.block ? [-Math.sign(n.block.x)] : [-1, 1]) {
        if (!n.block && !aisleClear(n, 2 * s) && aisleClear(n, -2 * s)) continue
        for (let i = 0; i < 3; i++)
          mark(arrows, s * (0.42 + 0.59 * i), 0.04, 6.21 - 0.65 * i, Math.PI - s * 0.74, 0.76 + 0.14 * Math.sin(t * 7 - i * 2))
      }
    }
    if (arrows.count) arrows.instanceMatrix.needsUpdate = true
    const toTap = !loaded && waiting.length && p.z > 5.3
    // With nothing else in reach, the ring waits around the guest who called.
    const caller = !aim && !toTap && n.singer?.g
    if (!aim && !toTap && !caller) return
    const obj = caller || aim?.obj || stations.tap
    const type = caller ? 'singer' : aim?.type || 'tap'
    const shot = n.shot
    const tint = shot ? (shot.error > shot.width ? 0xff5232 : shot.error >= -shot.width ? 0x71ffab : 0xffdb71) : 0xffdc78
    ring.visible = true
    // Draw the catch circle just around the chair, or directly on the counter.
    glint.color.setHex(type === 'slot' ? (obj.m ? 0x75eeff : 0xfff4c8) : tint)
    ring.position.set(obj.x, level(type, obj), obj.z + (type === 'guestbook' ? 0.95 : 0))
    ring.scale.setScalar(girth(type) + 0.027 * Math.sin(t * 6))
    if (n.charge) {
      passOrigin(origin, p)
      const size = distance(p, obj)
      const steps = Math.min(13, Math.ceil(size * 4))
      for (let j = 1; j < steps; j++) {
        const f = j / steps
        const point = slidePoint(origin, obj, obj, f, size > passReach)
        mark(trail, point.x, 1.08 + 0.18 * Math.sin(f * Math.PI), point.z, 0, 0.85 + 0.32 * Math.sin(j - t * 15))
      }
      trail.material.color.setHex(tint)
      trail.instanceMatrix.needsUpdate = true
    }
  }
}
