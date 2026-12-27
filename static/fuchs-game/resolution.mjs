// Adapt the 3D buffer's pixel budget to the frames the device delivers.
//
// Frames are judged against the expected interval, not against 60 Hz. A screen
// or power mode that caps the rate at 30 fps leaves the GPU idle, and a smaller
// buffer cannot make it faster. When even the smallest buffer brings no gain,
// the full budget comes back and the slower interval becomes the expected one.
export function pixelBudget(max, floor) {
  let budget = max,
    pace = 1 / 60,
    recent = 1 / 60,
    slow = 0,
    heavy = 0,
    fast = 0,
    quick = 0,
    trial = null
  return function judge(dt, pixels) {
    recent += (dt - recent) * 0.1
    // A faster cadence held for a few seconds becomes the expected one again.
    // Short slow-motion beats pass scaled frame times and must not count.
    quick = dt < pace * 0.8 ? quick + 1 : 0
    if (quick > 120) {
      pace = Math.max(1 / 60, recent)
      quick = 0
    }
    if (dt > pace * 1.26) {
      heavy = slow ? heavy + (dt - heavy) * 0.3 : dt
      slow++
    } else slow = Math.max(0, slow - 1)
    fast = dt < pace * 1.08 ? fast + 1 : 0
    if (trial) {
      trial.sum += dt
      trial.frames++
      if (trial.frames >= 10 && trial.sum / trial.frames < trial.before * 0.85) trial = null
      else if (budget <= floor && trial.frames >= 30) {
        budget = trial.from
        pace = Math.max(pace, trial.sum / trial.frames)
        trial = null
        slow = fast = 0
        return budget
      }
    }
    if (slow >= 5 && budget > floor) {
      const level = Math.min(pixels, budget)
      if (trial) trial.sum = trial.frames = 0
      else trial = { from: budget, before: heavy, sum: 0, frames: 0 }
      budget = Math.max(floor, level * (dt > pace * 2.7 ? 0.55 : 0.76))
      slow = fast = 0
    } else if (fast > 240 && budget < max) {
      budget = Math.min(max, budget * 1.15)
      fast = 0
    }
    return budget
  }
}
