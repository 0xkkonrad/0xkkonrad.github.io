import { recipes } from './service.mjs'
// The olderman follows the actual first order. He never pauses the clock,
// changes the director or intercepts movement and service controls.
const css = document.createElement('link')
css.rel = 'stylesheet'
css.href = new URL('./olderman.css', import.meta.url)
document.head.append(css)

// Same green dekiel, six-loop rosette, russet beard and club tie as seat zero.
export const portrait = `<svg class="elder" viewBox="0 0 124 136" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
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
      <path d="m16 24 93-1-5 20-42 5-40-7z" fill="#7dc7f8"/>
      <path d="m16 22 93-1-4 16-43 5-41-6z" fill="#fff"/>
      <path d="M15 16 34 8l26-4 32 5 18 9-4 13-42 6-45-7z" fill="#075439"/>
      <path d="M15 16 34 8l26-4 32 5 18 9-9 5-40 5-36-5z" fill="#0b7650"/>
      <image href="./assets/rozeta.svg" width="56" height="56" x="33" y="12" transform="translate(0 1) scale(1 .37)"/>
      <path d="M26 42q34 4 76 1L92 49Q57 54 36 48z" fill="#131925"/>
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
const key = 'fuks.olderman.v1'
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

// A short aside, then a playable instruction. The mentor leaves during
// every precision interaction so the meter has the player's full attention.
const lessons = {
  welcome: [
    'Pierwsza knajpa, fuksie? Wąsacz przysięga, że dziś tylko jedno jasne.',
    'Przytrzymaj S ↓ · Do kuchni',
    'Lewym kciukiem w dół · Do kuchni',
  ],
  tap: [
    'Mój pierwszy kufel? Sama piana. Pokaż, że masz lepszą rękę.',
    'Jasne · Trzymaj E, puść na zielonym',
    'Jasne · Trzymaj „Użyj”, puść na zielonym',
  ],
  run: [
    'Zanieś jasne wąsaczowi. Zostaw mu choć trochę w kuflu!',
    'Shift na prostej · Zwolnij przed zakrętem',
    'Biegnij prosto · Zwolnij przed zakrętem',
  ],
  pass: [
    'Wąsacz gotów. Jego kamizelka jest z jedwabiu…',
    'Podaj · Trzymaj E, puść na zielonym',
    'Trzymaj „Użyj”, puść na zielonym',
  ],
  served: ['Ani kropli na kamizelce! Dobra, fuksie. Teraz spróbuj z dwoma.', 'W lewej dwa pełne, w prawej cztery puste'],
  storage: ['Brakuje Ci trzeciej ręki? Mnie to od lat.', 'Blat obok soku mieści cztery gotowe napoje'],
  wash: [
    'Ja zawsze czekam, aż uzbiera się kilka. I do zlewu!',
    'Zbierz do czterech · Przy zlewie przytrzymaj E',
    'Zbierz do czterech · Przy zlewie przytrzymaj „Użyj”',
  ],
  catch: ['Łap, fuksie! Ten leci prosto do kuchni!', 'Wbiegnij w błękitne koło'],
  camera: [
    'Fuksie, zrób nam zdjęcie, póki wszyscy jeszcze siedzą prosto!',
    'Weź aparat przy fortepianie · E lub klik',
    'Aparat przy fortepianie · Stuknij „Użyj”',
  ],
  berry: ['Raz przyniosłem sok osobno. Do dziś za mną wołają „Kompot”!', 'Dolej sok do tego samego kufla'],
  chain: ['Połowa stołu już Ci kibicuje, fuksie!', 'Dwa podania w 9 sekund dają premię'],
  sweep: [
    'Motyla noga! Jeszcze ktoś tu zatańczy na szkle.',
    'Przytrzymaj E przy szkle · Odzyskasz kufel',
    'Przytrzymaj „Użyj” przy szkle · Odzyskasz kufel',
  ],
  foam: ['Widzisz gwiazdkę? Traf w nią, a postawię Ci… następny kufel.', 'Piana daje premię · Zielone wystarczy'],
}
function tip(n, aim) {
  if (aim?.type === 'slot') return
  if (n.served === 0) {
    if (n.people[2].order?.kind !== 'light' || n.t > 59 || n.slots.some((s) => s.m)) return
    const ready = n.hands.some((m) => m?.kind === 'light' && m.fill >= 0.66 && m.foam <= 0.19)
    if (ready) return aim?.obj === n.people[2] ? 'pass' : 'run'
    if (aim?.type === 'tap' && aim.obj.id === 'light' && !n.hands.some((m) => m?.foam > 0.19)) return 'tap'
    if (n.intro && n.p.z < 6.7) return 'welcome'
    return
  }
  if (n.served === 1 && n.director.lastGuest === n.people[2] && n.soaked === 0 && n.t - n.director.deliveredAt < 5)
    return 'served'
  if (n.empties.some((e) => e.slide)) return 'catch'
  if (aim?.type === 'sweep') return aim.obj.spill ? null : 'sweep'
  if (n.clean <= 2 && (n.empties.length || n.dirty)) return 'wash'
  if (aim?.type === 'camera') return 'camera'
  if (n.director.heat > 0.65) return
  if (n.p.z > 6.7) {
    if (n.hands.every((m) => m?.fill >= 0.66) && n.slots.some((s) => !s.m)) return 'storage'
    if (aim?.type === 'tap' && aim.obj.id === 'berry' && n.waiting.some((g) => recipes[g.order.kind].base)) return 'berry'
    if (aim?.type === 'tap' && n.people.some((g) => g.order?.head && g.order.kind === aim.obj.id)) return 'foam'
  } else if (aim?.type === 'person' && n.hands.some(Boolean) && n.t - n.director.lastPass < 3) return 'chain'
}

let shift, current, nextTip
export function mentor(n, touch, aim) {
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
    n.notice ||
    n.run?.until > n.t ||
    n.story
  )
    return hide()
  if (n.t < nextTip && (!current || n.t > current.until)) return hide()
  const step = tip(n, aim)
  if (!step || (step !== current?.id && (learned.has(step) || n.t < nextTip))) return hide()
  const [text, keyboard, mobile] = lessons[step]
  if (current?.id !== step) {
    current = { id: step, until: n.t + (n.served === 0 ? 8 : 5) }
    learned.add(step)
    save()
    if (n.served) nextTip = n.t + 15
    card.dataset.step = step
    line.textContent = text
    card.hidden = false
    hud.classList.add('mentoring')
  }
  if (n.t > current.until) return hide()
  hud.classList.toggle('barAdvice', n.p.z > 6.7)
  const control =
    step === 'welcome' && Math.abs(n.p.orbit) > 0.08 ? 'Za strzałkami do kuchni' : touch && mobile ? mobile : keyboard
  if (cue.textContent !== control) cue.textContent = control
  if (card.hidden) {
    card.hidden = false
    hud.classList.add('mentoring')
  }
}
