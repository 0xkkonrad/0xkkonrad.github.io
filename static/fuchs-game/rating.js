import { rating } from './rating.mjs'
import { edition } from './edition.js'

const star = '<path d="m12 2 3 6.6 7.3.8-5.4 5 1.4 7.2-6.3-3.7-6.3 3.7 1.4-7.2-5.4-5 7.3-.8Z"/>'
export function starsMarkup(count) {
  const icons = [1, 2, 3].map(i =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" class="' + (i <= count ? 'earned' : '') + '">' + star + '</svg>')
  return '<span class="stars" role="img" aria-label="Gwiazdki ' + count + ' z 3">' + icons.join('') + '</span>'
}

const numerals = new Intl.NumberFormat(edition.lang, { useGrouping: 'always' })
export function scoreGoal(n) {
  const { stars, target } = rating(n)
  const next = target === null ? 'Fuchsmajor' : numerals.format(target)
  return '<div id="scoreGoal" data-target="' + target + '">' + starsMarkup(stars) + next + '</div>'
}

let lastNight, lastScore, lastCombo, lastFactor
export function updateRating(n, reduced, celebrate) {
  const fresh = lastNight !== n
  const factor = n.multiplier * n.toastBonus
  const changed = fresh || lastCombo !== n.combo || lastFactor !== factor
  if (fresh || n.score !== lastScore) {
    document.getElementById('livePoints').textContent = numerals.format(n.score)
    lastScore = n.score
  }
  if (n.toastBonus === 2) {
    const toast = document.getElementById('toastBonus')
    const left = Math.ceil(n.toastBonusUntil - n.t)
    if (toast.dataset.seconds !== String(left)) {
      toast.dataset.seconds = left
      toast.style.setProperty('--time', left / 20)
      toast.setAttribute('aria-label', 'Toast · ' + left + ' s')
    }
  }
  if (!changed) return
  const chain = document.getElementById('chain')
  const progress = n.multiplier === 5 ? 3 : n.combo % 3
  chain.hidden = !n.combo && n.toastBonus === 1
  chain.dataset.level = n.multiplier
  chain.querySelector('b').textContent = '×' + factor
  chain.setAttribute('aria-label', 'Mnożnik ×' + factor + (progress < 3 ? ' · do następnego ' + (3 - progress) : ''))
  for (const [i, step] of [...document.getElementById('chainSteps').children].entries())
    step.classList.toggle('earned', i < progress)
  document.getElementById('toastBonus').hidden = n.toastBonus === 1
  if (!fresh && factor > lastFactor && !n.lesson && !n.afterparty) {
    celebrate(n, factor)
    if (!reduced) chain.animate([{ scale: '.85' }, { scale: '1.22' }, { scale: '1' }], { duration: 330 })
  }
  lastNight = n
  lastCombo = n.combo
  lastFactor = factor
}
