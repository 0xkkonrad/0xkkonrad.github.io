import { angle, canPhotograph, clamp, collide, distance, stations } from './map.mjs'
import { gardenBounds } from './garden.mjs'

export function atCamera(n) {
  return canPhotograph(n) && distance(n.p, stations.camera) <= stations.camera.reach
}

export function firstPerson(n) {
  // Start at eye level, looking across the tables, not into the wall
  // where the camera was sitting. Keep position independent of n.p.
  const portrait = n.p.z < -1.5 ? n.people[13] : n.people.find((g) => g.role === 'pianist')
  const yaw = Math.atan2(n.p.x - portrait.x, n.p.z - portrait.z)
  return { x: n.p.x, y: 1.55, z: n.p.z, yaw, pitch: -0.04, zoom: 1, vx: 0, vz: 0 }
}

export function focus(lens, zoom, aspect) {
  lens.zoom = clamp(zoom, 1, 4)
  const wide = 58 + 14 * clamp((1.22 - aspect) / 0.76)
  lens.fov = (360 / Math.PI) * Math.atan(Math.tan((Math.PI * wide) / 360) / lens.zoom)
}

export function aimLens(lens, right, up) {
  lens.yaw = angle(lens.yaw - right / lens.zoom)
  lens.pitch = clamp(lens.pitch + up / lens.zoom, -1.32, 1.12)
}

export function moveLens(lens, n, right, forward, stride) {
  const scale = stride / Math.max(1, Math.hypot(right, forward))
  const c = Math.cos(lens.yaw),
    s = Math.sin(lens.yaw)
  const steps = Math.ceil(stride / 0.07)
  for (let i = 0; i < steps; i++) {
    lens.x += ((right * c - forward * s) * scale) / steps
    lens.z -= ((right * s + forward * c) * scale) / steps
    if (n.outside) gardenBounds(lens)
    else collide(lens, n.people, n.helper)
  }
}
