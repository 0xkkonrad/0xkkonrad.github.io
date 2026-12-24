import { index, consult, answerVerse, verseSeconds } from './pagina.mjs'
import { wall, coughLimit, lowerMug } from './eks.mjs'
import { clamp, distance, aisleClear } from './map.mjs'

const $ = (id) => document.getElementById(id)
const words = (el, text) => {
  if (el.textContent !== text) el.textContent = text
}
const leaves = document.querySelector('.leaves'),
  tabs = document.querySelector('.pageTabs')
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
  if (page === q.spread) return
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
  if (sim.cantus?.answer === null && Math.abs(sim.p.z) <= 6.7) $('digits').hidden = !$('digits').hidden
}
for (const label of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '↵']) {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = () => ritualKey(sim, label === '↵' ? 'Enter' : label === '⌫' ? 'Backspace' : label)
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
    words(versePanel.querySelector('header span'), q.title + ' · str. ' + q.page + '   +' + q.points)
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

function balance(n, e, touch) {
  const panel = $('rhythm')
  const done = e.hits === 5
  const warning = $('eksWarning')
  const remaining = Math.ceil(e.deadline - n.t)
  warning.hidden = done || e.last || e.repeat || !Number.isFinite(remaining)
  if (!warning.hidden) {
    warning.classList.toggle('urgent', !!e.extra || e.misses === coughLimit - 1 || remaining <= 5)
    words(warning, e.extra ? 'Będzie poprawka!' : 'Kaszel ' + e.misses + '/' + coughLimit + '   ·   ' + remaining + ' s')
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
  words(swallows, 'Łyki ' + e.hits + '/5')
  swallows.style.setProperty('--done', e.progress * 100 + '%')
  grip.classList.toggle('now', good)
  grip.classList.toggle('pressed', e.held)
  const lower = lowerMug(e)
  words(grip, done ? '✓' : (touch ? '' : 'E · ') + (lower ? 'Puść' : 'Trzymaj'))
  words(
    $('beatCue'),
    done
      ? e.extra
        ? 'Jeszcze jeden!'
        : 'Do dna!'
      : high && !choking
        ? 'Za wysoko!'
        : good || choking
          ? e.hits === 4 && good
            ? 'Ostatni łyk!'
            : ''
          : 'Za nisko!',
  )
  words(
    $('beatHelp'),
    done
      ? e.extra || (e.bonus ? '+' + e.bonus + ' cierpliwości' : '')
      : e.releaseNeeded
        ? 'Kaszel! Złap oddech'
        : high
          ? 'Zaraz się zakrztusisz'
          : 'Na zielonym piwo płynie',
  )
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
    if (['Escape', 'e', 'E', 'Enter'].includes(key)) consult(n)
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
  return true
}
function book(q, t) {
  const remaining = Math.ceil(q.until - t)
  words($('query'), q.title + ' · ' + remaining + ' s')
  $('query').classList.toggle('urgent', remaining <= 10)
  if (printed === q && previous === q.spread) return
  const backward = printed === q && previous > q.spread
  printed = q
  previous = q.spread
  leaves.replaceChildren()
  for (let i = 0; i < 2; i++) {
    const sheet = document.createElement('div')
    const start = q.spread * perSpread + i * 3
    const section = index.slice(start, start + 3)
    if (!section.length) continue
    sheet.innerHTML =
      '<small>Indeks pieśni</small>' + section.map((s) => '<p><span>' + s.title + '</span><b>' + s.page + '</b></p>').join('')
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
export function rituals(n, touch, aim) {
  sim = n
  const q = n.eks ? null : n.cantus,
    e = n.eks
  $('volume').hidden = !q?.open
  if (q?.open) book(q, n.t)
  versePanel.hidden = !q?.verse?.active
  if (!versePanel.hidden) verse(q, n.t)
  $('pagina').hidden = !q || q.open || !versePanel.hidden
  if (!q || q.open || q.answer !== null || Math.abs(n.p.z) > 6.7) $('digits').hidden = true
  if (!$('pagina').hidden) {
    const remaining = Math.ceil(q.until - n.t)
    const active = q.answer === null
    const hall = Math.abs(n.p.z) <= 6.7
    const number = $('number')
    const v = q.verse
    const heading = !v ? 'Pagina!' : v.won ? 'Wiwat!' : v.answer < 0 ? 'Za późno!' : 'Fałsz!'
    const detail = active ? q.title : v ? '„' + v.choices[v.correct] + '”' : 'Strona ' + q.page
    const tail = v ? '+' + q.points + (v.won ? ' pkt' : ' za stronę') : ''
    words(number.querySelector('strong'), heading)
    words(number.querySelector('span'), detail)
    words(number.querySelector('b'), active ? (hall ? (q.typed || '___') + ' ↵   ' : '') + remaining + ' s' : tail)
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
