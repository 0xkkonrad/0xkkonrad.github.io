// Filtered noise for the canopy, a brief lower flutter in a gust and a
// sharper crunch on gravel. One loop per visit, stopped on pause or exit.
// Gaudeamus igitur, whistled by the pair above the pavilion.
const song = [0, null, null, 7, 7, null, 4, null, null, 7, 7, null, 0, 2, 4, 5, 4, 4, 2]
function whistle(ctx, note) {
  const voice = ctx.createOscillator(), envelope = ctx.createGain()
  const t = ctx.currentTime, hz = 1046.5 * 2 ** (note / 12)
  voice.frequency.setValueAtTime(hz * 0.9, t)
  voice.frequency.exponentialRampToValueAtTime(hz, t + 0.035)
  envelope.gain.setValueAtTime(0, t)
  envelope.gain.linearRampToValueAtTime(0.055, t + 0.025)
  envelope.gain.exponentialRampToValueAtTime(0.0001, t + 0.29)
  voice.connect(envelope).connect(ctx.destination)
  voice.start(t)
  voice.stop(t + 0.3)
  return voice
}
// The first walk has its own clock. Borrow a recording without starting
// a song event or moving the hall's playback position.
let songBuffer
function voicesInside(ctx, visit, walk) {
  songBuffer ??= fetch('./assets/clips/hejze-bracia.mp3')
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
    sound = { leaves, flag, water, step, last: walk.t, stop: () => { noise.stop(); sound.voice?.stop() } }
    if (walk.arrival) voicesInside(ctx, sound, walk)
  }
  const beat = Math.floor((walk.t - walk.bellAt - 0.65) / 0.185)
  if (beat !== sound.beat && song[beat] != null) sound.voice = whistle(ctx, song[beat])
  sound.beat = beat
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
