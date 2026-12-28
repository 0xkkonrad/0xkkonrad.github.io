import { translate } from './localize.js'
import { recipes } from './service.mjs'
import { edition } from './edition.js'
import { womanGuest } from './societies.js'
// The olderman follows the actual first order. He never pauses the clock,
// changes the director or intercepts movement and service controls.
const css = document.createElement('link')
css.rel = 'stylesheet'
css.href = new URL('./olderman.css', import.meta.url)
document.head.append(css)

// The same head, eyes and mouth animation hooks serve both portraits.
function mentorPortrait([first, second, third]) {
  return `<svg class="elder" viewBox="0 0 124 136" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <circle cx="62" cy="72" r="58" fill="#ffce78"/>
  <path d="M5 136v-18l31-19h52l31 19v18" fill="#202c42"/>
  <path d="M37 99h48l-23 37z" fill="#fff5dc"/>
  <path d="m31 101 12-6 15 41H47l-21-21 12-2-10-4zm62 0-12-6-15 41h11l21-21-12-2 10-4z" fill="#445b72"/>
  <path d="m118 123-19-15-40 28h39z" fill="${third}"/>
  <path d="m112 118-13-10-40 28h27z" fill="${second}"/>
  <path d="m106 113-7-5-40 28h14z" fill="${first}"/>
  <path d="m62 110-12-4 2 12 10-5 10 5 2-12z" fill="#ab393c"/>
  <circle cx="62" cy="112" r="3" fill="#ffc76d"/>
  <g class="elderHead">
    <path d="M18 45Q22 21 55 23q44-4 49 25l5 39-12 15-17-1-12-7H50l-15 8-18-8q-8-17 1-49" fill="#4a211b"/>
    <path d="M29 52Q14 54 20 83l8 9 8-13m59-36 6 36-9 12-6-18" fill="#883d24"/>
    <path d="M51 88h22v14l-11 7-11-7zM29 64q-16-9-9 9l10 9m64-18q17-9 10 9l-10 9" fill="#df8057"/>
    <path d="M28 42h66l2 22-7 21-19 15H55L36 85l-8-23z" fill="#ffc48e"/>
    <path d="M28 49q28 4 46-13l18 13 3 19 3-28-67-7z" fill="#e58d62"/>
    <path d="M21 57q34-4 53-21 14 15 25 16L90 28l-59-5z" fill="#672b1c"/>
    <path d="M23 51q25-2 41-14l-38 2z" fill="#a14a28"/>
    <path d="m34 55 15-7 9 4-9 1-15 6zm36-2 7-4 15 6-1 4-13-6z" fill="#53271f"/>
    <g class="elderEyes">
      <path d="M34 65q11-11 21 0-6 10-21 0m37-1q10-11 20 0-8 10-20 0" fill="#fff9eb"/>
      <path d="M43 61h7v8h-7zm35-1h7v8h-7z" fill="#202232"/>
      <path d="M30 60l6 2q10-9 20 2-9-5-19 2zm40 4q8-11 19-4l6-3-6 7q-8-6-19 0" fill="#462522"/>
    </g>
    <path d="m36 74 13 1-4 5-9-2zm41 0 11-2-1 5-11 2z" fill="#f5896e"/>
    <path d="m63 62 6 14-7 4-6-4z" fill="#e58053"/>
    <path d="m63 62 1 13-7 1z" fill="#ffb57d"/>
    <g class="elderMouth">
      <path d="M50 84q12 4 26-2-4 14-15 12-7-1-11-10" fill="#882d38"/>
      <path d="M53 85q9 3 20-1l-2 4H56" fill="#fff9eb"/>
      <path d="M57 92q6-5 11 0-5 4-11 0" fill="#ed8270"/>
    </g>
    <g fill="#ffdc8c"><circle cx="25" cy="81" r="3"/><circle cx="99" cy="80" r="3"/></g>
    <g transform="rotate(-7 63 29)">
      <path d="M20 30Q62 17 104 30L102 45Q61 34 22 45Z" fill="${third}"/>
      <path d="M20 28Q62 14 104 28L104 37Q64 25 20 37Z" fill="${second}"/>
      <path d="M20 34Q14 14 29 11L52 7L79 8Q110 11 104 34Q63 23 20 34" fill="${first}"/>
      <path d="M22 22Q20 11 49 9L62 8L78 9Q105 12 101 21L72 25L54 24Z" fill="#ffffff1f" stroke="${second}"/>
      <image href="./assets/rozeta.svg" width="48" height="48" x="38" y="12" transform="translate(0 3) scale(1 .37)"/>
      <path d="M23 45Q61 33 101 45L93 50Q64 44 32 50Z" fill="#101520"/>
      <path d="M35 42L42 41L48 48L42 49Z" fill="#464b56"/>
    </g>
  </g>
</svg>`
}

// Keep the original portrait intact for the classic preset.
export const portrait = !edition.classic && womanGuest(edition.pack.society, 0)
  ? mentorPortrait(edition.design.colors)
  : `<svg class="elder" viewBox="0 0 124 136" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <circle cx="62" cy="72" r="58" fill="#ffce78"/>
  <path d="M4 136v-18l32-19h52l32 19v18" fill="#24354c"/>
  <path d="M36 100h52l-26 36z" fill="#fff9eb"/>
  <path d="M57 110h12l-3 9 4 17H54l4-17z" fill="#b13a43"/>
  <path d="m31 101 12-6 15 41H48l-22-21 12-2-10-4zm62 0-12-6-15 41h10l22-21-12-2 10-4z" fill="#445b72"/>
  <path d="M118 123 99 108l-40 28h39z" fill="#79bff4"/>
  <path d="m112 118-13-10-40 28h27z" fill="#fff"/>
  <path d="m106 113-7-5-40 28h14z" fill="#076949"/>
  <g class="elderHead">
    <path d="M19 48 30 25h63l12 23-5 40-38 25-37-24z" fill="#53271f"/>
    <path d="M31 63q-18-13-15 5t15 16m62-21q18-13 15 5T93 84" fill="#d47652"/>
    <path d="M28 37h67l3 32-6 17-28 15-30-13-6-21z" fill="#ffc48e"/>
    <path d="m30 48 7 28 17 10-19 1-7-20z" fill="#d7865e"/>
    <path d="m96 43-6 34-12 9 14-1 6-16z" fill="#ec986c"/>
    <g class="elderEyes">
      <path d="M35 64q7-15 21-4v7q-14 7-21-3m36-2q8-11 20-3v5q-7 9-20 1z" fill="#fff9eb"/>
      <path d="M46 59h7v8h-7zm34-1h7v8h-7z" fill="#202232"/>
    </g>
    <path d="m33 52 21 3 2-4-20-5zm38-2 19-5 3 6-22 4z" fill="#54251d"/>
    <path d="m34 69 14 4 1 4-16-3zm43 4 16-6-1 6-13 4z" fill="#df785a"/>
    <path d="M26 73q12 18 37 8 21 9 36-9l-3 21-13 15-21 7-18-6-16-17z" fill="#7b3923"/>
    <path d="m31 86 13 13 20 9 29-17-10 17-21 7-18-6z" fill="#612c21"/>
    <g class="elderMouth">
      <path d="M49 85q14 6 29-1-2 15-14 15T49 85" fill="#371e21"/>
      <path d="M51 85q12 5 25-1l-1 5q-11 5-23 0" fill="#fff9ec"/>
      <path d="M57 97q7-7 14 0-6 4-14 0" fill="#ef8270"/>
    </g>
    <path d="M64 76c-12-4-20 8-29 3q8 17 29 5 15 9 27-6-6 5-27-2" fill="#4a211b"/>
    <path d="m63 59 9 14-7 6-9-5z" fill="#e07c54"/>
    <path d="m63 59 3 13-9 2z" fill="#ffaf7c"/>
    <g transform="rotate(-7 63 29)">
      <path d="M20 30Q62 17 104 30L102 45Q61 34 22 45Z" fill="#81bdef"/>
      <path d="M20 28Q62 14 104 28L104 37Q64 25 20 37Z" fill="#dce8f1"/>
      <path d="M20 34Q14 14 29 11L52 7L79 8Q110 11 104 34Q63 23 20 34" fill="#075439"/>
      <path d="M22 22Q20 11 49 9L62 8L78 9Q105 12 101 21L72 25L54 24Z" fill="#0b7650" stroke="#dce8f1" stroke-width="1.1"/>
      <image href="./assets/rozeta.svg" width="48" height="48" x="38" y="12" transform="translate(0 3) scale(1 .37)"/>
      <path d="M23 45Q61 33 101 45L93 50Q64 44 32 50Z" fill="#101520"/>
      <path d="M35 42L42 41L48 48L42 49Z" fill="#464b56"/>
    </g>
  </g>
</svg>`

const hud = document.getElementById('hud')
const card = document.createElement('aside')
card.id = 'olderman'
card.hidden = true
card.innerHTML =
  portrait +
  `<div><header>Olderman<button id="skipMentor" aria-label="Pomiń rady oldermana">Pomiń ×</button></header>
  <div role="status"><p></p><strong></strong></div></div>`
hud.append(card)
const line = card.querySelector('p')
const cue = card.querySelector('strong')
const key = 'fuchs.play.olderman.v1'
let learned = new Set()
try {
  learned = new Set(JSON.parse(localStorage.getItem(key) || '[]'))
} catch {
  /* Private browsing can restrict storage. Keep this session playable. */
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify([...learned]))
  } catch {
    /* Keep the same in-memory settings for this tab. */
  }
}
export function replayMentor() {
  learned.clear()
  save()
}
card.querySelector('button').onclick = () => {
  learned.add('skip')
  save()
  hide()
}

function hide() {
  if (card.hidden) return
  card.hidden = true
  hud.classList.remove('mentoring', 'barAdvice')
}

// A short aside, then what is at stake. Buttons and meters show how; the
// mentor says why. He leaves during
// every precision interaction so the meter has the player's full attention.
const lessons = {
  welcome: [
    'Pierwsza knajpa, fuksie? Widzisz tego z wąsem?',
    'Piwo czeka w kuchni ↓',
  ],
  tap: ['Tylko powoli. Piwa też trochę nalej.', 'Im dalej od zielonego, tym dłuższa poprawka'],
  run: ['No, teraz do wąsacza.', 'Wpadniesz na kogoś, rozlejesz piwo'],
  pass: ['Ostrożnie. To jego lepsza kamizelka.', 'Za mocno i piwo ląduje na kamizelce'],
  served: ['Pierwszy za Tobą. Teraz po trzy.', 'W lewej trzy pełne, w prawej cztery puste'],
  wash: ['Nie biegaj z każdym z osobna.', 'Zlew myje cztery kufle naraz'],
  catch: ['Łap, fuksie!', 'Kufel leci w błękitne koło'],
  camera: ['Zrób nam zdjęcie, póki jeszcze wyglądamy.', 'Aparat leży przy fortepianie'],
  berry: ['Podałem sok osobno. Do dziś wołają „Kompot”!', 'Sok do tego samego kufla'],
  dizzy: ['Fuksie, popatrz na mnie. Na tego pośrodku.', 'Kanapa w sali klubowej · Drzemka 10 s'],
  toast: ['Za nas, fuksie!', 'Po toaście podania liczą się podwójnie przez 20 s'],
  chain: ['Dawaj następny, póki klaszczą.', 'Dwa podania w 9 sekund dają premię'],
  sweep: ['Fuksie, miotła!', 'Zamiecione szkło wraca jako kufel'],
  foam: ['Piana na życzenie?', '★ Premia za pianę · 25 lub 50 pkt'],
  song: ['Słyszysz? Będą śpiewać!', 'Gość z nutką zna tytuł'],
}
function tip(n, aim) {
  if (n.impairment === 4 && !n.rested) return 'dizzy'
  if (aim?.type === 'toast') return 'toast'
  if (n.served === 0) {
    if (n.people[2].order?.kind !== 'light' || n.t > 59) return
    const ready = n.hands.some((m) => m?.kind === 'light' && m.fill >= 0.66 && m.foam <= 0.19)
    if (ready) return aim?.obj === n.people[2] ? 'pass' : 'run'
    if (aim?.type === 'tap' && aim.obj.id === 'light' && !n.hands.some((m) => m?.foam > 0.19)) return 'tap'
    if (n.intro && n.p.z < 6.7) return 'welcome'
    return
  }
  if (n.served === 1 && n.director.lastGuest === n.people[2] && n.soaked === 0 && n.t - n.director.deliveredAt < 5)
    return 'served'
  if (n.singer) return 'song'
  if (n.empties.some((e) => e.slide)) return 'catch'
  if (aim?.type === 'sweep') return aim.obj.spill ? null : 'sweep'
  if (n.clean <= 2 && (n.empties.length || n.dirty)) return 'wash'
  if (aim?.type === 'camera') return 'camera'
  if (n.director.heat > 0.65) return
  if (n.p.z > 6.7) {
    if (aim?.type === 'tap' && aim.obj.id === 'berry' && n.waiting.some((g) => recipes[g.order.kind].base)) return 'berry'
    if (aim?.type === 'tap' && n.people.some((g) => g.order?.head && g.order.kind === aim.obj.id)) return 'foam'
  } else if (aim?.type === 'person' && n.hands.some(Boolean) && n.t - n.director.lastPass < 3) return 'chain'
}

let shift, current, nextTip
export function mentor(n, aim) {
  if (!n || learned.has('skip')) return hide()
  if (n !== shift) {
    hide()
    shift = n
    current = null
    nextTip = 0
  }
  if (
    n.phase !== 'play' ||
    n.cantus ||
    n.eks ||
    n.pouring >= 0 ||
    n.charge ||
    n.prep ||
    n.recovery ||
    n.toasting ||
    n.notice ||
    n.run?.until > n.t ||
    n.story
  )
    return hide()
  if (n.t < nextTip && (!current || n.t > current.until)) return hide()
  const step = tip(n, aim)
  // Show the new collision cue once, even to players who learned to sprint.
  const lesson = step === 'run' ? 'zryw' : step
  if (!step || (step !== current?.id && (learned.has(lesson) || n.t < nextTip))) return hide()
  const [text, detail] = lessons[step]
  if (current?.id !== step) {
    current = { id: step, until: n.t + (n.served === 0 ? 8 : 5) }
    learned.add(lesson)
    save()
    if (n.served) nextTip = n.t + 15
    card.dataset.step = step
    line.textContent = text
    card.hidden = false
    hud.classList.add('mentoring')
  }
  if (n.t > current.until) return hide()
  hud.classList.toggle('barAdvice', n.p.z > 6.7)
  const control = step === 'welcome' && Math.abs(n.p.orbit) > 0.08 ? 'Za strzałkami do kuchni' : detail
  const instruction = translate(step === 'chain' && n.impairment === 2 ? 'Dwa podania w 13 sekund dają premię' : control)
  if (cue.textContent !== instruction) cue.textContent = instruction
  if (card.hidden) {
    card.hidden = false
    hud.classList.add('mentoring')
  }
}
