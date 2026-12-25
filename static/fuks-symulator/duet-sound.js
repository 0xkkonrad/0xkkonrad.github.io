import { breath, noteSeconds } from './fiducit.mjs'

// A steady voiced vowel from each of the two room recordings. Average several
// cycles to keep the voices distinct without a repeated laugh or a loop click.
let loading, duet
const vowels = []
export function prepareVoices(ctx) {
  if (loading) return
  loading = true
  const samples = [['laugh', 0.26, 343], ['chuckle', 1.21, 242]]
  samples.forEach(async ([file, middle, hz], i) => {
    try {
      const response = await fetch('./assets/' + file + '.mp3')
      const audio = await ctx.decodeAudioData(await response.arrayBuffer())
      const pcm = audio.getChannelData(0)
      const period = audio.sampleRate / hz
      const vowel = ctx.createBuffer(1, Math.round(period), audio.sampleRate)
      const wave = vowel.getChannelData(0)
      for (let j = 0; j < wave.length; j++)
        for (let k = -4; k < 4; k++) wave[j] += pcm[Math.round(middle * audio.sampleRate + k * period + j)]
      const peak = Math.max(...wave.map(Math.abs))
      if (peak < 0.001) return
      for (let j = 0; j < wave.length; j++) wave[j] /= peak
      vowels[i] = vowel
    } catch {
      // The visual cue and a soft fallback tone also work with missing assets.
    }
  })
}

function falsetto(ctx, vowel) {
  const src = vowel ? ctx.createBufferSource() : ctx.createOscillator()
  if (vowel) {
    src.buffer = vowel
    src.loop = true
  } else src.type = 'triangle'
  const gain = ctx.createGain()
  gain.gain.value = 0
  const mouth = ctx.createBiquadFilter()
  mouth.type = 'lowpass'
  src.connect(mouth).connect(gain).connect(ctx.destination)
  src.start()
  return (pitch, loudness, age) => {
    const now = ctx.currentTime
    const hz = 380 * 2 ** (0.7 * pitch)
    if (vowel) src.playbackRate.setTargetAtTime(hz * vowel.duration, now, 0.014)
    else src.frequency.setTargetAtTime(hz, now, 0.014)
    // Fi-du-ciiiiit. Short syllables followed by the sustained high vowel.
    const u = age > 0.14 && age < 0.34
    mouth.frequency.setTargetAtTime(u ? 850 : 3100, now, 0.012)
    const gap = Math.abs(age - 0.14) < 0.025 || Math.abs(age - 0.34) < 0.035
    gain.gain.setTargetAtTime(gap ? 0 : loudness, now, 0.012)
    if (age === null) src.stop(now + 0.06)
  }
}

export function singVoices(ctx, f, time) {
  const age = f && time - f.at - breath
  if (!ctx || !f || age < 0 || age >= noteSeconds || f.result !== null) {
    if (duet) for (const voice of duet) voice(0, 0, null)
    duet = null
    return
  }
  duet ??= [falsetto(ctx, vowels[0]), falsetto(ctx, vowels[1])]
  duet[0](f.other, 0.16, age)
  duet[1](f.together ? f.other : f.voice, f.held ? 0.17 : 0, age)
}
