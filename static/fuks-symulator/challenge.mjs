import { draw } from './rules.mjs'

// A postcard is a friendly claim. Only a fixed set of small numbers travels.
// Refresh these versions when the envelope, scoring rules or song deck change.
const version = '2.0.0'
const goals = [
  'served',
  'score',
  'bestPerfect',
  'saves',
  'tidy',
  'bestRun',
  'catches',
  'sung',
  'bestChain',
  'drawing',
  'photo',
  'free',
]
const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const rate = 90,
  hour = 60 * rate
export const midnight = 5 * hour
const maxTicks = 86400 * rate
const numeric = (goal) => goals.indexOf(goal) >= 0 && goals.indexOf(goal) < goals.indexOf('drawing')
const bounded = (n, limit) => Number.isInteger(n) && n >= 0 && n <= limit

export function seedCode(seed) {
  let s = ''
  for (let i = 0; i < 7; i++) s = alphabet[(seed >>> (5 * i)) & 31] + s
  return s.slice(0, 4) + '-' + s.slice(4) + alphabet[seed % 31]
}
export function readSeed(text) {
  const s = text.toUpperCase().replace(/[-\s]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')
  if (s.length !== 8 || [...s].some((c) => !alphabet.includes(c))) return null
  let seed = 0
  for (const c of s.slice(0, 7)) seed = seed * 32 + alphabet.indexOf(c)
  return bounded(seed, 0xffffffff) && s[7] === alphabet[seed % 31] ? seed : null
}
export function dayInWarsaw(date = new Date()) {
  const format = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return Number(format.format(date).replaceAll('-', ''))
}
const dailySeed = (day) => Math.floor(draw({ seed: day }, 'Warsaw', 1) * 4294967296)
function validDay(day) {
  if (!bounded(day, 99991231) || day < 20260101) return false
  const d = String(day)
  const date = new Date(d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6) + 'T12:00Z')
  return Number.isFinite(date.valueOf()) && dayInWarsaw(date) === day
}
function dare(seed, goal, ticks = 0, best = 0) {
  return { seed, goal, ticks, best, latest: best, wins: 0, day: 0, required: 0, delivered: 0, splits: [] }
}
export const dailyDare = (day = dayInWarsaw()) => ({ ...dare(dailySeed(day), 'served', midnight), day })
export const freeDare = (seed) => dare(seed, 'free')

// Four pace markers at deterministic intervals, up to one per game hour.
const stride = (ticks) => Math.max(1, Math.floor(ticks / (5 * hour))) * hour
export function encodeDare(d) {
  const values = [
    d.seed,
    goals.indexOf(d.goal),
    d.ticks,
    d.best,
    d.latest,
    d.wins,
    d.day,
    d.required,
    d.delivered,
    (d.prompt ?? -1) + 1,
    ...d.splits,
  ]
  return version + '.' + values.map((v) => v.toString(36)).join('.')
}
export function decodeDare(text) {
  if (typeof text !== 'string' || text.length > 135) return null
  const raw = text.replace(/^#w=/, '')
  const previous = raw.startsWith('1.8.0.') || raw.startsWith('1.9.0.')
  if (!previous && !raw.startsWith(version + '.')) return null
  const fields = raw.slice(version.length + 1).split('.')
  if (fields.length < 10 || fields.length > 14 || fields.some((x) => !/^(0|[1-9a-z][0-9a-z]{0,6})$/.test(x))) return null
  const [seed, id, ticks, best, latest, wins, day, required, delivered, prompt, ...splits] = fields.map((x) =>
    parseInt(x, 36),
  )
  const goal = goals[id]
  if (!goal || !bounded(seed, 0xffffffff) || !bounded(wins, 999) || !bounded(ticks, maxTicks)) return null
  if (day && (!validDay(day) || seed !== dailySeed(day) || goal !== 'served' || ticks !== midnight)) return null
  if (goal === 'drawing' ? !prompt || prompt > 5 : prompt !== 0) return null
  const max = goal === 'score' ? 1000000000 : 100000
  if ([best, latest, ...splits].some((x) => !bounded(x, max))) return null
  if (numeric(goal)) {
    if (!ticks || splits.length * stride(ticks) >= ticks) return null
    if (goal === 'tidy') {
      if (!required || !best || !bounded(required, 100000) || !bounded(delivered, 100000) || splits.length) return null
      if (delivered >= required && latest < best) return null
    } else if (required || delivered || latest > best) return null
    if (goal !== 'score' && splits.some((x, i) => x > best || (i > 0 && x < splits[i - 1]))) return null
  } else if (ticks || best || latest || required || delivered || wins || splits.length) return null
  const result = { seed, goal, ticks, best, latest, wins, day, required, delivered, splits }
  if (prompt) result.prompt = prompt - 1
  // The faster walk and automatic pours make the old target incomparable.
  return previous && numeric(goal) ? freeDare(seed) : result
}

const elapsed = (n) => Math.round(Math.min((n.lostAt ?? Infinity) + (n.unscaled || 0), n.elapsed ?? n.t) * rate)
const history = new WeakMap()
function state(n) {
  let s = history.get(n)
  if (!s) {
    s = { hours: [], awards: new Map(), medals: 0, speed: 1, combo: 1, split: 0, lead: 0 }
    history.set(n, s)
  }
  return s
}
function sample(n, ticks) {
  return {
    ticks,
    clock: n.clock,
    score: n.score,
    served: n.served,
    bestPerfect: n.bestPerfect || 0,
    saves: n.saves,
    broken: n.broken,
    bestRun: n.bestRun,
    catches: n.catches,
    sung: n.sung,
    bestChain: n.bestChain,
  }
}
function record(n, s, ticks) {
  if (ticks > 0 && ticks % hour === 0 && ticks <= maxTicks) s.hours[ticks / hour] = sample(n, ticks)
  if (s.total === n.served + n.catches + n.sung + n.bestChain + n.medals.size && (!n.eks?.perfect || s.awards.has('eks')))
    return
  s.total = n.served + n.catches + n.sung + n.bestChain + n.medals.size
  // Several awards can land on the same tick, before the next render.
  const snapshot = sample(n, ticks)
  const add = (key) => {
    if (!s.awards.has(key)) s.awards.set(key, snapshot)
  }
  if (n.served) add('first')
  if (n.saves) add('save')
  if (n.finishMargin != null) add('finish')
  for (const count of [2, 4, 8]) if (n.bestPerfect >= count) add('gold-' + count)
  if (n.longSlide) add('slide')
  if (n.catches) add('catch')
  if (n.eks?.perfect) add('eks')
  if (n.sung) add('song')
  while (s.speed < Math.min(n.bestRun, 3)) add('speed-' + ++s.speed)
  while (s.combo < n.multiplier) add('chain-' + ++s.combo)
  if (n.medals.size !== s.medals) {
    for (const name of n.medals) add('medal-' + name)
    s.medals = n.medals.size
  }
}

function goalFor(card, stats) {
  if (card.category === 'Księga gości') return 'drawing'
  if (
    card.category === 'Zdjęcie' ||
    ['medal-Lis w kadrze', 'medal-Ostatni do zdjęcia', 'medal-Fotoreporter'].includes(card.key)
  )
    return 'photo'
  if (card.key === 'record') return 'score'
  if (card.key === 'medal-Do rana') return 'served'
  if (card.key === 'save' || card.key === 'finish') return 'saves'
  if (card.key.startsWith('gold-')) return 'bestPerfect'
  // One song has usually just unlocked a long cooldown. A score dare is
  // achievable here. The Cantus medal offers a longer singing challenge.
  if (card.key === 'medal-Cantus') return 'sung'
  if (card.key === 'catch') return 'catches'
  if (card.key.startsWith('chain-')) return 'bestChain'
  if (card.key.startsWith('speed-') || card.key === 'medal-Fuks nad fuksy') return 'bestRun'
  if (card.key === 'evening' || card.key === 'end') {
    if (stats.broken >= 2 && stats.served) return 'tidy'
    if (stats.saves >= 2) return 'saves'
    if (stats.bestPerfect >= 2) return 'bestPerfect'
  }
  if (card.key.includes('punkt') && stats.bestPerfect) return 'bestPerfect'
  return stats.score ? 'score' : 'served'
}

function splitsFor(n, goal, ticks) {
  if (goal === 'tidy') return []
  const s = state(n),
    splits = []
  const step = stride(ticks)
  for (let t = step; t < ticks && splits.length < 4; t += step) {
    const value = s.hours[t / hour]?.[goal]
    if (value === undefined) break
    splits.push(value)
  }
  return splits
}

export function stampDare(n, card) {
  // A normal evening link cannot reproduce a preset's starting conditions.
  if (n.preset) return card
  const saved = state(n).awards.get(card.key)
  const stats = saved || sample(n, elapsed(n))
  if (saved) {
    card.score = saved.score
    card.clock = saved.clock
  }
  let goal = goalFor(card, stats)
  if (numeric(goal) && (!stats.ticks || stats.ticks > maxTicks)) goal = 'free'
  let d = dare(n.seed, goal)
  if (numeric(goal)) {
    d = dare(n.seed, goal, stats.ticks, goal === 'tidy' ? stats.broken : stats[goal])
    if (goal === 'tidy') d.required = d.delivered = stats.served
    d.splits = splitsFor(n, goal, d.ticks)
  } else if (goal === 'drawing') d.prompt = card.prompt
  card.code = seedCode(n.seed)
  card.rulesVersion = version
  card.dareData = d
  return card
}

// The first playtest saved easier targets. Friends may still use the
// printed evening code without comparing scores across rulesets.
export function invitationFor(card) {
  const d = card.dareData
  if (!d || card.rulesVersion === version || !numeric(d.goal)) return d
  return freeDare(d.seed)
}
export function startDare(n, d) {
  history.delete(n)
  n.challenge = d?.goal && n.seed === d.seed ? d : null
  n.challengeResult = null
}

const label = {
  served: 'Podane',
  score: 'Punkty',
  bestPerfect: 'W punkt',
  saves: 'Na styk',
  bestRun: 'Szybkie',
  catches: 'Złapane',
  sung: 'Pieśni',
  bestChain: 'Seria',
}
const value = (n, goal) => (goal === 'tidy' ? n.broken : n[goal] || 0)
export function challengeProgress(n) {
  const d = n.challenge
  if (!d) return ''
  if (n.challengeResult) return n.challengeResult.card.title
  if (d.goal === 'drawing') return 'Księga gości'
  if (d.goal === 'photo') return 'Aparat przy fortepianie'
  if (d.goal === 'free') return seedCode(n.seed)
  if (d.goal === 'tidy') return 'Podane ' + n.served + '/' + d.required + ' · ' + (n.broken < d.best ? 'Stłuczone ' + n.broken : 'Limit stłuczeń!')
  const progress = value(n, d.goal)
  const suffix = d.day && !d.best ? '' : ' / ' + (d.best + 1)
  return label[d.goal] + ' ' + progress + suffix
}

const noun = (n, one, few, many) =>
  n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many
export const mugs = (n) => n + ' ' + noun(n, 'kufel', 'kufle', 'kufli')
export function challengeTarget(d) {
  const count = d.best + 1
  switch (d.goal) {
    case 'served':
      if (d.day && !d.best) return 'Ile kufli do północy?'
      return 'Podaj ' + mugs(count)
    case 'score':
      return 'Pobij ' + d.best + ' pkt'
    case 'bestPerfect':
      return 'Traf w punkt ' + count + ' razy z rzędu'
    case 'saves':
      return 'Uratuj ' + mugs(count) + ' w ostatnich 2 sekundach'
    case 'tidy':
      return 'Podaj ' + mugs(d.required) + ' i stłucz mniej niż ' + d.best
    case 'bestRun':
      return 'Podaj ' + mugs(count) + ' raz za razem'
    case 'catches':
      return 'Złap ' + mugs(count)
    case 'sung':
      return 'Zaśpiewaj ' + count + ' ' + noun(count, 'pieśń', 'pieśni', 'pieśni') + ' bez fałszu'
    case 'bestChain':
      return 'Dociągnij serię do ' + count
    case 'drawing':
      return 'Narysuj odpowiedź'
    case 'photo':
      return 'Zrób lepsze zdjęcie'
    case 'free':
      return 'Ten sam wieczór'
  }
}
export function deadline(d) {
  if (!d.ticks || (d.day && !d.best)) return ''
  if (d.ticks === midnight) return 'do północy'
  const seconds = (d.ticks % hour) / rate
  const minutes = Math.floor(d.ticks / hour)
  return (
    'w ' +
    [minutes ? minutes + ' min' : '', seconds ? Number(seconds.toFixed(2)).toLocaleString('pl-PL') + ' s' : '']
      .filter(Boolean)
      .join(' ')
  )
}
function finish(n, d, ticks) {
  const latest = value(n, d.goal)
  const valid = d.goal !== 'tidy' || n.served >= d.required
  const won = valid && (d.goal === 'tidy' ? latest < d.best : latest > d.best)
  const tied = valid && latest === d.best
  let next = { ...d, latest }
  if (d.goal === 'tidy') next.delivered = n.served
  if (won) {
    next.best = latest
    next.wins = Math.min(d.wins + 1, 999)
    // Perfect glass care is unbeatable. The next dare tests throughput.
    if (d.goal === 'tidy' && !latest) {
      next = dare(d.seed, 'served', d.ticks, n.served)
      next.wins = Math.min(d.wins + 1, 999)
    }
    next.splits = ticks < d.ticks ? [] : splitsFor(n, next.goal, d.ticks)
  }
  const title = d.day && !d.best ? 'Wynik dnia' : won ? 'Puchar jest Twój!' : tied ? 'Remis!' : 'Rewanż?'
  const line =
    d.goal === 'tidy'
      ? 'Podano ' + n.served + ' z ' + d.required + ' · Stłuczone ' + latest + ' z ' + d.best
      : d.day && !d.best
        ? 'Do północy podano ' + mugs(latest) + '.'
        : latest +
          ' do ' +
          d.best +
          ' · ' +
          (won
            ? 'Puchar wraca ze mną.'
            : tied
              ? 'Jeszcze jedna kolejka?'
              : ticks < d.ticks
                ? 'Skończyło się na eksie.'
                : 'Tym razem puchar zostaje.')
  const card = {
    key: 'reply',
    category: 'Wyzwanie',
    title,
    line,
    clock: n.clock,
    score: n.score,
    frame: -1,
    code: seedCode(n.seed),
    dare: [challengeTarget(next), deadline(next)].join(' ').trim() + '!',
    rulesVersion: version,
    dareData: next,
  }
  n.challengeResult = { won, tied, card }
  return card
}

// Run after each simulation tick. The score is locked at the deadline, but
// service continues. Remarks can wait for a break in precision play.
export function stepDare(n) {
  const d = n.challenge,
    s = state(n),
    ticks = elapsed(n)
  record(n, s, ticks)
  if (!d || !numeric(d.goal) || n.challengeResult) return null
  if (ticks >= d.ticks || n.phase !== 'play') return finish(n, d, ticks)
  const i = s.split
  if (i < d.splits.length && ticks >= (i + 1) * stride(d.ticks)) {
    s.split++
    const mine = value(n, d.goal),
      theirs = d.splits[i]
    const lead = Math.sign(mine - theirs)
    if (lead && lead !== s.lead) {
      s.lead = lead
      s.remark = { at: ticks, text: (lead > 0 ? 'Prowadzisz! ' : 'Gonisz! ') + mine + ' do ' + theirs + '.' }
    }
  }
  if (
    s.remark &&
    ticks - s.remark.at < rate * 8 &&
    !n.charge &&
    !n.eks &&
    !n.cantus &&
    !n.recovery &&
    !n.prep &&
    n.pouring < 0 &&
    !n.notice
  ) {
    n.note(s.remark.text, 1.9)
    s.remark = null
  }
  return null
}
