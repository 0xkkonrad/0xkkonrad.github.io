import { pass } from './partner.mjs'
import { greet, stepParty } from './afterparty.mjs'
import { stepSnow, throwSnow } from './snowball.mjs'
import {
  aisleClear,
  floorMark,
  inServiceView,
  acrossWall,
  clamp,
  distance,
  guests,
  restingPlace,
  target,
  passReach,
  reachFor,
} from './map.mjs'
import {
  napSeconds,
  toastDuration,
  tickSobriety,
  toastTarget,
  toastAfterDelivery,
  acceptToast,
  lowerDrink,
} from './sobriety.mjs'
import { beginTiming, cueEntry, sweep, targetBand } from './timing.mjs'
import { newSeed, choose, nextOpportunity } from './rules.mjs'
import { celebratePass, forgetStreak, soundCues } from './service-beats.mjs'
import { updateRoaming } from './traffic.mjs'
import { lessonAction, teach } from './lesson.mjs'
import { handOff, helpRunner, runHelper, startWash, teamBonus } from './runner.mjs'
import { walk, spray, droplets } from './physics.mjs'

import { startTap, cancelTap, finishTap, pourWindow, filling } from './kitchen.mjs'
import { collect, leaveEmpty, returnGlasses, returnLimit } from './returns.mjs'
import { Director } from './director.mjs'
import {
  requestPage,
  answeringPage,
  answerPage,
  tickPage,
  consult,
  callSinger,
  hearSinger,
  singerReady,
  borrowedBook,
  tableBook,
} from './pagina.mjs'
import { tickEks, callEks, gulp } from './eks.mjs'
import { tickFiducit } from './fiducit.mjs'
import { warned } from './curve.mjs'
import { arriving, onStage } from './staging.mjs'
import {
  drinkHand,
  porcelainBonus,
  unwantedHands,
  alcoholic,
  canCarry,
  drinkLimit,
  riskyHand,
  drinks,
  ingredient,
  recipes,
  inventory,
  pick,
  complaints,
  remind,
  requestLine,
  cheers,
} from './service.mjs'
import { useHousehold, tickHousehold } from './household.mjs'
import { tickKettle, useKettle, potFor, secondPot } from './tea.mjs'
import { duration, shiftAt } from './evening.mjs'
const comboProgress = {
  perfectPour: 1,
  perfectPass: 1,
  long: 2,
  fastCatch: 2,
  rescue: 3,
  drunk: 2,
  table: 3,
}
const empty = () => ({ x: 0, forward: 0 })
function clockText(t) {
  const mins = 1140 + Math.floor(t)
  return [Math.floor(mins / 60) % 24, mins % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
export class Night {
  constructor(effect = () => {}, seed = newSeed()) {
    this.seed = seed >>> 0
    this.opportunities = Object.create(null)
    this.effect = effect
    this.p = {
      x: 1.88,
      z: -2.57,
      yaw: -0.088,
      orbit: 0,
      elevation: 0,
      zoom: 1,
      goal: -0.088,
      pitch: -0.092,
      tilt: -0.092,
      vx: 0,
      vz: 0,
      speed: 0,
      stride: 0,
      spin: 0,
      dashUntil: 0,
      nextDash: 0,
      stumbleUntil: 0,
    }
    this.t = 0
    this.next = 0.44
    this.phase = 'play'
    this.combo = 0
    this.lastAward = null
    this.windowOpen = this.reserveUsed = this.looking = this.waterUsed = this.waterOffered = false
    this.crooked = true
    this.stained = false
    this.midnight = false
    this.unscaled = 0
    this.lastOrders = false
    this.shift = 0
    this.toastBonusUntil = 0
    this.kettle = { phase: 'idle' }
    this.teaOrdered = false
    this.cheerUntil = 0
    this.grace = 0
    this.patience = 100
    this.introduced = new Set()
    this.clean = inventory
    // One of the eight mugs is porcelain. Null puts it back on the rack.
    this.personalMug = null
    this.mugOwner = null
    this.dirty = 0
    this.empties = []
    this.shards = []
    this.catches = 0
    this.tapKind = 'light'
    this.director = new Director()
    this.run = null
    this.bestRun = 0
    this.ambience = 0
    this.bestChain = this.broken = this.rounds = this.longSlide = this.saves = 0
    this.puddles = []
    this.hiccupAt = this.wobbleAt = this.catchAt = -20
    this.eks = this.prep = this.prepared = null
    this.singingUntil = this.stockAlert = this.ovationUntil = 0
    this.fiducit = null
    this.finalePending = false
    this.slowUntil = this.laughAt = 0
    this.block = null
    this.people = guests.map((g, id) => ({
      ...g,
      id,
      present: true,
      seatX: g.x,
      seatZ: g.z,
      beers: 0,
      buzz: 0,
      sleepUntil: 0,
      dropped: null,
      wetAt: -20,
      toastAt: -20,
      lastDrop: -20,
      splash: 0,
      stand: false,
      cool: 0,
      order: null,
      words: '',
      until: 0,
      glass: 0,
    }))
    this.helper = { x: -2.47, z: 3.71, yaw: Math.PI, leg: 0, step: 0, speed: 0, job: null }
    this.hands = Array(drinkLimit).fill(null)
    this.gestures = Array(drinkLimit).fill(null)
    this.loose = []
    this.drops = []
    this.splash = { hit: false }
    this.pouring = -1
    this.pourFix = null
    this.leak = null
    this.leakSeen = false
    this.charge = this.hover = null
    this.drinks = 0
    this.penalties = 0
    this.toasts = this.soberTime = this.sweetTime = this.unsteadyPasses = this.nextToast = 0
    this.offer = this.toastHost = null
    this.toastAt = -Infinity
    this.rested = false
    this.recovery = null
    this.silence = 0
    this.pianoUsed = false
    this.rapierUsed = false
    this.notice = null
    this.deck = []
    this.cantus = this.singer = null
    this.called = 0
    this.encore = Infinity
    this.needZero = false
    this.songStreak = 0
    this.score = 0
    this.served = 0
    this.soaked = 0
    this.warnings = 0
    this.spilled = 0
    this.sung = 0
    this.asked = 0
    this.streak = 0
    this.longest = 0
    this.medals = new Set()
    this.helper.points = this.helper.catches = this.helper.washed = 0
    this.delegated = this.leader = this.remembered = 0
    this.perfectRun = this.bestPerfect = 0
    this.finishAt = this.lostPerfectAt = this.perfectEksAt = this.lastRepeat = -Infinity
    this.landAt = Infinity
    this.photographed = new Set()
    this.storiesHeard = new Set()
    this.spawned = 0
    this.lastCall = -1
    this.intro = true
    this.lostAt = Infinity
  }
  get freeReturns() {
    // Keep the last grip open for any mug already sliding down a table.
    return Math.max(0, returnLimit - this.dirty - Number(this.empties.some((e) => e.slide)))
  }
  // Time raises the pace. Fast deliveries introduce new requests sooner.
  get pace() {
    return Math.max(this.preset?.tempo || 0, 1 - Math.exp(-(this.t + Math.min(120, this.served * 3)) / 340))
  }
  get lessonAction() { return lessonAction(this) }
  get taps() {
    if (this.afterparty) return []
    if (this.lesson) return [recipes.light]
    if (this.preset) return this.preset.taps
    const experience = Math.max(this.served, Math.floor(this.t / 21))
    return drinks.filter((d) => d.after <= experience || (d.id === 'tea' && this.teaOrdered) || (d.id === 'zero' && this.needZero))
  }
  get elapsed() { return this.lesson ? 0 : Math.min(duration, this.t + this.unscaled) }
  get toastBonus() { return this.t < this.toastBonusUntil ? 2 : 1 }
  get multiplier() {
    return 1 + Math.min(4, Math.floor(this.combo / 3))
  }
  get spout() {
    return recipes[this.tapKind]
  }
  get impairment() {
    return Math.min(4, this.drinks)
  }
  get toastTarget() {
    return toastTarget(this)
  }
  get toasting() {
    return this.t - this.toastAt < toastDuration
  }
  get drinking() {
    return !!this.eks?.active
  }
  get waiting() {
    return this.people.filter((g) => g.order).sort((a, b) => a.order.end - b.order.end)
  }
  get aim() {
    return target(this)
  }
  get clock() {
    return this.lastClock ?? clockText(this.elapsed)
  }
  note(text, seconds = 2, priority = 0, byHelper = false) {
    if (this.notice?.until > this.t && this.notice.priority > priority) return
    this.notice = { text, until: this.t + seconds, priority, byHelper }
  }
  say(g, words, duration = 3.35) {
    g.words = words
    g.until = this.t + duration
    this.lastCall = g.id
  }
  request(g, kind) {
    if (g.rank === 'filister') {
      const unheard = complaints.filter((s) => !this.storiesHeard.has(s))
      const story = choose(this, 'story', nextOpportunity(this, 'story'), unheard.length ? unheard : complaints)
      this.story = { story, g, kind, at: this.t, part: 0, near: false, interrupted: false }
      this.say(g, story[0], 3.7)
    } else this.order(g, kind)
  }
  serviceLimit(round = false) {
    if (this.preset) return this.preset.limit + (round ? 9 : 0)
    if (!this.served) return 58
    const tempo = this.director.tempo(this)
    // Only squeeze the final seconds if the player is still ahead after
    // learning the basics. A slip restores the margin on subsequent calls.
    const extra = clamp((this.served - 8) / 5) * clamp((this.director.service.form - 0.18) * 2)
    const rush = this.t < this.director.recoverUntil ? 0 : Math.min(this.shift, 2)
    return round ? 52 - 17 * tempo - 4 * extra - 2 * rush : 48 - 22 * tempo - 3 * extra - 2.5 * rush
  }
  order(g, kind, repeat = false) {
    if (g.sleepUntil > this.t || g.dropped) return
    // Lock the deadline at the invitation. The director can turn up the
    // next call without shortening a promise already on screen.
    let limit = this.serviceLimit()
    kind ||= this.director.recipe(this)
    const soberOnly = g.buzz >= 2
    if (soberOnly) this.needZero = true
    repeat = !!repeat && !soberOnly && kind === g.kind
    const requested = soberOnly ? (kind === 'dark' ? 'dark' : 'light') : kind
    if (soberOnly) kind = 'zero'
    if (recipes[kind].base) limit += 5
    if (kind === 'tea') { this.teaOrdered = true; limit += 24; repeat = false }
    if (kind === 'blend') limit += 6
    const head =
      !repeat && (kind === 'light' || kind === 'dark') && this.director.foam(this, kind)
        ? choose(this, 'foam', this.spawned, ['tall', 'flat'])
        : null
    this.introduced.add(kind)
    g.order = { at: this.t, end: this.t + limit, limit, level: 0, seen: 0, kind, requested, soberOnly, head, repeat }
    if (repeat) {
      this.lastRepeat = this.t
      this.say(g, 'To samo, fuksie!', 3.25)
    } else if (soberOnly) {
      this.say(g, 'Jeszcze ' + recipes[requested].label.toLowerCase() + ' piwo… Czk!', 3.25)
    } else this.say(g, requestLine(g, kind, this.spawned === 0 && g.id === 2 && kind === 'light'), 3.25)
    this.effect('stuk', 0.43, g)
  }
  patienceChange(amount) {
    if (amount < 0 && this.mod) amount *= 100 / this.mod.patience
    if (amount < 0 && (this.t < this.grace || this.eks)) return
    if (amount <= -1) {
      // Keep the lost section visible briefly, even if several orders expire together.
      const last = this.patienceLoss
      const before = last?.at > this.t - 0.3 ? last.before : this.patience
      this.patienceLoss = { before, at: this.t, cost: Math.round(before - Math.max(0, this.patience + amount)) }
    }
    this.patience = clamp(this.patience + amount, 0, 100)
    if (this.patience <= 0) {
      this.penalty('Koniec cierpliwości!')
      this.patience = 100
      this.grace = this.t + 6
    }
  }
  closingTime() {
    if (this.phase !== 'play' || this.afterparty) return
    const shift = shiftAt(this.elapsed)
    if (shift > this.shift) {
      this.shift = shift
      this.lastOrders = shift === 3
      this.effect('serviceBell', this.lastOrders ? 1 : 0.72)
    }
    if (this.elapsed >= duration && !this.midnight) {
      this.midnight = true
      this.cheerUntil = this.t + 1.55
      this.phase = 'finished'
      this.lastClock = '00:00'
      // The short scenarios have their own awards. Whole-evening badges take five minutes.
      if (this.preset && this.preset.seconds < duration) return
      this.medals.add('Do rana')
      // An eks already called counts, even if the fuks hasn't reached the wall yet.
      const owed = this.eks || this.pendingEks
      if (!this.penalties && !owed && !this.toasts && !this.drinks) {
        this.medals.add('Abstynent')
        if (this.served - this.delegated > this.delegated) this.medals.add('Ja prowadzę')
      } else if (!this.drinks && (this.penalties || this.toasts)) this.medals.add('Trzeźwy jak filister')
    }
  }
  deadlines(dt) {
    this.closingTime()
    if (this.phase !== 'play') return
    // A guest waiting to sing holds the room's attention just like the page question.
    const busy = this.fiducit || this.singer || this.cantus?.answer === null || this.cantus?.verse?.active || this.eks
    // Nothing ages while an eks or a page call is still being announced.
    // Judge the tick by its start, so the last one of the beat is covered too.
    const lead = this.fiducit || arriving(this, onStage(this), this.t - dt)
    if (busy) {
      const offset = dt * (lead ? 1 : this.eks ? (this.eks.active ? 0.74 : 0.5) : 0.8)
      if (this.eks && this.cantus) this.cantus.until += dt
      if (this.story) this.story.at += dt
      for (const g of this.people)
        if (g.order) {
          g.order.at += offset
          g.order.end += offset
        }
      this.next += dt
    }
    const last = this.story
    if (last && !busy) {
      if (distance(this.p, last.g) < 3) last.near = true
      if (last.near && distance(this.p, last.g) <= 4) last.heard = (last.heard || 0) + dt
      if (last.near && !last.interrupted && distance(this.p, last.g) > 4) {
        last.interrupted = true
        this.say(last.g, 'Jeszcze nie skończyłem, fuksie!', 2.6)
        last.at += 1.75
      }
      if (this.t - last.at > 7.5) {
        if (last.near && !last.interrupted && last.part && distance(this.p, last.g) <= 4 && last.heard >= 5.5) {
          last.g.storyTold = true
          this.storiesHeard.add(last.story)
          if (this.storiesHeard.size === complaints.length) this.medals.add('Za moich czasów')
        }
        this.story = null
        // Like every other call during a rest, a story that ends in one asks for plain jasne.
        this.order(last.g, this.t < this.director.recoverUntil ? 'light' : last.kind)
        const order = last.g.order
        if (
          this.t >= this.director.recoverUntil && this.clean && !this.personalMug &&
          (this.mugOwner === null || this.mugOwner === last.g.id) &&
          (order?.kind === 'light' || order?.kind === 'dark')
        ) {
          this.mugOwner = last.g.id
          order.porcelain = true
          order.head = null
          this.say(last.g, recipes[order.kind].label + ' w porcelanowym kuflu!', 3.25)
        }
        // The gap to the next call ran out during the story. Let his request be read first.
        this.next = Math.max(this.next, this.t + 3.25)
      } else if (!last.part && this.t - last.at > 3.74) {
        last.part = 1
        this.say(last.g, last.story[1], 3.7)
      }
    }
    if (!busy) this.director.update(this)
    else if (this.eks) this.director.fade(this)
    for (const g of this.people) {
      const o = g.order
      if (!o) continue
      // A caller keeps waving if the player was facing the tap. Once spotted,
      // the face must be remembered until the first impatient reminder.
      if (o.seen < 1.4 && inServiceView(this.p, g) && Math.abs(this.p.z) < 6.7 && !acrossWall(this.p, g)) o.seen += dt
      const urgency = (this.t - o.at) / o.limit
      o.draining = urgency > 0.6
      if (o.draining && !lead) this.patienceChange(-(busy ? dt * 0.2 : dt) * (1 + 1.35 * this.pace))
      if (this.phase !== 'play') return
      if (urgency >= 1) {
        if (o.round) o.round.failed = true
        g.expired = (g.expired || 0) + 1
        const farewell = remind(g, 3)
        this.clear(g)
        this.say(g, farewell, 2.6)
        this.combo = this.streak = 0
        forgetStreak(this)
        this.director.recover(this, 5, 'Przepadło zamówienie')
        const cost = Math.min(this.score, 90)
        this.score -= cost
        this.effect('expired', 1, g)
        this.patienceChange(-42)
        this.note('Zamówienie przepadło' + (cost ? '  ·  −' + cost + ' pkt' : ''), 1.45, 2)
      } else if (urgency > 0.77 && o.level < 2) {
        o.level = 2
        this.say(g, remind(g, 2), 3.5)
        this.effect('urgent', 1, g)
        o.knock = this.t + 1.9
      } else if (urgency > 0.45 && o.level < 1) {
        o.level = 1
        this.say(g, o.repeat ? recipes[o.kind].label + ', jak ostatnio!' : remind(g, 1), 3)
      } else if (!busy && o.level === 2 && this.t > o.knock) {
        this.effect('stuk', 0.8, g)
        o.knock = this.t + 2.35
      }
    }
  }
  clear(g) {
    if (this.charge?.obj === g) this.charge = null
    if (this.partner?.charge?.obj === g) this.partner.charge = null
    g.order = null
    g.cool = this.t + (g.role === 'thirsty' ? 5 : 15)
    if (this.helper.job?.g === g) startWash(this, 1, this.helper.job.m.porcelain)
  }
  penalty(reason) {
    // One wall ritual and one pending queue are advanced by the host.
    if (this.human) return this.partner.penalty(reason)
    if (this.pouring >= 0 || this.charge || this.prep || this.toasting) {
      this.pendingEks ||= reason
      return
    }
    callEks(this, reason)
  }
  gulp(held = true) {
    gulp(this, held)
  }
  chain(amount = 1) {
    const previous = this.multiplier
    this.combo += amount
    this.bestChain = Math.max(this.bestChain, this.combo)
    if (this.multiplier > previous) {
      this.cheerUntil = this.t + 1.1
      this.effect('flourish', this.multiplier)
    }
  }
  award(kind, risks, base = 0, { flat = 0, before = this.score, byHelper = false } = {}) {
    // Every delivery advances the chain. For catches the fast value replaces
    // the ordinary one. A perfect pour earns its step at the tap only.
    const ordinary = kind === 'delivery' || (kind === 'catch' && !risks.length)
    const progress = risks.reduce((sum, risk) => sum + comboProgress[risk], Number(ordinary))
    const previous = this.multiplier
    this.chain(progress)
    const points = base * this.multiplier * this.toastBonus
    this.score += points + flat
    if (this.human) this.p.points += this.score - before
    else if (byHelper) this.helper.points += this.score - before
    this.lastAward = {
      at: this.t, kind, risks, points: this.score - before, progress,
      combo: this.combo, multiplier: this.multiplier, previous,
    }
    return points
  }
  awardCatch(fast, byHelper = false) {
    const points = this.award('catch', fast ? ['fastCatch'] : [], fast ? 125 : 75, { byHelper })
    this.note((fast ? 'W biegu!' : 'Złapany!') + ' +' + points, 1, 0, byHelper)
  }
  startRound(available, host, seatsToServe = 3, familiar = null) {
    // One table shares one deadline. Reserve enough space in the ticket row.
    const seats = [
      [0, 1, 2],
      [3, 4, 5, 6],
      [7, 8, 9, 10, 11, 12],
      [13, 14, 15, 16],
    ]
    const home = seats.find((ids) => ids.includes(host?.id))
    const groups = seats
      .map((ids) => ids.map((id) => this.people[id]).filter((g) => available.includes(g) && g.role !== 'filister'))
      .filter((group) => group.length >= seatsToServe)
    if (!groups.length) return false
    // Serve the table that just raised a toast, or its closest neighbours.
    const away = (group) => (home?.includes(group[0].id) ? 0 : 1)
    if (host) groups.sort((a, b) => away(a) - away(b) || distance(a[0], host) - distance(b[0], host))
    const party = (host ? groups[0] : choose(this, 'table', this.spawned, groups)).slice(0, seatsToServe)
    const limit = this.serviceLimit(true)
    const round = { left: party.length, failed: false }
    for (const g of party) {
      this.order(g, choose(this, 'round', this.spawned, familiar || ['light', 'dark', 'light', 'zero'], g.id))
      Object.assign(g.order, { round, end: this.t + limit, limit })
    }
    this.say(party[0], host && !away(party) ? 'A dla reszty stołu, fuksie?' : 'Fuksie! Dla całego stołu!', 3)
    this.spawned += party.length
    this.next = this.t + 14
    return true
  }
  soak(g, deliberate = false) {
    this.soaked++
    forgetStreak(this)
    g.wetAt = this.t
    this.say(g, pick(['Motyla noga! Mój garnitur!', 'Fuksie! To był jedwab!', 'A kto to wypierze?!']), 3.1)
    this.effect('splash', 1, g)
    this.effect('laugh', 0.9)
    this.combo = this.streak = 0
    // The first one costs patience and a warning. After that it is the wall.
    const reason = g.rank === 'filister' ? 'Oblany filister!' : 'Oblany barwiarz!'
    if (deliberate && warned(this, reason)) this.patienceChange(-12)
    else if (deliberate) this.penalty(reason)
    else {
      this.patienceChange(-12)
      this.note('Oblany gość!  −12 cierpliwości', 1.5, 2)
    }
  }
  serve(g, m, byHelper = false, hand = 0, perfect = false) {
    if (byHelper) perfect = false
    const o = g.order
    if (o?.soberOnly && alcoholic(m.kind) && m.fill >= 0.66 && m.foam <= 0.19) {
      if (o.round) o.round.failed = true
      this.clear(g)
      const duration = 0.19 + distance(this.p, g) * 0.085
      g.toastAt = this.t
      g.toastFrom = { x: this.p.x, z: this.p.z, yaw: this.p.yaw, hand, duration }
      g.kind = m.kind
      g.glass = this.t + duration + 1.04
      // The glass lands on the aisle side, within reach of the broom.
      g.dropped = {
        x: g.seatX - 0.81 * Math.sin(g.look) + 0.49 * Math.cos(g.look),
        z: g.seatZ - 0.81 * Math.cos(g.look) - 0.49 * Math.sin(g.look),
      }
      if (g.id < 3) g.dropped = { x: g.seatX, z: -3.56 }
      if (m.porcelain) this.personalMug = g
      g.dropped.litres = m.fill * 0.5
      g.cool = g.sleepUntil = g.glass + 27
      g.buzz = 0
      this.combo = this.streak = 0
      forgetStreak(this)
      this.say(g, 'Chyba się na chwilę… zdrzemnę…', 2.4)
      this.director.recover(this, 5, 'Rozbity kufel')
      this.note('Tylko 0,0%!', 2.8, 2)
      return true
    }
    if (!o || ingredient(o) !== m.kind) {
      this.say(
        g,
        !g.order
          ? pick(['To chyba do sąsiada!', 'Fuksie, ja tylko śpiewam!'])
          : 'Fuksie! Miało być ' + recipes[ingredient(o)].label.toLowerCase() + '!',
        2.25,
      )
      this.effect('stuk', 0.35, g)
      return false
    }
    if (m.fill < 0.66 || m.foam > 0.19) {
      this.say(g, m.foam > 0.19 ? 'Jeszcze piana!' : 'A gdzie druga połowa?', 2)
      return false
    }
    const quick = g.order.level === 0
    const walk = g.roaming
    if (!byHelper && walk?.angry && !walk.arrived && !walk.returning && walk.progress > 0.15)
      this.medals.add('W pół drogi')
    const memory = o.repeat && quick && !o.revealed && !byHelper
    if (memory) {
      this.remembered++
      this.medals.add('Jak zwykle')
    }
    const long = !byHelper && distance(this.p, g) > passReach
    if (long) this.longSlide = Math.max(this.longSlide, distance(this.p, g))
    const foamBonus = o.head && m.head === o.head ? (perfect ? 50 : 25) : 0
    const rescue = o.end >= this.t && o.end - this.t <= 2
    const round = o.round
    const bonus = round && --round.left === 0 && !round.failed
    if (bonus) {
      this.rounds++
      this.cheerUntil = this.t + 2
      this.medals.add('Cały stół!')
      if (this.elapsed >= duration - 5) this.medals.add('Rzutem na taśmę')
    }
    // The points are shared, but the save and its slow beat are the player's own.
    if (rescue && !byHelper) {
      this.slowUntil = this.t + 0.27
      this.saves++
      this.effect('perfect')
    }
    this.clear(g)
    g.kind = o.kind
    const source = byHelper ? this.helper : this.p
    g.toastFrom = {
      x: source.x,
      z: source.z,
      yaw: byHelper ? Math.PI - source.yaw : source.yaw,
      hand,
      perfect,
      long,
      duration: 0.19 + distance(source, g) * 0.085,
    }
    g.toastAt = this.t
    g.beers++
    g.buzz = alcoholic(g.kind) ? Math.min(2, g.buzz + 1) : 0
    if (g.buzz === 2) this.needZero = true
    g.glass = this.t + 6.6
    if (m.porcelain) this.personalMug = g
    g.cool = Math.max(g.cool, g.glass + 0.4)
    this.served++
    if (this.lesson) {
      if (byHelper) this.delegated++
      this.effect('toast', 0.7, g)
      return true
    }
    const before = this.score
    celebratePass(this, g, byHelper || !!this.human, perfect && m.perfect, o)
    this.director.delivered(this, g, byHelper, bonus, o, perfect, m)
    toastAfterDelivery(this.human ? this.partner : this, g, byHelper, perfect, bonus)
    const risks = []
    if (!byHelper) {
      if (perfect) risks.push('perfectPass')
      if (long) risks.push('long')
      if (rescue) risks.push('rescue')
      if (this.impairment >= 3) risks.push('drunk')
    }
    if (bonus) risks.push('table')
    this.streak++
    // Keep difficult combinations worth attempting even at the ×5 cap.
    const stackBonus = risks.length >= 3 ? 50 : 0
    const base =
      100 +
      stackBonus +
      (memory ? 100 : 0) +
      (bonus ? 400 : 0) +
      (rescue ? 150 : 0) +
      (recipes[o.kind].base ? 100 : 0) +
      foamBonus +
      (perfect ? 50 : 0) +
      (m.perfect ? 25 : 0) +
      (quick ? 50 : 0) +
      (long ? 50 : 0)
    const teamwork = teamBonus(this, o, byHelper)
    const stein = o.porcelain && m.porcelain ? porcelainBonus : 0
    const points = this.award('delivery', risks, base, { flat: teamwork + stein, before, byHelper })
    this.patienceChange(o.level === 2 ? 2 : perfect ? 8 : 5)
    if (!this.waiting.length && Number.isFinite(this.next)) this.next = Math.min(this.next, this.t + 2.35)
    this.longest = Math.max(this.streak, this.longest)
    if (m.kind === 'tea' && m.steepedDuringService) this.medals.add('W samą porę')
    if (perfect && m.perfect) this.medals.add('Podwójnie w punkt')
    if (foamBonus) this.medals.add('Piana na życzenie')
    if (this.streak >= 8) this.medals.add('Suum cuique')
    const praise = o.head === 'tall' ? 'Piana jak marzenie!' : 'Ani śladu piany! Dziękuję!'
    // A leaking tap can occupy the notice line during a delivery.
    if (stein) this.say(g, '+' + stein + ' za porcelanę!', 1.85)
    else this.say(g, o.soberOnly ? 'Dzięki za zerówkę!' : foamBonus ? praise : cheers(g, g.kind, perfect), 1.85)
    this.note(
      '+' +
        (points + stein) +
        (memory ? '  ·  Z pamięci!' : '') +
        (foamBonus ? '  ·  ★ Piana' : '') +
        (bonus
          ? '  ·  Cały stół!'
          : rescue
            ? '  ·  W ostatniej chwili!'
            : long
              ? '  ·  Z dystansu!'
              : perfect && m.perfect
                ? '  ·  Podwójnie w punkt!'
                : perfect
                  ? '  ·  W punkt!'
                  : ''),
      1.18,
      0,
      byHelper,
    )
    if (teamwork) {
      this.note((teamwork === 150 ? 'Zgrany duet' : 'Zastępstwo') + '  +' + this.lastAward.points, 2, 1, byHelper)
      this.effect('flourish', 3)
    }
    if (this.t === this.finishAt) this.landAt = this.t + g.toastFrom.duration
    else this.effect('toast', 0.7, g)
    if (perfect) this.effect('perfect')
    return true
  }
  callSong() {
    return this.mod?.music === false ? false : callSinger(this)
  }
  beginSong() {
    requestPage(this)
  }
  answer(page) {
    answerPage(this, page)
  }
  get book() {
    return this.cantus?.misplaced && !this.cantus.consulted ? borrowedBook : tableBook
  }
  breakGlass(pos, kind, porcelain = false) {
    this.broken++
    this.combo = this.streak = 0
    forgetStreak(this)
    this.patienceChange(-10)
    // A full glass leaves one obstruction. Sweeping also clears the beer beneath it.
    const mark = floorMark(pos, this.t)
    if (porcelain) this.personalMug = mark
    if (kind) mark.kind = kind
    this.shards.push(mark)
    this.note('Stłuczony kufel!', 2.1, 2)
    this.effect('crash', 1, pos)
  }
  clearFloor(mark) {
    // Both fuksy may finish sweeping the same glass on the same tick.
    const marks = mark.spill ? this.puddles : this.shards
    const index = marks.indexOf(mark)
    if (index < 0) return false
    marks.splice(index, 1)
    if (!mark.spill) this.clean++
    if (mark === this.personalMug) this.personalMug = null
    this.effect(mark.spill ? 'wipe' : 'sweep', 0.74, mark)
    return true
  }
  collect(item) {
    collect(this, item)
  }
  glassware() {
    returnGlasses(this)
  }
  startBlock() {
    if (this.block || this.roamer || this.cantus || this.singer || this.eks) return false
    // These pairs sit opposite each other across the two central aisles.
    const options = [
      [-2, 4, 7],
      [2, 8, 13],
      [-2, 6, 11],
      [2, 12, 15],
    ]
    const choices = options.filter(([x, i, j]) => {
      const a = this.people[i],
        b = this.people[j]
      return (
        aisleClear(this, -x) &&
        aisleClear(this, x) &&
        a.sleepUntil <= this.t &&
        b.sleepUntil <= this.t &&
        !a.order &&
        !b.order &&
        !a.glass &&
        !b.glass &&
        distance(this.p, { x, z: a.z }) > 2.25
      )
    })
    if (!choices.length) return false
    // Block the likely route, keeping the opposite aisle open. Once the
    // player commits to an aisle, favour that lane over the original plan.
    const lane = Math.sign(Math.abs(this.p.x) > 1.16 && this.p.z < 5 ? this.p.x : this.waiting[0]?.x || this.p.x)
    const preferred = choices.filter(([x]) => Math.sign(x) === lane)
    const [x, i, j] = choose(this, 'block', nextOpportunity(this, 'block'), preferred.length ? preferred : choices)
    const pair = [this.people[i], this.people[j]]
    this.block = { at: this.t, until: this.t + 7 + 3 * this.pace, pair, x }
    for (const g of pair) g.blocking = true
    this.say(
      pair[0],
      pair.every((g) => g.rank === 'filister')
        ? 'Dawniej śpiewało się to zupełnie inaczej!'
        : pick(['Ależ ta zwrotka była druga!', 'Fuksie, daj mi wyjaśnić…', 'Nie tak się śpiewa basem!']),
      2.2,
    )
    this.note('Przejście zablokowane', 2.4)
    return true
  }
  traffic() {
    if (!this.block) return
    const { at, until, x, pair } = this.block
    if (!aisleClear(this, -x)) this.block.until = Math.min(until, this.t + 0.6)
    if (!this.block.replied && this.t >= at + 2.3 && !this.eks && !this.cantus) {
      this.block.replied = true
      if (this.lastCall === pair[0].id)
        this.say(pair[1], pair[1].rank === 'filister' ? 'I znacznie lepiej!' : 'To może jeszcze raz od początku?', 2)
    }
    let u = clamp(Math.min((this.t - at - 0.35) / 0.48, (until - this.t) / 0.64))
    u = u * u * (3 - 2 * u)
    for (const [index, g] of pair.entries()) {
      g.x = g.seatX + (x + (index ? 1 : -1) * 0.39 - g.seatX) * u
      g.blocking = this.t < until
      g.debate = (index ? -1 : 1) * u
    }
    if (this.t >= until) this.block = null
  }
  get activePour() {
    return pourWindow(this)
  }
  finishPour() {
    finishTap(this)
  }
  get shot() {
    if (!this.charge) return null
    const { obj, at } = this.charge
    const d = distance(this.p, obj)
    const power = sweep((this.t - at) / 1.08)
    const center = 0.34 + 0.375 * clamp(d / 5.65)
    const timing = (this.charge.timing ??= beginTiming(this))
    return {
      ...targetBand(this, timing, power, 'pass', center),
      inRange: obj.present && d <= reachFor(this.p, obj, timing.stage) + 0.18 && !acrossWall(this.p, obj),
    }
  }
  release() {
    if (this.eks?.active) this.gulp(false)
    cancelTap(this)
    if (this.recovery?.type === 'toast' && this.offer) this.offer.accepted = false
    this.recovery = this.charge = null
  }
  // Release input is distinct from cancellation on blur, pause or a penalty.
  lift() {
    if (this.pouring >= 0) {
      this.finishPour()
      return
    }
    if (this.recovery) this.release()
    if (!this.charge) return
    const { obj: g, hand } = this.charge,
      shot = this.shot
    this.charge = null
    if (!shot.inRange || !this.hands[hand] || this.phase !== 'play' || this.drinking) return
    if (shot.error < -shot.width) {
      this.note('Za słabo!', 1.15)
      return
    }
    const beer = this.hands[hand]
    if (shot.error > shot.width && ingredient(g.order) === beer.kind) {
      if (this.lesson) {
        this.note('Za mocno!', 1.15)
        return
      }
      this.spilled += beer.fill * 0.5
      if (this.freeReturns) {
        this.dirty++
        if (beer.porcelain) this.personalMug = 'dirty'
      } else leaveEmpty(this, g, beer.porcelain)
      g.wetKind = beer.kind
      this.soak(g, true)
    } else if (!this.serve(g, beer, false, hand, shot.perfect)) return
    this.hands[hand] = null
    this.gestures[hand] = { kind: 'serve', at: this.t }
  }
  use(aim = this.aim) {
    if (this.cantus?.verse?.active && !this.eks) return
    if (this.p.slip?.until > this.t || (aim?.obj === this.helper && this.helper.slip?.until > this.t)) return
    if (this.eks && (this.eks.active || aim?.type !== 'sweep')) {
      this.gulp()
      return
    }
    if (this.prep) return
    if (this.phase !== 'play' || this.toasting || this.drinking || this.charge || this.pouring !== -1 || this.recovery) return
    if (!aim) {
      this.note('Podejdź bliżej.', 0.9)
      return
    }
    const { type, obj: g } = aim
    if (type === 'chat') return greet(this, g)
    if (type === 'snow' && this.snowball && g.present && !acrossWall(this.p, g) && distance(this.p, g) <= 6) {
      throwSnow(this, { guest: g })
      return
    }
    if (useHousehold(this, type)) return
    if (type === 'toast') {
      if (this.toastTarget === g) this.recovery = { ...aim, at: this.t, total: 0.42 }
      return
    }
    if (type === 'empty' && !g.slide) {
      this.collect(g)
      return
    }
    if (type === 'sweep') {
      if (distance(this.p, g) > 1.65 || acrossWall(this.p, g)) return
      this.p.goal = Math.atan2(g.x - this.p.x, this.p.z - g.z)
      this.p.dashUntil = 0
      this.p.intendedX = this.p.intendedZ = 0
      this.p.vx = this.p.vz = this.p.speed = 0
      this.notice = null
      this.recovery = { ...aim, at: this.t, total: g.spill ? 0.68 : 0.85 }
      return
    }
    if (type === 'tap' && g.id === 'tea') { useKettle(this, g); return }
    if (type === 'tap') {
      startTap(this, g)
      return
    }
    if (type === 'book') {
      consult(this)
      return
    }
    if (type === 'singer') {
      if (singerReady(this)) hearSinger(this)
      return
    }
    if (type === 'helper' && this.partner) return pass(this)
    if (type === 'helper' && this.helper.job) return helpRunner(this)
    const split = type === 'helper' && this.helper.split
    if (type === 'helper' && this.dirty && !split) {
      startWash(this, this.dirty, this.personalMug === 'dirty')
      this.dirty = 0
      return
    }
    const customer = type === 'helper' ? split?.g || this.waiting.find((a) => drinkHand(this.hands, a.order, true) >= 0) : g
    let i = split ? split.hand : drinkHand(this.hands, customer?.order)
    if (i < 0) i = riskyHand(this.hands, customer?.order)
    if (i < 0 && type === 'person' && this.hands.some(Boolean)) return
    if (i < 0) i = this.hands.findIndex(Boolean)
    const m = this.hands[i]
    if (type === 'person') {
      if (this.partner?.charge?.obj === g) return
      if (m) {
        if (this.story?.g === g) {
          this.say(g, 'Nie przerywaj!', 2)
          return
        }
        if (m.fill < 0.66 || m.foam > 0.19) {
          this.note(m.fill < 0.66 ? 'Dolej!' : 'Jeszcze piana!', 1.35)
          return
        }
        this.charge = { ...aim, hand: i, at: this.t, timing: beginTiming(this) }
        this.notice = null
      } else if (g.order) {
        g.order.revealed = true
        this.say(g, recipes[g.order.requested].label + ' poproszę!', 1.65)
      } else this.say(g, 'Nie, dziękuję.', 1.4)
    } else if (type === 'helper' && m) {
      if (this.helper.job || !customer) {
        this.note('Teraz nie mogę!', 1.4)
        return
      }
      handOff(this, customer, i)
    } else if (type === 'loose' && this.loose.includes(g) && canCarry(this.hands, g.m.kind)) {
      this.hands[this.hands.indexOf(null)] = g.m
      this.loose.splice(this.loose.indexOf(g), 1)
    } else if (type === 'sink' || type === 'sofa') {
      if (type === 'sofa' && (this.rested || !this.drinks)) {
        return
      }
      const wash = type === 'sink'
      if (wash && !this.dirty && !unwantedHands(this).length) {
        if (this.hands.some(Boolean)) this.note('Te kufle są zamówione', 1.25)
        return
      }
      this.p.goal = Math.atan2(g.x - this.p.x, this.p.z - g.z)
      this.recovery = { ...aim, at: this.t, wash, total: wash ? 1.05 + this.dirty * 0.14 : napSeconds }
    } else if (type === 'piano' && !this.pianoUsed && !this.cantus && !this.singer) {
      this.pianoUsed = true
      this.silence = this.t + 10
      this.encore = this.silence
      this.note('Cantus! Chwila spokoju.', 2, 1)
    } else if (type === 'rapier' && !this.rapierUsed) {
      this.rapierUsed = true
      this.silence = this.t + 4.4
      this.freeze = this.silence
      this.say(this.people[0], 'Fuksie… odłóż to.', 4.35)
      this.medals.add('Magister paucandi')
      this.effect('stuk', 1)
    }
  }
  discard(kind, i = this.hands.findIndex(Boolean)) {
    if (this.lesson || this.p.slip?.until > this.t) return
    const m = this.hands[i]
    if (!m || this.phase !== 'play' || this.eks || this.pouring >= 0) return
    if ((kind === 'throw' || kind === 'drink') && m.fill > 0 && !this.freeReturns) {
      this.note('Do zlewu', 1.3)
      return
    }
    this.release()
    this.gestures[i] = { kind, at: this.t }
    if (kind === 'throw' && m.fill > 0) {
      this.dirty++
      if (m.porcelain) this.personalMug = 'dirty'
      spray(this, i, m.fill, Math.sin(this.p.yaw), -Math.cos(this.p.yaw), 6.55, true)
      this.spilled += m.fill * 0.5
      this.effect('nalewanie', 0.72)
    } else if (kind === 'drink' && m.fill > 0) {
      this.dirty++
      if (m.porcelain) this.personalMug = 'dirty'
      if (alcoholic(m.kind)) this.penalty('Na zdrowie!')
    } else {
      const pos = restingPlace(this.p)
      if (this.t < this.p.dashUntil) {
        this.spilled += m.fill * 0.5
        this.breakGlass(this.p, m.kind, m.porcelain)
      } else {
        this.loose.push({ ...pos, m })
        if (this.loose.length > 10) this.loose.shift()
        this.effect('stuk', 0.37)
      }
    }
    this.hands[i] = null
  }
  tick(dt, input = empty()) {
    if (this.phase === 'fall') {
      this.t += dt
      if (this.t >= this.lostAt + 0.65 && this.t - dt < this.lostAt + 0.65) this.effect('fall')
      if (this.t >= this.lostAt + 1.2) this.phase = 'lost'
      return
    }
    if (this.phase !== 'play') return
    this.t = dt === 1 / 90 ? (Math.round(this.t * 90) + 1) / 90 : this.t + dt
    stepSnow(this)
    if (this.afterparty) {
      if (this.notice?.until <= this.t) this.notice = null
      tickHousehold(this, dt, input)
      runHelper(this, dt)
      walk(this, input, dt)
      stepParty(this, dt)
      return
    }
    if (this.elapsed >= duration) {
      this.t = duration - this.unscaled
      this.closingTime()
      return
    }
    if (tickFiducit(this, dt)) {
      this.looking = false
      // The room is silent and the player cannot leave the duet to intervene.
      for (const k of [this.kettle, this.secondKettle]) {
        if (k?.phase !== 'heating' && k?.phase !== 'ready') continue
        k.readyAt += dt
        k.boilAt += dt
      }
      if (this.leak) {
        this.leak.at += dt
        this.leak.until += dt
      }
      if (this.offer) {
        this.offer.at += dt
        this.offer.until += dt
      }
      this.deadlines(dt)
      return
    }
    if (this.notice?.until <= this.t) this.notice = null
    if (!this.lesson) {
      tickKettle(this, recipes.tea)
      if (this.secondKettle) tickKettle(this, secondPot)
      soundCues(this, dt)
      if (this.t >= this.splash.until || !this.splash.until) this.splash = { hit: false, until: this.t + 1.28 }
      this.ambience = clamp(this.t / 305)
      tickHousehold(this, dt, input)
      tickSobriety(this, dt)
      if (this.pendingEks && !this.toasting && !this.charge && this.pouring < 0 && !this.prep) {
        callEks(this, this.pendingEks)
        this.pendingEks = null
      }
      tickEks(this, dt)
      if (this.phase !== 'play') return
      this.deadlines(dt)
      if (this.phase !== 'play') return
      if (this.team) this.team.tick(dt)
      else runHelper(this, dt)
      this.glassware()
      this.traffic()
      updateRoaming(this, dt)
    }
    this.operate(dt, input)
    if (this.lesson) return teach(this, dt)
    droplets(this, dt)
    if (this.phase !== 'play') return
    if (!this.eks) tickPage(this)
    for (const g of this.people)
      g.stand =
        g.sleepUntil > this.t
          ? false
          : !!g.blocking ||
            this.t - g.wetAt < 2.1 ||
            g.order?.level === 2 ||
            this.singer?.g === g ||
            (this.freeze > this.t && g.role === 'olderman') ||
            this.t < this.ovationUntil ||
            (this.singingUntil > this.t && g.id % 3 === 0)
  }
  operate(dt, input) {
    filling(this)
    if (this.charge) {
      const shot = this.shot
      if (!shot.inRange) {
        this.release()
        this.note('Za daleko!', 0.76)
      } else cueEntry(this, this.charge.timing, shot)
    }
    const rest = this.recovery
    if (rest) {
      // Holding the broom pins the player, even if a thumb or movement key
      // is still pressed against the obstruction. Release to cancel.
      if (rest.type === 'sweep') input = empty()
      if (distance(this.p, rest.obj) > (rest.type === 'toast' ? 2.45 : rest.obj.reach || 1.8) || input.x || input.forward)
        this.release()
      else if (this.t - rest.at >= rest.total) {
        if (rest.type === 'toast') {
          acceptToast(this, rest.obj)
        } else if (rest.type === 'sweep') {
          if (this.clearFloor(rest.obj)) this.note(rest.obj.spill ? 'Droga wolna!' : '+1 czysty kufel', 1.45)
        } else if (rest.type === 'kettleClean') {
          potFor(this, rest.obj).phase = 'idle'
          this.note('Kuchenka czysta', 1)
        } else if (rest.wash) {
          // A sink also lets you recover from two obsolete or partial orders.
          let washed = this.dirty
          if (this.personalMug === 'dirty') this.personalMug = null
          this.dirty = 0
          if (!washed) {
            for (const i of unwantedHands(this)) {
              const m = this.hands[i]
              if (m.porcelain) this.personalMug = null
              this.spilled += m.fill * 0.5
              this.hands[i] = null
              washed++
            }
          }
          this.clean += washed
          this.note(washed ? 'Czyste kufle  +' + washed : 'Te kufle są zamówione', 1.25)
          if (washed) this.effect('wash', 1)
        } else if (rest.type === 'sofa') {
          lowerDrink(this)
          this.rested = true
          this.note('−1 kufel', 2)
        }
        this.release()
      }
    }
    walk(
      this,
      this.pourFix || this.toasting || this.drinking || answeringPage(this) || ((this.cantus?.open || this.cantus?.verse?.active) && !this.eks) ? empty() : input,
      dt,
    )
  }
}
