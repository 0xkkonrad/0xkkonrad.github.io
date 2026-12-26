import { kettleAction, potFor } from './tea.mjs'
import { chatVerb } from './afterparty.mjs'
import { householdVerb } from './household.mjs'
import { pourHand } from './kitchen.mjs'
import { canCarry, drinkHand, syrupStep, unwantedHands } from './service.mjs'

const press = (verb) => ({ verb, hold: false })
const hold = (verb) => ({ verb, hold: true })

// What using the thing in reach does right now, as the verb printed on the
// touch button. Null when a press has nothing to act on, so the button can
// look inactive. Follows Night.use() case by case. A new kind of target
// names its own verb on the offer and needs no case here.
export function actionFor(n, aim = n.aim) {
  if (!aim || n.phase !== 'play' || n.cantus?.verse?.active) return null
  const { type, obj } = aim
  const household = householdVerb(n, type)
  if (household) return press(household)
  const carrying = n.hands.some(Boolean)
  if (type === 'snow') return press('Rzuć')
  if (type === 'chat') return press(chatVerb(obj))
  if (type === 'toast') return hold('Toast')
  if (type === 'sweep') return hold(obj.spill ? 'Wytrzyj' : 'Zamieć')
  if (type === 'tap') {
    if (obj.id === 'tea') return potFor(n, obj).phase === 'dirty' ? hold('Wyczyść') : press(kettleAction(n, obj))
    if (n.pourFix) return null
    if (n.leak?.tap === obj) return press('Zakręć')
    // A fresh mug exists from the first moment of the pour. Keep the verb.
    if (n.pouring >= 0) return hold(obj.id === 'berry' || n.pourTiming.floor > 0 ? 'Dolej' : 'Nalej')
    if (obj.id === 'berry') return syrupStep(n)?.hand >= 0 ? hold('Dolej') : null
    const hand = pourHand(n, obj.id)
    if (hand < 0) return null
    if (n.hands[hand]) return hold('Dolej')
    if (!n.clean) return null
    if (obj.id === 'zero' && n.prepared !== 'zero') return press('Otwórz')
    return hold('Nalej')
  }
  if (type === 'empty') return press('Zbierz')
  if (type === 'book') return press(n.cantus?.misplaced && !n.cantus.consulted ? 'Poproś' : 'Otwórz')
  if (type === 'helper' && n.helper.job) return press(n.helper.job.m ? 'Przejmij' : 'Pomóż')
  if (type === 'helper')
    return n.dirty || n.waiting.some((g) => drinkHand(n.hands, g.order, true) >= 0) ? press('Przekaż') : null
  if (type === 'person') {
    if (carrying) return hold('Podaj')
    return obj.order ? press('Zapytaj') : null
  }
  if (type === 'loose') return canCarry(n.hands, obj.m.kind) ? press('Podnieś') : null
  if (type === 'sink') {
    if (n.dirty) return hold('Umyj')
    if (!carrying) return hold('Napij się')
    return unwantedHands(n).length ? hold('Opróżnij') : null
  }
  if (type === 'sofa') return n.drinks && !n.rested ? hold('Drzemka') : null
  if (type === 'guestbook') return press('Wpisz się')
  if (type === 'garden') return press('Wyjdź')
  if (type === 'camera' || type === 'rapier') return press('Weź')
  if (type === 'piano') return n.cantus ? null : press('Zagraj')
  return { verb: aim.verb || 'Użyj', hold: !!aim.hold }
}
// A pour and a pass end on a release the player times, and a toast is one
// more glass, so those wait for his own hold. Every other hold only takes
// time, and the fuks can see it through by himself.
export const timed = (act, aim) => !!act?.hold && !(aim.type === 'tap' && aim.obj.id === 'tea') && (aim.timed ?? ['tap', 'person', 'toast'].includes(aim.type))
