import { edition, link } from './edition.js'
import { takeOver, pass } from './partner.mjs'
import { snapshot, receive } from './replica.mjs'
import { secondView } from './local-view.mjs'
import { local as labels } from './words.js'
import { partnerControls } from './partner-controls.js'
import { extensions } from './app.js'
import { localize, translate } from './localize.js'
import { songURL } from './sound.js'
import { meetFox, chaseFox, visitFox } from './fox.js'
import { napSeconds, soberSeconds } from './sobriety.mjs'
import { foley, quietFoley } from './foley.mjs'
import { prepareWall, quietWall, wallSound } from './wall-sound.js'
import { crowd, quietRoom, tableBeat } from './applause.js'
import { challenge } from './challenge.js'
import { createGuestbook } from './guestbook.js'
import { createCamera } from './camera.js'
import { bench, discover, door, fixtures, gardenRoute, goldenOpener, ground, rest, stepGarden, stroll, tripod, visibleFixture } from './garden.mjs'
import { gardenSound } from './garden-sound.js'
import { canThrow, stepSnow, throwSnow } from './snowball.mjs'
import { postcards, renderEnding } from './postcards.js'
import { points } from './moments.mjs'
import { rankings, version as release } from './ranking.js'
import { mentor } from './olderman.js'
import { rush } from './rush.js'
import { showGuide } from './guidebook.js'
import { rituals, ritualKey, stopSinging, pitchKey } from './rituals.js'
import { consult, answeringPage } from './pagina.mjs'
import { songSeconds } from './fiducit.mjs'
import { prepareVoices, singVoices } from './duet-sound.js'
import { createScene } from './scene.js'
import { dashCooldown, walk } from './physics.mjs'
import { startLesson, lessonCue } from './lesson.mjs'
import { Night } from './night.mjs'
import { roundStarted, resultShown } from './rounds.js'
import { acrossWall, handOffReach, canSign, clamp, angle, distance, firstCaller, foyerRug, stations, target } from './map.mjs'
import { screenMotion, smooth } from './motion.mjs'
import { orders, call, faceAt, stationFor } from './orders.js'
import { fullHandsHint, pourHand, stockHint } from './kitchen.mjs'
import { recipes, syrupHint, unwantedHands } from './service.mjs'
import { veteran } from './curve.mjs'
import { arriving, herald, leadPace, onStage, typedAhead } from './staging.mjs'
import { actionFor, timed } from './action.mjs'
import { createStick, isTap, leftHanded, moveStick, outside, resting, steeringSide, stickRadius } from './stick.mjs'
import { begin, halt, steer, within } from './route.mjs'
import { icon as picture } from './icons.mjs'

import { kettleAction } from './tea.mjs'
import { householdVerb } from './household.mjs'
import { clockLeft, duration } from './evening.mjs'
import { updateRating } from './rating.js'
import { gardenChat, greet, openParty, stepParty } from './afterparty.mjs'
import { closingClock, countIn, knock, lineUp, resetCeremony, strikeSound } from './ceremony.js'
import { winterSeason } from './winter-season.mjs'
localize()
const $ = (id) => document.getElementById(id)
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
const canvas = $('world'),
  modal = $('dialog'),
  summons = $('summons'),
  alertScreen = $('alertScreen'),
  ending = $('ending')
const keys = new Set()
const options = new URLSearchParams(location.search)
const words = labels(edition.lang)
let channel, remote, synced = false, lastSync = 0, lastCommand = 0
const embedded = self !== top && options.has('seat')
// Keys physically down, kept through pauses and calls, which clear only the ones in play.
const down = new Set()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let pan, audioContext, hallTone, lastLevel
let room,
  camera,
  garden,
  foyer,
  crossing = false,
  night,
  opening,
  eventCard,
  caller,
  hush = 0,
  mode = 'menu',
  best = 0,
  muted = false,
  vibration = true,
  started = false
let lastFrame = 0,
  dash = false,
  dashPointer = null,
  recentre = false,
  orbit,
  joystick,
  cursor,
  trip = null,
  landed = null,
  armed = null
const fingers = new Map()
const pad = $('touch'),
  dashButton = $('dash'),
  useButton = $('use'),
  stickRing = $('stick')
const touch = () => document.body.classList.contains('touch')
document.body.classList.toggle('touch', matchMedia('(pointer:coarse)').matches)
// Label the code actually loaded by the browser, including cached copies.
const version = document.createElement('small')
version.id = 'version'
version.textContent = 'v' + release
$('home').append(version)

function overlayChanged() {
  resetInput()
  lastFrame = performance.now()
  mix()
}
const album = postcards(overlayChanged)
const board = rankings(overlayChanged)
const guestbook = createGuestbook({
  onChange: overlayChanged,
  save: (n, entry) => album.guestbook(n, entry),
  view: (card) => album.show('play', card),
  pastEntries: () => album.pastEntries(),
})
const gallery = () => album.show(mode)
const paused = () => $('extensions').open || modal.open || album.open || guestbook.open || challenge.open || board.open

let passing
function problem(text) {
  clearTimeout(passing)
  passing = null
  $('problem').hidden = false
  $('problem').textContent = text
}
// Storage trouble does not stop play, so it must not cover the room for long.
function storageProblem(text) {
  problem(text)
  passing = setTimeout(storageSolved, 6000)
}
function storageSolved() {
  if (!passing) return
  clearTimeout(passing)
  passing = null
  $('problem').hidden = true
}
function remember(key, value) {
  try {
    localStorage.setItem('fuchs.play.' + key, value)
  } catch {
    storageProblem('Zapis niedostępny. Możesz grać dalej bez zapisywania wyników.')
  }
}
let winterEnabled = true, hasArrived = false
try {
  hasArrived = localStorage.getItem('fuchs.play.arrived') === 'true'
  winterEnabled = localStorage.getItem('fuchs.play.winter') !== 'false'
  best = Number(localStorage.getItem('fuchs.play.knajpa.five.best')) || 0
  vibration = localStorage.getItem('fuchs.play.vibration') !== 'false'
  document.body.classList.toggle('leftHanded', localStorage.getItem('fuchs.play.leftHanded') === 'true')
  muted = localStorage.getItem('fuchs.play.mute') === 'true'
} catch {
  storageProblem('Nie udało się odczytać rekordu.')
}

let scope
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
// The browser test scripts each drive one mechanic and expect it from the first mug.
const indoorTest = local && navigator.webdriver && !new URLSearchParams(location.search).has('arrival')
if (indoorTest) {
  veteran()
  hasArrived = true
}
if (local && new URLSearchParams(location.search).has('director'))
  import('./scope.js').then((module) => {
    scope = module.createScope()
  })

const sound = {}
const levels = { walc: 0.27, sala: 0.68, nalewanie: 0.9, toast: 0.48, stuk: 0.88, laugh: 0.78, chuckle: 0.8, cheer: 0.9 }
for (const id in levels) {
  const clip = new Audio('./assets/' + id + '.mp3')
  clip.loop = id === 'walc' || id === 'sala'
  clip.preload = 'auto'
  sound[id] = clip
}
const chorus = new Audio()
// iOS ignores element volume, so once the graph exists every level is a gain.
const bus = {},
  current = {}
const clipOf = (id) => sound[id] || chorus
function setLevel(id, value) {
  if (current[id] === value) return
  current[id] = value
  if (!bus[id]) clipOf(id).volume = value
  else {
    bus[id].gain.cancelScheduledValues(0)
    bus[id].gain.value = value
  }
}
for (const id in levels) setLevel(id, levels[id])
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
      pan = audioContext.createStereoPanner()
      pan.connect(audioContext.destination)
      for (const id of [...Object.keys(sound), 'chorus']) {
        const clip = clipOf(id)
        const source = audioContext.createMediaElementSource(clip)
        const gain = audioContext.createGain()
        gain.gain.value = current[id] ?? 1
        const out = id === 'walc' || id === 'sala' ? hallTone : id === 'stuk' ? pan : audioContext.destination
        source.connect(gain).connect(out)
        bus[id] = gain
        clip.volume = 1
      }
    }
    prepareWall(audioContext)
    prepareVoices(audioContext)
    audioContext.resume().catch(() => {})
  } catch {
    pan = null
  }
}
// WebKit lets a media element play only after its own first play() inside a
// gesture, so every clip starts and stops once while the player's tap lasts.
const unlocked = new WeakSet()
function unlockClips() {
  if (!chorus.src) chorus.src = sound.toast.src
  for (const clip of [...Object.values(sound), chorus]) {
    if (unlocked.has(clip)) continue
    unlocked.add(clip)
    if (!clip.paused) continue
    clip.play().catch(() => {})
    clip.pause()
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
let choirUntil = 0,
  choirAt = 0,
  backgroundChoir = false
function playChorus(key, id) {
  backgroundChoir = key === 'refrain'
  chorus.src = songURL(id)
  choirAt = night.t
  choirUntil = choirAt + (key === 'wrongSong' ? 1.04 : songSeconds)
  if (!muted && !document.hidden && !paused()) chorus.play().catch(() => {})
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
  if (key === 'choir' || key === 'wrongSong' || key === 'refrain') return playChorus(key, who)
  if (paused() || document.hidden) return
  const pulse = { pourPerfect: 12, pourMiss: [32, 45, 50], dashImpact: 70 }[key]
  if (pulse) {
    if (vibration && navigator.vibrate) navigator.vibrate(pulse)
    return
  }
  if (muted) return
  if (key === 'countTick') return strikeSound(audioContext, key, volume)
  if (key === 'saber') {
    strikeSound(audioContext, key, volume)
    key = 'stuk'
  }
  if (key === 'stuk' && night?.eks?.active && who) return
  if (wallSound(audioContext, night?.eks, key, volume, who)) return
  if (key === 'knock' || key === 'roll') {
    key = 'stuk'
    who = null
  }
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
  setLevel(key, clamp(levels[key] * volume * (muffled ? 0.54 : 1)))
  if (reaction) s.playbackRate = 0.95 + Math.random() * 0.09
  // The pour runs as long as the tap stays open, not as long as the recording.
  s.loop = key === 'nalewanie' && (night?.pouring >= 0 || !!night?.leak)
  if (key === 'nalewanie') pourStop++
  s.currentTime = 0
  s.play().catch(() => {})
}
function mix() {
  const quiet = muted || document.hidden || paused()
  gardenSound(quiet ? null : audioContext, garden)
  const silent = quiet || camera?.active || garden
  if (silent || mode !== 'play' || eventCard) {
    singVoices(audioContext, null)
    mentor(null)
    quietRoom()
    quietWall()
    // The collapse is still falling when the WASTED screen comes up.
    if (silent || mode !== 'lost') quietFoley()
    rush.reset()
  }
  $('audio').innerHTML = icon(muted ? 'mute' : 'sound')
  $('audio').setAttribute('aria-label', muted ? 'Włącz dźwięk' : 'Wycisz')
  if (silent || mode !== 'play') chorus.pause()
  else if (choirUntil > night.t && chorus.paused) {
    chorus.currentTime = night.t - choirAt
    chorus.play().catch(() => {})
  }
  for (const s of Object.values(sound)) {
    const tap = s === sound.nalewanie && s.loop
    if (quiet || garden || (tap && (camera?.active || mode !== 'play'))) s.pause()
    else if (started && (s === sound.walc || s === sound.sala || (tap && night?.leak)) && s.paused) s.play().catch(() => {})
  }
}
// The recording carries sound only for its first second or so, then falls
// silent; an open tap keeps replaying that body.
let pourStop = 0
function pourSound() {
  const s = sound.nalewanie
  if (!s.loop) return
  if (night?.phase === 'play' && (night.leak || (night.pouring >= 0 && !night.pourFix?.high))) {
    if (s.currentTime > 0.95) s.currentTime = 0.1
    return
  }
  s.loop = false
  if (!bus.nalewanie) return s.pause()
  bus.nalewanie.gain.setTargetAtTime(0, audioContext.currentTime, 0.025)
  current.nalewanie = 0
  const stop = pourStop
  setTimeout(() => stop === pourStop && s.pause(), 120)
}
function ambience() {
  pourSound()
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
  const finalMinute = busy && !night.afterparty && !night.lesson && night.elapsed >= duration - 60
  const lift = finalMinute ? (night.lastOrders ? 0.14 : 0.085) : 0
  const rate = lost ? 0.57 : night?.afterparty ? 0.92 : 1 + tempo + lift + [0, 0.025, 0.055, -0.09, -0.21][levelOfDrink]
  if (sound.walc.playbackRate !== rate) sound.walc.playbackRate = rate
  const silentEnding = mode === 'play' && (night.phase === 'finished' || Number.isFinite(night.closing))
  const singing = busy && !silentEnding && night.t < choirUntil && !night.fiducit
  if (!singing && !chorus.paused) chorus.pause()
  if (singing && !chorus.paused && chorus.readyState && !chorus.seeking && Math.abs(chorus.currentTime - (night.t - choirAt)) > 0.35)
    chorus.currentTime = night.t - choirAt
  singVoices(audioContext, busy && !silentEnding && !muted && !document.hidden && !paused() ? night.fiducit : null, night?.t)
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
  const quiet = night?.fiducit ? 0 : (busy && night.t - night.finishAt < 0.36 ? 0.09 : 1) * (1 - 0.62 * hush)
  if (singing) setLevel('chorus', level * quiet)
  setLevel('walc', silentEnding ? 0 : music * quiet)
  setLevel('sala', silentEnding ? 0 : chatter * quiet)
}
$('audio').onclick = () => {
  started = true
  muted = !muted
  unlockClips()
  if (!muted) spatialSound()
  remember('mute', muted)
  mix()
}
$('screen').hidden = !document.fullscreenEnabled
// The browser takes the first Esc in fullscreen for itself, so the page never sees it as a pause.
let leaving = false
$('screen').onclick = async () => {
  try {
    const screen = channel?.local ? parent.document : document
    if (screen.fullscreenElement) {
      leaving = true
      await screen.exitFullscreen()
    } else await screen.documentElement.requestFullscreen()
  } catch {
    leaving = false
    $('screen').hidden = true
  }
}
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) return
  if (!leaving) blurGame()
  leaving = false
})

function resetInput() {
  night?.team?.stop()
  if (garden) garden.goal = null
  stopSinging(night)
  keys.clear()
  dash = false
  dashPointer = null
  action = orbit = joystick = cursor = landed = armed = null
  if (trip?.toast) trip.toast.accepted = false
  if (trip) halt(night, trip)
  if (trip?.phase === 'end') trip = null
  fingers.clear()
  stickRing.hidden = true
  pad.dataset.dash = 'idle'
  useButton.classList.remove('pressed')
  night?.release()
  if (night) night.p.dashUntil = 0
}
function show(next) {
  garden = foyer = null
  crossing = false
  midnightBeat = 0
  resetCeremony()
  document.body.classList.toggle('afterparty', !!night?.afterparty && next === 'play')
  document.body.classList.remove('inMirror')
  document.body.classList.remove('inGarden', 'arriving', 'approaching')
  $('arrivalCall').hidden = true
  mode = document.body.dataset.view = next
  trip = null
  resetInput()
  if (modal.open) modal.close()
  $('home').hidden = mode !== 'menu'
  $('record').hidden = mode !== 'menu' || !best
  $('record').textContent = 'Rekord  ·  ' + points(best)
  $('hud').hidden = mode !== 'play'
  const practice = !!night?.lesson
  $('hud').classList.toggle('practice', practice)
  $('skipLesson').hidden = $('lessonCue').hidden = !practice
  $('pause').hidden = mode !== 'play'
  ending.hidden = mode !== 'lost' && mode !== 'finished'
  opening = eventCard = null
  summons.hidden = true
  hush = 0
  lastFrame = performance.now()
  ambience()
  mix()
}
function menu() {
  if (channel) {
    remote?.close()
    $('playerTag').hidden = $('passDrink').hidden = true
    channel.onData = null
    if (remote) {
      $('pause').title = translate('Pauza (Esc)')
      $('pause').onclick = pause
      $('pause').setAttribute('aria-label', translate('Pauza'))
      if (options.has('room')) history.replaceState(null, '', link(edition))
    }
    channel.close()
    channel = remote = null
    synced = false
  }
  guestbook.leaveResult()
  night = null
  challenge.menu()
  canvas.style.filter = ''
  if (edition.fresh && mode !== 'menu') {
    // House scenery and uniforms are built once per document. Roll only
    // when the player leaves a shift, never during a replay or pause.
    location.replace('?lang=' + edition.lang)
    return
  }
  show('menu')
}
let midnightBeat = 0
let accumulated = 0
let replyCard
function play(dare, tutorialMode) {
  guestbook.leaveResult()
  // Menu click handlers can pass a DOM event.
  if (!Number.isInteger(dare?.seed)) dare = undefined
  const practiced = night?.lesson && night.served > 0
  accumulated = 0
  replyCard = null
  recentre = false
  started = true
  unlockClips()
  storageSolved()
  spatialSound()
  choirUntil = 0
  night = new Night(fx, dare?.seed)
  // Tutorials and seeded scenarios keep their original parameters.
  if (!dare && !tutorialMode && edition.rules) {
    night.mod = edition.rules
    night.unscaled = duration - night.mod.seconds
  }
  if (channel) {
    night.team = takeOver(night)
    lastSync = 0
    lastCommand = performance.now()
  } else {
    const tag = $('playerTag')
    tag.textContent = edition.cast?.[0].name || ''
    tag.hidden = !tag.textContent
    delete tag.dataset.seat
  }
  if (tutorialMode === 'lesson') startLesson(night)
  night.floorArrows = !!night.lesson || (!hasArrived && !best && !dare && !practiced)
  night.coaching = tutorialMode === 'coach'
  challenge.start(night, dare)
  shownSecond = -1
  album.start(() => room.snapshot(850, true), () => room.develop(850))
  lastReaction = -Infinity
  show('play')
  hud()
  // A previous arrival retires the floor arrows only. Every regular round
  // starts on the path, including a replay with the same seed.
  if (!channel && !indoorTest && !tutorialMode && !night.challenge && !night.preset) goOutside(true)
  else lineUp(night)
  roundStarted(night)
}
function rememberArrival() {
  if (hasArrived) return
  hasArrived = true
  remember('arrived', true)
}
function aimCamera() {
  resetInput()
  if (camera.enter(garden || night)) mix()
}
function goOutside(arrival = false) {
  $('arrivalCall').setAttribute('aria-label', 'Fuksie! Podejdź do drzwi')
  $('serviceSignal').hidden = true
  resetInput()
  garden = stroll(winterEnabled && winterSeason(), arrival, night.hasOpener)
  garden.beforeService = !!foyer
  if (foyer) {
    night.snowball = foyer.snowball
    foyer = trip = null
    document.body.classList.remove('approaching')
    $('arrivalCall').hidden = true
  }
  garden.nextSeasonCheck = Date.now() + 1000
  garden.snowball = !!night.snowball
  garden.afterparty = !!night.afterparty
  meetFox(garden, night)
  $('foxSpeech').hidden = true
  garden.effect = night.effect
  canvas.style.filter = ''
  canvas.style.cursor = 'default'
  document.body.classList.add('inGarden')
  document.body.classList.toggle('arriving', arrival)
  lastFrame = performance.now()
  mix()
}
function goInside() {
  if (!garden) return
  const arrival = garden.arrival || garden.beforeService
  if (garden.arrival && !garden.entered) {
    garden.goal = gardenRoute(garden.p, door)
    return
  }
  night.snowball = garden.snowball
  resetInput()
  trip = null
  crossing = true
  // Both the opening walk and later garden visits enter through the same
  // recessed door. Discard momentum from the last indoor step or dash.
  const yaw = -Math.PI / 2
  Object.assign(night.p, {
    x: 7.12, z: foyerRug.z, yaw, goal: yaw, spin: 0, speed: 0,
    vx: 0, vz: 0, intendedX: 0, intendedZ: 0,
  })
  garden = null
  document.body.classList.remove('inGarden', 'arriving')
  $('arrivalCall').hidden = true
  if (arrival) {
    rememberArrival()
    // Only the walk and the room animation have a clock until the first call.
    foyer = Object.create(night, { elapsed: { value: 0 }, aim: { value: null, writable: true } })
    // Keep untimed reactions and collisions off the service timeline.
    foyer.people = night.people.map(g => ({ ...g }))
    foyer.helper = { ...night.helper }
    foyer.gestures = night.gestures.slice()
    foyer.greeter = firstCaller(foyer)
    document.body.classList.add('approaching')
    $('arrivalCall').setAttribute('aria-label', 'Fuksie! Podejdź do gościa')
  }
  lastFrame = performance.now()
  mix()
}
$('backInside').onclick = goInside
$('arrivalCall').onclick = () => {
  if (garden?.arrival && active()) garden.goal = gardenRoute(garden.p, door)
  if (foyer && active()) approachGuest()
}
function approachGuest() {
  go({ x: foyer.greeter.x, z: foyer.greeter.z + 2.2 })
}
// Walking through the middle of the glazed doorway is also an exit.
// Only direct outward steering counts, never momentum or an automatic route.
function walkingOut({ p }, input) {
  return input.x > 0.35 && p.x >= 6.12 && Math.abs(p.z - foyerRug.z) < 0.88
}
function crossThreshold(dt) {
  const { p } = night
  const step = Math.min(p.x - foyerRug.x, dt * 3.4)
  p.x -= step
  p.stride += step * 2.2
  crossing = p.x > foyerRug.x
  p.speed = crossing ? 3.4 : 0
  p.vx = -p.speed
  if (!crossing) down.clear()
  room.frame(dt, foyer || night)
}
function foyerTap(point) {
  // The garden action button disappears over the kitchen. A second tap
  // there or a regrip of the stick must never turn into a floor route.
  if (touch() && (buttonBeside(point) || outside(point.x, point.y, $('stickHome').getBoundingClientRect()) < 12)) return
  if (canThrow(foyer)) return throwAt(point)
  if (room.pick(foyer, point) === foyer.greeter) approachGuest()
  else if (!point.touch) {
    const spot = room.floorPoint(point)
    if (spot && !acrossWall(foyer.p, spot)) go(spot)
  }
}
function walkFoyer(dt) {
  const { p, greeter } = foyer
  const input = movement()
  if (input.x || input.forward) trip = null
  for (let left = dt; left > 0; left -= 1 / 90) {
    const step = Math.min(left, 1 / 90)
    foyer.t += step
    const auto = trip && steer(foyer, trip, step)
    if (!auto) trip = null
    input.dash = dash || (dashPointer !== null || keys.has('Space'))
    dash = false
    walk(foyer, auto || input, step)
    stepSnow(foyer)
    if (walkingOut(foyer, input)) return goOutside()
    if (distance(p, greeter) <= 2.85) {
      resetInput()
      night.snowball = foyer.snowball
      if (foyer.snowShot) {
        const shot = foyer.snowShot
        const guest = shot.guest && night.people[shot.guest.id]
        night.snowShot = { ...shot, guest, target: guest || shot.target, at: shot.at - foyer.t }
      }
      trip = foyer = null
      Object.assign(p, { nextDash: 0, stumbleUntil: 0, vx: 0, vz: 0, speed: 0 })
      document.body.classList.remove('approaching')
      $('arrivalCall').hidden = true
      lineUp(night)
      return
    }
  }
  // Ignore a second tap on the garden action just as the doorway opens.
  foyer.aim = foyer.t > 0.85 && distance(p, stations.garden) <= stations.garden.reach
    ? { type: 'garden', obj: stations.garden } : null
  room.frame(dt, foyer)
  touchPad(foyer, foyer.aim)
  const call = $('arrivalCall')
  const pos = room.project(greeter, 2.26, true)
  call.hidden = false
  const margin = Math.max(16, 7200 / innerWidth)
  const x = clamp(pos.x, margin, 100 - margin)
  const y = clamp(pos.y, (x > 50 ? 110 : 80) / innerHeight * 100, 70)
  call.style.left = x + '%'
  call.style.top = y + '%'
  call.classList.toggle('distant', x !== pos.x || y !== pos.y)
  const bearing = Math.atan2((pos.y - 50) * innerHeight, (pos.x - 50) * innerWidth)
  call.style.setProperty('--bearing', bearing + 'rad')
}
function useGarden() {
  const obj = garden.aim?.obj
  if (obj === door) goInside()
  else if (garden.aim?.type === 'chat') greet(garden, obj)
  else if (obj === garden.fox) {
    visitFox(garden, night)
    album.observe(night)
  } else if (obj === tripod) {
    night.foxPeek = !night.foxPeek
    garden.peek = night.foxPeek
    aimCamera()
  } else if (garden.recovery) garden.recovery = null
  else if (obj === bench) {
    resetInput()
    rest(garden)
  } else discover(garden, obj)
}
function walkGarden(dt) {
  if (garden.winter && Date.now() >= garden.nextSeasonCheck) {
    garden.winter = garden.p.winter = winterEnabled && winterSeason()
    garden.nextSeasonCheck = Date.now() + 1000
  }
  const input = movement()
  if (dash) input.dash = dash
  input.held = dashPointer !== null || keys.has('Space')
  dash = false
  if (input.x || input.forward || input.dash) garden.goal = null
  const { p, goal } = garden
  if (goal) {
    const gap = distance(p, goal)
    if (gap < (goal.reach || 0.13)) {
      // Only intermediate waypoints link to another step. A moving target
      // ends the route even while its interaction is unavailable.
      garden.goal = goal.reach ? null : goal.next ?? null
    } else {
      const step = Math.max(gap, dt * 4.2)
      input.x = (goal.x - p.x) / step
      input.forward = (p.z - goal.z) / step
    }
  }
  stepGarden(garden, night, dt, input)
  if (garden.entered) return goInside()
  stepSnow(garden)
  if (garden.afterparty) stepParty(garden, dt)
  chaseFox(garden, dt)
  const speech = $('foxSpeech')
  speech.hidden = !garden.speech
  if (garden.speech) textIfChanged('foxSpeech', garden.speech)
  room.frame(dt, garden)
  if (garden.afterparty) {
    if (!garden.aim || goal?.roaming) garden.aim = gardenChat(garden, goal) || garden.aim
    const point = garden.aim?.type === 'chat' && room.aimPoint(garden.aim)
    const marker = $('aim')
    marker.hidden = !point || garden.aim.obj.until > garden.t
    if (!marker.hidden) {
      marker.style.left = point.x + '%'
      marker.style.top = clamp(point.y, 5, 96) + '%'
    }
    call(garden, room, !!garden.speech)
  }
  if (garden.arrival) {
    const call = $('arrivalCall')
    const pos = garden.t > 0.45 && garden.t < 3.8 && garden.aim?.obj !== door && room.project(door, 3.36)
    call.hidden = !pos || pos.y * innerHeight / 100 < 80
    if (!call.hidden) {
      call.style.left = pos.x + '%'
      call.style.top = pos.y + '%'
    }
  }
  touchPad(garden, garden.aim)
  const cursorStyle = canThrow(garden) ? 'crosshair' : 'default'
  if (canvas.style.cursor !== cursorStyle) canvas.style.cursor = cursorStyle
  drinkHud(night)
  gardenSound(muted ? null : audioContext, garden)
  if (goal?.reach && goal === garden.aim?.obj) {
    if (garden.arrival && goal === door) {
      garden.goal = { x: 0, z: 0.9 }
      return
    }
    garden.goal = null
    if (goal !== garden.fox) useGarden()
  }
}
function throwAt(point) {
  const world = garden || foyer || night
  if (!canThrow(world)) return
  const hit = room.snowTarget(world, point)
  if (!hit) return
  if (garden) garden.goal = null
  else trip = null
  throwSnow(world, hit)
}
function gardenTap(point) {
  if (garden.windowShot) {
    garden.windowShot = false
    return
  }
  if (touch() && outside(point.x, point.y, $('stickHome').getBoundingClientRect()) < 12) return
  if (canThrow(garden)) return throwAt(point)
  const near = pos => pos && Math.hypot(pos.x * innerWidth / 100 - point.x, pos.y * innerHeight / 100 - point.y) < 52
  if (garden.visitors) {
    for (const g of garden.visitors) {
      if (!visibleFixture(garden.p, g) || !near(room.project(g, ground(g.z) + 1.6))) continue
      garden.goal = gardenRoute(garden.p, g)
      return
    }
  }
  for (const obj of [...fixtures, garden.fox, goldenOpener]) {
    if (obj === goldenOpener && garden.hasOpener) continue
    if (!visibleFixture(garden.p, obj)) continue
    // The door is above and behind the landing where the walk actually ends.
    if (near(room.project(obj, ground(obj.z) + obj.y)) || (obj === door && near(room.project({ x: 0, z: 0.7 }, 2.8)))) {
      if (obj === garden.fox && garden.aim?.obj === obj) return useGarden()
      garden.goal = gardenRoute(garden.p, obj)
      return
    }
  }
  garden.goal = gardenRoute(garden.p, room.floorPoint(point))
}
function pause() {
  if (paused() || camera?.active || (mode === 'play' && night.phase !== 'play')) return
  resetInput()
  channel?.clearInput?.()
  const winter = winterSeason() && {
    enabled: () => winterEnabled,
    toggle() {
      winterEnabled = !winterEnabled
      remember('winter', winterEnabled)
      if (garden) {
        garden.winter = garden.p.winter = winterEnabled
        garden.goal = garden.aim = null
      }
    },
  }
  const haptics = navigator.vibrate && {
    enabled: () => vibration,
    toggle() {
      vibration = !vibration
      remember('vibration', vibration)
      if (vibration) navigator.vibrate(12)
    },
  }
  const handedness = touch() && {
    enabled: leftHanded,
    toggle() {
      remember('leftHanded', document.body.classList.toggle('leftHanded'))
    },
  }
  showGuide(modal, mode === 'play' ? 'pause' : 'controls', {
    resume, play: night?.lesson ? tutorial : play, menu, night, haptics, winter, handedness, album: gallery, touch: touch(),
  })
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
$('countIn').onclick = () => { $('countIn').hidden = true }
$('pause').onclick = $('rules').onclick = pause
// A tap while steering or just after a stick gesture may never emit click.
$('pause').addEventListener('touchend', e => {
  if (e.cancelable) e.preventDefault()
  const { clientX, clientY } = e.changedTouches[0]
  if (e.currentTarget.contains(document.elementFromPoint(clientX, clientY))) $('pause').onclick()
}, { passive: false })
const tutorial = () => play(undefined, 'lesson')
$('tutorial').onclick = tutorial
$('skipLesson').onclick = () => play()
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
  const previous = challenge.record(night) ?? best
  if (!night.preset && !night.mod && !night.team && night.score > best) {
    best = night.score
    remember('knajpa.five.best', best)
  }
  show(night.phase)
  const roll = album.finish(night, previous)
  renderEnding(ending, night, previous, roll, { play, menu, gallery, roam })
  resultShown(night)
  board.offer(night, ending.querySelector('.resultScore'))
  guestbook.result(night, ending.querySelector('.finalBook'))
  ending.scrollTop = 0
}

// Free roam has its own simulation. No service timers, pending rituals or score
// writes can survive the verdict, even if midnight interrupted a pour.
function roam() {
  if (channel) return
  guestbook.leaveResult()
  const result = night
  night = new Night(fx, result.seed)
  for (const key of ['score', 'served', 'borrowedTail', 'hasOpener', 'foxPeek', 'snowball', 'crooked', 'stained', 'preset', 'challenge'])
    night[key] = result[key]
  Object.assign(night.p, { x: result.p.x, z: result.p.z, yaw: result.p.yaw, goal: result.p.yaw, orbit: result.p.orbit })
  night.t = duration
  night.lastClock = '00:00'
  night.medals = new Set(result.medals)
  night.newBadges = []
  openParty(night)
  choirUntil = accumulated = 0
  replyCard = null
  recentre = false
  lastReaction = -Infinity
  canvas.style.filter = ''
  room.lookTo(null, 0)
  show('play')
  hud()
}

function hint(aim) {
  const n = night,
    p = n.p,
    full = n.hands.some((m) => m && m.fill >= 0.66)
  // The touch button prints its own verb, so a touch hint only adds the detail.
  const key = touch() ? '' : remote && channel.local ? 'Enter' : 'E'
  const use = key && key + '  ·  '
  // The touch button also says when to hold, so only the keyboard hint spells that out.
  const holdKey = key && 'Przytrzymaj ' + key
  const hold = holdKey && holdKey + '  ·  '
  if (n.drinking || n.phase !== 'play' || n.pouring >= 0 || n.charge) return ''
  if (n.toasting) return ''
  // The touch button already names the action and draws its progress.
  if (touch()) {
    if (n.recovery || n.prep) return ''
    // The sink and sofa can also show the affected drink or the cost of a nap.
    if (aim?.type !== 'sink' && aim?.type !== 'sofa' && actionFor(n, aim)) return ''
  }
  if (householdVerb(n, aim?.type)) return touch() ? '' : use + householdVerb(n, aim.type)
  if (aim?.type === 'snow') return use + 'Rzuć'
  if (aim?.type === 'chat') return use + actionFor(n, aim).verb
  if (aim?.type === 'toast') return hold + 'Toast'
  if (aim?.type === 'guestbook') return use + 'Wpisz się do księgi'
  if (aim?.type === 'camera') return use + 'Weź aparat'
  if (aim?.type === 'garden') return touch() ? '' : use + 'Wyjdź do ogrodu'
  if (n.recovery) {
    const r = n.recovery
    return (
      (r.wash
        ? 'Mycie'
        : r.type === 'kettleClean' ? 'Czyszczenie kuchenki'
        : r.type === 'sweep'
          ? r.obj.spill
            ? 'Wycieranie'
            : 'Zamiatanie'
          : 'Drzemka') +
      '  ·  ' +
      Math.ceil(r.total - (n.t - r.at)) +
      ' s'
    )
  }
  if (n.prep) return 'Otwieranie'
  if (aim?.type === 'tap' && n.leak?.tap === aim.obj) return touch() ? '' : use + 'Zakręć kran'
  if (aim?.type === 'tap' && aim.obj.id === 'tea') return touch() ? '' : use + kettleAction(n, aim.obj)
  if (aim?.type === 'sweep') return hold + (aim.obj.spill ? 'Wytrzyj kałużę' : 'Zamieć szkło')
  if (aim?.type === 'book')
    return use + (n.cantus.misplaced && !n.cantus.consulted ? 'Poproś filistra' : 'Otwórz śpiewnik')
  if (n.cantus?.answer === null && n.cantus.consulted && Math.abs(p.z) < 6.7) return ''
  if (!aim && !n.freeReturns && !full && n.dirty) return 'Do zlewu'
  if (aim?.type === 'empty') return use + 'Zbierz kufle'
  if (aim?.type === 'sink') {
    if (n.dirty) return hold && hold + 'Umyj kufle'
    if (!n.hands.some(Boolean)) return ''
    const unwanted = unwantedHands(n)
    if (!unwanted.length) return fullHandsHint(n)
    const name = unwanted.length === 1 ? recipes[n.hands[unwanted[0]].kind].label
      : unwanted.length === 2 ? 'Dwa kufle' : 'Trzy kufle'
    return key ? hold + 'Opróżnij · ' + name : name
  }
  if (aim?.type === 'sofa')
    return n.drinks && !n.rested ? hold + 'Drzemka ' + napSeconds + ' s  ·  −1 kufel' : ''
  if (aim?.type === 'rapier') return use + 'Rapier'
  if (aim?.type === 'piano') return use + 'Fortepian'
  if (aim?.type === 'loose') return use + 'Podnieś'
  if (aim?.type === 'helper') {
    const act = actionFor(n, aim)
    return touch() || !act ? '' : use + act.verb
  }
  if (aim?.type === 'tap' && aim.obj.id === 'berry') return syrupHint(n, holdKey)
  if (!full && !n.clean && !n.hands.some(Boolean)) return stockHint(n)
  if (aim?.type === 'tap') {
    const hand = pourHand(n, aim.obj.id)
    if (hand < 0 || (!n.hands[hand] && !n.clean && n.hands.some(Boolean))) return fullHandsHint(n)
    if (n.hands[hand]) return hold + 'Dolej · ' + aim.obj.label
    if (aim.obj.id === 'zero' && n.prepared !== 'zero') return use + 'Otwórz butelkę'
    return hold + aim.obj.label
  }
  if (!full && n.dirty && p.z > 7.1) return 'Do zlewu'
  if (
    aim?.type === 'person' &&
    !n.hands.some(Boolean) &&
    aim.obj.order?.repeat &&
    !aim.obj.order.revealed &&
    !aim.obj.order.level
  )
    return use + 'Zapytaj'
  if (aim?.type === 'person' && full && n.served < 2) return hold && hold + 'Podaj'
  return ''
}
// Keep both desktop controls visible without repeating the full instruction.
let lastHint
function showHint(tip) {
  if (tip === lastHint) return
  lastHint = tip
  const panel = $('hint')
  const key = /^(Przytrzymaj )?(Enter|E) +· +/.exec(tip)
  if (!key) {
    panel.textContent = tip
    return
  }
  const action = document.createElement('kbd')
  action.className = 'actionKey'
  action.setAttribute('aria-label', key[2] === 'E' ? 'E lub lewy przycisk myszy' : 'Enter')
  action.innerHTML = key[2] + icon('leftClick')
  panel.replaceChildren(key[1] || '', action, ' · ' + tip.slice(key[0].length))
}
$('halfPour').innerHTML = picture('half')
$('halfPour').title = 'Pół na pół'
const time = document.querySelector('.clock time')
let shownSecond
let lastRun
let lastNotice
function runBanner(n) {
  const panel = $('run')
  const award = n.lastAward
  const run = n.run?.until > n.t && n.director.lastPass === award?.at ? n.run : null
  // Show a single total, including the speed bonus. A warning or the next
  // interaction always takes precedence over this short celebration.
  const show = award?.kind === 'delivery' && n.t - award.at < 1.3 && n.combo === award.combo &&
    (run || award.risks.length >= 2) && n.notice?.text.startsWith('+') && !n.eks && !n.cantus && n.phase === 'play'
  panel.toggleAttribute('hidden', !show)
  if (!show || award === lastRun) return
  lastRun = award
  panel.firstElementChild.textContent = '+' + points(award.points)
  const risk = award.risks.length >= 3 ? 'Brawura!' : award.risks.includes('table') ? 'Cały stół!' :
    award.risks.includes('rescue') ? 'W ostatniej chwili!' : award.risks.includes('long') ? 'Z dystansu!' : 'W punkt!'
  panel.lastElementChild.textContent = run && award.risks.length < 3
    ? run.count + ' z rzędu · +' + run.points
    : risk + (award.previous < 5 ? ' · seria +' + award.progress : '')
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
  str = translate(str)
  const el = $(id)
  if (el.textContent !== str) el.textContent = str
}
// The touch button prints what a press does to the thing in reach. With
// nothing to act on it goes dim, and a held chore fills its rim.
function touchPad(n, aim) {
  const cooldown = clamp((n.p.nextDash - n.t) / dashCooldown)
  const phase = n.p.stumbleUntil > n.t ? 'hit' : n.p.dashUntil > n.t ? 'active' : cooldown ? 'cooldown' : 'idle'
  if (pad.dataset.dash !== phase) pad.dataset.dash = phase
  const unavailable = !!(n.charge || n.pouring >= 0 || n.recovery || n.prep || n.drinking || n.toasting || n.cantus?.open)
  if (dashButton.disabled !== unavailable) dashButton.disabled = unavailable
  const ready = (1 - cooldown).toFixed(2)
  if (dashButton.style.getPropertyValue('--done') !== ready) dashButton.style.setProperty('--done', ready)
  const act = !aim && canThrow(n) ? { verb: 'Rzuć' } : actionFor(n, aim)
  const [verb, how] = useButton.children
  const label = translate(act?.verb || '')
  if (n.pourFix) {
    if (!verb.firstElementChild) {
      verb.innerHTML = '<svg aria-hidden="true"><use href="#clockIcon" /></svg>'
      useButton.setAttribute('aria-label', 'Poprawka · ' + n.pourFix.total.toFixed(1).replace('.', ',') + ' s')
    }
  } else if (verb.firstElementChild || verb.textContent !== label) {
    verb.textContent = label
    useButton.classList.toggle('long', label.length > 8)
    useButton.setAttribute('aria-label', label ? label + (act.hold ? ' · przytrzymaj' : '') : 'Nic w zasięgu')
  }
  const grip = act?.hold && action !== 'latch' && !n.recovery && !n.charge && n.pouring < 0 ? translate('trzymaj') : ''
  if (how.textContent !== grip) how.textContent = grip
  const state = n.pouring >= 0 || n.charge || n.recovery ? 'busy' : act ? 'ready' : 'idle'
  if (useButton.dataset.state !== state) useButton.dataset.state = state
  const chore = n.pourFix || n.recovery
  const done = chore ? clamp((n.t - chore.at) / chore.total).toFixed(2) : '0'
  if (useButton.style.getPropertyValue('--done') !== done) useButton.style.setProperty('--done', done)
}
$('straighten').onclick = () => { if (night?.looking) night.crooked = false }
$('wipeSuit').onclick = () => { if (night?.looking) night.stained = false }
$('leaveMirror').onclick = () => { if (night) night.looking = false }
function toastHud(n) {
  const invite = n.offer
  const visible = !!(invite?.spoken && !n.eks && !n.cantus && !n.fiducit && !n.singer && !n.hands.every(Boolean) && n.pouring < 0 && !n.charge && !n.prep)
  const button = $('joinToast'), marker = $('toastMarker')
  button.toggleAttribute('hidden', !visible || !!invite?.accepted)
  marker.toggleAttribute('hidden', !visible)
  if (!visible) return
  const point = room.project(invite.g, 2.45)
  const side = Math.sin(Math.atan2(invite.g.x - n.p.x, n.p.z - invite.g.z) - n.p.orbit)
  marker.style.left = (point ? clamp(point.x, 6, 94) : side >= 0 ? 93 : 7) + '%'
  marker.style.top = (point ? clamp(point.y, 22, 79) : 43) + '%'
  marker.style.setProperty('--time', clamp((invite.until - n.t) / 8.5) + 'turn')
}
$('joinToast').onclick = () => {
  const invite = night?.offer
  if (!active() || !invite?.spoken || night.hands.every(Boolean)) return
  resetInput()
  invite.accepted = true
  if (night.toastTarget) { night.use({ type: 'toast', obj: invite.g }); action = 'latch'; return }
  if (go({ obj: invite.g })) {
    trip.toast = invite
    invite.until = Math.max(invite.until, night.t + 10)
  } else {
    invite.accepted = false
    night.note('Przejście zablokowane', 1.1)
  }
}
function celebrateRisk(n, factor) {
  if (factor === 2) fx('toast', .85)
  if (factor >= 3) fx('cheer', factor >= 5 ? .95 : .65)
  if (factor < 4) return
  const until = n.t + (factor >= 10 ? 1.8 : 1.2)
  for (const guest of n.people) {
    if (guest.present && !guest.roaming && !guest.order && guest.sleepUntil <= n.t)
      guest.applaudUntil = Math.max(guest.applaudUntil || 0, until)
  }
  if (!muted && !document.hidden && !paused()) tableBeat(audioContext, factor)
}
function drinkHud(n) {
  const drinks = $('drinks')
  if (drinks.dataset.count !== String(n.drinks)) {
    drinks.dataset.count = n.drinks
    drinks.innerHTML = n.drinks ? picture('tankard') + '<b>' + n.drinks + '/5</b>' : ''
    drinks.dataset.until = n.t + 3
    drinks.setAttribute('aria-label', 'Wypite kufle ' + n.drinks + ' z 5')
  }
  if (drinks.dataset.level !== String(n.impairment)) drinks.dataset.level = n.impairment
  drinks.toggleAttribute('hidden', !n.drinks || (n.drinks < 3 && !garden && n.t >= Number(drinks.dataset.until)))
  if (n.drinks) {
    const left = (1 - n.soberTime / soberSeconds).toFixed(2)
    if (drinks.style.getPropertyValue('--left') !== left) drinks.style.setProperty('--left', left)
  }
}
function gauge(shot) {
  $('zone').style.left = (shot.center - shot.width) * 100 + '%'
  $('zone').style.width = 2 * shot.width * 100 + '%'
  $('zone').style.setProperty('--core', (shot.gold / shot.width) * 50 + '%')
  const other = $('otherZone')
  other.toggleAttribute('hidden', !shot.split)
  if (shot.split) {
    other.style.setProperty('--core', (shot.other.gold / shot.other.width) * 50 + '%')
    other.style.left = (shot.other.center - shot.other.width) * 100 + '%'
    other.style.width = 2 * shot.other.width * 100 + '%'
  }
  $('needle').style.left = shot.power * 100 + '%'
}
function serviceClock(n) {
  const remaining = Math.max(0, Math.ceil(duration - n.elapsed))
  textIfChanged('shiftName', n.lastOrders ? 'Finał' : n.preset?.title || 'Do północy')
  if (shownSecond !== remaining) {
    $('nightTimeline').style.setProperty('--remaining', remaining / (n.mod?.seconds || n.preset?.seconds || duration))
    $('nightTimeline').classList.toggle('shortNight', !!n.preset && n.preset.seconds < duration)
    shownSecond = remaining
  }
  closingClock(n)
}

function hud(aim = night.aim) {
  const n = night
  if (n.lesson) {
    const [line, goal] = lessonCue(n, touch(), leftHanded())
    const words = translate(line)
    const cue = $('lessonCue')
    const label = cue.querySelector('strong')
    if (label.textContent !== words) label.textContent = words
    const arrow = cue.querySelector('span')
    arrow.toggleAttribute('hidden', !goal || aim?.obj === goal)
    if (!arrow.hidden) {
      const turn = Math.atan2(goal.x - n.p.x, n.p.z - goal.z) + n.p.orbit
      arrow.style.transform = 'rotate(' + (turn - Math.PI / 2) + 'rad)'
    }
  } else if (!n.afterparty) serviceClock(n)
  const left = clockLeft(n.elapsed)
  if (time.textContent !== left) time.textContent = left
  time.classList.toggle('lastOrders', n.lastOrders)
  updateRating(n, reduced, celebrateRisk)
  toastHud(n)
  document.body.classList.toggle('inMirror', !!n.looking)
  $('mirrorTools').toggleAttribute('hidden', !n.looking)
  if (n.looking) {
    $('straighten').disabled = !n.crooked
    $('wipeSuit').disabled = !n.stained
  }
  runBanner(n)
  scope?.(n)
  drinkHud(n)
  const point = room.aimPoint(aim)
  const marker = $('aim')
  const summoned = !!(opening || eventCard)
  marker.toggleAttribute('hidden', !point || n.drinking || n.pouring >= 0 || n.phase !== 'play' || !!n.recovery || summoned ||
    (aim.type === 'chat' && aim.obj.until > n.t))
  if (!marker.hidden) {
    marker.style.left = point.x + '%'
    marker.style.top = clamp(point.y, 5, 96) + '%'
  }
  // A guest with an order, a guest calling for a song and every fixture can be clicked from anywhere.
  const h = n.hover
  const clickable = h && (aim?.obj === h || h.order || h.roaming?.party || h === n.singer?.g || !n.people.includes(h))
  const cursorStyle = canThrow(n) ? 'crosshair' : n.charge ? 'grabbing' : aim?.type === 'person' || clickable ? 'pointer' : 'default'
  if (canvas.style.cursor !== cursorStyle) canvas.style.cursor = cursorStyle
  const going = trip?.phase === 'go' ? trip : null
  const bound = going ? (going.obj ? 'thing' : 'floor') : ''
  if ($('hud').dataset.trip !== bound) $('hud').dataset.trip = bound
  const far = going?.obj && aim?.obj !== going.obj && room.aimPoint(going)
  $('dest').toggleAttribute('hidden', !far)
  if (far) {
    $('dest').style.left = far.x + '%'
    $('dest').style.top = clamp(far.y, 5, 96) + '%'
  }
  const meter = $('meter'),
    shot = n.shot || n.activePour
  if (shot || n.pourFix) gauge(shot || n.pourFix.shot)
  $('halfPour').toggleAttribute('hidden', !shot?.split)
  meter.toggleAttribute('hidden', !shot && n.pouring < 0)
  meter.toggleAttribute('data-fixing', !!n.pourFix)
  if (n.pourFix) {
    const { at, total, high } = n.pourFix
    const left = Math.ceil(Math.max(0, total - (n.t - at)) * 10) / 10
    meter.style.setProperty('--fixed', clamp((n.t - at) / total) * 100 + '%')
    textIfChanged('doing', high ? 'Za dużo' : 'Za mało')
    textIfChanged('prompt', (high ? 'Poprawiam' : 'Dolewam') + ' · ' + left.toFixed(1).replace('.', ',') + ' s')
    $('foamMark').hidden = $('headHint').hidden = true
    if (meter.dataset.ready !== 'false') meter.dataset.ready = 'false'
  } else if (shot) {
    const pouring = n.pouring >= 0
    const action = pouring ? (n.tapKind === 'berry' ? 'Dolej sok' : 'Nalewaj') : 'Podaj'
    const drink = pouring ? (n.tapKind === 'berry' ? n.mixture : n.tapKind) : n.hands[n.charge.hand].kind
    textIfChanged('doing', action + '  ·  ' + recipes[drink].label)
    const head = shot.foamTarget != null
    $('foamMark').hidden = $('headHint').hidden = !head
    if (head) {
      $('foamMark').style.left = shot.foamTarget * 100 + '%'
      const headHint = $('headHint')
      if (headHint.dataset.head !== n.pourHead) {
        headHint.dataset.head = n.pourHead
        headHint.title = shot.foamHint
        headHint.setAttribute('aria-label', shot.foamHint + ', premia 25 punktów')
        headHint.innerHTML = picture(n.pourHead === 'tall' ? 'foamTall' : 'foamFlat') + ' +25'
      }
    }
    const label =
      shot.error > shot.width
        ? '↶'
        : shot.error >= -shot.width
          ? head && Math.abs(shot.power - shot.foamTarget) <= 0.05
            ? '★ Teraz!'
            : 'Teraz!'
          : head
            ? '★ +25'
            : ''
    const cue = shot.split ? [shot.half ? 'Pół na pół' : 'Jasne', label].filter(Boolean).join(' · ') : label
    textIfChanged('prompt', cue)
    const ready = String(Math.abs(shot.error) <= shot.width)
    if (meter.dataset.ready !== ready) meter.dataset.ready = ready
  }
  const tip = n.lesson || n.notice ? '' : hint(aim)
  showHint(tip)
  if (touch()) touchPad(n, aim)
  const notice = n.notice
  $('notice').toggleAttribute('hidden', !notice)
  if (notice && notice !== lastNotice) {
    lastNotice = notice
    $('notice').textContent = notice.text
    $('notice').className = notice.byHelper ? 'runner' : notice.priority > 1 ? 'bad' : ''
  }
  if (channel) {
    const reachable = n.partner && !n.frozen && !garden && n.phase==='play' &&
      !n.charge && n.pouring<0 && !n.recovery && !n.prep && (n.hands.some(Boolean)||n.dirty) &&
      distance(n.p,n.helper)<=handOffReach && !acrossWall(n.p,n.helper)
    $('passDrink').toggleAttribute('hidden',!reachable)
  }
  orders(n, room, aim)
  call(n, room, summoned)
  rituals(n, touch(), aim)
  mentor(n.coaching && !inRitual() ? n : null, aim)
}

const choosingVerse = () => night?.cantus?.verse?.active && !night?.eks
const inRitual = () => answeringPage(night) || !!night?.fiducit
const active = () =>
  mode === 'play' &&
  !crossing &&
  $('countIn').hidden &&
  !night?.looking &&
  !paused() &&
  !camera?.active &&
  !choosingVerse() &&
  !inRitual() &&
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
  $('acknowledge').firstChild.textContent = e ? (e.repeat ? 'Do dna' : 'Pod ścianę') : 'Ruszam'
  alertScreen.hidden = false
  openedAt = performance.now()
  if (!reduced) {
    // The caption opens upwards to reveal the button instead of jumping.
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
  const world = garden || foyer || night
  if (!world.aim && canThrow(world)) return throwAt({ x: innerWidth / 2, y: innerHeight * .42 })
  if (foyer) {
    if (foyer.aim) goOutside()
    return
  }
  if (garden) return useGarden()
  if (night.eks?.active) {
    night.gulp()
    return
  }
  if (night.cantus?.open) {
    consult(night)
    return
  }
  // One thing at a time. A chore that runs by itself counts: a second
  // press neither starts it over nor ends it.
  if (action !== null || night.toasting || night.pouring >= 0) return
  let chosen
  if (!point && !fixture && night.toastTarget) {
    // A pointer resting on the host keeps the toast the prompt promises.
    if (night.hover !== night.toastTarget) cursor = night.hover = null
    chosen = target(night)
  }
  if (fixture) night.hover = fixture
  if (point || fixture) {
    if (point) night.hover = room.pick(night, point)
    chosen = target(night)
    if (night.hover && chosen?.obj !== night.hover && chosen?.type !== 'person' && chosen?.type !== 'sweep') {
      night.note('Podejdź bliżej.', 0.8)
      return
    }
  }
  commit(chosen || night.aim, source)
}
function commit(chosen, source) {
  if (chosen?.type === 'mirror') {
    resetInput()
    trip = null
    recentre = false
  }
  if (chosen?.type === 'garden') return goOutside()
  if (chosen?.type === 'guestbook') {
    guestbook.enter(night)
    return
  }
  if (chosen?.type === 'camera') {
    aimCamera()
    return
  }
  action = source
  night.use(chosen)
  if (!night.charge && !night.recovery && night.pouring < 0) action = null
}
// Use a thing without a finger to hold: on arrival, or for a tap inside
// the steering zone. A chore runs to its end by itself. A pour or a pass
// is timed by hand, so it waits for a finger that stays down.
function act(chosen, pointer) {
  const how = actionFor(night, chosen)
  if (timed(how, chosen)) armed = fingers.has(pointer) ? { obj: chosen.obj, pointer } : null
  else if (action === null) commit(chosen, how?.hold ? 'latch' : null)
}
const byHand = () => moveKeys.some((k) => keys.has(k)) || (!!joystick && !resting(joystick))
// Tap or click to go. A second tap replaces the trip, and ends a chore
// that was running by itself. A held key or a pushed stick would take the
// fuks back in the same step, so no trip starts under one.
function go(goal) {
  const next = !byHand() && begin(night, goal)
  if (!next) return false
  if (action === 'latch') {
    action = null
    night.release()
  }
  if (trip?.toast) trip.toast.accepted = false
  trip = next
  return true
}
function walkTo(finger) {
  const spot = !byHand() && room.floorPoint(finger)
  if (spot && !go(spot)) night.note('Przejście zablokowane', 1.1)
}
function arrive(done) {
  if (!active()) return
  if (done.result === 'blocked') night.note('Przejście zablokowane', 1.1)
  const chosen = done.result === 'arrived' && done.obj && within(night, done.obj)
  if (done.toast) {
    if (done.toast !== night.offer) return
    if (chosen?.type === 'toast') { commit(chosen, 'latch'); return }
    done.toast.accepted = false
    return
  }
  if (!chosen) return
  night.p.goal = Math.atan2(done.obj.x - night.p.x, night.p.z - done.obj.z)
  act(chosen, done.pointer)
}
// A finger or the mouse went down on a thing, or on nothing. In reach the
// thing is used at once, as before. Out of reach the fuks runs to it. Bare
// floor waits for the finger to lift: only a tap sends him there.
function pointAt(finger, picked, fixture) {
  if (night.cantus?.open || (picked && within(night, picked))) {
    press(finger.id, fixture ? null : finger, fixture)
    return
  }
  if (picked && go({ obj: picked, pointer: finger.id })) return
  // A bystander never wins the snap. A point at the neighbour of the guest
  // who is waiting still passes the mug to that guest.
  const snap = picked && night.people.includes(picked) && target(night, picked)
  if (snap?.type === 'person' && distance(snap.obj, picked) < 2) press(finger.id, finger)
  else if (fixture || (picked && byHand())) night.note('Podejdź bliżej.', 0.8)
  else finger.floor = true
}
function openStick(finger) {
  plant(finger.id, finger.x, finger.y)
}
// A touch on the steering side. Beside a thumb that steers, another finger
// can still point at something. Otherwise the thumb takes the stick wherever
// it lands, also from a thumb or a palm that rests, so that landing on a
// far thing sends the fuks nowhere. On the resting mark it is the stick and
// nothing else. In reach, a tap label stays the button it
// always was, and so does whatever a second finger points at.
function steerOrPoint(finger, picked, fixture) {
  if (joystick && !resting(joystick)) {
    if (picked) pointAt(finger, picked, fixture)
    return
  }
  const onMark = outside(finger.x, finger.y, $('stickHome').getBoundingClientRect()) < 12
  const near = !onMark && picked && within(night, picked)
  if (near && (joystick || fixture)) pointAt(finger, picked, fixture)
  else {
    finger.picked = onMark ? null : picked
    openStick(finger)
  }
}
// The thumb lifted again without a push. On a thing in reach that was a
// tap: use it. No trip ever starts on this side. A thumb that regrips or
// changes its mind lands on a far thing as easily as on bare floor, however
// far from the resting mark, and a trip is a run. A thing he could have run
// to says why.
function tapped({ picked }) {
  // Not while another finger holds a pour, a pass or a chore.
  if (action !== null && action !== 'latch') return
  const chosen = picked && within(night, picked)
  if (!chosen) {
    if (picked && !trip && begin(night, { obj: picked })) night.note('Podejdź bliżej.', 0.8)
  } else if (timed(actionFor(night, chosen), chosen)) night.note('Przytrzymaj dłużej.', 1.1)
  else act(chosen, null)
}
// A thumb just beside the action button meant the button.
function buttonBeside(point) {
  let found = null,
    least = 30
  for (const button of [useButton, dashButton]) {
    const gap = outside(point.x, point.y, button.getBoundingClientRect())
    if (gap < least) {
      least = gap
      found = button
    }
  }
  return found
}
function track(e) {
  const touch = e.pointerType === 'touch'
  const finger = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), travel: 0, touch }
  fingers.set(finger.id, finger)
  return finger
}
function lift(source, cancel = false) {
  if (action !== source) return
  action = null
  if (!active()) return
  if (cancel) night.release()
  else night.lift()
}
const moveKeys = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
const steering = (k) => moveKeys.includes(k)
document.addEventListener('keydown', (e) => {
  if (!e.repeat) down.add(e.code)
  if (e.metaKey || e.ctrlKey || e.altKey || paused() || camera?.active) return
  const k = e.code
  if (!$('countIn').hidden && ['Enter', 'Space', 'KeyE'].includes(k)) {
    e.preventDefault()
    if (!e.repeat) $('countIn').click()
    return
  }
  // Space and Enter tilt the mug. Held through the last gulp or after a click, their
  // repeats must not press the ending's first button or the one that kept focus.
  if (e.repeat && mode !== 'menu' && [' ', 'Enter'].includes(e.key)) e.preventDefault()
  if (night?.looking && mode === 'play' && !opening && !eventCard) {
    if (k === 'Escape' || k === 'KeyE' || moveKeys.includes(k)) {
      e.preventDefault()
      if (!e.repeat) {
        night.looking = false
        if (moveKeys.includes(k)) keys.add(k)
      }
    }
    if (k !== 'KeyM' && k !== 'KeyF') return
  }
  const key = /^(Digit|Numpad)\d$/.test(k) ? k.at(-1) : e.key
  if (opening || eventCard) {
    if (k === 'KeyM') $('audio').click()
    if (k === 'KeyF') $('screen').click()
    e.preventDefault()
    // A key already going down when the call comes must not answer it unread.
    if (e.repeat) return
    if (opening) {
      if (!night.eks && typedAhead(kept, key)) kept.push(key)
      return
    }
    if (['Enter', 'NumpadEnter', 'KeyE', 'Space', 'Escape'].includes(k)) dismiss()
    else if (!night.eks && /^\d$/.test(key)) {
      dismiss()
      ritualKey(night, key)
    } else if (!night.eks && moveKeys.includes(k)) {
      // The page clock is already running behind the band. Setting off answers the call.
      dismiss()
      keys.add(k)
    }
    return
  }
  if (mode === 'play' && inRitual() && !['Escape', 'KeyM', 'KeyF', 'Tab'].includes(k)) {
    e.preventDefault()
    if (!e.repeat) {
      if (night.fiducit) pitchKey(night, k, true)
      else ritualKey(night, key)
    }
    return
  }
  if (mode === 'play' && choosingVerse() && k !== 'Escape') {
    if (!e.repeat) ritualKey(night, key)
    if (e.key !== 'Tab' && !['Enter', ' '].includes(e.key)) e.preventDefault()
    return
  }
  if (night?.cantus?.open) {
    // Let keyboard users activate the focused title, tab or back button.
    if (k === 'Tab' || (['Enter', 'NumpadEnter', 'Space'].includes(k) && e.target.matches?.('#volume button'))) return
  }
  if (active() && (moveKeys.includes(k) || k === 'Space' || k === 'KeyE')) e.preventDefault()
  // A pause or a call drops the keys. Only the last key pressed repeats, so its next repeat
  // restores all directions that are still held.
  if (e.repeat && steering(k) && active() && !night.cantus?.open)
    for (const code of down) if (steering(code)) keys.add(code)
  if (e.repeat) return
  if (active() && night.eks?.active && (k === 'Space' || k === 'Enter')) {
    e.preventDefault()
    night.gulp()
    return
  }
  if (!garden && active() && ritualKey(night, key)) {
    e.preventDefault()
    return
  }
  if (k === 'KeyM') $('audio').click()
  if (k === 'KeyF') $('screen').click()
  if (k === 'Escape' && mode === 'play') {
    e.preventDefault()
    if (garden) goInside()
    else pause()
    return
  }
  if (!active()) return
  keys.add(k)
  if (k === 'Space') requestDash()
  if (k === 'KeyQ' && night.team) pass(night)
  if (k === 'KeyE') press('use')
})
document.addEventListener('keyup', (e) => {
  pitchKey(night, e.code, false)
  keys.delete(e.code)
  down.delete(e.code)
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
$('tickets').onpointerdown = e => {
  const seat = e.target.closest('[data-guest]')?.dataset.guest
  if (seat==null || !night?.team || !active() || e.button !== 0) return
  const guest = night.people[Number(seat)]
  if (!guest?.order) return
  e.preventDefault()
  canvas.setPointerCapture(e.pointerId)
  const chosen = recipes[e.target.closest('[data-guest]').dataset.recipe] || guest
  pointAt(track(e), chosen, chosen)
}
$('tags').onpointerdown = (e) => {
  if (!active() || e.button !== 0 || !e.target.dataset.recipe) return
  e.preventDefault()
  // Keep capture on the canvas. A tap label disappears during the pour.
  canvas.setPointerCapture(e.pointerId)
  cursor = null
  const fixture = stationFor(e.target)
  if (canThrow(night)) return throwSnow(night, { point: fixture })
  if (steeringSide(e)) steerOrPoint(track(e), fixture, fixture)
  else pointAt(track(e), fixture, fixture)
}
// Start a stick under a thumb. It rests there until the thumb pushes.
function plant(id, x, y) {
  joystick = { id, tx: x, ty: y, ...createStick(x, y, stickRadius(innerWidth, innerHeight)) }
  drawStick()
}
// While a call is on screen the room takes two things from a finger. A thumb
// on the steering side gets a stick that waits under it. And a press sets off
// on a page call that has opened, which answers it.
function pressDuringCall(e) {
  if (e.button !== 0) return
  const setOff = pageOpen()
  const thumb = steeringSide(e) && !joystick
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
  if (garden || foyer) {
    canvas.setPointerCapture(point.id)
    if (steeringSide(e) && !joystick) {
      track(e)
      plant(point.id, point.x, point.y)
    } else if (e.button === 0 || e.button === 2) orbit = { ...point, moved: false }
    return
  }
  if (e.button === 1) {
    Object.assign(night.p, { elevation: 0, zoom: 1 })
    recentre = true
    cursor = null
    return
  }
  if (e.button === 2) {
    recentre = false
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
  // Wait for release so a steering thumb never throws on contact.
  if (canThrow(night)) {
    const finger = track(e)
    if (steeringSide(e) && !joystick) openStick(finger)
    else finger.pan = finger.touch
    finger.snow = outside(finger.x, finger.y, $('stickHome').getBoundingClientRect()) >= 12 || !finger.touch
    return
  }
  if (steeringSide(e)) {
    steerOrPoint(track(e), room.pick(night, point))
    return
  }
  // Near misses must never trigger a dash.
  const button = e.pointerType === 'touch' && buttonBeside(point)
  if (button) {
    if (button === useButton) useButton.onpointerdown(e)
    return
  }
  if (e.pointerType === 'mouse') cursor = point
  const finger = track(e)
  const picked = room.pick(night, point)
  if (!finger.touch || night.cantus?.open) return pointAt(finger, picked)
  // Even a swipe starting on a guest can turn the camera. Wait for a tap
  // or a deliberate hold before committing to a target under this thumb.
  finger.pan = true
  finger.picked = picked
  finger.floor = !picked
}
function drawStick() {
  stickRing.hidden = !joystick
  if (!joystick) return
  stickRing.style.left = joystick.x + 'px'
  stickRing.style.top = joystick.y + 'px'
  stickRing.style.setProperty('--reach', joystick.radius + 'px')
  stickRing.firstElementChild.style.transform = 'translate(' + joystick.knobX + 'px,' + joystick.knobY + 'px)'
}
canvas.onpointermove = (e) => {
  const finger = fingers.get(e.pointerId)
  if (finger) finger.travel = Math.max(finger.travel, Math.hypot(e.clientX - finger.x, e.clientY - finger.y))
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
  if (finger?.pan && !isTap(0, finger.travel, true)) {
    fingers.delete(finger.id)
    if (!orbit) orbit = finger
  }
  if (e.pointerId === orbit?.id) {
    const dx = e.clientX - orbit.x,
      dy = e.clientY - orbit.y
    if (!orbit.moved && Math.abs(dx) + Math.abs(dy) < 5) return
    orbit.moved = true
    if (garden) garden.windowShot = false
    recentre = false
    const p = (garden || night).p
    p.orbit = angle(p.orbit - 0.006 * dx)
    if (!garden) p.elevation = clamp(p.elevation + dy * 0.004, -0.21, 0.32)
    orbit.x = e.clientX
    orbit.y = e.clientY
    return
  }
  if (e.pointerType === 'mouse') cursor = { x: e.clientX, y: e.clientY }
  // A thumb that pushes after all gets the stick back, and the hold is off.
  if (finger?.held && action === finger.id && finger.travel > 0.5 * stickRadius(innerWidth, innerHeight)) {
    finger.held = false
    lift(finger.id, true)
    openStick(finger)
  }
  if (e.pointerId !== joystick?.id) return
  moveStick(joystick, e.clientX, e.clientY)
  joystick.pushed ||= !resting(joystick)
  drawStick()
}
canvas.onpointerleave = () => (cursor = null)
// A press may open the viewfinder or book under this thumb. Suppress the
// follow-up click on whatever button appeared in the same spot.
useButton.addEventListener('touchstart', e => e.preventDefault(), { passive: false })
useButton.onpointerdown = (e) => {
  if (!active()) return
  e.preventDefault()
  useButton.setPointerCapture(e.pointerId)
  useButton.classList.add('pressed')
  if (useButton.dataset.state === 'idle' && !reduced)
    useButton.animate({ translate: ['0', '-5px', '5px', '0'] }, { duration: 170 })
  press(e.pointerId)
}
// Keep a short tap even if it ends between frames. Held bursts read the latest heading.
function requestDash() {
  const world = garden || foyer || night
  if (!active() || dash || world.t < world.p.nextDash) return
  const direction = movement()
  if (direction.x || direction.forward) dash = direction
}
dashButton.onpointerdown = (e) => {
  if (e.button !== 0 || !active()) return
  e.preventDefault()
  if (dashPointer !== null) return
  dashPointer = e.pointerId
  dashButton.setPointerCapture(e.pointerId)
  requestDash()
}
useButton.oncontextmenu = dashButton.oncontextmenu = (e) => e.preventDefault()
dashButton.onlostpointercapture = (e) => { if (dashPointer === e.pointerId) dashPointer = null }
function endPointer(e) {
  if (dashPointer === e.pointerId) dashPointer = null
  if (night?.eks?.active && (e.target === canvas || e.target === useButton)) night.gulp(false)
  if (e.target === useButton) useButton.classList.remove('pressed')
  if (e.pointerId === orbit?.id) {
    if (active() && !orbit.moved && e.type === 'pointerup') {
      if (garden) gardenTap(orbit)
      else if (foyer) foyerTap(orbit)
      else if (night.charge) lift(action, true)
      else if (night.pouring < 0) night.discard('set')
    }
    orbit = null
  }
  const finger = fingers.get(e.pointerId)
  fingers.delete(e.pointerId)
  const quick =
    !!finger && e.type === 'pointerup' && active() && isTap(performance.now() - finger.at, finger.travel, finger.touch)
  if (quick && finger.pan && finger.picked) pointAt(finger, finger.picked)
  if (e.pointerId === joystick?.id) {
    const still = quick && !joystick.pushed && !finger.used
    joystick = null
    drawStick()
    if (still) {
      if (garden) gardenTap(finger)
      else if (foyer) foyerTap(finger)
      else if (finger.snow) throwAt(finger)
      else tapped(finger)
    }
  } else if (quick && finger.snow) throwAt(finger)
  else if (quick && finger.floor) walkTo(finger)
  // A tap on a chore is the whole chore. Only a real hold ends when it lifts.
  // A toast stays a hold, so that no stray tap accepts one more glass.
  const chore = quick && action === e.pointerId && night.recovery
  if (chore && !timed(actionFor(night, chore), chore)) action = 'latch'
  lift(e.pointerId, e.type !== 'pointerup')
}
// Holding the mouse anywhere still works like holding E: for a pour, a pass
// or a chore in reach. A pour or a pass at the end of a trip starts once
// the finger that sent the fuks there has clearly stayed down.
function heldPointers(now) {
  for (const finger of fingers.values()) {
    if (finger.pan && finger.picked && now - finger.at >= 250) {
      finger.pan = false
      pointAt(finger, finger.picked)
    }
    if (!finger.floor || finger.touch || finger.asked || now - finger.at < 250) continue
    finger.asked = true
    if (!actionFor(night, night.aim)?.hold) continue
    finger.floor = false
    press(finger.id, finger)
  }
  // A thumb that lands on a thing in reach and keeps still means the thing.
  // A pass, a pour or a chore that begins this way closes the stick.
  const still = joystick && !joystick.pushed && fingers.get(joystick.id)
  if (still?.picked && !still.rested && now - still.at >= 250) {
    still.rested = true
    const chosen = within(night, still.picked)
    still.used = !!chosen && !!actionFor(night, chosen)
    if (still.used) press(still.id, null, still.picked)
    if (action === still.id) {
      still.held = true
      joystick = null
      drawStick()
    }
  }
  if (!armed) return
  const finger = fingers.get(armed.pointer)
  if (finger && now - finger.at < 450) return
  const chosen = finger && action === null && within(night, armed.obj)
  if (chosen) commit(chosen, finger.id)
  armed = null
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(type, endPointer)
function blurGame() {
  // Keys let go in another window never send their keyup here.
  if (channel?.local && !document.hidden) return
  down.clear()
  if (remote) { keys.clear(); return }
  if ((active() || night?.looking || choosingVerse() || inRitual()) && !paused()) pause()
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
  const previousRitual = inRitual()
  const step = 1 / 90
  accumulated += dt
  const staged = onStage(night),
    lead = arriving(night, staged)
  while (accumulated + 1e-10 >= step) {
    // Without input a call covers the screen. A trip still slows down behind it.
    if (input && !input.dash && (input.x || input.forward) && (dashPointer !== null || keys.has('Space'))) input.dash = true
    night.tick(step, trip ? pilot(input || { x: 0, forward: 0 }, step) : input)
    accumulated -= step
    if (input) dash = input.dash = false
    const reply = !night.lesson && !night.afterparty && challenge.tick(night)
    if (reply) replyCard = reply
    if (!previousRitual && inRitual()) {
      resetInput()
      trip = null
      if (night.fiducit) {
        quietRoom()
        quietFoley()
        quietWall()
        rush.reset()
        for (const clip of Object.values(sound)) if (!clip.loop) clip.pause()
        fx('gasp', 0.62)
      }
      accumulated = 0
      break
    }
    // A call that begins or finishes its beat gets the next frame to itself,
    // however many ticks a slow display had saved up.
    const moment = onStage(night)
    if (moment !== staged || arriving(night, moment) !== lead) {
      accumulated = 0
      break
    }
  }
}

// A manual direction takes over immediately from a tapped destination.
function pilot(manual, step) {
  if (trip.toast && (trip.toast !== night.offer || !trip.toast.accepted)) halt(night, trip)
  if (manual.dash || manual.x || manual.forward) {
    if (trip.toast) trip.toast.accepted = false
    halt(night, trip)
  }
  const auto = steer(night, trip, step)
  if (auto) return auto
  landed = trip
  trip = null
  return manual
}
function movement() {
  const held = (a, b) => keys.has(a) || keys.has(b)
  return screenMotion(
    (garden || night).p,
    held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + (joystick?.dx || 0),
    held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') - (joystick?.dy || 0),
  )
}
function advance(dt) {
  const input = movement()
  if (dash) input.dash = dash
  simulate(dt, input)
  if (!night.lesson && walkingOut(night, input) && canSign(night) && !night.drinking) return goOutside()
  if (landed) {
    const done = landed
    landed = null
    arrive(done)
  }
}
$('passDrink').onclick = () => {
  if (remote) remote.handoff()
  else if (active() && night.team) pass(night)
}
function join(connection, guest) {
  channel = connection
  const i = guest ? 1 : 0
  const tag = $('playerTag')
  tag.hidden = false
  tag.dataset.seat = String(i+1)
  tag.textContent = edition.cast?.[i].name || words.player + ' ' + (i+1)
  $('passDrink').textContent = (touch() ? '' : guest && channel.local ? '. ↗ ' : 'Q ↗ ') + words.toss
  if (guest) {
    night = new Night(fx)
    night.second = true
    night.partner = new Night()
    night.helper = night.partner.p
    night.visible = new Set()
    night.frozen = true
    remote = partnerControls(channel,()=>night,room,menu)
    channel.reset = remote.reset
    channel.onData = (state,frozen) => {
      if (connection !== channel) return
      if (connection.local) {
        if (night.partner !== state) night = secondView(state)
        night.frozen = frozen
      } else if (!receive(night,state)) return connection.fail()
      synced = true
    }
    started = true
    if (!channel.local) { unlockClips(); spatialSound() }
    show('play')
    if (channel.local) { muted = true; mix() }
    if (channel.local) $('pause').onclick = channel.togglePause
    else {
      $('pause').onclick = menu
      $('pause').setAttribute('aria-label',words.leave)
      $('pause').title = words.leave
    }
    return
  }
  channel.reset = () => { keys.clear(); down.clear(); resetInput() }
  channel.pause = onlyPause => {
    if (modal.open && !onlyPause && modal.dataset.panel === 'pause') resume()
    else if (!paused()) pause()
  }
  channel.ritual = () => paused() || camera?.active || opening || eventCard || inRitual() || choosingVerse() || night?.cantus?.open || night?.eks?.active
  channel.onData = cmd => {
    lastCommand = performance.now()
    const team = night?.team
    if (!team) return
    if (blocked()) return team.stop()
    team.input(cmd)
  }
  play()
}
function blocked() {
  return paused() || document.hidden || !night?.team || mode !== 'play' || night.phase !== 'play' ||
    !$('countIn').hidden || !!(garden || crossing || foyer || camera?.active || eventCard || night.fiducit)
}
function frame(now) {
  requestAnimationFrame(frame)
  if (channel && !remote && night?.team) {
    const frozen = blocked()
    if (frozen || (!channel.local && now - lastCommand > 1250)) night.team.stop()
    if (now - lastSync >= (channel.local ? 0 : frozen ? 220 : 40)) {
      lastSync = now
      if (channel.local) channel.send(night,frozen)
      else channel.send(snapshot(night,frozen))
    }
  }
  if (document.hidden || paused()) return
  const dt = clamp((now - lastFrame) / 1000, 0, 0.32)
  if (remote) {
    remote.render(now)
    if (synced) {
      const aim = room.frame(dt,night)
      hud(aim)
      ambience()
    }
    lastFrame = now
    return
  }
  if (mode === 'play') {
    if (countIn(night, dt, reduced)) {
      room.frame(dt, night)
      lastFrame = now
      return
    }
    if (night.phase === 'finished') {
      knock(night, midnightBeat, midnightBeat + dt)
      midnightBeat += dt
      room.frame(dt, night)
      if (midnightBeat >= 3.35) finish()
      lastFrame = now
      return
    }
    if (camera.active) {
      camera.frame(dt)
      lastFrame = now
      return
    }
    if (garden || foyer || crossing) {
      if (crossing) crossThreshold(dt)
      else if (garden) walkGarden(dt)
      else walkFoyer(dt)
      lastFrame = now
      return
    }
    // The keys steer relative to the camera. Swing it back at a pace a running fuks
    // can follow, as a drag would, so a reset does not wrench him into a skid.
    if (recentre) {
      night.p.orbit -= Math.sign(night.p.orbit) * Math.min(Math.abs(night.p.orbit), dt * 4)
      recentre = night.p.orbit !== 0
    }
    // How fast the room moves on screen. The beat that opens an eks or a page
    // call plays in slow motion. An eks then holds still until it is answered.
    // Pagina keeps its clock, behind the summons and behind the open book alike.
    let pace = 1
    if (opening) {
      if (!reduced) pace = leadPace(night, opening)
      simulate(dt * pace)
    } else if (eventCard && eventCard === night.eks) pace = 0
    else if (eventCard || (night.cantus?.open && !night.eks) || choosingVerse() || inRitual()) simulate(dt)
    else {
      if (action !== null && !night.charge && !night.recovery && night.pouring < 0) action = null
      heldPointers(now)
      // Both a hold and arrival at the tripod can open the viewfinder here.
      // Don't paint the regular room over its first frame.
      if (garden || camera.active) return
      if ((!reduced || night.challenge) && night.t < night.slowUntil && !night.cantus) pace = 0.52
      advance(dt * pace)
      if (garden || camera.active) return
    }
    if (night.lesson?.start <= night.t) {
      play()
      return
    }
    if (night.phase === 'play' && !night.afterparty && pace < 1) {
      night.unscaled += Math.max(0, dt * (1 - pace))
      night.closingTime()
      if (night.phase === 'finished') replyCard = challenge.tick(night) || replyCard
    }
    // Real time, not game time: the camera and the room's voice follow the
    // summons in and out even while the beat slows or stops the clock.
    const summoned = !!(opening || eventCard)
    hush += (Number(summoned) - hush) * (1 - Math.exp(-dt * (summoned ? 4.5 : 7)))
    if (!summoned && hush < 0.003) hush = 0
    room.lookTo(caller, smooth(hush))
    const aim = room.frame(dt * pace, night, cursor, null, trip)
    if (replyCard) {
      album.reply(replyCard)
      replyCard = null
    }
    if (!night.lesson) album.observe(night)
    const blur = reduced ? 0 : [0, 0.15, 0.22, 2.4, 4.2][night.impairment]
    // Step the room back behind a summons, the open songbook and the lyric question.
    const aside = summoned || (night.cantus?.open && !night.eks) || choosingVerse() || inRitual()
    const tone = [blur ? 'blur(' + blur + 'px)' : '', aside ? 'saturate(0.7) brightness(0.84)' : '']
    const filter = night.t > night.lostAt ? 'grayscale(1) contrast(1.25) brightness(.78)' : tone.join(' ').trim()
    if (canvas.style.filter !== filter) canvas.style.filter = filter
    if (!night.afterparty && !night.fiducit && night.elapsed < duration - 3) rush.update(night, audioContext, muted, reduced)
    hud(aim)
    if (night.phase === 'play') announce()
    ambience()
    if (night.phase === 'lost') finish()
    else if (night.phase === 'finished') {
      resetInput()
      opening = eventCard = null
      night.looking = false
      night.closing = 3
      const master = night.people[0]
      Object.assign(master, { x: master.seatX, z: master.seatZ, present: true, stand: true, roaming: null, blocking: false })
      room.lookTo(null, 0)
      rush.reset()
      quietWall()
      quietRoom()
      quietFoley()
      choirUntil = 0
      for (const clip of Object.values(sound)) if (!clip.loop || clip === sound.nalewanie) clip.pause()
      canvas.style.filter = ''
      document.body.classList.add('closing')
      document.body.classList.remove('inMirror')
      $('mirrorTools').hidden = true
      summons.hidden = true
    }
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
    $('tutorial').disabled = $('play').disabled = true
    problem('Przywracanie obrazu…')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    room.frame(0, garden || night)
    $('tutorial').disabled = $('play').disabled = false
    $('problem').hidden = true
  })
  room.frame(0, null)
  $('tutorial').disabled = $('play').disabled = false
} catch (err) {
  console.error(err)
  problem('Gra wymaga przeglądarki z obsługą WebGL 2.')
}
menu()
if (room) challenge.setup(play, album.savedRolls())
extensions({ play, menu, problem, storageProblem, gallery, join, muted:()=>muted })
if (embedded) {
  try {
    if (parent.location.origin === location.origin) parent.localSeats?.(window, room ? join : null)
  } catch { /* Cross-origin frames cannot become local players. */ }
}
requestAnimationFrame(frame)
