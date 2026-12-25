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
import { icon } from './icons.mjs'
import { presets, beginPreset } from './presets.mjs'
import { collection, badgeCount, sections } from './honours.mjs'
import { guestbookDares } from './guestbook.mjs'

const $ = (id) => document.getElementById(id)
const dailyKey = 'czarny-konwent.daily.v1'
let play, box, tag, last, message, began, kept
let dated = ''
let temporary = false
const honours = collection(() => localStorage, () => { temporary = true })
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
  if (d.goal === 'photo') return 'Aparaty stoją przy fortepianie i na ścieżce w ogrodzie.'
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
  box?.remove()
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
function badges(fromMenu = true) {
  dialog('Odznaki · ' + honours.earned.size + ' / ' + badgeCount, '<div id="badgeBook"></div>')
  const book = $('badgeBook')
  // Keep the most recent award visible even on a short phone.
  const earnedRows = new Map(sections.flatMap(([, rows]) => rows.map(row => [row[0], row])))
  const latest = [...honours.earned].reverse().map(name => earnedRows.get(name))
  const pages = latest.length ? [['Zdobyte', latest]] : []
  for (const [title, rows] of sections) {
    const waiting = rows.filter(([name]) => !honours.earned.has(name))
    if (waiting.length) pages.push([title, waiting])
  }
  book.innerHTML = pages.map(([title, rows]) =>
    '<h3>' + title + '</h3>' + rows.map(([name, picture, hint]) => {
      const earned = honours.earned.has(name)
      return '<div class="badgeRow' + (earned ? ' earned' : '') + '">' + icon(picture) +
        '<div><b>' + name + '</b><small>' + hint + '</small></div>' +
        '<span aria-label="' + (earned ? 'Zdobyta' : 'Niezdobyta') + '">' + (earned ? '✓' : '○') + '</span></div>'
    }).join('')).join('')
  const back = $('leaveDare')
  if (fromMenu) {
    back.textContent = '←'
    back.onclick = menuDialog
  }
  back.focus()
}

function listPresets() {
  const panel = $('presetList')
  if (!panel) return
  const badgeButton = $('badgeButton')
  badgeButton.innerHTML = icon('trophy') + ' Odznaki <b>' + honours.earned.size + '/' + badgeCount + '</b>'
  badgeButton.onclick = () => badges()
  if (!honours.unlocked) {
    panel.innerHTML = '<div id="lockedPresets">' + icon('keys') +
      '<div><b>5 wyzwań</b><small>Dotrwaj do północy z 1000 pkt lub wpisz kod.</small></div></div>'
  } else {
    panel.replaceChildren()
    for (const p of presets) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.dataset.preset = p.id
      const record = honours.records.get(p.id)
      const rank = p.targets.filter(x => record >= x).length
      btn.innerHTML = icon(p.icon) + '<span><b>' + p.title + '</b><small>' + p.hint + '</small></span>' +
        '<span class="presetTime">' + p.seconds / 60 + ':00<small>' +
        (rank ? '★'.repeat(rank) + ' ' : '') + (record ? record + ' pkt' : '›') + '</small></span>'
      btn.onclick = () => launch(p)
      panel.append(btn)
    }
  }
  if (temporary) $('seedForm').querySelector('p').textContent = 'Brak zapisu. Postępy tylko w tej karcie.'
}

function menuDialog() {
  honours.read()
  const d = readDaily()
  dialog(
    'Wyzwania',
    `
 <button id="dailyDare" class="brass">
   <strong></strong><span></span><i>›</i>
 </button>
 <section id="presetList" aria-label="Wyzwania"></section>
 <form id="seedForm">
   <div><input id="seedCode" placeholder="Kod" aria-label="Kod wieczoru lub odblokowania" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false">
   <button id="playSeed" aria-label="Użyj kodu">OK</button></div>
   <p role="status"></p>
 </form>`,
  )
  box.classList.add('challengeMenu')
  const badge = document.createElement('button')
  badge.id = 'badgeButton'
  box.querySelector('.dareHead').insertBefore(badge, $('leaveDare'))
  listPresets()
  const daily = $('dailyDare')
  daily.firstElementChild.textContent = title(d)
  daily.querySelector('span').textContent = target(d)
  daily.onclick = () => launch(d)
  $('seedForm').onsubmit = (e) => {
    e.preventDefault()
    const field = $('seedCode')
    if (field.value.trim() === '1883') {
      honours.unlock()
      field.value = ''
      field.blur()
      $('seedForm').querySelector('p').textContent = ''
      listPresets()
      $('presetList').firstElementChild.focus()
      return
    }
    const seed = readSeed(field.value)
    if (seed === null) {
      $('seedForm').querySelector('p').textContent = 'Sprawdź kod.'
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
    const payload = { title: 'Fuks!', text: text + ' ' + url }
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
  setup(begin, savedRolls) {
    play = begin
    savedRolls.then(rolls => {
      honours.restore(rolls)
      if (box?.open && $('presetList')) listPresets()
    })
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
  collect(n) {
    if (n.medalCount === n.medals.size && (n.firstServed || !n.served)) return []
    n.medalCount = n.medals.size
    n.firstServed = n.served > 0
    const fresh = honours.award(n.firstServed ? ['Pierwszy kufel', ...n.medals] : n.medals)
    n.newBadges.push(...fresh)
    return fresh
  },
  record(n) {
    this.collect(n)
    const unlocked = honours.unlocked
    const size = honours.earned.size
    const previous = honours.finish(n)
    n.unlockedPresets = !unlocked && honours.unlocked
    if (honours.earned.size > size) n.newBadges.push(n.preset?.title || 'Zaliczone')
    return previous
  },
  start(n, d) {
    n.newBadges = []
    if (honours.unlocked && presets.includes(d)) beginPreset(n, d)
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
    if (!n.challenge && (n.unlockedPresets || n.preset || n.newBadges.length)) {
      container.hidden = false
      const button = document.createElement('button')
      container.replaceChildren(button)
      button.textContent = n.unlockedPresets ? 'Odblokowano 5 wyzwań ›' : n.preset ? 'Wyzwania ›' : 'Odznaki +' + n.newBadges.length
      button.onclick = n.unlockedPresets || n.preset ? menuDialog : () => badges(false)
      return
    }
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
