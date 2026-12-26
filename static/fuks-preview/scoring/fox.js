import { group, ball, rod, cyl, bake, sides } from './models.js'
import { ground } from './garden.mjs'
import { distance, angle } from './map.mjs'
import { smooth } from './motion.mjs'

const ginger = 0xe2591d, russet = 0xac351a, cream = 0xffefd0, black = 0x281a22

// The same white-tipped brush clips onto the back of the dekiel.
export function brushTail(parent, x, y, z) {
  const tail = group(parent, x, y, z)
  rod(tail, russet, [0, 0, 0], [0, 0.02, -0.25], 0.047, 0.128)
  ball(tail, ginger, 0, 0.04, -0.36, 0.153, 0.158, 0.31, true).rotation.x = 0.14
  rod(tail, cream, [0, 0.067, -0.5], [0, 0.16, -0.78], 0.135, 0.01)
  bake(tail)
  return tail
}

export function foxModel(scene, reduced) {
  const root = group(scene)
  const torso = group(root)
  ball(torso, ginger, 0, 0.39, 0, 0.206, 0.215, 0.46, true)
  ball(torso, cream, 0, 0.46, 0.29, 0.178, 0.235, 0.17)
  const head = group(torso, 0, 0.653, 0.33)
  ball(head, ginger, 0, 0, 0, 0.287, 0.246, 0.24, true)
  for (const s of sides) {
    const ear = group(head, s * 0.177, 0.217, -0.03)
    ear.rotation.z = -s * 0.28
    cyl(ear, black, 0, 0, 0, 0.006, 0.143, 0.315, 6)
    cyl(ear, ginger, 0, -0.025, 0.028, 0.012, 0.144, 0.26, 6)
    ball(ear, 0xffb787, 0, -0.02, 0.088, 0.073, 0.105, 0.034)
    ball(head, cream, s * 0.151, -0.087, 0.092, 0.172, 0.104, 0.148)
    ball(head, black, s * 0.122, 0.026, 0.211, 0.037, 0.053, 0.032, true)
    ball(head, 0xffffff, s * 0.113, 0.044, 0.235, 0.013)
  }
  rod(head, cream, [0, -0.078, 0.13], [0, -0.09, 0.36], 0.135, 0.046)
  ball(head, black, 0, -0.065, 0.357, 0.056, 0.042, 0.046)
  bake(head)
  bake(torso)
  const legs = []
  for (const s of sides) for (const end of sides) {
    const leg = group(torso, 0.108 * s, 0.36, 0.248 * end)
    rod(leg, russet, [0, 0, 0], [0, -0.22, 0], 0.094, 0.049)
    rod(leg, black, [0, -0.19, 0], [0, -0.32, 0.012], 0.053, 0.038)
    ball(leg, black, 0, -0.32, 0.045, 0.064, 0.053, 0.091)
    bake(leg)
    legs.push({ leg, phase: s * end })
  }
  const tail = brushTail(torso, 0, 0.41, -0.31)
  const point = head.position.clone()
  return (walk, camera, lens) => {
    const f = walk.fox
    root.visible = !!f
    if (!f) return
    const t = walk.t + (lens ? walk.finder.time : 0)
    // On alternate tripod visits the fox trots up beside the front steps.
    // His pose belongs to the garden, so a pan can leave him out of frame.
    const cameo = lens && walk.peek && lens.z > 0.82
    const pose = cameo && !reduced ? smooth((walk.finder.time - .35) / 1.45) : 1
    const running = lens ? pose > 0 && pose < 1 : f.running
    const stride = running ? Math.sin(t * 19) : 0
    if (cameo) {
      root.position.set(5.85 - 3.5 * pose, ground(2.24), 2.24)
      root.rotation.set(0, -1.57 + 1.68 * smooth((pose - .77) / .23), 0)
    } else {
      root.position.set(f.x, ground(f.z), f.z)
      root.rotation.set(0, f.yaw, 0)
    }
    torso.position.y = 0.078 * stride ** 2 + 0.013 * Math.sin(t * 4)
    for (const { leg, phase } of legs) leg.rotation.x = phase * stride * 0.72
    tail.visible = !walk.borrowedTail
    tail.rotation.set(0.25 + 0.09 * Math.cos(t * 5), Math.sin(t * 4) * 0.52, 0)
    head.rotation.set(0.05 * Math.cos(5 * t), 0.13 * Math.sin(2 * t), 0.17 * Math.sin(3 * t))
    if (lens) {
      const info = walk.finder.info
      head.getWorldPosition(point).project(camera)
      info.fox = (cameo || lens.z < -8.18) && Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) < 1
      info.photobomb = !!cameo && info.fox
    }
  }
}

// The fox waits behind the house, on a circuit clear of the fountain and the pavilion.
const loop = [[3.2, -13.25], [4.85, -17.5], [3.6, -21.5], [-3.6, -21.5], [-4.85, -17.5], [-3.2, -13.25], [0, -11.9]]
export function meetFox(walk, night) {
  walk.borrowedTail = !!night.borrowedTail
  walk.fox = { x: loop[0][0], z: loop[0][1], y: 0.48, reach: 1.42, patrolIndex: 1, yaw: -1.9, chase: 0 }
}

export function visitFox(walk, night) {
  if (walk.aim?.obj !== walk.fox || walk.speech || distance(walk.p, walk.fox) > walk.fox.reach) return
  const borrow = !walk.borrowedTail
  night.medals.add(borrow ? 'Lisia kita' : 'Słowo fuksa')
  walk.aim = null
  walk.borrowedTail = night.borrowedTail = borrow
  walk.fox.running = false
  walk.fox.chase = 0
  walk.fox.returned = !borrow
  walk.goal = null
  walk.speech = borrow ? 'Pożyczam, fuksie! Po knajpie oddaj!' : 'Nareszcie! Już mi było zimno.'
  walk.quietAt = walk.t + 3.2
  walk.effect?.('flourish', 2)
}

export function chaseFox(walk, dt) {
  const { fox: f, p, t } = walk
  const gap = distance(p, f)
  if (t >= walk.quietAt) walk.speech = ''
  if (gap > 2.4) f.returned = false
  const alert = !f.returned && !walk.borrowedTail && !walk.speech && !walk.recovery
  // Once caught up, the player gets time to use the action button or tap the fox.
  const close = gap <= f.reach
  if (close && !walk.speech && !f.returned && !walk.aim)
    walk.aim = { obj: f, type: 'outside', verb: walk.borrowedTail ? 'Oddaj kitę' : 'Złap lisa' }
  f.running = alert && !close && gap < (f.chase ? 3.35 : 2.85)
  let yaw = Math.atan2(p.x - f.x, p.z - f.z)
  if (f.running) {
    f.chase += dt
    const [x, z] = loop[f.patrolIndex]
    yaw = Math.atan2(x - f.x, z - f.z)
    const gapToTurn = Math.hypot(x - f.x, z - f.z)
    const step = Math.min(gapToTurn, dt * (f.chase < 2.4 ? 4.55 : 2.8))
    f.x += step * Math.sin(yaw)
    f.z += step * Math.cos(yaw)
    if (gapToTurn <= step) f.patrolIndex = (f.patrolIndex + 1) % loop.length
  }
  f.yaw += angle(yaw - f.yaw) * Math.min(1, dt * 13)
}
