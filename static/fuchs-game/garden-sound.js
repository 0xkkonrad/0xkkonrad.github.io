import { songURL } from './sound.js'
import { concertBeat, concertSeconds } from './garden.mjs'

// Gaudeamus igitur, opening and final cadence in 3/4. Each entry gives the
// eighth-note offset, melody and lower harmony (semitones from D), and vowel.
const song = [
  [0, 0, -8, 'a'], [1.5, -5, -8, 'e'], [2, -5, -8, 'a'], [4, 0, -8, 'u'],
  [6, -3, -7, 'i'], [7.5, -3, -7, 'i'], [8, -3, -7, 'u'],
  [12, -1, -5, 'u'], [13.5, 0, -5, 'e'], [14, 2, -5, 'e'], [16, -1, -5, 'u'],
  [18, 0, -8, 'u'], [19, 4, -5, 'u'], [20, 0, -8, 'u'],
  [24, 0, -8, 'o'], [25, -1, -5, 'o'], [26, -3, -7, 'a'], [27, 5, -3, 'a'],
  [28, 4, -5, 'e'], [29, 2, -5, 'i'], [30, -5, -8, 'u'], [32, -1, -5, 'u'], [34, 0, -8, 'u'],
]

// Shape three slightly detuned voices with the two strongest vowel resonances.
const vowels = { a: [730, 1100], e: [480, 1850], i: [310, 2110], o: [520, 890], u: [345, 790] }
function singer(ctx, out, detune) {
  const voice = ctx.createOscillator(), level = ctx.createGain()
  voice.type = 'sawtooth'
  voice.detune.value = detune
  level.gain.value = 0
  level.connect(out)
  const mouth = [3, 6].map(q => {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    voice.connect(filter).connect(level)
    return filter.frequency
  })
  voice.start()
  return {
    sing(at, hz, vowel, length) {
      voice.frequency.setTargetAtTime(hz, at, .009)
      mouth.forEach((f, j) => f.setTargetAtTime(vowels[vowel][j], at, .018))
      level.gain.setTargetAtTime(.23, at, .018)
      level.gain.setTargetAtTime(0, at + length * .82, .026)
    },
    stop: () => voice.stop(ctx.currentTime + .04),
  }
}

function concert(ctx, walk) {
  const out = ctx.createGain()
  out.connect(ctx.destination)
  const choir = walk.choirUntil > walk.t ? [-9, 6, 2].map(cents => singer(ctx, out, cents)) : []
  function strike(at, hz, volume, length, slide = 1) {
    const tone = ctx.createOscillator(), env = ctx.createGain()
    tone.frequency.setValueAtTime(hz * slide, at)
    tone.frequency.exponentialRampToValueAtTime(hz, at + .035)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(volume, at + .005)
    env.gain.exponentialRampToValueAtTime(.0001, at + length)
    tone.connect(env).connect(out)
    tone.start(at)
    tone.stop(at + length)
  }
  let note = 0, tap = 4
  return {
    start: walk.concertAt,
    play(age) {
      // Schedule just ahead of the next frame, keeping the dotted rhythm
      // steady on slower phones and the sound tied to the garden clock.
      const start = ctx.currentTime - age
      const next = (age + .32) / concertBeat
      while (note < song.length && song[note][0] <= next) {
        const [tick, pitch, low, vowel] = song[note++]
        const at = Math.max(ctx.currentTime, start + tick * concertBeat)
        const length = (song[note]?.[0] ?? concertSeconds / concertBeat) * concertBeat + start - at
        if (length <= 0) continue
        const hz = 587.33 * 2 ** (pitch / 12)
        strike(at, hz, .14, 1.16)
        strike(at, hz * 2.01, .043, .71)
        strike(at, hz * 2.72, .033, .28)
        if (tick >= 4) strike(at + .034, hz * 2, .052, .33, .9)
        choir.forEach((v, i) => v.sing(at + .014 * i, i === 2 ? 146.83 * 2 ** (low / 12) : hz / 4, vowel, length))
      }
      while (tap <= 34 && tap <= next) {
        const at = start + tap * concertBeat
        if (at >= ctx.currentTime) strike(at, tap % 6 ? 910 : 650, .09, .084, 1.7)
        tap += 2
      }
    },
    stop() {
      out.gain.setTargetAtTime(0, ctx.currentTime, .006)
      choir.forEach(v => v.stop())
    },
  }
}

// The first walk has its own clock. Borrow a recording without starting
// a song event or moving the hall's playback position.
let songBuffer
function voicesInside(ctx, visit, walk) {
  songBuffer ??= fetch(songURL('hejze-bracia'))
    .then(response => response.arrayBuffer())
    .then(data => ctx.decodeAudioData(data))
    .catch(() => null)
  songBuffer.then(buffer => {
    if (!buffer || sound !== visit) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const door = ctx.createBiquadFilter()
    door.type = 'lowpass'
    door.frequency.value = 860
    const gain = ctx.createGain()
    gain.gain.value = 0
    source.connect(door).connect(gain).connect(ctx.destination)
    source.start(0, walk.t % buffer.duration)
    visit.singing = gain.gain
    visit.closeDoor = () => {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.015)
      source.stop(ctx.currentTime + 0.09)
    }
  })
}

// Filtered noise for the canopy, a brief lower flutter in a gust and a
// sharper crunch on gravel. One loop per visit, stopped on pause or exit.
let sound
export function gardenSound(ctx, walk) {
  if (!ctx || !walk) {
    sound?.closeDoor?.()
    sound?.stop()
    sound = null
    return
  }
  if (!sound) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const channel = buffer.getChannelData(0)
    for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    noise.loop = true
    function filter(hz) {
      const band = ctx.createBiquadFilter(),
        level = ctx.createGain()
      band.type = 'bandpass'
      band.frequency.value = hz
      level.gain.value = 0
      noise.connect(band).connect(level).connect(ctx.destination)
      return level.gain
    }
    const water = filter(5800),
      leaves = filter(1200),
      flag = filter(242),
      step = filter(3480)
    noise.start()
    sound = { leaves, flag, water, step, last: walk.t, stop: () => { noise.stop(); sound.concert?.stop() } }
    if (walk.arrival) voicesInside(ctx, sound, walk)
  }
  const age = walk.t - walk.concertAt
  if (sound.concert && (sound.concert.start !== walk.concertAt || age >= concertSeconds)) {
    sound.concert.stop()
    sound.concert = null
  }
  if (age >= 0 && age < concertSeconds) {
    sound.concert ??= concert(ctx, walk)
    sound.concert.play(age)
  }
  const time = ctx.currentTime
  const breeze = 0.5 + 0.5 * Math.sin(walk.t * 1.38)
  sound.leaves.setTargetAtTime(0.021 + 0.039 * breeze, time, 0.3)
  const { x, z } = walk.p
  sound.singing?.setTargetAtTime(0.58 / (1 + 0.018 * (x*x + z*z)), time, 0.15)
  const pool = Math.min(Math.hypot(x, z + 17.5), Math.hypot(Math.abs(x) - 12, z + 15))
  sound.water.setTargetAtTime(0.123 / (1 + 0.16 * pool * pool), time, 0.11)
  sound.flag.setTargetAtTime(((0.46 * breeze ** 6) / (1 + Math.hypot(x, z))) * Math.sin(walk.t * 17) ** 2, time, 0.04)
  if (walk.p.speed > 0.4 && walk.t - sound.last > 0.84 / Math.min(6, walk.p.speed)) {
    sound.last = walk.t
    sound.step.setValueAtTime(0.18, time)
    sound.step.exponentialRampToValueAtTime(0.0001, time + 0.12)
  }
}
