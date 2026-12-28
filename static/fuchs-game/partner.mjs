import { distance, acrossWall, handOffReach, stations } from './map.mjs'
import { canCarry, drinkHand } from './service.mjs'
import { begin, steer, within } from './route.mjs'
import { actionFor, timed } from './action.mjs'
import { returnLimit } from './returns.mjs'

// A human takes over the existing runner. The same Night owns the guests,
// kitchen inventory, director, deadlines, score, collisions and event timeline.
// Each person has their own hands, steering, timing gates and animations.
export function takeOver(n) {
  const p = n.helper
  // Both can reach the first tap and exchange mugs without moving. Leave
  // the centre of the kitchen doorway clear for a straight run to the hall.
  Object.assign(n.p, { x: 1.25, z: 7.45, yaw: 0, goal: 0 })
  Object.assign(p, n.p, { x: 0, z: 8.2, yaw: Math.PI, goal: Math.PI, human: true })
  const personal = {
    p, helper: n.p, partner: n, human: true, hands: [null,null,null], gestures: [null,null,null],
    pouring: -1, tapKind: 'light', pourTiming: null, pourHead: null, pourFix: null, splitPour: false,
    prep: null, prepared: null, mixture: null, charge: null, recovery: null, notice: null, dirty: 0,
    hover: null, snapped: null, stained: false, crooked: true, visible: new Set(), looking: false,
    impactAt: -Infinity, wobbleAt: -Infinity, catchAt: -Infinity, skidAt: -Infinity,
    brushAt: -Infinity, sloshAt: -Infinity, drinks: 0, eks: null, cantus: null, singer: null,
    offer: null, fiducit: null, toastAt: -Infinity, toastHost: null, snowball: false,
    // Use a distinct identifier for a dirty porcelain mug in this tray.
    get personalMug() {
      return n.personalMug === 'dirty2' ? 'dirty' : n.personalMug === 'dirty' ? 'otherTray' : n.personalMug
    },
    set personalMug(value) { n.personalMug = value === 'dirty' ? 'dirty2' : value },
  }
  // Delegate changes to world fields. Keep hypothetical routing probes (which
  // inherit from the runner) entirely local, as in the original pathfinder.
  const runner = new Proxy(Object.setPrototypeOf(personal, n), {
    set(target, field, value, receiver) {
      if (receiver !== runner || Object.hasOwn(target, field)) return Reflect.set(target,field,value,receiver)
      n[field] = value
      return true
    },
  })
  n.partner = runner
  let held = false, trip, automatic, control = { x: 0, forward: 0 }
  function stop() {
    held = false
    trip = automatic = runner.hover = null
    runner.release()
    control = { x: 0, forward: 0 }
    p.dashUntil = 0
  }
  function use(aim, pointer = false) {
    if (!aim || ['guestbook','garden','camera','mirror','sofa','water','book','singer','toast'].includes(aim.type)) return
    if (pointer && !held && timed(actionFor(runner, aim), aim)) return
    const before = runner.recovery
    runner.use(aim)
    if (pointer && runner.recovery && !before) automatic = runner.recovery
  }
  function input(cmd) {
    if (cmd.reset) return stop()
    const wasHeld = held
    held = !!cmd.act
    if (!held && wasHeld && (!runner.recovery || runner.recovery !== automatic)) runner.lift()
    // An explicit target and its button-down edge describe one press. Never
    // fall back to auto-aim if another player just removed the selected item.
    if (cmd.to != null && !wasHeld) {
      const obj = runnerTarget(runner, cmd.to)
      trip = null
      if (obj) {
        const near = within(runner, obj)
        if (near) use(near, true)
        else trip = begin(runner, { obj })
      }
    } else if (cmd.spot) trip = begin(runner, cmd.spot)
    else if (cmd.pass) pass(runner)
    else if (held && !wasHeld && !trip) use(runner.aim)
    if (cmd.x || cmd.forward || cmd.dash) trip = runner.hover = null
    control = cmd
  }
  function tick(dt) {
    if (runner.notice?.until <= n.t) runner.notice = null
    let move = control
    if (trip) {
      move = steer(runner, trip, dt)
      if (!move) {
        const aim = trip.obj && within(runner, trip.obj)
        trip = null
        move = control
        if (aim) use(aim, true)
      }
    }
    const before = runner.dirty
    runner.operate(dt, move)
    if (runner.dirty < before) p.washed += before - runner.dirty
  }
  return { runner, input, tick, stop }
}

export function pass(from) {
  const to = from.partner
  if (!to || distance(from.p, to.p) > handOffReach || acrossWall(from.p, to.p) ||
      [from, to].some(n => n.charge || n.pouring >= 0 || n.recovery || n.prep || n.drinking || n.toasting || n.p.slip?.until > n.t)) return false
  let i = from.waiting.map(g => drinkHand(from.hands,g.order,true)).find(i => i >= 0)
  i ??= from.hands.findIndex(Boolean)
  const m = from.hands[i]
  if (m && canCarry(to.hands, m.kind)) {
    to.hands[to.hands.indexOf(null)] = m
    from.hands[i] = null
    from.gestures[i] = { kind: 'pass', at: from.t }
  } else if (from.dirty && to.dirty < returnLimit) {
    const count = Math.min(from.dirty, returnLimit - to.dirty)
    from.dirty -= count
    to.dirty += count
    if (from.personalMug === 'dirty') to.personalMug = 'dirty'
  } else return false
  from.effect('catch',0.7)
  return true
}

export function runnerTarget(n, id) {
  if (Number.isInteger(id)) return n.people[id]
  if (id.startsWith('tap:')) return n.taps.find(t => t.id === id.slice(4))
  if (id === 'helper') return n.helper
  if (Object.hasOwn(stations,id)) return stations[id]
  const [type, i] = id.split(':')
  if (['empties','puddles','shards','loose'].includes(type)) return n[type][Number(i)]
}
export function identify(n, obj) {
  if (!obj) return null
  if (obj === n.helper) return 'helper'
  if (n.people.includes(obj)) return obj.id
  if (n.taps.includes(obj)) return 'tap:' + obj.id
  for (const type of ['empties','puddles','shards','loose']) {
    const i = n[type].indexOf(obj)
    if (i !== -1) return type + ':' + i
  }
  return Object.keys(stations).find(k => stations[k] === obj)
}
