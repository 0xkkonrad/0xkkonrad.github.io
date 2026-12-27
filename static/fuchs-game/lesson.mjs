import { distance } from './map.mjs'
import { mug } from './physics.mjs'
import { recipes } from './service.mjs'
import { runHelper } from './runner.mjs'

export function startLesson(n) {
  n.lesson = { step: 'follow' }
  Object.assign(n.p, { x: 0.4, z: 3.95, yaw: Math.PI, goal: Math.PI })
  Object.assign(n.helper, { x: -0.38, z: 5.72, yaw: Math.PI, waving: true, speed: 0 })
  for (const g of n.people) g.present = false
  n.next = Infinity
}

function request(n, seat) {
  const guest = n.people[seat]
  guest.present = true
  n.order(guest, 'light')
  guest.order.head = null
  guest.until = 0
}

// Practice uses the regular movement, tap, pass and partner. Only the calls
// are scripted. Progress waits for the corresponding action, however long it takes.
export function teach(n, dt) {
  const l = n.lesson, f = n.helper
  const ready = n.hands.filter(m => m?.ready).length
  for (const g of n.waiting) g.order.end = n.t + g.order.limit
  if (l.step === 'follow') {
    if (distance(n.p, f) < 1.65 || distance(n.p, recipes.light) < 2.8) f.waving = false
    if (!f.waving) {
      f.speed = 2.3
      f.yaw = 0
      f.z = Math.min(8.42, f.z + dt * f.speed)
      if (f.z === 8.42) {
        f.speed = 0
        if (distance(n.p, recipes.light) < 2.8) {
          l.step = 'demo'
          l.demo = mug()
          n.effect('tap', 0.8, f)
        }
      }
    }
  } else if (l.step === 'demo') {
    l.demo.fill = Math.min(0.81, l.demo.fill + dt * 0.46)
    if (l.demo.fill >= 0.81) {
      n.effect('ready')
      l.step = 'pour'
      l.demo = null
      request(n, 12)
    }
  } else if (l.step === 'pour' || l.step === 'deliver' || l.step === 'double') {
    f.x = Math.max(-1.6, f.x - dt * 2.3)
    f.yaw = Math.atan2(n.p.x - f.x, n.p.z - f.z)
    f.speed = f.x > -1.6 ? 2.3 : 0
    if (l.step === 'pour' && ready) l.step = 'deliver'
    if (l.step === 'deliver' && n.served === 1) {
      request(n, 6)
      request(n, 15)
      l.step = 'double'
    }
    if (l.step === 'double' && ready >= 2) l.step = 'handoff'
  }
  if (l.step === 'handoff' || l.step === 'together') {
    runHelper(n, dt)
    if (l.step === 'handoff' && (f.job || n.delegated)) l.step = 'together'
    if (n.served === 3) {
      f.speed = 0
      l.step = 'dash'
      const host = n.people[0]
      host.present = host.stand = true
      n.say(host, 'Fuksy! Gdzie jest piwo?!', 3)
      n.effect('knock', 0.8, host)
    }
  } else if (l.step === 'dash' && n.p.dashUntil > n.t) {
    for (const g of n.people) g.present = true
    n.effect('cheer', 0.6)
    l.step = 'done'
    l.start = n.t + 2.3
  }
}

// Only offer actions relevant to the current step. This also applies to
// tap-to-walk's probes, which use the same targeting as the action button.
export function lessonAction(n) {
  switch (n.lesson.step) {
    case 'pour': return n.hands.some(m => m?.ready) ? null : 'tap'
    case 'double': return n.hands.filter(m => m?.ready).length >= 2 ? null : 'tap'
    case 'handoff': return 'helper'
    case 'deliver':
    case 'together': return 'person'
  }
}

export function lessonCue(n, touch, leftHanded = false) {
  const step = n.lesson.step
  const hold = touch ? 'Przytrzymaj „Nalej”' : 'Przytrzymaj E'
  if (n.pourFix) return [n.pourFix.high ? 'Za dużo. Poczekaj chwilę.' : 'Za mało. Poczekaj chwilę.']
  if (n.pouring >= 0 || n.charge) return ['Puść na zielonym']
  const tap = recipes.light
  switch (step) {
    case 'follow': return [touch ? `Chodź za mną! Steruj ${leftHanded ? 'prawym' : 'lewym'} kciukiem.` : 'Chodź za mną!  ·  WASD', n.helper]
    case 'demo': return ['Patrz, tak nalewam jasne.']
    case 'pour': return [hold + ' przy kranie', tap]
    case 'double': return [n.hands.some(Boolean) ? 'Jeszcze jedno jasne' : 'Wróć po dwa jasne', tap]
    case 'handoff': return [touch ? 'Daj mi jeden  ·  Przekaż' : 'Daj mi jeden  ·  E', n.helper]
    case 'deliver':
    case 'together': {
      const guest = n.waiting.find(g => g !== n.helper.job?.g)
      if (!guest) return ['Już niosę!']
      return [touch ? 'Podejdź i przytrzymaj „Podaj”' : 'Podejdź do gościa i przytrzymaj E', guest]
    }
    case 'dash': return [touch ? 'W ruchu wciśnij „Zryw”' : 'W ruchu wciśnij spację', n.people[0]]
    case 'done': return ['Zaczynamy! Masz 5 minut.']
  }
}
