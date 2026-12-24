import { coughLimit, eksLimit } from './eks.mjs'
import { napSeconds, soberSeconds } from './sobriety.mjs'
import { foley, quietFoley } from './foley.mjs'
import { prepareWall, quietWall, wallSound } from './wall-sound.js'
import { crowd, quietRoom } from './applause.js'
import { challenge } from './challenge.js'
import { createGuestbook } from './guestbook.js'
import { createCamera } from './camera.js'
import { postcards, renderEnding } from './postcards.js'
import { mentor } from './olderman.js'
import { rush } from './rush.js'
import { showGuide } from './guidebook.js'
import { rituals, ritualKey } from './rituals.js'
import { consult } from './pagina.mjs'
import { createScene } from './scene.js'
import { Night } from './night.mjs'
import { acrossWall, atCounter, clamp, angle, target } from './map.mjs'
import { screenMotion, smooth } from './motion.mjs'
import { orders, call, faceAt, stationFor } from './orders.js'
import { recipes, slotHint, syrupHint } from './service.mjs'
import { arriving, herald, leadPace, onStage, typedAhead } from './staging.mjs'

const $ = (id) => document.getElementById(id)
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
const canvas = $('world'),
  modal = $('dialog'),
  summons = $('summons'),
  alertScreen = $('alertScreen'),
  ending = $('ending')
const keys = new Set()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let pan, audioContext, hallTone, lastLevel
let room,
  camera,
  night,
  opening,
  eventCard,
  caller,
  hush = 0,
  mode = 'menu',
  best = 0,
  muted = false,
  started = false
let lastFrame = 0,
  dash = false,
  orbit,
  joystick,
  cursor
const touch = () => document.body.classList.contains('touch')
document.body.classList.toggle('touch', matchMedia('(pointer:coarse)').matches)

function overlayChanged() {
  resetInput()
  lastFrame = performance.now()
  mix()
}
const album = postcards(overlayChanged)
const guestbook = createGuestbook({
  onChange: overlayChanged,
  save: (n, entry) => album.guestbook(n, entry),
  view: (card) => album.show('play', card),
  prompt: (n) => n.challenge?.prompt,
})
const gallery = () => album.show(mode)
const paused = () => modal.open || album.open || guestbook.open || challenge.open

function problem(text) {
  $('problem').hidden = false
  $('problem').textContent = text
}
function remember(key, value) {
  try {
    localStorage.setItem('fuks.' + key, value)
  } catch {
    problem('Zapis niedostępny. Możesz grać dalej bez zapisywania wyników.')
  }
}
try {
  best = Number(localStorage.getItem('fuks.knajpa.best')) || 0
  muted = localStorage.getItem('fuks.mute') === 'true'
} catch {
  problem('Nie udało się odczytać rekordu.')
}

let scope
if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && new URLSearchParams(location.search).has('director'))
  import('./scope.js').then((module) => {
    scope = module.createScope()
  })

const sound = {}
const levels = { walc: 0.27, sala: 0.68, nalewanie: 0.9, toast: 0.48, stuk: 0.88, laugh: 0.78, chuckle: 0.8, cheer: 0.9 }
for (const id in levels) {
  const clip = new Audio('./assets/' + id + '.mp3')
  clip.loop = id === 'walc' || id === 'sala'
  clip.preload = 'auto'
  clip.volume = levels[id]
  sound[id] = clip
}
// The knock comes from the caller's side of the room, even while the player faces the tap.
function spatialSound() {
  if (!window.AudioContext || muted) return
  try {
    if (!audioContext) {
      audioContext = new AudioContext()
      hallTone = audioContext.createBiquadFilter()
      hallTone.type = 'lowpass'
      hallTone.frequency.value = 20000
      hallTone.connect(audioContext.destination)
      for (const clip of [sound.sala, sound.walc]) audioContext.createMediaElementSource(clip).connect(hallTone)
      pan = audioContext.createStereoPanner()
      audioContext.createMediaElementSource(sound.stuk).connect(pan).connect(audioContext.destination)
    }
    prepareWall(audioContext)
    audioContext.resume().catch(() => {})
  } catch {
    pan = null
  }
}
// Short two-part wooden taps. Use the same step as the character animation
// instead of a repeating footstep clip that drifts during stops and turns.
function footfall(run, foot) {
  if (!audioContext || audioContext.state !== 'running') return
  const ctx = audioContext,
    now = ctx.currentTime
  for (const [pitch, level, duration] of [
    [foot ? 146 : 132, 0.056, 0.073],
    [foot ? 615 : 564, 0.015, 0.026],
  ]) {
    const tone = ctx.createOscillator(),
      gain = ctx.createGain()
    tone.type = 'triangle'
    tone.frequency.setValueAtTime(pitch, now)
    tone.frequency.exponentialRampToValueAtTime(pitch * 0.55, now + duration)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(level * (0.69 + 0.66 * run), now + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    tone.connect(gain).connect(ctx.destination)
    tone.start(now)
    tone.stop(now + duration)
  }
}
// Short glass notes cue the start of the release window. The rising
// reply lands with the catch when the pass was in the gold centre.
function chime(kind) {
  const ctx = audioContext
  if (ctx?.state !== 'running') return
  const perfect = kind === 'perfect'
  const pitches = perfect ? [1174.66, 1567.98] : [783.99]
  pitches.forEach((hz, i) => {
    const at = ctx.currentTime + (perfect ? 0.18 + i * 0.105 : 0)
    const o = ctx.createOscillator(),
      gain = ctx.createGain()
    o.frequency.value = hz
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.053, at + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22)
    o.connect(gain).connect(ctx.destination)
    o.start(at)
    o.stop(at + 0.23)
  })
}
const chorus = new Audio()
let choirUntil = 0,
  backgroundChoir = false
function playChorus(key, id) {
  backgroundChoir = key === 'refrain'
  chorus.src = './assets/clips/' + id + '.mp3'
  choirUntil = night.t + (key === 'wrongSong' ? 1.04 : 18)
  chorus.play().catch(() => {})
}
function accent(key, level) {
  const ctx = audioContext
  if (ctx?.state !== 'running') return
  const notes = key === 'flourish' ? [523, 659, 784, 1046].slice(0, level) : key === 'gulp' ? [148, 202] : [284]
  notes.forEach((hz, i) => {
    const at = ctx.currentTime + i * 0.065
    const tone = ctx.createOscillator(),
      gain = ctx.createGain()
    tone.type = 'sine'
    tone.frequency.setValueAtTime(hz, at)
    tone.frequency.exponentialRampToValueAtTime(hz * (key === 'gulp' ? 1.86 : key === 'flourish' ? 1 : 0.45), at + 0.095)
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(key === 'gulp' ? 0.19 : 0.06, at + 0.013)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.155)
    tone.connect(gain).connect(ctx.destination)
    tone.start(at)
    tone.stop(at + 0.17)
  })
}
let lastReaction = -Infinity
function fx(key, volume = 1, who) {
  if (muted || paused() || document.hidden) return
  if (key === 'stuk' && night?.eks?.active && who) return
  if (wallSound(audioContext, night?.eks, key, volume, who)) return
  if (key === 'knock' || key === 'roll') {
    key = 'stuk'
    who = null
  }
  if (key === 'choir' || key === 'wrongSong' || key === 'refrain') return playChorus(key, who)
  if (foley(audioContext, key, volume, who, night?.p)) return
  if (['gulp', 'flourish', 'hiccup'].includes(key)) return accent(key, volume)
  if (['gasp', 'almost', 'applause'].includes(key)) return crowd(audioContext, key, volume)
  if (key === 'step') return footfall(volume, who)
  if (key === 'ready' || key === 'perfect') return chime(key)
  const reaction = ['laugh', 'chuckle', 'cheer'].includes(key)
  if (reaction && key !== 'cheer' && night.t - lastReaction < (night.eks?.active ? 0.8 : 2.6)) return
  if (reaction) lastReaction = night.t
  const s = sound[key]
  if (!s) return
  if (key === 'stuk' && pan)
    pan.pan.value =
      who && night?.p
        ? clamp(
            ((who.x - night.p.x) * Math.cos(night.p.orbit) - (who.z - night.p.z) * Math.sin(night.p.orbit)) * 0.34,
            -0.94,
            0.94,
          )
        : 0
  const muffled = who && night && acrossWall(night.p, who)
  s.volume = clamp(levels[key] * volume * (muffled ? 0.54 : 1))
  if (reaction) s.playbackRate = 0.95 + Math.random() * 0.09
  s.currentTime = 0
  s.play().catch(() => {})
}
function mix() {
  if (muted || document.hidden || paused() || camera?.active || mode !== 'play' || eventCard) {
    mentor(null)
    quietRoom()
    quietWall()
    quietFoley()
    rush.reset()
  }
  $('audio').innerHTML = icon(muted ? 'mute' : 'sound')
  $('audio').setAttribute('aria-label', muted ? 'Włącz dźwięk' : 'Wycisz')
  if (muted || document.hidden || paused() || mode !== 'play' || camera?.active) chorus.pause()
  else if (choirUntil > night.t && chorus.paused) chorus.play().catch(() => {})
  for (const s of Object.values(sound)) {
    if (muted || document.hidden || paused()) s.pause()
    else if (started && s.loop && s.paused) s.play().catch(() => {})
  }
}
function ambience() {
  const busy = night?.phase === 'play'
  const out = busy && Math.abs(night.p.z) > 6.85
  const piano = busy && night.encore > night.t && night.encore !== Infinity
  const lost = night?.phase === 'lost'
  // Step changes avoid rebuilding the media resampler on every frame.
  const rowdy = busy ? Math.round((night.ambience * 0.45 + night.director.intensity * 0.55) * 12) / 12 : 0
  const tempo = busy ? (night.multiplier - 1) * 0.02 + rowdy * 0.05 : 0
  const levelOfDrink = busy ? night.impairment : 0
  // The room drops its voice while an eks or a page call is announced.
  const hushed = busy && (opening || eventCard) ? 5 : levelOfDrink
  if (hallTone && lastLevel !== hushed) {
    lastLevel = hushed
    hallTone.frequency.setTargetAtTime(
      [20000, 20000, 20000, 3500, 1000, 900][hushed],
      audioContext.currentTime,
      hushed === 5 ? 0.09 : 0.25,
    )
  }
  const rate = lost ? 0.57 : 1 + tempo + [0, 0.025, 0.055, -0.09, -0.21][levelOfDrink]
  if (sound.walc.playbackRate !== rate) sound.walc.playbackRate = rate
  const singing = busy && night.t < choirUntil
  if (!singing && !chorus.paused) chorus.pause()
  const level = (out ? 0.36 : 1) * (backgroundChoir ? 0.55 : 0.88) * (night?.eks?.active ? 0.35 : 1)
  const music = night?.eks?.active
    ? 0.045
    : singing
      ? 0.015
      : lost
        ? 0.08
        : out
          ? 0.15
          : piano
            ? 0.71
            : levels.walc + (0.5 - rowdy) * 0.1
  const chatter = night?.eks?.active
    ? 0.25 + 0.055 * night.eks.hits
    : lost
      ? 0.09
      : out
        ? 0.28
        : piano
          ? 0.19
          : 0.43 + rowdy * 0.38 + (levelOfDrink === 2 ? 0.07 : 0) + (night?.director.state === 'Młyn' ? 0.06 : 0)
  const quiet = (busy && night.t - night.finishAt < 0.36 ? 0.09 : 1) * (1 - 0.62 * hush)
  if (singing && chorus.volume !== level * quiet) chorus.volume = level * quiet
  if (sound.walc.volume !== music * quiet) sound.walc.volume = music * quiet
  if (sound.sala.volume !== chatter * quiet) sound.sala.volume = chatter * quiet
}
$('audio').onclick = () => {
  started = true
  muted = !muted
  if (!muted && night) spatialSound()
  remember('mute', muted)
  mix()
}
$('screen').hidden = !document.fullscreenEnabled
$('screen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('screen').hidden = true
  }
}

function resetInput() {
  keys.clear()
  dash = false
  action = orbit = joystick = cursor = null
  $('stick').hidden = true
  night?.release()
}
function show(next) {
  mode = document.body.dataset.view = next
  resetInput()
  if (modal.open) modal.close()
  $('home').hidden = mode !== 'menu'
  $('record').hidden = mode !== 'menu' || !best
  $('record').textContent = 'Rekord  ·  ' + best
  $('hud').hidden = mode !== 'play'
  $('pause').hidden = mode !== 'play'
  ending.hidden = mode !== 'lost'
  opening = eventCard = null
  summons.hidden = true
  hush = 0
  lastFrame = performance.now()
  ambience()
  mix()
}
function menu() {
  night = null
  challenge.menu()
  canvas.style.filter = ''
  show('menu')
}
let accumulated = 0
let replyCard
function play(dare) {
  // Menu click handlers can pass a DOM event.
  if (!Number.isInteger(dare?.seed)) dare = undefined
  accumulated = 0
  replyCard = null
  started = true
  spatialSound()
  choirUntil = 0
  night = new Night(fx, dare?.seed)
  challenge.start(night, dare)
  album.start(() => room.snapshot(850))
  lastReaction = -Infinity
  show('play')
  hud()
}
function aimCamera() {
  resetInput()
  if (camera.enter(night)) mix()
}
function pause() {
  if (paused() || camera?.active || (mode === 'play' && night.phase !== 'play')) return
  resetInput()
  showGuide(modal, mode === 'play' ? 'pause' : 'controls', { resume, play, menu, night, album: gallery, touch: touch() })
  mix()
}
function resume() {
  modal.close()
  if (mode === 'play') {
    spatialSound()
  }
  lastFrame = performance.now()
  mix()
}
$('pause').onclick = $('rules').onclick = pause
$('play').onclick = play
$('album').onclick = gallery
$('tips').onclick = () => {
  showGuide(modal, 'tips', { resume, play, night, album: gallery, touch: touch() })
  mix()
}
modal.oncancel = (e) => {
  e.preventDefault()
  resume()
}
function finish() {
  const previous = best
  if (night.score > best) {
    best = night.score
    remember('knajpa.best', best)
  }
  show(night.phase)
  const roll = album.finish(night, previous)
  renderEnding(ending, night, previous, roll, { play, menu, gallery })
}

function hint(aim) {
  const n = night,
    p = n.p,
    full = n.hands.some((m) => m && m.fill >= 0.66)
  const use = touch() ? 'Użyj' : 'E'
  const hold = touch() ? 'Przytrzymaj „Użyj”' : 'Przytrzymaj E'
  if (n.drinking || n.phase !== 'play' || n.pouring >= 0 || n.charge) return ''
  if (n.toasting) return ''
  if (aim?.type === 'toast') return n.recovery ? 'Na zdrowie!' : hold + ' · Toast  +1 kufel'
  if (aim?.type === 'guestbook') return use + ' · Wpisz się do księgi'
  if (aim?.type === 'camera') return use + ' · Weź aparat'
  if (n.recovery) {
    const r = n.recovery
    return (
      (r.wash
        ? 'Mycie'
        : r.type === 'sweep'
          ? r.obj.spill
            ? 'Wycieranie'
            : 'Zamiatanie'
          : r.type === 'sink'
            ? 'Woda'
            : 'Drzemka') +
      '  ·  ' +
      Math.ceil(r.total - (n.t - r.at)) +
      ' s'
    )
  }
  if (n.prep) return n.prep.kind === 'milk' ? 'Wstrząsasz mlekiem…' : 'Otwierasz butelkę…'
  if (aim?.type === 'slot') return slotHint(n, aim.obj, use)
  if (aim?.type === 'sweep') return hold + (aim.obj.spill ? '  ·  Wytrzyj kałużę' : '  ·  Zamieć szkło')
  if (aim?.type === 'book')
    return use + '  ·  ' + (n.cantus.misplaced && !n.cantus.consulted ? 'Poproś filistra' : 'Otwórz śpiewnik')
  if (n.cantus?.answer === null && n.cantus.consulted && Math.abs(p.z) < 6.7)
    return touch() ? 'Dotknij tytułu i podaj numer strony' : 'Numer strony + Enter'
  if (n.empties.some((e) => e.slide)) return 'Łap kufel!'
  if (!aim && !n.freeReturns && !full && n.dirty) return '4/4 · Do zlewu'
  if (aim?.type === 'empty') return use + '  ·  Zbierz kufle'
  if (aim?.type === 'sink')
    return hold + '  ·  ' + (n.dirty ? 'Umyj kufle' : n.hands.some(Boolean) ? 'Opróżnij zbędne kufle' : 'Napij się wody')
  if (aim?.type === 'sofa')
    return !n.drinks
      ? 'Nie chce Ci się spać'
      : n.rested
        ? 'Już się wyspałeś'
        : hold + '  ·  Drzemka ' + napSeconds + ' s  ·  −1 kufel'
  if (aim?.type === 'rapier') return use + '  ·  Rapier'
  if (aim?.type === 'piano') return use + '  ·  Fortepian'
  if (aim?.type === 'loose') return use + '  ·  Podnieś'
  if (aim?.type === 'helper') return use + (n.dirty ? '  ·  Przekaż brudne kufle' : '  ·  Przekaż kufel')
  if (aim?.type === 'tap' && aim.obj.id === 'berry') return syrupHint(n, hold)
  if (!full && !n.clean && !n.hands.some(Boolean)) {
    if (n.slots.some((s) => s.m)) return 'Sprawdź blat przy soku'
    if (n.dirty) return 'Zlew po prawej'
    return n.empties.length
      ? 'Zbierz puste kufle ze stołów'
      : n.shards.length
        ? 'Zamieć szkło · +1 kufel'
        : 'Czekaj na puste kufle'
  }
  if (aim?.type === 'tap') {
    const topUp = n.hands.find((m) => m && m.fill < 0.66 && recipes[m.kind].base === aim.obj.id)
    if (topUp) return hold + '  ·  Uzupełnij ' + recipes[topUp.kind].label.toLowerCase()
    if (
      n.prepared !== aim.obj.id &&
      ['milk', 'zero'].includes(aim.obj.id) &&
      !n.hands.some((m) => m?.kind === aim.obj.id && m.fill < 0.66)
    )
      return use + (aim.obj.id === 'milk' ? '  ·  Wstrząśnij mlekiem' : '  ·  Otwórz butelkę')
    if (n.hands.every((m) => m && m.fill >= 0.66)) return 'Masz już dwa pełne'
    if (!n.clean && full) return 'Wróć na salę'
    if (full && n.served === 0) return 'Wróć do wąsacza przy zielonym stole'
    return hold + '  ·  ' + aim.obj.label
  }
  if (!full && n.dirty && p.z > 7.1) return 'Umyj kufle przy zlewie'
  if (p.z < -6.7 && n.waiting.length) return 'Wróć na salę'
  if (!full && n.waiting.length && (n.intro || p.z > 4)) {
    if (p.z > 6.56) return 'Podejdź do baru'
    if (n.intro && p.z < 0)
      return touch()
        ? 'Ruch po lewej  ·  Kuchnia ↓'
        : Math.abs(p.orbit) < 0.08
          ? 'Trzymaj S  ·  Do kuchni ↓'
          : 'WASD  ·  Idź za strzałkami'
    return touch() ? 'Do kuchni' : 'Shift  ·  Bieg      Spacja  ·  Zryw'
  }
  if (
    aim?.type === 'person' &&
    !n.hands.some(Boolean) &&
    aim.obj.order?.repeat &&
    !aim.obj.order.revealed &&
    !aim.obj.order.level
  )
    return use + ' · Zapytaj, co zamawiał'
  if (aim?.type === 'person' && full && n.served < 2) return hold + '  ·  Puść na zielonym'
  if (n.shards.length && !full && !n.dirty && n.clean < 3) return 'Zamieć szkło · +1 kufel'
  return ''
}
// Keep both desktop controls visible without repeating the full instruction.
let lastHint
function showHint(tip) {
  if (tip === lastHint) return
  lastHint = tip
  const panel = $('hint')
  const key = /^(Przytrzymaj )?E +· +/.exec(tip)
  if (!key) {
    panel.textContent = tip
    return
  }
  const action = document.createElement('kbd')
  action.className = 'actionKey'
  action.setAttribute('aria-label', 'E lub lewy przycisk myszy')
  action.innerHTML = 'E' + icon('leftClick')
  panel.replaceChildren(key[1] || '', action, ' · ' + tip.slice(key[0].length))
}
const time = document.querySelector('time')
let lastRun
function runBanner(n) {
  const panel = $('run')
  const run = n.run
  panel.hidden = !run || run.until <= n.t || !!n.eks || !!n.cantus || n.phase !== 'play'
  if (panel.hidden || run === lastRun) return
  lastRun = run
  panel.firstElementChild.textContent = run.text
  panel.lastElementChild.textContent = run.count + ' z rzędu  ·  +' + run.points
  if (!reduced)
    panel.animate(
      [
        { scale: '.74', opacity: 0.4 },
        { scale: '1.09', offset: 0.32 },
        { scale: '1', opacity: 1 },
      ],
      { duration: 245, easing: 'ease-out' },
    )
}
function textIfChanged(id, str) {
  const el = $(id)
  if (el.textContent !== str) el.textContent = str
}
function hud(aim = night.aim) {
  const n = night
  if (time.textContent !== n.clock) time.textContent = n.clock
  runBanner(n)
  scope?.(n)
  const drinks = $('drinks')
  if (drinks.childElementCount !== n.drinks) {
    drinks.innerHTML = icon('beer').repeat(n.drinks)
    drinks.setAttribute('aria-label', 'Wypite kufle ' + n.drinks + ' z 5')
  }
  if (drinks.dataset.level !== String(n.impairment)) drinks.dataset.level = n.impairment
  if (n.drinks) drinks.style.setProperty('--left', (1 - n.soberTime / soberSeconds).toFixed(2))
  const point = room.aimPoint(aim)
  const marker = $('aim')
  const summoned = !!(opening || eventCard)
  marker.hidden = !point || n.drinking || n.pouring >= 0 || n.phase !== 'play' || !!n.recovery || summoned
  if (!marker.hidden) {
    marker.style.left = point.x + '%'
    marker.style.top = clamp(point.y, 5, 96) + '%'
  }
  const cursorStyle = n.charge
    ? 'grabbing'
    : aim?.type === 'person' || (n.hover && aim?.obj === n.hover)
      ? 'pointer'
      : 'default'
  if (canvas.style.cursor !== cursorStyle) canvas.style.cursor = cursorStyle
  const meter = $('meter'),
    shot = n.shot || n.activePour
  meter.hidden = !shot && n.pouring < 0
  if (!meter.hidden) {
    const pouring = n.pouring >= 0
    const action = pouring ? (n.tapKind === 'berry' ? 'Dolej sok' : 'Nalewaj') : 'Podaj'
    const drink = pouring ? (n.tapKind === 'berry' ? n.mixture : n.tapKind) : n.hands[n.charge.hand].kind
    textIfChanged('doing', action + '  ·  ' + recipes[drink].label)
    const head = shot.foamTarget != null
    $('foamMark').hidden = $('headHint').hidden = !head
    if (head) {
      $('foamMark').style.left = shot.foamTarget * 100 + '%'
      textIfChanged('headHint', '★ ' + shot.foamHint + '  +25')
    }
    $('zone').style.left = (shot.center - shot.width) * 100 + '%'
    $('zone').style.width = 2 * shot.width * 100 + '%'
    $('zone').style.setProperty('--core', (shot.gold / shot.width) * 50 + '%')
    const other = $('otherZone')
    other.hidden = !shot.split
    if (shot.split) {
      other.style.setProperty('--core', (shot.other.gold / shot.other.width) * 50 + '%')
      other.style.left = (shot.other.center - shot.other.width) * 100 + '%'
      other.style.width = 2 * shot.other.width * 100 + '%'
    }
    $('needle').style.left = shot.power * 100 + '%'
    const label =
      shot.error > shot.width
        ? 'Poczekaj, kreska wróci'
        : shot.error >= -shot.width
          ? head && Math.abs(shot.power - shot.foamTarget) <= 0.05
            ? '★ Puść!'
            : 'Puść!'
          : head
            ? 'Puść na zielonym · ★ premia'
            : 'Puść na zielonym'
    const cue = shot.split ? (shot.half ? 'Pół na pół · ' : 'Jasne · ') + label : label
    textIfChanged('prompt', cue)
    // The prompt says green and the best window inside it is ivory, so the first two mugs name it.
    $('centreHint').hidden = n.served > 1
    const ready = String(Math.abs(shot.error) <= shot.width)
    if (meter.dataset.ready !== ready) meter.dataset.ready = ready
  }
  const tip = hint(aim)
  showHint(tip)
  const notice = n.notice
  $('notice').hidden = !notice
  if (notice && $('notice').textContent !== notice.text) {
    $('notice').textContent = notice.text
    $('notice').className = notice.priority > 1 ? 'bad' : ''
  }
  orders(n, room, aim)
  call(n, room, summoned)
  rituals(n, touch(), aim)
  mentor(n, touch(), aim)
}

const choosingVerse = () => night?.cantus?.verse?.active && !night?.eks
const active = () =>
  mode === 'play' &&
  !paused() &&
  !camera?.active &&
  !choosingVerse() &&
  !opening &&
  !eventCard &&
  night.phase === 'play'
// An eks or a page call arrives in two steps. A caption names who called
// while the model's beat plays in slow motion, then the same band opens with
// what to do and waits for the player. Neither covers the room.
const answered = new WeakSet()
const kept = []
// The band takes this long to unfold. A finger already coming down when the
// button slides in under it has not read it, so nothing answers until then.
const unfold = 240
let openedAt = 0
const settled = () => performance.now() - openedAt >= unfold
// The page clock is already running behind its band, so setting off answers it,
// as a movement key does: a press on the room, or this long a push on the stick.
const pageOpen = () => !!eventCard && !night.eks && settled()
const push = 24
function announce() {
  const moment = onStage(night)
  if (!moment || answered.has(moment)) {
    if (opening || eventCard) dismiss()
    return
  }
  if (moment !== opening && moment !== eventCard) caption(moment)
  if (opening && !arriving(night, moment)) summon(moment)
  if (eventCard && !night.eks) showPageTime(eventCard)
}
function caption(moment) {
  const lines = herald(night, moment)
  // The thumb that was steering stays on the glass, so its stick waits under it.
  const thumb = joystick
  resetInput()
  if (thumb) plant(thumb.id, thumb.tx, thumb.ty)
  mentor(null)
  rush.reset()
  opening = moment
  eventCard = null
  kept.length = 0
  caller = lines.caller
  summons.dataset.kind = alertScreen.dataset.kind = lines.kind
  summons.dataset.repeat = alertScreen.dataset.repeat = String(!!moment.repeat)
  summons.querySelector('.face').style.backgroundPosition = faceAt(caller)
  $('eventCaller').textContent = lines.by
  $('eventName').textContent = lines.name
  $('eventSubject').textContent = lines.subject
  $('pageTime').hidden = alertScreen.hidden = true
  summons.hidden = false
}
function summon(moment) {
  const e = moment === night.eks ? moment : null
  opening = null
  eventCard = moment
  if (kept.length) {
    // Typed from memory during the caption: the number answers the call.
    dismiss()
    for (const key of kept.splice(0)) ritualKey(night, key)
    return
  }
  $('pageTime').hidden = !!e
  if (!e) showPageTime(moment)
  const grip = touch() ? 'przycisk' : 'E'
  if (e?.repeat) {
    $('eventHelp').textContent = e.last ? 'Jeszcze jeden eks i po knajpie.' : 'Drugi eks. Tym razem do dna, fuksie.'
  } else if (e) {
    $('eventHelp').textContent =
      'Trzymaj ' +
      grip +
      ', żeby unieść kufel. Puść, żeby go opuścić.\nUtrzymaj kreskę na zielonym.\n' +
      (e.last
        ? 'Piąty kufel kończy knajpę.'
        : `Masz ${eksLimit} s. Jeśli nie zdążysz albo zakrztusisz się ${coughLimit} razy, pijesz drugi raz.`)
  } else {
    $('eventHelp').textContent =
      (moment.misplaced ? 'Śpiewnik ma filister w sali klubowej.' : 'Śpiewnik znajdziesz w sali klubowej.') +
      '\nWróć na salę, podaj stronę i dokończ pieśń.'
  }
  $('acknowledge').firstChild.textContent = e ? (e.repeat ? 'Do dna' : 'Pod ścianę') : 'Ruszam'
  alertScreen.hidden = false
  openedAt = performance.now()
  if (!reduced) {
    // The caption opens upwards into the instructions instead of jumping.
    alertScreen.style.overflow = 'hidden'
    alertScreen.animate(
      [
        { height: 0, opacity: 0 },
        { height: alertScreen.offsetHeight + 'px', opacity: 1 },
      ],
      { duration: unfold, easing: 'ease-out' },
    ).onfinish = () => (alertScreen.style.overflow = '')
  }
  $('acknowledge').focus({ preventScroll: true })
}
function showPageTime(q) {
  const remaining = Math.ceil(q.until - night.t)
  textIfChanged('pageTime', remaining + ' s')
  $('pageTime').classList.toggle('urgent', remaining <= 10)
}
function dismiss() {
  if (!opening && !eventCard) return
  if (eventCard) answered.add(eventCard)
  summons.hidden = true
  opening = eventCard = null
  lastFrame = performance.now()
}
// A second thumb gets no click while the first rests on the stick, so the
// button answers the press itself, from any finger.
$('acknowledge').onpointerdown = (e) => {
  if (e.button === 0 && settled()) dismiss()
}
// That press has answered. Its click would land on whatever the band uncovers.
$('acknowledge').ontouchend = (e) => {
  if (e.cancelable) e.preventDefault()
}
$('acknowledge').onclick = () => {
  if (settled()) dismiss()
}
let action = null
function press(source, point, fixture) {
  if (!active()) return
  if (night.eks?.active) {
    night.gulp()
    return
  }
  if (night.cantus?.open) {
    consult(night)
    return
  }
  if (action !== null || night.toasting || night.pouring >= 0) return
  let chosen
  if (!point && !fixture && (atCounter(night.p) || night.toastTarget)) {
    cursor = night.hover = null
    chosen = target(night, null)
  }
  if (fixture) night.hover = fixture
  if (point || fixture) {
    if (point) night.hover = room.pick(night, point)
    chosen = target(night)
    const counter = chosen?.type === 'slot' && night.slots.includes(night.hover)
    if (night.hover && !counter && chosen?.obj !== night.hover && chosen?.type !== 'person' && chosen?.type !== 'sweep') {
      night.note('Podejdź bliżej.', 0.8)
      return
    }
  }
  if ((chosen || night.aim)?.type === 'guestbook') {
    guestbook.enter(night)
    return
  }
  if ((chosen || night.aim)?.type === 'camera') {
    aimCamera()
    return
  }
  action = source
  night.use(chosen)
  if (!night.charge && !night.recovery && night.pouring < 0) action = null
}
function lift(source, cancel = false) {
  if (action !== source) return
  action = null
  if (!active()) return
  if (cancel) night.release()
  else night.lift()
}
const moveKeys = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || paused() || camera?.active) return
  const k = e.code
  if (opening || eventCard) {
    if (k === 'KeyM') $('audio').click()
    if (k === 'KeyF') $('screen').click()
    e.preventDefault()
    // A key already going down when the call comes must not answer it unread.
    if (e.repeat) return
    if (opening) {
      if (!night.eks && typedAhead(kept, e.key)) kept.push(e.key)
      return
    }
    if (['Enter', 'NumpadEnter', 'KeyE', 'Space', 'Escape'].includes(k)) dismiss()
    else if (!night.eks && /^\d$/.test(e.key)) {
      dismiss()
      ritualKey(night, e.key)
    } else if (!night.eks && moveKeys.includes(k)) {
      // The page clock is already running behind the band. Setting off answers the call.
      dismiss()
      keys.add(k)
    }
    return
  }
  if (mode === 'play' && choosingVerse() && k !== 'Escape') {
    if (!e.repeat) ritualKey(night, e.key)
    if (e.key !== 'Tab' && !['Enter', ' '].includes(e.key)) e.preventDefault()
    return
  }
  if (active() && (moveKeys.includes(k) || k === 'Space' || k === 'KeyE')) e.preventDefault()
  if (e.repeat) return
  if (active() && night.eks?.active && (k === 'Space' || k === 'Enter')) {
    e.preventDefault()
    night.gulp()
    return
  }
  if (active() && ritualKey(night, e.key)) {
    e.preventDefault()
    return
  }
  if (k === 'KeyM') $('audio').click()
  if (k === 'KeyF') $('screen').click()
  if (k === 'Escape' && mode === 'play') {
    e.preventDefault()
    pause()
    return
  }
  if (!active()) return
  keys.add(k)
  if (k === 'Space') dash = true
  if (k === 'KeyE') press('use')
})
document.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (night?.eks?.active && ['KeyE', 'Enter', 'Space'].includes(e.code)) night.gulp(false)
  if (e.code === 'KeyE') lift('use')
})
document.addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType === 'touch') document.body.classList.add('touch')
    else if (e.pointerType === 'mouse') document.body.classList.remove('touch')
  },
  true,
)
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!active()) return
    e.preventDefault()
    night.p.zoom = clamp(night.p.zoom + e.deltaY * 0.0008, 0.78, 1.23)
  },
  { passive: false },
)
$('tags').onpointerdown = (e) => {
  if (!active() || e.button !== 0 || !e.target.dataset.recipe) return
  e.preventDefault()
  // Keep capture on the canvas. A tap label disappears during the pour.
  canvas.setPointerCapture(e.pointerId)
  cursor = null
  press(e.pointerId, null, stationFor(e.target))
}
// Start a stick under a thumb. It rests there until the thumb pushes.
function plant(id, x, y) {
  joystick = { id, x, y, tx: x, ty: y, dx: 0, dy: 0 }
  const stick = $('stick')
  stick.hidden = false
  stick.style.left = x + 'px'
  stick.style.top = y + 'px'
  stick.firstElementChild.style.transform = ''
}
// While a call is on screen the room takes two things from a finger. A thumb
// on the steering side gets a stick that waits under it. And a press sets off
// on a page call that has opened, which answers it.
function pressDuringCall(e) {
  if (e.button !== 0) return
  const setOff = pageOpen()
  const thumb = e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && !joystick
  if (!setOff && !thumb) return
  e.preventDefault()
  canvas.setPointerCapture(e.pointerId)
  if (thumb) plant(e.pointerId, e.clientX, e.clientY)
  if (setOff) dismiss()
}
canvas.onpointerdown = (e) => {
  if (opening || eventCard) return pressDuringCall(e)
  if (!active()) return
  e.preventDefault()
  const point = { id: e.pointerId, x: e.clientX, y: e.clientY }
  if (e.button === 1) {
    Object.assign(night.p, { orbit: 0, elevation: 0, zoom: 1 })
    cursor = null
    return
  }
  if (e.button === 2) {
    canvas.setPointerCapture(point.id)
    orbit = { ...point, moved: false }
    cursor = null
    return
  }
  if (e.button !== 0) return
  canvas.setPointerCapture(point.id)
  if (night.eks?.active) {
    night.gulp()
    return
  }
  if (e.pointerType === 'touch' && point.x < innerWidth * 0.45 && !joystick) {
    if (night.p.z > 7.3 && night.slots.includes(room.pick(night, point))) {
      press(point.id, point)
      return
    }
    plant(point.id, point.x, point.y)
  } else {
    if (e.pointerType === 'mouse') cursor = point
    press(point.id, point)
  }
}
canvas.onpointermove = (e) => {
  const steering = e.pointerId === joystick?.id
  if (steering) {
    joystick.tx = e.clientX
    joystick.ty = e.clientY
  }
  if (steering && (opening || eventCard)) {
    // The waiting stick follows the thumb and never moves the fuks. Once a page
    // call has opened it holds its place, and a clear push from there sets off.
    const setOff = pageOpen()
    if (!setOff) plant(e.pointerId, e.clientX, e.clientY)
    if (!setOff || Math.hypot(e.clientX - joystick.x, e.clientY - joystick.y) < push) return
    dismiss()
  }
  if (!active()) return
  if (e.pointerId === orbit?.id) {
    const dx = e.clientX - orbit.x,
      dy = e.clientY - orbit.y
    if (!orbit.moved && Math.abs(dx) + Math.abs(dy) < 5) return
    orbit.moved = true
    night.p.orbit = angle(night.p.orbit - 0.006 * dx)
    night.p.elevation = clamp(night.p.elevation + dy * 0.004, -0.21, 0.32)
    orbit.x = e.clientX
    orbit.y = e.clientY
    return
  }
  if (e.pointerType === 'mouse') cursor = { x: e.clientX, y: e.clientY }
  if (!steering) return
  const dx = e.clientX - joystick.x,
    dy = e.clientY - joystick.y
  const radius = Math.max(54, Math.hypot(dx, dy))
  joystick.dx = dx / radius
  joystick.dy = dy / radius
  $('stick').firstElementChild.style.transform = 'translate(' + joystick.dx * 46 + 'px,' + joystick.dy * 46 + 'px)'
}
canvas.onpointerleave = () => (cursor = null)
$('use').onpointerdown = (e) => {
  if (!active()) return
  e.preventDefault()
  $('use').setPointerCapture(e.pointerId)
  press(e.pointerId)
}
$('use').oncontextmenu = (e) => e.preventDefault()
function endPointer(e) {
  if (night?.eks?.active && (e.target === canvas || e.target === $('use'))) night.gulp(false)
  if (e.pointerId === orbit?.id) {
    if (active() && !orbit.moved && e.type === 'pointerup') {
      if (night.charge) lift(action, true)
      else if (night.pouring < 0) night.discard('set')
    }
    orbit = null
  }
  if (e.pointerId === joystick?.id) {
    joystick = null
    $('stick').hidden = true
  }
  lift(e.pointerId, e.type !== 'pointerup')
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(type, endPointer)
function blurGame() {
  if ((active() || choosingVerse()) && !paused()) pause()
  mix()
}
window.addEventListener('blur', blurGame)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) blurGame()
  else mix()
})
// The continuous clock and every challenge use 90 simulation ticks per
// second. A slower display can batch ticks without redrawing an event.
function simulate(dt, input) {
  const step = 1 / 90
  accumulated += dt
  const staged = onStage(night),
    lead = arriving(night, staged)
  while (accumulated + 1e-10 >= step) {
    night.tick(step, input)
    accumulated -= step
    if (input) dash = input.dash = false
    const reply = challenge.tick(night)
    if (reply) replyCard = reply
    // A call that begins or finishes its beat gets the next frame to itself,
    // however many ticks a slow display had saved up.
    const moment = onStage(night)
    if (moment !== staged || arriving(night, moment) !== lead) {
      accumulated = 0
      break
    }
  }
}

function advance(dt) {
  const held = (a, b) => keys.has(a) || keys.has(b)
  const input = {
    ...screenMotion(
      night.p,
      held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + (joystick?.dx || 0),
      held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') - (joystick?.dy || 0),
    ),
    run: held('ShiftLeft', 'ShiftRight') || (!!joystick && Math.hypot(joystick.dx, joystick.dy) > 0.98),
    dash,
  }
  simulate(dt, input)
}
function frame(now) {
  requestAnimationFrame(frame)
  if (document.hidden || paused()) return
  const dt = clamp((now - lastFrame) / 1000, 0, 0.32)
  if (mode === 'play') {
    if (camera.active) {
      camera.frame(dt)
      lastFrame = now
      return
    }
    // How fast the room moves on screen. The beat that opens an eks or a page
    // call plays in slow motion. An eks then holds still until it is answered.
    // Pagina keeps its clock, behind the summons and behind the open book alike.
    let pace = 1
    if (opening) {
      if (!reduced) pace = leadPace(night, opening)
      simulate(dt * pace)
    } else if (eventCard && eventCard === night.eks) pace = 0
    else if (eventCard || (night.cantus?.open && !night.eks) || choosingVerse()) simulate(dt)
    else {
      if (action !== null && !night.charge && !night.recovery && night.pouring < 0) action = null
      advance((!reduced || night.challenge) && night.t < night.slowUntil && !night.cantus ? dt * 0.52 : dt)
    }
    // Real time, not game time: the camera and the room's voice follow the
    // summons in and out even while the beat slows or stops the clock.
    const summoned = !!(opening || eventCard)
    hush += (Number(summoned) - hush) * (1 - Math.exp(-dt * (summoned ? 4.5 : 7)))
    if (!summoned && hush < 0.003) hush = 0
    room.lookTo(caller, smooth(hush))
    if (cursor && atCounter(night.p) && (joystick || moveKeys.some((k) => keys.has(k)))) cursor = night.hover = null
    const aim = room.frame(dt * pace, night, cursor)
    if (replyCard) {
      album.reply(replyCard)
      replyCard = null
    }
    album.observe(night)
    const blur = reduced ? 0 : [0, 0.15, 0.22, 2.4, 4.2][night.impairment]
    // Step the room back behind a summons, the open songbook and the lyric question.
    const aside = summoned || (night.cantus?.open && !night.eks) || choosingVerse()
    const tone = [blur ? 'blur(' + blur + 'px)' : '', aside ? 'saturate(0.7) brightness(0.84)' : '']
    const filter = night.t > night.lostAt ? 'grayscale(1) contrast(1.25) brightness(.78)' : tone.join(' ').trim()
    if (canvas.style.filter !== filter) canvas.style.filter = filter
    rush.update(night, audioContext, muted, reduced)
    hud(aim)
    announce()
    ambience()
    if (night.phase === 'lost') finish()
  } else if (mode === 'menu') {
    if (dt < 0.032) return
    room?.frame(dt, null)
  }
  lastFrame = now
}
try {
  room = createScene(canvas)
  camera = createCamera(room, canvas, {
    onShot(image, subjects) {
      album.photo(night, image, aimCamera, subjects)
    },
    onExit() {
      resetInput()
      lastFrame = performance.now()
      mix()
    },
  })
  canvas.addEventListener('webglcontextlost', () => {
    if (active()) pause()
    $('play').disabled = true
    problem('Przywracanie obrazu…')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    room.frame(0, night)
    $('play').disabled = false
    $('problem').hidden = true
  })
  room.frame(0, null)
  $('play').disabled = false
} catch (err) {
  console.error(err)
  problem('Gra wymaga przeglądarki z obsługą WebGL 2.')
}
menu()
if (room) challenge.setup(play)
requestAnimationFrame(frame)
