const clips = {}
let audio, bus, timer, lineTimer, cleanup
export function unlock() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  audio.resume().catch(() => {})
}
export function play(id, level = 0.34, loop = false) {
  const clip = (clips[id] ??= new Audio('assets/' + id + '.mp3'))
  clip.volume = level
  clip.loop = loop
  if (!loop) clip.currentTime = 0
  clip.play().catch(() => {})
}
export function stop() {
  Object.values(clips).forEach((c) => c.pause())
  hush()
}
export function hush() {
  bus?.disconnect()
  clearTimeout(timer)
  clearInterval(lineTimer)
  cleanup?.()
  cleanup = null
}
export function melody(song, line = () => {}, done = () => {}) {
  hush()
  unlock()
  if (!audio) return
  bus = audio.createGain()
  bus.gain.value = 0.18
  bus.connect(audio.destination)
  const beat = 60 / song.bpm,
    start = audio.currentTime + 0.05
  let pulse = 0
  song.melody.forEach((m, i) => {
    const at = start + pulse * beat,
      length = i % 7 === 6 ? 2 : 1
    for (const octave of [0, -12]) {
      const osc = audio.createOscillator(),
        envelope = audio.createGain()
      osc.type = octave ? 'sine' : 'triangle'
      osc.frequency.value = 440 * 2 ** ((m + octave - 69) / 12)
      envelope.gain.setValueAtTime(0.001, at)
      envelope.gain.linearRampToValueAtTime(octave ? 0.46 : 1, at + 0.017)
      envelope.gain.exponentialRampToValueAtTime(0.001, at + beat * (length + 1))
      osc.connect(envelope).connect(bus)
      osc.start(at)
      osc.stop(at + beat * (length + 1))
    }
    pulse += length
  })
  cleanup = done
  lineTimer = setInterval(() => line(Math.floor((audio.currentTime - start) / beat / 8)), 80)
  timer = setTimeout(hush, 1000 * (pulse + 1) * beat)
}
