import { wantsRepeat } from './service-beats.mjs'
import { duration, shifts } from './evening.mjs'
import { ServicePace, excitement } from './pace.mjs'
import { clamp, firstCaller } from './map.mjs'
import { inviteCatch } from './returns.mjs'
import { choose } from './rules.mjs'
import { pick } from './service.mjs'
import { index as songs } from './pagina.mjs'
import { sing } from './fiducit.mjs'
import { earn, open, slip } from './curve.mjs'

// A cooldown only makes something eligible. The actual cue must come from
// service, the player's route, a musical invitation, or a gap at the bar.
const recipes = [
  ['light', 0],
  ['dark', 2],
  ['zero', 4],
  ['berry', 6, 'light'],
  ['blend', 10, 'dark'],
  ['darkBerry', 12, 'dark', 'berry'],
]
const complex = new Set(['berry', 'blend', 'darkBerry', 'tea'])
const table = (g) => (g.id < 3 ? 0 : g.id < 7 ? 1 : g.id < 13 ? 2 : g.id < 17 ? 3 : 4)
const timing = (n) => !!(n.charge || n.recovery || n.prep || n.pouring >= 0)
const occupied = (n) => n.hands.some(Boolean)
const readyDrink = (m) => m && !m.water && m.fill >= 0.66
const sliding = (n) => n.empties.some((e) => e.slide)
const names = ['Brawo!', 'Znakomicie!', 'Fuks nad fuksy!']

export class Director {
  constructor() {
    this.service = new ServicePace()
    this.intensity = this.lastCheck = 0
    this.state = 'Spokojnie'
    this.reason = 'Pierwszy kufel'
    this.heat = this.checkAt = this.settleUntil = this.recoverUntil = 0
    this.songAt = this.blockAt = this.strollAt = this.roundAt = this.lastCall = -Infinity
    this.slideAt = this.helperAt = this.refrainAt = -Infinity
    this.deliveredAt = -Infinity
    this.lastStory = -Infinity
    this.lastGuest = null
    this.lastSongCount = this.lastRoundCount = this.lastBlockCount = 0
    this.wave = 0
    this.tableShift = 0
    this.draining = false
    this.foams = 0
    this.hasServedZero = false
    this.returnAt = 4
    this.invitation = null
    this.roundReady = false
    this.series = 0
    this.lastPass = -Infinity
    this.history = []
    // The learning curve: extras opened so far, and attention shown since the last.
    this.rung = this.spare = 0
    this.opened = {}
  }

  tempo(n) {
    return this.service.tempo(n)
  }

  // Stretch the queue only on the evidence of a recent personal run.
  // Time alone cannot unlock the last two places. Lowering the cap never
  // removes a ticket the player has already seen.
  capacity(n) {
    if (n.preset?.id === 'rush' || n.preset?.id === 'major') return 5
    if (n.secondKettle) return 4
    if (n.preset?.id === 'minute') return 3
    const tempo = this.tempo(n)
    const form = this.service.form
    if (!n.served) return 1
    if (tempo < 0.21) return 2
    if (tempo < 0.45 || form < 0) return 3
    if (
      n.served < 6 ||
      n.streak < 2 ||
      form < 0.24 ||
      n.patience < 52 ||
      n.t < this.recoverUntil ||
      this.service.tripSeconds > 17
    )
      return 4
    if (n.served < 9 || n.streak < 3 || form < 0.32 || n.patience < 60) return 5
    return 6
  }

  mark(n, state, reason) {
    this.state = state
    this.reason = reason
    this.history.push({ at: n.t, state, reason, heat: this.heat })
    if (this.history.length > 36) this.history.shift()
  }

  // Time lifts the ceiling even after a slow start. Challenge selection below
  // still requires enough room to show a new ingredient on its own.
  eligible(n) {
    if (n.preset) return recipes.filter(([id]) => n.introduced.has(id))
    const progress = Math.max(n.served, Math.floor(n.t / 21))
    return recipes.filter(([, count, ...deps]) => progress >= count && deps.every((id) => n.introduced.has(id)))
  }

  recipe(n, teach = true) {
    const pool = this.eligible(n)
    const fresh = pool.find(([id]) => !n.introduced.has(id))
    if (teach && fresh) return fresh[0]
    const known = pool.map(([id]) => id).filter((id) => n.introduced.has(id))
    const simple = known.filter((id) => !complex.has(id))
    const active = n.waiting
    if (
      active.length >= 4 ||
      this.state === 'Spokojnie' ||
      active.some((g) => g.order.lesson || complex.has(g.order.kind)) ||
      n.clean <= 1
    )
      return choose(n, 'recipe', n.spawned, simple) || 'light'
    const varied = known.filter((id) => !active.some((g) => g.order.kind === id))
    return choose(n, 'recipe', n.spawned, varied.length ? varied : known) || 'light'
  }

  foam(n, kind) {
    if (
      !open(n, 'foam') ||
      !n.introduced.has(kind) ||
      this.inRound ||
      this.state === 'Spokojnie' ||
      n.t < this.recoverUntil ||
      this.heat > 0.6 ||
      n.waiting.some((g) => g.order.head)
    )
      return false
    if (this.foams && n.spawned - this.lastFoam < 3) return false
    this.foams++
    this.lastFoam = n.spawned
    return true
  }

  recover(n, seconds, why) {
    this.invitation = null
    this.roundReady = false
    this.series = 0
    this.wave = 0
    this.draining = false
    this.service.record(-1.5)
    slip(this)
    this.recoverUntil = Math.max(this.recoverUntil, n.t + seconds)
    this.settleUntil = n.t + Math.min(seconds, 3.2)
    this.mark(n, 'Spokojnie', why)
  }

  afterSong(n) {
    this.wave = 0
    this.draining = this.draining && n.waiting.length > 0
    this.songAt = n.t
    this.lastSongCount = n.served
    this.invitation = null
    this.roundReady = !!n.cantus.verse?.won && !n.waiting.length
    this.settleUntil = n.t + 3.25
    this.mark(n, 'Oddech', n.cantus.verse?.won ? 'Sala śpiewa' : 'Powrót do stołów')
  }

  // An ignored singer starts the same cooldown as a finished song.
  missedSong(n) {
    this.songAt = n.t
    this.lastSongCount = n.served
    this.invitation = null
    this.settleUntil = n.t + 2
    this.mark(n, 'Oddech', 'Pieśń przepadła')
  }

  delivered(n, g, byHelper, finishedRound, order, perfect, mug) {
    if (!byHelper && order) {
      this.service.delivery(n, order, perfect, mug)
      earn(n, this.service.samples.at(-1).value)
    }
    const neighbour = this.lastGuest && this.lastGuest !== g && table(this.lastGuest) === table(g)
    const close = n.t - this.deliveredAt <= 14
    this.lastGuest = g
    this.deliveredAt = n.t
    if (!byHelper) {
      this.series = n.streak > 0 && n.t - this.lastPass <= (n.impairment === 2 ? 13 : 9) ? this.series + 1 : 1
      this.lastPass = n.t
      n.bestRun = Math.max(n.bestRun, this.series)
    }
    const count = byHelper ? 0 : this.series
    if (finishedRound || count >= 2) {
      for (const other of n.people) {
        if (table(other) === table(g) && other.sleepUntil <= n.t && !other.blocking) other.applaudUntil = n.t + 1.65
      }
      n.effect(finishedRound || count >= 4 ? 'cheer' : 'flourish', finishedRound || count >= 4 ? 0.88 : count)
    }
    if (count >= 2) {
      const points = [75, 150, 300][Math.min(2, count - 2)] * n.toastBonus
      n.score += points
      n.run = { count, points, text: names[Math.min(2, count - 2)], until: n.t + 1.85 }
      if (count >= 4) n.medals.add('Fuks nad fuksy')
    }
    const left = n.waiting.length
    // Let the player finish an intense run. Replacing every ticket the
    // instant it clears can otherwise keep the queue full for hours.
    this.wave++
    // A long run of the same drink can otherwise starve the next recipe
    // of a quiet introduction. Leave space after a short burst in that case.
    const newDrink = this.eligible(n).some(([id]) => !n.introduced.has(id))
    if (
      left &&
      !this.draining &&
      ((newDrink && (this.wave >= 2 || (left >= 3 && this.capacity(n) <= 4) || this.service.form < 0.3)) ||
        this.wave >= 4 + Math.floor(4 * this.tempo(n)) ||
        (this.wave >= 2 && (this.heat > 0.94 || (!n.clean && !occupied(n)) || n.patience < 30)))
    ) {
      this.draining = true
      this.mark(n, 'Oddech', 'Domknij serię')
    }
    if (!left || finishedRound) {
      this.wave = 0
      // A finished table does not reopen a queue that is still draining.
      this.draining = this.draining && left > 0
      // Reserve a beat for a toast, then use the walk back to set up
      // the next trip. Never reopen the queue during a recovery.
      this.settleUntil = Math.max(this.settleUntil, n.t + (finishedRound ? 1.85 : count >= 2 ? 1.6 : 1.3))
      if (!left && Number.isFinite(n.next)) n.next = Math.min(n.next, this.settleUntil)
      this.mark(n, 'Oddech', finishedRound ? 'Cały stół' : count >= 2 ? 'Seria podań' : 'Ostatni bilet')
    }
    this.roundReady = !finishedRound && left <= 1 && ((neighbour && close) || count >= 2 || !left)
    this.finishedRound = finishedRound
    this.checkAt = 0
  }

  pressure(n, queue) {
    let load = 0
    for (const { order } of queue) {
      const age = clamp((n.t - order.at) / order.limit)
      load += 0.14 + 0.24 * age * age + (complex.has(order.kind) ? 0.08 : 0)
    }
    return clamp(
      load +
        0.003 * (100 - n.patience) +
        (n.impairment === 2 ? 0 : 0.04 * n.impairment) +
        0.085 * Math.max(0, 3 - n.clean) +
        Math.min(0.13, (n.shards.length + n.puddles.length) * 0.04) +
        (n.block || n.roamer ? 0.08 : 0) +
        (n.hands.every(Boolean) ? 0.05 : 0),
    )
  }

  canSing(n, queue) {
    return (
      !n.story &&
      (!n.block || n.block.until - n.t < 1.7) &&
      (!n.roamer || n.roamer.roaming.returning) &&
      !sliding(n) &&
      !timing(n) &&
      !occupied(n) &&
      Math.abs(n.p.z) < 6.55 &&
      n.t >= this.recoverUntil &&
      n.t >= n.singingUntil &&
      queue.length <= 1 &&
      queue.every((g) => !g.order.round && g.order.end - n.t > 17)
    )
  }

  music(n, queue) {
    if (n.lastOrders || n.offer?.accepted || n.offer?.first) return false
    if (n.finalePending || n.fiducit) return false
    const safe = this.canSing(n, queue)
    const encore = n.t >= n.encore
    if (this.invitation && (!safe || n.t > this.invitation + 1)) {
      // If the player commits to something else, wait for a new toast.
      this.invitation = null
      this.dismissed = this.deliveredAt
    }
    if (safe && (encore || (this.invitation && n.t >= this.invitation))) {
      this.invitation = null
      if (n.callSong()) {
        n.encore = Infinity
        this.mark(n, 'Cantus', encore ? 'Przy fortepianie' : 'Toast przy stole')
        return true
      }
      // Nobody is free to sing. The invitation lapses until another toast.
      this.dismissed = this.deliveredAt
    }
    if (this.invitation) return true
    const elapsed = n.t - this.deliveredAt
    const sinceSong = n.served - this.lastSongCount
    const earned = this.finishedRound || this.series >= 2 || !queue.length
    if (
      safe &&
      earned &&
      this.dismissed !== this.deliveredAt &&
      open(n, 'song') &&
      sinceSong >= 4 &&
      n.t - this.songAt >= 56 - 13 * n.pace &&
      elapsed >= 0.9 &&
      elapsed < 6 &&
      this.lastGuest &&
      this.lastGuest.sleepUntil <= n.t
    ) {
      // The host can issue only one invitation at a time. A delayed
      // toast must not replace the song call as the page clock starts.
      n.offer = null
      this.invitation = n.t + 1.9
      this.roundReady = false
      n.say(this.lastGuest, this.finishedRound ? 'No, skoro już wszyscy mają…' : 'To co śpiewamy?', 2)
      n.effect('stuk', 0.56, this.lastGuest)
      this.mark(n, 'Oddech', 'Zaproszenie do śpiewu')
      return true
    }
    // A background refrain belongs to a toast, not an unrelated wall clock.
    if (
      n.served >= 2 &&
      !this.draining &&
      elapsed >= 0.7 &&
      elapsed < 1.25 &&
      sinceSong <= 2 &&
      n.t - this.refrainAt > 58 &&
      n.t >= n.singingUntil &&
      n.t - this.songAt > 26 &&
      n.encore === Infinity &&
      n.t >= this.recoverUntil
    ) {
      sing(n, 'refrain', pick(songs).id)
      this.refrainAt = n.t
    }
    return false
  }

  // The wall owns the room's tension during an eks. Service pressure fades meanwhile.
  fade(n) {
    this.ease(n, 0)
  }
  ease(n, energy) {
    const elapsed = clamp(n.t - this.lastCheck, 0, 0.35)
    this.lastCheck = n.t
    this.intensity += (energy - this.intensity) * (1 - Math.exp(-elapsed / (energy > this.intensity ? 0.85 : 2.4)))
  }

  tableCall(n, queue) {
    // At each change of service, a table can call together. The early table
    // uses familiar drinks; an existing rush or an eks already supplies pressure.
    if (n.secondKettle || !n.shift || this.tableShift >= n.shift || !Number.isFinite(n.next) || !n.served) return false
    if (n.elapsed > Math.min(shifts[n.shift].at + 35, duration - 15)) {
      this.tableShift = n.shift
      return false
    }
    if (queue.some((g) => g.order.round) || n.t - this.roundAt < 25) {
      this.tableShift = n.shift
      return false
    }
    if (n.leak || n.story || n.finalePending || n.offer?.first || n.t < this.recoverUntil ||
        n.t < this.settleUntil || queue.length > 2 || n.clean < 2 || n.patience < 35 ||
        queue.some((g) => g.order.end - n.t < 9 || g.order.kind === 'tea')) return false
    const party = n.shift >= 2 && queue.length < 2 && n.clean >= 3 && this.service.form >= 0 ? 3 : 2
    const available = n.people.filter((g) => g.present && !g.order && g.cool < n.t && !g.blocking &&
      !g.roaming && !g.dropped && g.sleepUntil <= n.t && g.buzz < 2 && g !== n.offer?.g)
    const drinks = ['light', 'dark', 'zero'].filter((kind) => n.introduced.has(kind))
    if (!drinks.length || !n.startRound(available, null, party, drinks)) return false
    this.tableShift = n.shift
    this.roundAt = n.t
    this.lastRoundCount = n.served
    this.roundReady = this.draining = false
    this.lastCall = n.t
    this.mark(n, 'Młyn', 'Cały stół zamawia')
    return true
  }

  // Evaluate optional interruptions only when we can afford them. Orders,
  // glass accounting, existing deadlines and player penalties remain real.
  update(n) {
    if (n.t < this.checkAt) return
    this.checkAt = n.t + 0.1
    const queue = n.waiting
    this.service.update(n)
    const tempo = this.tempo(n)
    this.heat = this.pressure(n, queue)
    this.ease(n, excitement(n, queue, this.heat))
    if (n.eks || n.cantus || n.singer || n.toasting || n.t < n.silence) return
    if (n.elapsed >= duration - (n.preset?.id === 'minute' ? 4 : 10)) return
    if (this.tableCall(n, queue)) return
    if (!n.leak && n.elapsed < duration - 55 && this.music(n, queue)) return
    if (n.story || n.t < this.settleUntil) return
    // Keep serving simple tickets through a leak, without stacking an
    // argument or a song on top of the decision to shut the tap.
    const resting = !!n.leak || n.t < this.recoverUntil
    const urgent = queue.some((g) => g.order.end - n.t < 12)
    const group = queue.some((g) => g.order.round)
    // A new recipe owns the counter until the player has actually made it.
    // Once it's in hand we can offer a familiar second drink for this route.
    const lesson = queue.find((g) => g.order.lesson)?.order
    const teaching =
      lesson &&
      (n.served < 4 ||
        this.service.form < 0.2 ||
        lesson.soberOnly ||
        n.t < lesson.at + 2.45 ||
        !n.hands.some((m) => m && !m.water && m.kind === lesson.kind && m.fill >= 0.66))
    const room = !urgent && !lesson && !resting && !timing(n) && !sliding(n)
    if (
      room &&
      !group &&
      (!n.block || n.block.until - n.t < 1.5) &&
      (!n.roamer || n.roamer.roaming.returning) &&
      this.heat < 0.82 &&
      n.t - this.lastCall > 1.3 &&
      !occupied(n) &&
      Math.abs(n.p.z) < 6.35 &&
      n.p.vz > -0.3 &&
      n.t - this.slideAt > 9 - 3.5 * tempo &&
      n.t - this.deliveredAt < 25 &&
      open(n, 'catch') &&
      inviteCatch(n)
    ) {
      this.slideAt = n.t
      this.mark(n, 'Oddech', 'Kufel w drodze do zlewu')
      n.next = Math.max(n.next, n.t + 1.15)
      return
    }
    // Reserve the first metres out of the kitchen for a visible choice of
    // routes. Alternate arguments and walkers instead of stacking them.
    if (
      !urgent &&
      !resting &&
      !timing(n) &&
      !sliding(n) &&
      !n.block &&
      !n.roamer &&
      (!lesson || (!teaching && n.served >= 6)) &&
      this.heat < 0.95 &&
      occupied(n) &&
      queue.length > 0 &&
      n.p.z > 4.65 &&
      n.p.vz < -0.34 &&
      open(n, 'block') &&
      n.served - this.lastBlockCount >= 2 &&
      n.t - this.blockAt > (this.blockAt > this.strollAt ? 31 : 21) - 6 * tempo &&
      n.patience > 32 &&
      n.startBlock()
    ) {
      this.blockAt = n.t
      this.lastBlockCount = n.served
      this.mark(n, 'Młyn', 'Spór w przejściu')
      n.next = Math.max(n.next, n.t + 1.7)
      return
    }
    if (!n.helper.job && !n.helper.split && !n.helper.away && !n.helper.eks && n.t - this.helperAt > 65 && room && !n.block && n.served > 4) {
      if (this.heat > 0.49 && n.clean > 1) {
        this.helperAt = n.t
        n.helper.rushUntil = n.t + 6
        n.helper.words = pick([
          'Dawaj kufel, ja zaniosę!',
          'Masz dwie ręce? Ze mną cztery!',
          'Fuksie, podaj! Nogi mam szybkie!',
        ])
        n.helper.until = n.t + 3.2
      } else if (n.t - this.roundAt < 15 && n.rounds && !queue.length && n.t > 125) {
        this.helperAt = n.t
        n.helper.job = { wall: true, route: 0 }
      }
    }
    if (n.t < n.next || timing(n) || sliding(n)) return
    // Keep these queues moving even after a burst. Two kettles can cover two simultaneous teas.
    const continuous = ['minute', 'rush', 'tea'].includes(n.preset?.id)
    if (continuous && !resting && !urgent && !group && n.clean > 0) {
      if (queue.length < this.capacity(n)) this.callGuest(n, queue, false)
      return
    }
    if (this.draining && queue.length) return
    const cap = this.capacity(n)
    // Five tickets alone can fill the pressure meter. For the last two
    // calls check actual danger and available glassware instead.
    const extra = queue.length >= 4
    const stretch = cap > 4 && n.hands.some(readyDrink) && n.clean > 0
    if (
      queue.length &&
      (resting ||
        urgent ||
        ((group || extra) && !stretch) ||
        (queue.length === 5 && !n.hands.every(readyDrink)) ||
        teaching ||
        queue.length >= cap ||
        (!extra && this.heat >= 0.64 + tempo * 0.34) ||
        (!n.clean && !occupied(n)))
    )
      return
    this.callGuest(n, queue, resting)
  }

  callGuest(n, queue, resting) {
    const available = n.people.filter(
      (g) => g.present && !g.order && g.cool < n.t && !g.blocking && g.sleepUntil <= n.t && !g.dropped && g.id !== n.lastCall,
    )
    if (!available.length) return
    if (
      !resting &&
      this.roundReady &&
      open(n, 'round') &&
      n.t - Math.max(this.deliveredAt, this.songAt) < 12 &&
      n.served - this.lastRoundCount >= 6 &&
      n.t - this.roundAt > 45 - Math.max(0, this.service.form) * 12 &&
      this.service.form >= 0 &&
      n.clean >= 3 &&
      !n.roamer &&
      !n.block &&
      n.patience >= 48 &&
      queue.length <= 1 &&
      !queue.some((g) => g.order.lesson) &&
      n.introduced.has('dark') &&
      n.introduced.has('zero')
    ) {
      this.inRound = true
      // The first tipsy guest gets a quiet ticket and his own words, never a seat in a round.
      const sober = this.hasServedZero ? available : available.filter((a) => a.buzz < 2)
      const started = n.startRound(sober, this.lastGuest)
      this.inRound = false
      if (started) {
        this.lastRoundCount = n.served
        this.roundAt = n.t
        // A strong fuks may take a few individual orders alongside the table.
        if (this.capacity(n) > 4) n.next = n.t + 1.65
        this.roundReady = false
        this.mark(n, 'Młyn', 'Runda po toaście')
        return
      }
    }
    // With no clean glass, leave a short opening to wash. A fresh request
    // can follow while at the sink, even if the player is still out of stock.
    if (!queue.length && !n.clean && n.t - this.deliveredAt < 6.5) return
    // A walker heads home when the first unfamiliar ticket appears. Don't
    // postpone lessons indefinitely just because the return route is busy.
    const calm = !queue.length && !resting && !sliding(n) && (!n.block || n.block.until - n.t < 2.5)
    if (!queue.length && n.block && !calm && !resting && this.eligible(n).some(([id]) => !n.introduced.has(id))) return
    const canTellStory =
      !n.secondKettle && n.preset?.id !== 'minute' && !n.lastOrders && queue.length > 0 &&
      queue.length < 4 &&
      (!occupied(n) || this.capacity(n) <= 4) &&
      !resting &&
      n.t - this.lastStory > 45 &&
      !queue.some((g) => g.order.lesson || complex.has(g.order.kind))
    const guest = (pool) => choose(n, 'caller', n.spawned, pool)
    let g = guest(available)
    // Once the first bubbly guest has taught 0,0%, reserve the scarce
    // quiet openings for combinations the player hasn't tried yet.
    const newDrink = calm && this.eligible(n).some(([id]) => !n.introduced.has(id))
    const inviteTipsy = !resting && (this.hasServedZero ? !newDrink : calm && n.introduced.has('zero'))
    const returning = available.filter((a) => a.buzz > 0 && (a.buzz < 2 || inviteTipsy))
    if (!n.spawned) g = firstCaller(n)
    else if (n.spawned === 1) g = guest(available.filter((a) => a.corporation !== 'welecja' && a.rank === 'barwiarz')) || g
    else if (n.spawned >= 3 && canTellStory && this.lastStory === -Infinity)
      g = available.find((a) => a.rank === 'filister') || g
    else if (!resting && n.served >= this.returnAt && returning.length) {
      g = guest(returning.filter((a) => a.buzz >= 2)) || guest(returning)
      this.returnAt = n.served + 3
    } else if (queue.length === 1 && n.served > 1)
      g = guest(available.filter((a) => table(a) === table(queue[0]) && a.rank !== 'filister')) || g
    // Reserve the first tipsy encounter for a quiet moment. Recovery
    // should leave just an ordinary glass of light beer to deal with.
    if (g.buzz >= 2 && !inviteTipsy) g = available.find((a) => a.buzz < 2) || g
    let kind = resting ? 'light' : this.recipe(n, calm && g.buzz < 2)
    const repeat =
      !resting && !newDrink && !queue.some((a) => a.order.lesson) && g.rank !== 'filister' && wantsRepeat(n, g, queue, kind)
    if (repeat && g.kind !== 'tea') kind = g.kind
    if (n.secondKettle && n.spawned % 2 === 0 && queue.filter(a => a.order.kind === 'tea').length < 2) {
      g = guest(available.filter(a => a.buzz < 2)) || g
      kind = 'tea'
    } else if (!n.teaOrdered && (!n.preset || n.preset.taps.some(tap => tap.id === 'tea')) && !g.buzz && !resting && !n.lastOrders && calm && n.clean >= 2 &&
        n.elapsed >= 70 + n.seed % 90 && n.elapsed < 235 && n.served >= 5 && n.seed % 5 < 3) kind = 'tea'
    const lesson = g.buzz >= 2 ? !this.hasServedZero : !n.introduced.has(kind)
    if (g.buzz >= 2) this.hasServedZero = true
    // A complaint lasts several seconds. Let the player work on an
    // existing order while the filister gets to the point.
    const story = canTellStory && g.rank === 'filister' && !lesson && g.buzz < 2
    const state =
      resting || !n.served ? 'Spokojnie' : queue.length >= 3 ? 'Kulminacja' : queue.length >= 2 ? 'Młyn' : 'Rozkręcamy się'
    this.mark(
      n,
      state,
      lesson
        ? 'Nowość · ' + (g.buzz >= 2 ? '0,0%' : kind)
        : story
          ? 'Wspomnienia filistra'
          : repeat
            ? 'To samo, fuksie!'
            : 'Zamówienie · ' + kind,
    )
    if (story) {
      this.lastStory = n.t
      n.request(g, kind)
    } else {
      n.order(g, kind, repeat)
      if (queue.length >= 4) {
        // Allow for the extra trip at the player's observed speed. These
        // seconds belong only to the new caller, even during a table round.
        const extra = (queue.length === 4 ? 5 : 9) + Math.max(0, Math.round(this.service.tripSeconds) - 10)
        g.order.limit += extra
        g.order.end += extra
        if (queue.length === 5) this.draining = true
      }
      g.order.lesson = (kind !== 'tea' && lesson) || (!!g.order.head && this.foams === 1)
    }
    n.spawned++
    this.roundReady = false
    this.lastCall = n.t
    // Extra invitations come sooner during a strong run. Current promises,
    // movement and the player's timing windows are always left intact.
    const gap = (2.55 + 5.35 * (1 - this.tempo(n)) ** 2 - 0.85 * this.service.form) * (1 - 0.12 * Math.min(n.shift, 2))
    const delay = n.preset?.id === 'rush' ? gap / 2 : this.capacity(n) > 4 && occupied(n) ? gap * 0.55 : gap
    n.next = n.t + (resting ? 7 : Math.max(1.12, delay))
  }
}
