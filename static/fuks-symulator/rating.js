import { rating } from './rating.mjs'

const star = '<path d="m12 2 3 6.6 7.3.8-5.4 5 1.4 7.2-6.3-3.7-6.3 3.7 1.4-7.2-5.4-5 7.3-.8Z"/>'
export function starsMarkup(count) {
  const icons = [1, 2, 3].map(i =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" class="' + (i <= count ? 'earned' : '') + '">' + star + '</svg>')
  return '<span class="stars" role="img" aria-label="Gwiazdki ' + count + ' z 3">' + icons.join('') + '</span>'
}

let score, preset
export function updateRating(n) {
  if (score === n.score && preset === n.preset) return
  const { stars, target } = rating(n)
  const goal = document.getElementById('scoreGoal')
  const live = document.getElementById('livePoints')
  live.textContent = n.score
  live.setAttribute('aria-label', n.score + ' pkt')
  if (goal.dataset.target !== String(target) || preset !== n.preset) {
    goal.dataset.target = target
    const next = target === null ? '<img src="./assets/dekiel.svg" alt="Fuchsmajor">' : '<span> / ' + target + '</span>'
    goal.innerHTML = next + starsMarkup(stars)
  }
  score = n.score
  preset = n.preset
}
