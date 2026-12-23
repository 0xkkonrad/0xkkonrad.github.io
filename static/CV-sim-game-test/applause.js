// Short, staggered bursts for individual hands. Share the noise sample
// across tables. Only a new streak schedules audio.
let noise
const active = new Set()
function play(node, gain, start, end, filter) {
  if (filter) node.connect(filter).connect(gain)
  else node.connect(gain)
  gain.connect(node.context.destination)
  active.add(node)
  node.onended = () => active.delete(node)
  node.start(start)
  node.stop(end)
}
export function quietRoom() {
  for (const voice of active) voice.stop()
  active.clear()
}

export function crowd(ctx, cue, tables) {
  if (ctx?.state !== 'running') return
  const at = ctx.currentTime
  if (cue === 'almost') {
    // A downward third, with slightly different voices around the room.
    for (const hz of [168, 205, 247]) {
      const voice = ctx.createOscillator(),
        gain = ctx.createGain()
      voice.type = 'triangle'
      voice.frequency.setValueAtTime(hz, at)
      voice.frequency.exponentialRampToValueAtTime(hz * 0.74, at + 0.54)
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.linearRampToValueAtTime(0.039, at + 0.12)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.61)
      play(voice, gain, at, at + 0.62)
    }
    return
  }
  if (!noise) {
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  const breath = cue === 'gasp'
  for (let beat = 0; beat < (breath ? 1 : 3); beat++) {
    for (let i = 0; i < (breath ? 2 : 2 + tables); i++) {
      const t = at + beat * 0.32 + Math.random() * 0.042
      const end = t + (breath ? 0.23 : 0.105)
      const burst = ctx.createBufferSource(),
        gain = ctx.createGain(),
        filter = ctx.createBiquadFilter()
      burst.buffer = noise
      burst.playbackRate.value = 0.84 + Math.random() * 0.31
      filter.type = 'bandpass'
      filter.frequency.value = (breath ? 800 : 1200) + Math.random() * 950
      if (breath) filter.frequency.linearRampToValueAtTime(3200, end)
      filter.Q.value = 0.8
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.linearRampToValueAtTime(breath ? 0.18 : 0.31, t + (breath ? 0.085 : 0.004))
      gain.gain.exponentialRampToValueAtTime(0.0001, end)
      play(burst, gain, t, end, filter)
    }
  }
}
