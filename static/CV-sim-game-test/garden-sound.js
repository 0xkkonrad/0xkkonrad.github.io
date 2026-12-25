// Filtered noise for the canopy, a brief lower flutter in a gust and a
// sharper crunch on gravel. One loop per visit, stopped on pause or exit.
let sound
export function gardenSound(ctx, walk) {
  if (!ctx || !walk) {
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
    const leaves = filter(1200),
      flag = filter(242),
      step = filter(3480)
    noise.start()
    sound = { leaves, flag, step, last: walk.t, stop: () => noise.stop() }
  }
  const time = ctx.currentTime
  const breeze = 0.5 + 0.5 * Math.sin(walk.t * 1.38)
  sound.leaves.setTargetAtTime(0.021 + 0.039 * breeze, time, 0.3)
  sound.flag.setTargetAtTime(((0.46 * breeze ** 6) / (1 + walk.p.z)) * Math.sin(walk.t * 17) ** 2, time, 0.04)
  if (walk.p.speed > 0.4 && walk.t - sound.last > 0.84 / Math.min(6, walk.p.speed)) {
    sound.last = walk.t
    sound.step.setValueAtTime(0.18, time)
    sound.step.exponentialRampToValueAtTime(0.0001, time + 0.12)
  }
}
