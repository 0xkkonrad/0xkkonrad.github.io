import { translate } from './localize.js'
import { index, consult, answerVerse, verseSeconds, answeringPage } from './pagina.mjs'
import { openingLines } from './verses.mjs'
import { breath, noteSeconds } from './fiducit.mjs'
import { wall, coughLimit, eksLimit, lowerMug } from './eks.mjs'
import { clamp, distance, aisleClear } from './map.mjs'

const $ = (id) => document.getElementById(id)
const words = (el, text) => {
  text = translate(text)
  if (el.textContent !== text) el.textContent = text
}
const leaves = document.querySelector('.leaves'),
  tabs = document.querySelector('.pageTabs')
const opening = $('songOpening')
let indexButton
function showIndex() {
  leaves.hidden = false
  opening.hidden = true
}
function readSong(song, row) {
  if (!sim.cantus?.open) return
  indexButton = row
  opening.querySelector('b').textContent = song.page
  opening.querySelector('h3').textContent = song.title
  opening.querySelector('p').textContent = openingLines(song.id).join('\n')
  leaves.hidden = true
  opening.hidden = false
  $('backIndex').focus({ preventScroll: true })
  sim.effect('page')
}
$('backIndex').onclick = () => {
  showIndex()
  indexButton.focus({ preventScroll: true })
  sim.effect('page')
}
const perSpread = 6
const spreads = Math.ceil(index.length / perSpread)
let sim,
  printed,
  previous,
  atWheel = 0
function flip(i) {
  const q = sim?.cantus
  if (!q?.open) return
  const page = clamp(i, 0, spreads - 1)
  if (page === q.spread && opening.hidden) return
  showIndex()
  q.spread = page
  sim.effect('page')
}
// Name each end of a spread by just enough letters to tell it from the next spread.
const prefix = (title, other) => {
  let i = 0
  while (other && i < title.length - 1 && title[i] === other[i]) i++
  return title.slice(0, i + 1)
}
for (let i = 0; i < spreads; i++) {
  const first = index[i * perSpread],
    last = index[Math.min(index.length, (i + 1) * perSpread) - 1]
  const tab = document.createElement('button')
  tab.textContent =
    prefix(first.title, index[i * perSpread - 1]?.title) + ' – ' + prefix(last.title, index[(i + 1) * perSpread]?.title)
  tab.onclick = () => flip(i)
  tabs.append(tab)
}
$('volume').onwheel = (e) => {
  e.preventDefault()
  if (e.timeStamp - atWheel < 150) return
  atWheel = e.timeStamp
  flip(sim.cantus.spread + Math.sign(e.deltaY))
}
$('closeBook').onclick = () => consult(sim)
$('number').onclick = () => {
  if (!answeringPage(sim) && sim.cantus?.answer === null && Math.abs(sim.p.z) <= 6.7) $('digits').hidden = !$('digits').hidden
}
for (const label of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '↵']) {
  const b = document.createElement('button')
  b.textContent = label
  if (label === '⌫') b.setAttribute('aria-label', 'Usuń cyfrę')
  if (label === '↵') b.setAttribute('aria-label', 'Podaj numer strony')
  let pressed
  b.onpointerdown = () => (pressed = sim.cantus)
  b.onpointercancel = () => (pressed = null)
  b.onclick = (event) => {
    // A thumb lifted off the old joystick cannot enter the first digit.
    if (!sim?.cantus || sim.cantus.answer !== null || (event.detail && pressed !== sim.cantus)) return
    pressed = null
    ritualKey(sim, label === '↵' ? 'Enter' : label === '⌫' ? 'Backspace' : label)
  }
  $('digits').append(b)
}
const versePanel = document.createElement('section')
versePanel.id = 'verse'
versePanel.tabIndex = -1
versePanel.hidden = true
versePanel.setAttribute('role', 'dialog')
versePanel.setAttribute('aria-modal', 'true')
versePanel.setAttribute('aria-labelledby', 'verseHeading')
versePanel.setAttribute('aria-describedby', 'verseLine')
versePanel.innerHTML = `
  <div>
    <header>
      <span></span><b id="verseTime"></b>
    </header>
    <div class="verseBar"><i></i></div>
    <h2 id="verseHeading">Jak to dalej było?</h2>
    <p id="verseLine"></p>
    <div id="verseChoices"></div>
  </div>`
$('hud').append(versePanel)
const options = [0, 1, 2].map((i) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.innerHTML = '<kbd>' + (i + 1) + '</kbd><span></span>'
  button.onclick = () => answerVerse(sim, i)
  $('verseChoices').append(button)
  return button
})
const bar = versePanel.querySelector('.verseBar i')
let printedVerse
function verse(q, t) {
  const v = q.verse
  if (v !== printedVerse) {
    printedVerse = v
    words(versePanel.querySelector('header span'), q.title + ' · +' + q.points + ' pkt')
    words($('verseLine'), '„' + v.prompt + (v.prompt.endsWith('?') ? '' : '…') + '”')
    options.forEach((b, i) => words(b.lastElementChild, v.choices[i]))
    versePanel.focus({ preventScroll: true })
  }
  const left = Math.ceil(q.until - t)
  words($('verseTime'), left + ' s')
  versePanel.classList.toggle('urgent', left <= 2)
  bar.style.transform = 'scaleX(' + clamp((q.until - t) / verseSeconds) + ')'
}
const grip = $('gulp')
grip.onpointerdown = (event) => {
  if (!event.isPrimary || event.button !== 0 || !sim?.drinking) return
  event.preventDefault()
  grip.setPointerCapture(event.pointerId)
  sim.gulp()
}
grip.onlostpointercapture =
  grip.onpointercancel =
  grip.onpointerup =
    (event) => {
      if (event.isPrimary) sim?.gulp(false)
    }

const lives = $('eksLives')
lives.innerHTML = '<svg aria-hidden="true"><use href="#lifeIcon" /></svg>'.repeat(coughLimit)
function balance(n, e, touch) {
  const panel = $('rhythm')
  const done = e.hits === 5
  const warning = $('eksWarning')
  const remaining = Number.isFinite(e.deadline) ? Math.max(0, Math.ceil(e.deadline - n.t)) : eksLimit
  warning.hidden = done || e.last || e.repeat
  if (!warning.hidden) {
    const left = Math.max(0, coughLimit - e.misses)
    if (lives.dataset.left !== String(left)) {
      lives.dataset.left = left
      lives.setAttribute('aria-label', 'Pozostałe serca: ' + left + ' z ' + coughLimit)
      Array.from(lives.children).forEach((heart, i) => heart.classList.toggle('lost', i >= left))
    }
    // The timer can force a second mug even with lives left.
    lives.hidden = !!e.extra && left > 0
    $('eksClock').hidden = !!e.extra
    $('eksExtra').hidden = !e.extra
    warning.classList.toggle('urgent', !!e.extra || remaining <= 5)
    words(warning.querySelector('time'), remaining + ' s')
  }
  words(panel.querySelector('h2'), e.repeat ? 'Bis!' : 'Eks!')
  const high = e.tilt > e.target + e.width
  const choking = n.t - e.missAt < 0.52 || e.releaseNeeded
  const good = !choking && !high && e.tilt >= e.target - e.width
  const status = done ? 'done' : choking || high ? 'high' : good ? 'good' : 'low'
  if (panel.dataset.state !== status) panel.dataset.state = status
  panel.classList.toggle('lastDrop', done && e.last)
  const target = $('tiltTarget')
  target.style.left = (e.target - e.width) * 100 + '%'
  target.style.width = 200 * e.width + '%'
  $('tiltNeedle').style.left = e.tilt * 100 + '%'
  const swallows = $('swallows')
  if (swallows.getAttribute('aria-valuenow') !== String(e.hits)) swallows.setAttribute('aria-valuenow', e.hits)
  swallows.style.setProperty('--done', e.progress * 100 + '%')
  grip.classList.toggle('now', good)
  grip.classList.toggle('pressed', e.held)
  const lower = lowerMug(e)
  words(grip, done ? '✓' : (touch ? '' : 'E · ') + (lower ? 'Puść' : 'Trzymaj'))
  let cue = high ? 'Za wysoko!' : 'Za nisko!'
  if (good) cue = e.hits === 4 ? 'Ostatni łyk!' : 'W sam raz!'
  if (choking) cue = 'Złap oddech!'
  if (done) cue = e.extra ? 'Jeszcze jeden!' : 'Do dna!'
  words($('beatCue'), cue)
  const help = $('beatHelp')
  help.hidden = !warning.hidden
  words(help, done ? e.extra || (e.bonus ? '+' + e.bonus + ' cierpliwości' : '') : e.last ? 'Ostatni kufel' : 'Bez limitu czasu')
  $('heckle').hidden = done || !(e.asideUntil > n.t)
  if (!$('heckle').hidden) words($('heckle'), e.aside)
}
export function ritualKey(n, key) {
  const q = n.cantus
  if (n.eks || !q) return false
  if (q.verse?.active) {
    if (/^[123]$/.test(key)) answerVerse(n, Number(key) - 1)
    return true
  }
  if (q.answer !== null) return false
  if (q.open) {
    if (key === 'Escape' && !opening.hidden) $('backIndex').click()
    else if (['Escape', 'e', 'E', 'Enter'].includes(key)) consult(n)
    if (['ArrowLeft', 'ArrowRight'].includes(key)) flip(q.spread + (key === 'ArrowLeft' ? -1 : 1))
    return true
  }
  if (!(/^\d$/.test(key) || key === 'Backspace' || key === 'Enter')) return false
  if (Math.abs(n.p.z) > 6.7) {
    n.note('Wróć do sali komerszowej!', 1.25)
    return true
  }
  if (key === 'Enter') {
    if (q.typed) n.answer(Number(q.typed))
  } else if (key === 'Backspace') q.typed = q.typed.slice(0, -1)
  else if (q.typed.length < 3) q.typed += key
  $('digits').lastElementChild.disabled = !q.typed
  return true
}
const pitch = $('pitch')
let singer = null
function singAt(event) {
  const bounds = pitch.getBoundingClientRect()
  sim.fiducit.pitch = clamp((bounds.bottom - event.clientY) / bounds.height)
}
pitch.onpointerdown = (event) => {
  if (event.button !== 0 || !sim?.fiducit || sim.fiducit.result !== null || singer !== null) return
  event.preventDefault()
  singer = event.pointerId
  pitch.setPointerCapture(singer)
  sim.fiducit.held = true
  singAt(event)
}
pitch.onpointermove = (event) => {
  if (event.pointerId === singer && sim?.fiducit) singAt(event)
}
pitch.oncontextmenu = (event) => event.preventDefault()
pitch.onlostpointercapture = pitch.onpointercancel = pitch.onpointerup = (event) => {
  if (event.pointerId === singer) stopSinging(sim)
}
export function stopSinging(n) {
  if (singer !== null && pitch.hasPointerCapture(singer)) pitch.releasePointerCapture(singer)
  singer = null
  if (n?.fiducit) {
    n.fiducit.held = false
    n.fiducit.key = 0
  }
}
export function pitchKey(n, code, held) {
  const f = n?.fiducit
  if (!f || f.result !== null || singer !== null) return
  if (code === 'Space') f.held = held
  const key = code === 'ArrowUp' ? 1 : code === 'ArrowDown' ? -1 : 0
  if (key && (held || f.key === key)) f.key = held ? key : 0
}
function duet(n, touch) {
  const box = $('fiducit')
  const f = n.fiducit
  if (box.hidden && f) {
    box.hidden = false
    pitch.focus({ preventScroll: true })
  }
  box.hidden = !f
  if (!f) return
  const age = n.t - f.at - breath
  const done = f.result !== null
  const cue = done ? (f.points ? 'W duecie! +' + f.points + ' pkt' : 'Kto tu wpuścił kota?') :
    age < 0 ? 'Wdech…' : !f.held ? 'Dołącz!' : f.together ? 'Razem!' : f.other > f.voice ? '↑ Wyżej' : '↓ Niżej'
  words($('fidStatus'), cue)
  words($('fidKeys'), done ? 'Czysto' : touch ? 'Przytrzymaj ↕' : 'Spacja + ↑ ↓')
  words($('fidTime'), done ? f.result + '%' : Math.ceil(noteSeconds - Math.max(0, age)) + ' s')
  box.classList.toggle('joined', !done && f.together)
  box.classList.toggle('singing', !done && f.held)
  pitch.style.setProperty('--first', (1 - f.other) * 100 + '%')
  pitch.style.setProperty('--second', (1 - (f.together ? f.other : f.voice)) * 100 + '%')
  box.querySelector('.fidTrack i').style.transform = 'scaleX(' + clamp(f.matched / noteSeconds) + ')'
}
function book(q, t) {
  const remaining = Math.ceil(q.until - t)
  words($('query'), q.title + ' · ' + remaining + ' s')
  $('query').classList.toggle('urgent', remaining <= 10)
  if (printed === q && previous === q.spread) return
  const backward = printed === q && previous > q.spread
  printed = q
  previous = q.spread
  showIndex()
  leaves.replaceChildren()
  for (let i = 0; i < 2; i++) {
    const sheet = document.createElement('div')
    const start = q.spread * perSpread + i * 3
    const section = index.slice(start, start + 3)
    if (!section.length) continue
    sheet.innerHTML = '<small>Indeks pieśni</small>'
    for (const song of section) {
      const row = document.createElement('button')
      row.innerHTML = '<span>' + song.title + '</span><b>' + song.page + '</b>'
      row.onclick = () => readSong(song, row)
      sheet.append(row)
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && i === Number(!backward))
      sheet.animate([{ transform: 'rotateY(' + (backward ? 65 : -65) + 'deg)' }, { transform: 'rotateY(0deg)' }], {
        duration: 225,
        easing: 'ease-out',
      })
    leaves.append(sheet)
  }
  for (let i = 0; i < spreads; i++) tabs.children[i].classList.toggle('here', i === q.spread)
}
function lane(n, preferred) {
  if (n.block) return -n.block.x
  return !aisleClear(n, preferred) && aisleClear(n, -preferred) ? -preferred : preferred
}
function route(n) {
  const { p, eks, cantus: q } = n
  if (eks && !eks.active) {
    if (p.z > 6.7) return [{ x: 0, z: 6.16 }, 'Do sali']
    if (p.z < -6.7) return [{ x: 4.25, z: -5.91 }, 'Do sali']
    if (p.z > 3.42) return [{ x: lane(n, -2), z: 3.26 }, 'Pod ścianę']
    if (p.z > -2.37) return [{ x: Math.round((p.x - 2) / 4) * 4 + 2, z: -2.9 }, 'Pod ścianę']
    return [wall, 'Pod ścianę']
  }
  if (!eks && q?.answer === null && !q.open) {
    if (q.consulted) return p.z < -6.7 ? [{ x: 4.25, z: -5.74 }, 'Wróć na salę'] : null
    if (p.z > 6.7) return [{ x: 0, z: 6.2 }, 'Do sali']
    if (p.z > 3.42) return [{ x: lane(n, 2), z: 3.26 }, 'Sala klubowa']
    if (p.z > -2.37) return [{ x: Math.round((p.x - 2) / 4) * 4 + 2, z: -2.9 }, 'Sala klubowa']
    if (p.z > -6.7) return [{ x: 4.25, z: p.x > 3.1 ? -7.32 : -3.05 }, 'Sala klubowa']
    return [n.book, q.misplaced ? 'U filistra' : 'Śpiewnik']
  }
  return null
}
let idle = false
export function rituals(n, touch, aim) {
  sim = n
  // Hide the panels once when a ritual ends, then leave them alone.
  const inactive = !n.eks && !n.cantus && !n.fiducit
  if (inactive && idle) return
  idle = inactive
  duet(n, touch)
  const q = n.eks ? null : n.cantus,
    e = n.eks
  if (!q?.open && !opening.hidden) showIndex()
  $('volume').hidden = !q?.open
  if (q?.open) book(q, n.t)
  versePanel.hidden = !q?.verse?.active
  if (!versePanel.hidden) verse(q, n.t)
  $('pagina').hidden = !q || q.open || !versePanel.hidden
  const required = answeringPage(n)
  if (required) $('digits').hidden = false
  $('answer').classList.toggle('required', required)
  if (!q || q.open || q.answer !== null || Math.abs(n.p.z) > 6.7) $('digits').hidden = true
  $('digits').lastElementChild.disabled = !q?.typed
  if (!$('pagina').hidden) {
    const remaining = Math.ceil(q.until - n.t)
    const active = q.answer === null
    const hall = Math.abs(n.p.z) <= 6.7
    const number = $('number')
    const v = q.verse
    let heading = 'Pagina!'
    if (!active) {
      if ((v?.answer ?? q.answer) < 0) heading = 'Za późno!'
      else if (v) heading = v.won ? 'Wiwat!' : 'Fałsz!'
      else heading = 'Zła strona!'
    }
    const detail = active ? q.title : v ? '„' + v.choices[v.correct] + '”' : 'Strona ' + q.page
    const tail = v ? '+' + q.points + (v.won ? ' pkt' : ' za stronę') : ''
    words(number.querySelector('strong'), heading)
    words(number.querySelector('span'), detail)
    const entry = number.querySelector('b')
    const clock = number.querySelector('time')
    entry.hidden = active ? !hall : !tail
    clock.hidden = !active
    words(entry, active ? (q.typed || (required ? '—' : 'Nr strony')) + (touch || required ? '' : ' ↵') : tail)
    number.disabled = required
    words(clock, remaining + ' s')
    if (active && hall) number.setAttribute('aria-expanded', String(!$('digits').hidden))
    else number.removeAttribute('aria-expanded')
    number.classList.toggle('urgent', active && remaining <= 10)
    $('pagina').querySelector('i').hidden = !active
    $('pagina').querySelector('i').style.transform = 'scaleX(' + clamp((q.until - n.t) / q.limit) + ')'
  }
  $('rhythm').hidden = !e?.active
  if (e?.active) balance(n, e, touch)
  const next = route(n)
  $('way').hidden = !next || aim?.type === 'sweep' || distance(n.p, next[0]) < (next[0].reach || 0.65)
  if (!$('way').hidden) {
    const [dest, title] = next
    const a = Math.atan2(dest.z - n.p.z, dest.x - n.p.x) + n.p.orbit
    $('way').querySelector('span').style.transform = 'rotate(' + a + 'rad)'
    words($('way').querySelector('strong'), title)
  }
}
