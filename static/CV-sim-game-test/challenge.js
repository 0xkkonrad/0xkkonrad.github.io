import {
  mugs,
  challengeProgress,
  challengeTarget,
  deadline,
  seedCode,
  readSeed,
  encodeDare,
  decodeDare,
  freeDare,
  invitationFor,
  dailyDare,
  dayInWarsaw,
  startDare,
  stepDare,
} from './challenge.mjs'
import { guestbookDares } from './guestbook.mjs'

const $ = (id) => document.getElementById(id)
const dailyKey = 'czarny-konwent.daily.v1'
let play, box, tag, last, message, began, kept
let dated = ''
function stored() {
  try {
    return decodeDare(localStorage.getItem(dailyKey))
  } catch {
    return null
  }
}
// The tab keeps its own copy for when the browser refuses to store one.
function readDaily() {
  let d = dailyDare()
  for (const saved of [stored(), kept]) if (saved?.day === d.day && saved.best >= d.best) d = saved
  return d
}
// Only today's result is kept. A run that began on its dare's day and passed Warsaw midnight says whose day it was.
function rememberDaily(d) {
  const today = dayInWarsaw()
  if (d.day === began && today > began) dated = ' · ' + date(d.day)
  if (d.day !== today) return
  if (kept?.day !== today || kept.best < d.best) kept = d
  try {
    const saved = stored()
    if (saved?.day === today && saved.best >= d.best) return
    localStorage.setItem(dailyKey, encodeDare(d))
  } catch {
    message = 'Wynik dnia tylko w tej karcie.'
  }
}

function describe(d) {
  if (d.goal === 'drawing') return guestbookDares[d.prompt] + ' Księga czeka w sali klubowej.'
  if (d.goal === 'photo') return 'Kto lepiej uchwyci minę filistra? Aparat leży przy fortepianie.'
  if (d.goal === 'free') return 'Ci sami goście, te same pieśni.'
  if (d.required) return 'Podania drugiego fuksa też się liczą.'
  if (d.day && !d.best) return 'Dziś wszyscy gramy z tymi samymi gośćmi.'
  if (d.latest !== d.best) return 'Ostatnio ' + d.latest + ' · Rekord ' + d.best
  if (d.goal === 'served') return 'Mój wynik to ' + mugs(d.best) + '. A Twój?'
  if (d.goal === 'bestPerfect') return 'Traf w sam środek przy nalewaniu i podaniu każdego kufla.'
  if (d.goal === 'bestRun') return 'Kolejne podanie w 9 s, po dwóch piwach w 13 s.'
  if (d.goal === 'sung') return 'Podaj stronę i wybierz następny wers.'
  if (d.goal === 'bestChain') return 'Trafiaj w sam środek przy nalewaniu, podawaj i łap puste kufle.'
  return 'Za moich czasów ten wynik dało się pobić jedną ręką!'
}
const target = (d) => [challengeTarget(d), deadline(d)].join(' ').trim()
function date(day) {
  const d = String(day)
  return d.slice(6) + '.' + d.slice(4, 6) + '.' + d.slice(0, 4)
}
const title = (d) => (d.day ? 'Knajpa dnia · ' + date(d.day) : 'Zagraj mój wieczór')
function dialog(label, html) {
  box?.close()
  const panel = document.createElement('dialog')
  panel.id = 'challengePanel'
  panel.setAttribute('aria-label', label)
  panel.innerHTML =
    `
 <div class="dareHead">
  <img src="./assets/dekiel.svg" alt="">
  <span></span>
  <button id="leaveDare" aria-label="Wróć">×</button>
 </div>
 ` + html
  panel.querySelector('span').textContent = label
  panel.querySelector('button').onclick = () => panel.close()
  document.body.append(panel)
  panel.onclose = () => panel.remove()
  panel.showModal()
  box = panel
}
function launch(d) {
  box?.close()
  play(d)
}
function menuDialog() {
  const d = readDaily()
  dialog(
    'Wyzwania',
    `
 <button id="dailyDare" class="brass">
   <strong></strong><span></span><i>›</i>
 </button>
 <form id="seedForm">
   <label for="seedCode">Kod z pocztówki</label>
   <div><input id="seedCode" placeholder="XXXX-XXXX" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false">
   <button id="playSeed">Zagraj</button></div>
   <p role="status">Kod odtwarza wieczór. Link zawiera też wynik.</p>
 </form>`,
  )
  const daily = $('dailyDare')
  daily.firstElementChild.textContent = title(d)
  daily.querySelector('span').textContent = target(d)
  daily.onclick = () => launch(d)
  $('seedForm').onsubmit = (e) => {
    e.preventDefault()
    const seed = readSeed($('seedCode').value)
    if (seed === null) {
      $('seedForm').querySelector('p').textContent = 'Sprawdź osiem znaków na pocztówce.'
      $('seedCode').focus()
      return
    }
    launch(freeDare(seed))
  }
  daily.focus()
}
function invitation(d) {
  if (!d) {
    dialog(
      'Wyzwanie',
      `<h2>Link nie działa</h2><p>Brakuje części kodu albo zmieniły się zasady gry.</p>
   <button class="brass" id="newDare">Nowy wieczór</button>`,
    )
    $('newDare').onclick = () => launch()
    return
  }
  dialog(
    title(d),
    `
 <h2></h2>
 <p></p>
 <button class="brass" id="acceptDare">Przyjmuję</button>`,
  )
  box.querySelector('h2').textContent = target(d)
  box.querySelector('p').textContent = describe(d)
  $('acceptDare').onclick = () => launch(d)
  $('acceptDare').focus()
}

function shareDare(card, getFile) {
  const d = invitationFor(card)
  const reply = card.key === 'reply' && d === card.dareData
  const url = location.origin + location.pathname + '#w=' + encodeDare(d)
  dialog(
    reply ? card.title : title(d),
    `
 <h2></h2>
 <p></p>
 <div class="dareActions"><button id="copyDare" class="brass">Kopiuj link</button>
 <button id="sendDare">Udostępnij</button></div>
 <input id="dareLink" readonly aria-label="Link do wyzwania">
 <div class="dareFooter"><span>Kod wieczoru</span><strong></strong></div>
 <small id="dareStatus" role="status"></small>`,
  )
  box.querySelector('h2').textContent = target(d)
  box.querySelector('p').textContent = reply
    ? card.line
    : d !== card.dareData
      ? 'Po zmianie zasad możesz powtórzyć wieczór bez porównania wyników.'
      : describe(d)
  box.querySelector('strong').textContent = seedCode(d.seed)
  const field = $('dareLink'),
    status = $('dareStatus'),
    native = $('sendDare')
  field.value = url
  field.onclick = () => field.select()
  $('copyDare').onclick = async () => {
    try {
      await navigator.clipboard.writeText(url)
      status.textContent = 'Link skopiowany!'
    } catch {
      field.focus()
      field.select()
      status.textContent = 'Skopiuj zaznaczony link.'
    }
  }
  native.hidden = typeof navigator.share !== 'function'
  native.onclick = async () => {
    const file = getFile?.()
    const text = reply ? card.line : target(d)
    const payload = { title: 'Czarny Konwent: Pierwsza knajpa', text: text + ' ' + url }
    try {
      if (file && navigator.canShare?.({ files: [file] })) payload.files = [file]
      await navigator.share(payload)
    } catch (err) {
      if (err.name !== 'AbortError') status.textContent = 'Nie udało się udostępnić. Skopiuj link.'
    }
  }
  status.textContent = d.goal === 'free' ? 'Link odtwarza wieczór.' : 'Link nie zawiera zdjęcia.'
  $('copyDare').focus()
}

export const challenge = {
  get open() {
    return !!box?.open
  },
  setup(begin) {
    play = begin
    tag = document.createElement('div')
    tag.id = 'darePace'
    tag.hidden = true
    $('pocket').append(tag)
    $('challenge').onclick = menuDialog
    const inspect = () => {
      if (document.body.dataset.view === 'menu' && location.hash.startsWith('#w=')) invitation(decodeDare(location.hash))
    }
    inspect()
    window.addEventListener('hashchange', inspect)
  },
  menu() {
    if (tag) tag.hidden = true
  },
  start(n, d) {
    last = -1
    message = dated = ''
    began = dayInWarsaw()
    startDare(n, d)
    tag.hidden = !n.challenge
    tag.textContent = challengeProgress(n)
  },
  tick(n) {
    const reply = stepDare(n)
    if (!n.challenge) return null
    if (reply) {
      if (n.challenge.day) rememberDaily(reply.dareData)
      last = Infinity
    }
    const hide = !!(n.charge || n.cantus || n.eks || n.pouring >= 0 || n.prep || n.recovery || (last >= 0 && n.t >= last))
    if (hide !== tag.hidden) tag.hidden = hide
    if (!hide) {
      if (last === Infinity) last = n.t + 5
      const left = Math.ceil(n.challenge.ticks / 90 - n.t)
      const text = challengeProgress(n) + (left > 0 && left <= 30 && !n.challengeResult ? ' · ' + left + ' s' : '')
      if (tag.textContent !== text) tag.textContent = text
      if (n.challengeResult && !n.challengeResult.told && !n.notice) {
        n.note(n.challengeResult.card.line, 3)
        n.challengeResult.told = true
      }
    }
    return reply
  },
  offer(container, card, getFile) {
    container.replaceChildren()
    container.hidden = !card.dareData
    if (container.hidden) return
    const btn = document.createElement('button')
    btn.id = 'offerDare'
    btn.textContent =
      invitationFor(card) !== card.dareData
        ? 'Udostępnij wieczór'
        : card.key === 'reply'
          ? 'Wyślij odpowiedź'
          : 'Rzuć wyzwanie'
    btn.onclick = () => shareDare(card, getFile)
    container.append(btn)
  },
  ending(container, n) {
    container.hidden = !n.challenge
    if (container.hidden) return
    const result = n.challengeResult?.card
    const next = result?.dareData || n.challenge
    const again = $('again')
    again.textContent = 'Rewanż'
    again.onclick = () => launch(next)
    container.innerHTML =
      '<strong></strong><button id="replyDare">Odpowiedz</button><button id="freshDare">Inny wieczór</button>'
    container.querySelector('strong').textContent = (message || result?.title || seedCode(next.seed)) + dated
    $('replyDare').hidden = !result
    $('replyDare').onclick = () => shareDare(result)
    $('freshDare').onclick = () => launch()
  },
}
