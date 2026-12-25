import { lowerDrink, toastAfterSong } from './sobriety.mjs'
import { forgetStreak } from './service-beats.mjs'
import { shuffle, draw, choose } from './rules.mjs'
import { nextVerse } from './verses.mjs'
import { acrossWall, clamp, distance, passReach } from './map.mjs'
import { leadSeconds } from './staging.mjs'
import { sing } from './fiducit.mjs'
// First printed page of each recorded song, Śpiewnik welecki (Warszawa, 2010).
export const pageSeconds = 30
export const verseSeconds = 7
// A guest who wants to sing waits this long plus the walk across the room.
// The same walk is added to the page clock, so the detour costs no page time.
export const callSeconds = 12
export const callPenalty = 10
const stride = 2.85
const callLines = [
  'Fuksie! Chcę zaśpiewać!',
  'Fuksie, do mnie! Chcę zaśpiewać!',
  'Chcę zaśpiewać! Fuksie, chodź no tu!',
]
export const index = [
  { id: 'causa-bibendi', title: 'Causa bibendi', page: 199 },
  { id: 'filisterskie-gaudeamus', title: 'Filisterskie Gaudeamus', page: 35 },
  { id: 'gdy-czlek-w-polski-taniec-stanie', title: 'Gdy człek w taniec polski stanie', page: 100 },
  { id: 'hejze-bracia', title: 'Hejże bracia', page: 79 },
  { id: 'integer-vitae', title: 'Integer vitae', page: 54 },
  { id: 'kochajmy-sie', title: 'Kochajmy się', page: 261 },
  { id: 'kurdesz', title: 'Kurdesz', page: 93 },
  { id: 'krol-stefan-batory', title: 'Nasz Stefan Batory', page: 102 },
  { id: 'nie-tak-to-illo-tempore-bywalo', title: 'Nie tak to illo tempore bywało', page: 105 },
  { id: 'o-jerum-jerum', title: 'O jerum, jerum', page: 169 },
  { id: 'piesn-filaretow', title: 'Pieśń Filaretów', page: 56 },
  { id: 'piesn-pozegnalna', title: 'Pieśń pożegnalna', page: 51 },
  { id: 'piesn-wiezienna-filaretow', title: 'Pieśń więzienna Filaretów', page: 60 },
  { id: 'rozmowa-pijaka-z-ksiezycem', title: 'Rozmowa pijaka z księżycem', page: 259 },
]
export const tableBook = { x: 1.63, y: 0.67, z: -8.84, reach: 2.05 }
export const borrowedBook = { x: 4.93, y: 1.15, z: -9.66, reach: 2.05 }

// Anyone free to talk can call, but not the guest who has just proposed
// a song and nobody already within earshot: the call has to be worth a walk.
function singers(n) {
  const free = n.people.filter(
    (g) => g.present && !g.order && !g.dropped && !g.blocking && !g.roaming && g.sleepUntil <= n.t && g !== n.story?.g,
  )
  const far = free.filter((g) => g !== n.director.lastGuest && distance(n.p, g) >= 5)
  return far.length ? far : free.filter((g) => distance(n.p, g) > passReach + 0.4)
}
export function callSinger(n) {
  if (n.phase !== 'play' || n.eks || n.pendingEks || n.toasting || n.cantus || n.singer) return false
  const pool = singers(n)
  if (!pool.length) return false
  const g = choose(n, 'singer', n.called, pool)
  const walk = clamp(Math.round(distance(n.p, g) / stride), 1, 5)
  const limit = callSeconds + walk
  n.singer = { g, at: n.t, until: n.t + limit, limit, walk, nudged: false }
  n.say(g, choose(n, 'singer line', n.called, callLines), 3.4)
  n.called++
  n.effect('stuk', 0.7, g)
  return true
}
// Within handing distance he names the song. A pour, pass or sweep in
// progress finishes first, so the page call never cancels a held action.
export function singerReady(n) {
  const s = n.singer
  return (
    !!s &&
    distance(n.p, s.g) <= passReach &&
    !acrossWall(n.p, s.g) &&
    !(n.charge || n.recovery || n.prep || n.pouring >= 0 || n.toasting)
  )
}
export function hearSinger(n) {
  const s = n.singer
  if (!s || n.eks || n.phase !== 'play') return
  n.singer = null
  requestPage(n, s.g, s.walk)
}
function tickSinger(n) {
  const s = n.singer
  if (!s) return
  const g = s.g
  if (!g.present || g.sleepUntil > n.t || g.dropped) {
    n.singer = null
    return
  }
  if (singerReady(n)) {
    hearSinger(n)
    return
  }
  if (n.t >= s.until) {
    n.singer = null
    n.say(g, 'Ech, to innym razem.', 2.4)
    n.effect('expired', 0.55, g)
    n.patienceChange(-callPenalty)
    n.note('Pieśń przepadła  ·  −' + callPenalty + ' cierpliwości', 1.8, 2)
    n.director.missedSong(n)
  } else if (!s.nudged && n.t >= s.at + s.limit * 0.55) {
    s.nudged = true
    n.say(g, 'Fuksie, no chodźże! Pieśń czeka!', 2.8)
    n.effect('stuk', 0.6, g)
  }
}

export function requestPage(n, caller = n.people[0], walk = 0) {
  if (n.eks || n.toasting || n.cantus) return
  n.singer = null
  if (!n.deck.length) {
    const first = [54, 93, 35, 79, 56, 51]
    const deck = Math.floor(n.asked / index.length)
    n.deck = [
      ...shuffle(
        index.filter((s) => !first.includes(s.page)),
        n,
        'songs',
        deck,
      ),
      ...shuffle(
        index.filter((s) => first.includes(s.page)),
        n,
        'refrains',
        deck,
      ),
    ]
  }
  const song = n.deck.pop()
  const misplaced = n.asked > 0 && draw(n, 'misplaced', n.asked) < 0.2
  const limit = pageSeconds + walk
  n.cantus = {
    ...song,
    caller,
    answer: null,
    typed: '',
    limit,
    // The page clock starts once the room has heard the call.
    lead: n.t + leadSeconds,
    until: n.t + leadSeconds + limit,
    misplaced,
    consulted: false,
    open: false,
    spread: 0,
  }
  n.asked++
  n.say(caller, 'Śpiewamy „' + song.title + '”! Fuks, pagina!', 3.15)
  n.effect('toast', 0.65)
}
export function consult(n) {
  const q = n.cantus
  if (!q || q.answer !== null || n.eks) return
  if (q.open) {
    q.open = false
    n.effect('page')
    return
  }
  if (n.p.z >= -6.75 || distance(n.p, n.book) > n.book.reach) return
  if (q.misplaced && !q.consulted) {
    if (q.grumbleUntil === undefined) {
      q.grumbleUntil = n.t + 2.35
      n.note('„Za moich czasów fuks znał cały śpiewnik na pamięć!”', 2.35, 2)
      n.effect('laugh', 0.5)
    }
    if (n.t < q.grumbleUntil) return
  }
  n.release()
  q.consulted = q.open = true
  q.typed = ''
  n.effect('page')
}
export function answerPage(n, page) {
  const q = n.cantus
  if (!q || q.answer !== null || n.phase !== 'play' || n.eks) return
  if (page !== -1 && (q.open || Math.abs(n.p.z) > 6.7)) {
    n.note('Podaj numer w sali komerszowej.', 1.2)
    return
  }
  q.open = false
  q.answer = page
  if (page === q.page) {
    // The page and the verse have separate clocks. A last-second page still
    // earns the full singing window. Score each action exactly once.
    n.release()
    q.verse = nextVerse(q.id, n)
    q.until = n.t + verseSeconds
    q.points = (q.consulted ? 150 : 300) * n.toastBonus
    n.score += q.points
    n.patienceChange(q.consulted ? 8 : 14)
    n.effect('page')
    return
  }
  q.until = n.t + 3.2
  n.director.afterSong(n)
  n.songStreak = 0
  n.combo = n.streak = 0
  forgetStreak(n)
  n.patienceChange(page < 0 ? -14 : -15)
  if (page >= 0) {
    const wrong = index.find((song) => song.page === page) || index.find((song) => song.page !== q.page)
    n.effect('wrongSong', 0.6, wrong.id)
    n.laughAt = n.t + 1.33
  }
}

export function answerVerse(n, choice) {
  const q = n.cantus,
    verse = q?.verse
  if (!verse?.active || n.phase !== 'play' || n.eks) return
  const timedOut = n.t >= q.until
  if (!timedOut && (!Number.isInteger(choice) || choice < 0 || choice >= verse.choices.length)) return
  verse.active = false
  verse.answer = timedOut ? -1 : choice
  verse.won = verse.answer === verse.correct
  q.until = n.t + 3.2
  n.director.afterSong(n)
  if (!verse.won) {
    n.songStreak = n.combo = n.streak = 0
    forgetStreak(n)
    n.patienceChange(-15)
    n.effect('chuckle', 0.62)
    return
  }
  const bonus = (q.consulted ? 100 : 200) * n.toastBonus
  q.points += bonus
  n.score += bonus
  n.patienceChange(q.consulted ? 6 : 10)
  n.sung++
  toastAfterSong(n)
  n.songStreak++
  sing(n, 'choir', q.id)
  n.cheerUntil = n.t + 1.6
  if (n.songStreak === 3) {
    n.songStreak = 0
    if (n.drinks > 0) {
      lowerDrink(n)
      n.note('Czysty tercet!  −1 kufel', 2.3, 2)
    }
    n.medals.add('Cantus')
  }
}

export function tickPage(n) {
  tickSinger(n)
  const q = n.cantus
  if (n.laughAt && n.t >= n.laughAt) {
    n.effect('laugh')
    n.laughAt = 0
  }
  if (q?.grumbleUntil && !q.consulted && n.t >= q.grumbleUntil && distance(n.p, n.book) <= n.book.reach) consult(n)
  // Only walking back with a live question commits the fuks to an answer.
  // A memory answer before the trip stays optional.
  if (q?.consulted && !q.open && q.answer === null && !q.required && Math.abs(n.p.z) <= 6.7) {
    q.required = true
    q.typed = ''
    n.p.dashUntil = n.p.vx = n.p.vz = n.p.speed = 0
  }
  if (q && n.t >= q.until) {
    if (q.answer === null) answerPage(n, -1)
    else if (q.verse?.active) answerVerse(n)
    else n.cantus = null
  }
}
export const answeringPage = (n) => !!n?.cantus?.required && n.cantus.answer === null && !n.eks
