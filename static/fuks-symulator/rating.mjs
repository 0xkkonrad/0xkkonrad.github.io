import { grade, grades } from './evening.mjs'
import { points } from './moments.mjs'

// A distinction above three stars, scaled to the length and difficulty of each challenge.
export function rating(n) {
  const scale = n.preset?.grades ?? grades
  const stars = grade(n.score, scale)
  const major = scale[2].points * 1.5
  const target = scale[stars]?.points ?? (n.score < major ? major : null)
  const title = target === null ? 'Fuchsmajor' : scale[stars - 1]?.title ?? 'Hańba!'
  return { stars, target, title }
}

const goals = ['pierwszej gwiazdki', 'drugiej gwiazdki', 'trzeciej gwiazdki', 'Fuchsmajora']
export function replayTip(n, best, { stars, target }) {
  if (n.phase !== 'finished')
    return n.toasts ? 'Przy czterech kuflach odpuść toast.' : 'Drzemka na kanapie · −1 kufel'
  if (target !== null) return 'Jeszcze ' + points(target - n.score) + ' do ' + goals[stars]
  if (best >= n.score) return 'Jeszcze ' + points(best - n.score + 1) + ' do rekordu'
  if (!n.toasts) return 'Toast · podwójne punkty przez 20 s'
  if (n.asked > n.sung) return 'Pagina z pamięci · +300 pkt'
  return 'Pobijesz ' + points(n.score) + '?'
}
