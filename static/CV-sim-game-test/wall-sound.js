// A single local recording sheet, decoded once on the first user gesture.
// Start times and lengths in seconds include quiet margins for MP3 padding.
const table = [
  [0, 0.45],
  [0.5, 0.43],
]
const gulps = [
  [2.4, 0.49],
  [2.95, 0.64],
  [3.65, 0.66],
  [4.35, 0.85],
]
const laughter = [5.25, 2.73]
const roll = [1, 1.33]
let sheet, loading
const active = new Set()

export function prepareWall(ctx) {
  if (loading) return
  loading = fetch('./assets/eks-hall.mp3')
    .then((r) => r.arrayBuffer())
    .then((data) => ctx.decodeAudioData(data))
    .then((buffer) => {
      sheet = buffer
    })
    .catch(() => {
      loading = null
    }) // Existing room cues remain available offline.
}

export function quietWall() {
  for (const voice of active) voice.stop()
  active.clear()
}

function hit(ctx, [start, length], gain, pan, pitch, delay = 0) {
  const voice = ctx.createBufferSource()
  const level = ctx.createGain()
  const place = ctx.createStereoPanner()
  voice.buffer = sheet
  voice.playbackRate.value = pitch
  level.gain.value = gain
  place.pan.value = pan
  voice.connect(level).connect(place).connect(ctx.destination)
  active.add(voice)
  voice.onended = () => {
    active.delete(voice)
    voice.disconnect()
    level.disconnect()
    place.disconnect()
  }
  voice.start(ctx.currentTime + delay, start, length)
}

// Use real alternate takes. Small differences between tables are cosmetic
// and never consume the challenge seed or change the player's target.
export function wallSound(ctx, e, key, volume, index) {
  if (!sheet || ctx?.state !== 'running' || !e?.active) return false
  if (key === 'knock') {
    const side = index % 2 ? 1 : -1
    const pitch = 0.89 + Math.random() * 0.2
    hit(ctx, table[index % 2], volume * 0.49, side * 0.46, pitch)
    if (e.hits >= 1) hit(ctx, table[(index + 1) % 2], volume * 0.27, -side * 0.68, pitch * 1.12, 0.045 + 0.05 * Math.random())
    if (e.hits >= 3 && index % 2) hit(ctx, table[0], volume * 0.28, 0.06, 0.83, 0.19)
  } else if (key === 'roll') {
    hit(ctx, roll, volume * 0.62, 0.29, 1, 0.14)
    hit(ctx, roll, volume * 0.37, -0.54, 1.13, 0.23)
  } else if (key === 'gulp') {
    hit(ctx, gulps[(index - 1) % gulps.length], 0.57 * volume, 0, index === 5 ? 0.78 : 1)
  } else if (key === 'laugh' && e.misses === 1 && e.hits < 5) {
    hit(ctx, laughter, volume * 0.92, -0.18, 0.98 + Math.random() * 0.07)
  } else return false
  return true
}
