import { translate } from './localize.js'
import { clockLeft, duration } from './evening.mjs'

// Advance the count-in on the display clock, before the first simulation tick.
const signal = document.getElementById('serviceSignal')
const clock = document.querySelector('.clock time')
const intro = document.getElementById('countIn')
const amount = intro.querySelector('time')
const number = intro.querySelector('strong')
const strikes = [.15, .95, 1.75]
let lastSecond, startAt, flight

export function resetCeremony() {
  flight?.cancel()
  flight = null
  intro.hidden = signal.hidden = true
  document.body.classList.remove('closing')
  clock.classList.remove('urgent')
  startAt = lastSecond = undefined
}
export function lineUp(n) {
  if (n.lesson) return
  intro.hidden = false
  amount.textContent = clockLeft(n.elapsed)
  number.textContent = ''
  startAt = 0
}
export function countIn(n, dt, reduced) {
  if (intro.hidden) return false
  startAt += dt
  if (startAt >= 2.65) {
    intro.hidden = true
    return false
  }
  const beat = Math.floor(startAt / .72)
  const next = beat < 3 ? String(3 - beat) : 'Start!'
  if (number.textContent !== next) {
    number.textContent = next
    n.effect(beat === 3 ? 'serviceBell' : 'countTick', .65)
    if (!reduced) number.animate([{ transform: 'scale(1.24)', opacity: .6 }, { transform: 'scale(1)', opacity: 1 }], 210)
    if (beat === 3 && !reduced) {
      const from = amount.getBoundingClientRect(), to = clock.getBoundingClientRect()
      const dx = to.x + to.width / 2 - from.x - from.width / 2
      const dy = to.y + to.height / 2 - from.y - from.height / 2
      flight = amount.animate([{ transform: 'none' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + to.height / from.height + ')' }],
        { duration: 410, easing: 'ease-in-out', fill: 'forwards' })
    }
  }
  return true
}
export function closingClock(n) {
  if (n.afterparty) return
  const left = duration - n.elapsed
  const second = Math.ceil(left)
  n.closing = left <= 3 ? 3 - left : undefined
  clock.classList.toggle('urgent', second <= 15)
  if (second !== lastSecond) {
    if (second <= 15 && second > 0) n.effect('countTick', second <= 3 ? 1 : .62)
    if (second === 60 && n.preset?.seconds !== 60) n.effect('serviceBell')
    lastSecond = second
  }
  // The ten numerals stay translucent so the player can finish a pass underneath.
  const minute = second <= 60 && second > 57 && n.preset?.seconds !== 60
  const orders = second <= 30 && second > 27
  const count = second <= 10 && second > 0
  signal.toggleAttribute('hidden', n.phase !== 'play' || !(minute || orders || count))
  if (signal.hidden) return
  const title = count ? String(second) : translate(minute ? 'Ostatnia minuta' : 'Ostatnie zamówienia')
  if (signal.lastElementChild.textContent === title) return
  signal.dataset.state = count ? 'countdown' : 'call'
  signal.lastElementChild.textContent = title
  signal.firstElementChild.textContent = orders ? 'Prezydium' : ''
}

// Trigger every impact crossed by this frame, including on slow phones.
export function knock(n, before, now) {
  if (before === 0) {
    const farewell = n.soaked ? 'Suszymy fraki!' : n.broken ? 'Za szkło płacę ja!' :
      n.asked && n.sung === n.asked ? 'Fuksie, bis!' : 'Fuksie, siadaj z nami!'
    signal.dataset.state = 'speech'
    signal.firstElementChild.textContent = 'Olderman'
    signal.lastElementChild.textContent = 'Część oficjalną zamykam. ' + farewell
    signal.hidden = false
  }
  for (const at of strikes) if (before < at && now >= at) n.effect('saber')
  if (before < 2.26 && now >= 2.26) {
    n.effect('applause', 4)
    for (const guest of n.people) guest.applaudUntil = n.t + 1
  }
  n.closing = 3 + now
}

// Layer a quick woody thump and the ringing steel over the recorded knock.
export function strikeSound(ctx, key, volume) {
  if (ctx?.state !== 'running') return
  const tick = key === 'countTick'
  const tones = tick ? [[1060, .055, .065], [1730, .024, .024]] :
    [[121, .38, .32], [232, .26, .21], [1078, .075, .52], [1703, .058, .4], [2731, .042, .21]]
  for (const [frequency, strength, length] of tones) {
    const source = ctx.createOscillator(), gain = ctx.createGain()
    const at = ctx.currentTime
    source.frequency.value = frequency
    if (frequency < 300) source.frequency.exponentialRampToValueAtTime(frequency * .7, at + .095)
    gain.gain.setValueAtTime(.0001, at)
    gain.gain.exponentialRampToValueAtTime(strength * volume, at + .002)
    gain.gain.exponentialRampToValueAtTime(.0001, at + length)
    source.connect(gain).connect(ctx.destination)
    source.start(at)
    source.stop(at + length)
  }
}
