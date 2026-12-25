import { dayInWarsaw } from './challenge.mjs'
import { points } from './moments.mjs'

export const version = '1.2.0'
const season = 1
// Public web app. Only the script has access to the private workbook.
const endpoint = 'https://script.google.com/macros/s/AKfycbxyro-GyfclLbM3TEKu2wjqJBMtrTwrtJO6deIsPAuddhhGn2i5S2M2f6AUgGqL6q1e/exec'
const storageKey = 'fuks.ranking.' + season

function cleanName(value) {
  const name = value.normalize('NFC').trim().replace(/ +/g, ' ')
  return /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._’'-]{0,15}$/u.test(name) ? name : ''
}

function deviceScores() {
  try {
    const rows = JSON.parse(localStorage.getItem(storageKey) || '[]')
    return rows.filter(r => typeof r?.name === 'string' && cleanName(r.name) && Number.isSafeInteger(r.score))
  } catch {
    return []
  }
}

function top(rows) {
  const best = new Map()
  for (const row of rows) {
    const key = row.name.toLowerCase()
    if (!best.has(key) || best.get(key).score < row.score) best.set(key, row)
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 20)
}

// Only v1.1.0 collected named playtest scores before the public board opened.
// The general high score also includes failed rounds and has no nickname.
function playtestScore(row) {
  return row.version === '1.1.0' && row.published === false && /^[a-f0-9]{32}$/.test(row.id) &&
    Number.isSafeInteger(row.day) && Number.isSafeInteger(row.served) && row.served >= 0 &&
    row.served <= 150 && row.score > 0 && row.score <= Math.min(100000, 7000 + 2000 * row.served)
}

function markPublished(row) {
  // Another tab or a new finish may have edited the list during the POST.
  const rows = JSON.parse(localStorage.getItem(storageKey) || '[]')
  const saved = rows.find(r => r?.id === row.id && r.name === row.name && r.score === row.score)
  if (!saved || !playtestScore(saved)) return
  saved.published = true
  localStorage.setItem(storageKey, JSON.stringify(rows))
}

async function syncPlaytest(updated) {
  if (!endpoint) return
  const queue = deviceScores().filter(playtestScore).sort((a, b) => b.score - a.score)
  if (!queue.length) return
  // Send the highest scores first. Leave room for a new live score under
  // the script's three-per-minute nickname limit.
  const sent = new Map()
  let failures = 0
  while (queue.length) {
    if (!navigator.onLine) await new Promise(resolve => window.addEventListener('online', resolve, { once: true }))
    const now = Date.now()
    const index = queue.findIndex(row => (sent.get(row.name.toLowerCase()) || 0) <= now)
    if (index < 0) {
      const next = Math.min(...queue.map(row => sent.get(row.name.toLowerCase())))
      await new Promise(resolve => setTimeout(resolve, next - now))
      continue
    }
    const row = queue[index]
    if (!deviceScores().some(r => r.id === row.id && playtestScore(r))) {
      queue.splice(index, 1)
      continue
    }
    let data
    try {
      data = await request(row)
    } catch (error) {
      if (error.message === 'invalid' || error.message === 'duplicate') {
        queue.splice(index, 1)
        continue
      }
      // Reuse the same round ID after a lost response. Unconfirmed rows
      // remain in storage for the next launch even if the tab closes.
      if (++failures > 3) return
      const delay = error.message === 'limit' ? 61000 : 5000 * failures
      await new Promise(resolve => setTimeout(resolve, delay))
      continue
    }
    failures = 0
    queue.splice(index, 1)
    sent.set(row.name.toLowerCase(), Date.now() + 31000)
    try { markPublished(row) } catch { /* The server deduplicates retries by ID. */ }
    updated(data)
  }
}

export function submissionId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
}

export async function sheetRequest(query, body) {
  if (!endpoint) throw new Error('offline')
  const abort = new AbortController()
  const timeout = setTimeout(() => abort.abort(), 15000)
  try {
    const options = { credentials: 'omit', cache: 'no-store', signal: abort.signal }
    if (body) {
      options.method = 'POST'
      options.body = new URLSearchParams(body)
    }
    const response = await fetch(endpoint + query, options)
    if (!response.ok) throw new Error()
    const result = await response.json()
    if (result.error) throw new Error(result.error)
    return result
  } finally {
    clearTimeout(timeout)
  }
}

async function request(entry) {
  const { id, name, score, served, version } = entry || {}
  const result = await sheetRequest('', entry && { id, name, score, served, version, season, mode: 'normal', seconds: 300 })
  if (result.season !== season || !Array.isArray(result.daily) || !Array.isArray(result.all)) throw new Error()
  return result
}

export function rankings(changed) {
  const $ = id => document.getElementById(id)
  const dialog = $('board'), list = $('standings'), form = $('scoreForm')
  const submit = form.querySelector('button'), input = $('nickname'), status = $('boardStatus')
  const periods = [...$('periods').children]
  let entry, scores, period, sequence = 0
  const invalidName = 'Zacznij od litery lub cyfry. Do 16 znaków.'
  input.oninput = () => {
    if (status.textContent === invalidName) status.textContent = ''
  }
  $('boardScope').textContent = endpoint ? 'Publiczny · 5 min' : 'Na tym urządzeniu · 5 min'
  $('closeBoard').onclick = () => dialog.close()
  dialog.onclose = () => { sequence++; changed() }
  dialog.onkeydown = dialog.onkeyup = e => e.stopPropagation()
  $('ranking').onclick = () => show()
  $('refreshBoard').onclick = () => load()
  for (const button of periods) button.onclick = () => render(button.dataset.period)
  syncPlaytest(data => {
    if (!dialog.open || entry) return
    // A GET started before this upload can arrive after it.
    sequence++
    scores = data
    status.textContent = ''
    $('refreshBoard').hidden = true
    render(period)
  })

  function render(next) {
    period = next
    for (const button of periods) button.setAttribute('aria-pressed', button.dataset.period === period)
    list.replaceChildren()
    if (!scores) return
    const rows = scores[period]
    if (!rows.length) list.textContent = 'Brak wyników'
    for (const { name, score } of rows) {
      const item = document.createElement('li')
      const who = document.createElement('span')
      const value = document.createElement('strong')
      who.textContent = name
      value.textContent = points(score)
      if (entry?.saved && entry.name === name && entry.score === score) item.className = 'mine'
      item.append(who, value)
      list.append(item)
    }
    list.scrollTop = 0
  }

  function localBoard() {
    const rows = deviceScores()
    const today = dayInWarsaw()
    return { daily: top(rows.filter(r => r.day === today)), all: top(rows) }
  }

  async function load() {
    const id = ++sequence
    $('refreshBoard').hidden = true
    if (!endpoint) {
      scores = localBoard()
      return render(period)
    }
    status.textContent = 'Wczytywanie…'
    try {
      const data = await request()
      if (id !== sequence) return
      scores = data
      if (status.textContent !== invalidName) status.textContent = ''
      render(period)
    } catch {
      if (id !== sequence) return
      status.textContent = 'Ranking niedostępny'
      $('refreshBoard').hidden = false
    }
  }

  function show(run) {
    const rows = deviceScores()
    entry = run || (endpoint && top(rows.filter(r => !r.published && r.version !== '1.1.0' && r.day === dayInWarsaw()))[0])
    scores = null
    status.textContent = ''
    form.hidden = !entry || !!entry.saved
    submit.textContent = endpoint ? 'Opublikuj' : 'Zapisz'
    submit.disabled = input.disabled = false
    input.value = entry?.name || rows[0]?.name || ''
    if (entry) $('entryScore').textContent = points(entry.score)
    render('daily')
    dialog.showModal()
    changed()
    if (!form.hidden) {
      input.focus()
      input.select()
    }
    load()
  }

  form.onsubmit = async e => {
    e.preventDefault()
    if (!entry || entry.saved || submit.disabled) return
    const name = cleanName(input.value)
    if (!name) {
      status.textContent = invalidName
      return input.focus()
    }
    const id = ++sequence
    $('refreshBoard').hidden = true
    const { score, served, version, day } = entry
    const row = { id: entry.id, name, score, served, version, day, published: !!endpoint }
    submit.disabled = input.disabled = true
    status.textContent = 'Zapisywanie…'
    try {
      const data = endpoint && await request(row)
      let stored = true
      try {
        const previous = deviceScores().filter(r => r.id !== row.id)
        localStorage.setItem(storageKey, JSON.stringify([row, ...previous].slice(0, 100)))
      } catch {
        stored = false
        if (!endpoint) throw new Error('storage')
      }
      if (id !== sequence) return
      scores = data || localBoard()
      entry.name = name
      entry.saved = true
      if (entry.button) entry.button.textContent = 'Ranking'
      form.hidden = true
      status.textContent = endpoint ? 'Opublikowano' : 'Zapisano'
      if (!stored) status.textContent += ' · Brak zapisu na urządzeniu'
      render('daily')
    } catch (error) {
      if (id !== sequence) return
      status.textContent = ({
        limit: 'Za dużo prób. Odczekaj minutę.',
        invalid: 'Odrzucono wynik',
        duplicate: 'Ta runda jest już zamknięta',
        storage: 'Brak zapisu na urządzeniu',
      })[error.message] || 'Nie udało się potwierdzić. Spróbuj ponownie.'
      submit.disabled = input.disabled = false
    }
  }

  return {
    get open() { return dialog.open },
    offer(n, target) {
      if (n.phase !== 'finished' || n.score <= 0 || n.lesson || n.challenge || n.preset || n.coaching) return
      const id = submissionId()
      const button = document.createElement('button')
      const run = { id, score: n.score, served: n.served, version, day: dayInWarsaw(), button }
      button.id = 'addScore'
      button.textContent = 'Dodaj wynik'
      button.onclick = () => show(run)
      target.append(button)
    },
  }
}
