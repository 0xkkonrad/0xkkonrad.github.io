import { translate } from './localize.js'
import { dayInWarsaw } from './challenge.mjs'
import { points } from './moments.mjs'

export const version = '2.2.1'
const season = 1
// Keep Fuchs results on the device until it has its own public board.
const endpoint = ''
const storageKey = 'fuchs.play.ranking.' + season
const anonymous = 'anonimowy fuks'
const nicknameKey = 'fuchs.play.nickname'
// Local playtests must never post simulated rounds to the public board.
export const automatic = !!endpoint && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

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
    const key = row.name.toLowerCase() === anonymous ? row.id : row.name.toLowerCase()
    if (!best.has(key) || best.get(key).score < row.score) best.set(key, row)
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 20)
}

// Mirrors the deployed sheet's score ceiling. A high-risk round can exceed it.
function withinLimit(row) {
  return row.score <= Math.min(100000, 7000 + 2000 * row.served)
}

// Only v1.1.0 collected named playtest scores before the public board opened.
// The general high score also includes failed rounds and has no nickname.
function pending(row) {
  return (row.version === '1.1.0' || (automatic && row.auto)) && row.published === false && /^[a-f0-9]{32}$/.test(row.id) &&
    Number.isSafeInteger(row.day) && Number.isSafeInteger(row.served) && row.served >= 0 &&
    row.served <= 150 && row.score > 0 && withinLimit(row)
}

function markPublished(row, name = row.name) {
  // Another tab or a new finish may have edited the list during the POST.
  const rows = JSON.parse(localStorage.getItem(storageKey) || '[]')
  const saved = rows.find(r => r?.id === row.id && r.name === row.name && r.score === row.score)
  if (!saved || !pending(saved)) return
  saved.name = name
  saved.published = true
  localStorage.setItem(storageKey, JSON.stringify(rows))
}

function scoreQueue(updated) {
  const queue = deviceScores().filter(pending).sort((a, b) => b.score - a.score)
  let busy = false
  // Send the highest scores first. Leave room for a new live score under
  // the script's three-per-minute nickname limit.
  const sent = new Map()
  async function send() {
    if (busy || !endpoint) return
    busy = true
    try { await drain() } finally { busy = false }
  }
  async function drain() {
    let failures = 0
    while (queue.length) {
      if (!navigator.onLine) await new Promise(resolve => window.addEventListener('online', resolve, { once: true }))
      const now = Date.now()
      const index = queue.findIndex(row => row.auto || (sent.get(row.name.toLowerCase()) || 0) <= now)
      if (index < 0) {
        const next = Math.min(...queue.map(row => sent.get(row.name.toLowerCase())))
        await new Promise(resolve => setTimeout(resolve, next - now))
        continue
      }
      const row = queue[index]
      if (!row.auto && !deviceScores().some(r => r.id === row.id && pending(r))) {
        queue.splice(index, 1)
        continue
      }
      let data
      try {
        data = await request(row)
      } catch (error) {
        if (error.message === 'invalid' || error.message === 'duplicate') {
          queue.splice(index, 1)
          if (row.sign && error.message === 'duplicate') {
            // Earlier deployments cannot attach a nickname after the upload.
            try { markPublished(row, anonymous) } catch {}
            row.published = true
          }
          updated(row, null, error.message)
          continue
        }
        // Reuse the same round ID after a lost response. Unconfirmed rows
        // remain in storage for the next launch even if the tab closes.
        updated(row, null, 'offline')
        if (++failures > 3) return
        const delay = error.message === 'limit' ? 61000 : 5000 * failures
        await new Promise(resolve => setTimeout(resolve, delay))
        continue
      }
      failures = 0
      queue.splice(index, 1)
      sent.set(row.name.toLowerCase(), Date.now() + 31000)
      try { markPublished(row) } catch { /* The server deduplicates retries by ID. */ }
      row.published = true
      updated(row, data)
    }
  }
  window.addEventListener('online', send)
  send()
  return row => {
    if (row) queue.push(row)
    send()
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
      options.keepalive = true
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
  const result = await sheetRequest('', entry && { id, name, score, served, version, season, mode: 'normal', seconds: 300, sign: entry.sign ? 1 : 0 })
  if (result.season !== season || !Array.isArray(result.all)) throw new Error()
  return result.all
}

export function rankings(changed) {
  const $ = id => document.getElementById(id)
  const dialog = $('board'), list = $('standings'), form = $('scoreForm')
  const submit = form.querySelector('button'), input = $('nickname'), status = $('boardStatus')
  let latest, entry, sequence = 0
  let nickname = ''
  try { nickname = cleanName(localStorage.getItem(nicknameKey) ?? deviceScores()[0]?.name ?? '') } catch {}
  if (nickname.toLowerCase() === anonymous) nickname = ''
  const invalidName = translate('Zacznij od litery lub cyfry. Do 16 znaków.')
  const reservedName = translate('Wybierz inny pseudonim.')
  const storageError = translate('Brak zapisu na urządzeniu')
  input.oninput = () => {
    if (status.textContent === invalidName) status.textContent = ''
    submit.disabled = input.value.trim() === nickname
  }
  $('boardScope').textContent = endpoint ? 'Globalny · 5 min' : 'Na tym urządzeniu · 5 min'
  $('closeBoard').onclick = () => dialog.close()
  dialog.onclose = () => { sequence++; changed() }
  dialog.onkeydown = dialog.onkeyup = e => e.stopPropagation()
  $('ranking').onclick = () => show()
  $('refreshBoard').onclick = () => { enqueue(); load() }
  const enqueue = scoreQueue((row, data, error) => {
    const problem = !error ? '' : error === 'offline' ? 'W kolejce' :
      row.sign && error === 'duplicate' ? 'Pseudonim od następnej rundy' : 'Odrzucono wynik'
    if (latest?.id === row.id && latest.name === row.name) {
      latest.published = row.published
      if (row.sign && error === 'duplicate') latest.name = anonymous
      signatureStatus(problem)
    }
    if (!dialog.open) return
    if (error) {
      if (entry?.id === row.id && entry.name === row.name) status.textContent = problem
      return
    }
    // A GET started before this upload can arrive after it.
    sequence++
    if (status.textContent !== invalidName) status.textContent = ''
    $('refreshBoard').hidden = true
    render(data)
  })

  function render(rows) {
    list.replaceChildren()
    if (!rows.length) list.textContent = 'Brak wyników'
    for (const { name, score } of rows) {
      const item = document.createElement('li')
      const who = document.createElement('span')
      const value = document.createElement('strong')
      who.textContent = name
      value.textContent = points(score)
      if (entry?.published && entry.name === name && entry.score === score) item.className = 'mine'
      item.append(who, value)
      list.append(item)
    }
    list.scrollTop = 0
  }

  async function load() {
    const id = ++sequence
    $('refreshBoard').hidden = true
    if (!endpoint) return render(top(deviceScores()))
    status.textContent = 'Wczytywanie…'
    try {
      const data = await request()
      if (id !== sequence) return
      if (status.textContent !== invalidName) status.textContent = ''
      render(data)
    } catch {
      if (id !== sequence) return
      status.textContent = 'Ranking niedostępny'
      $('refreshBoard').hidden = false
    }
  }

  function show(run) {
    entry = run
    list.replaceChildren()
    status.textContent = ''
    form.hidden = !!run
    submit.disabled = true
    input.value = nickname
    dialog.showModal()
    changed()
    load()
  }

  function record(row) {
    try {
      const previous = deviceScores().filter(r => r.id !== row.id)
      localStorage.setItem(storageKey, JSON.stringify([row, ...previous].slice(0, 100)))
    } catch {
      signatureStatus(storageError)
    }
    if (!withinLimit(row)) signatureStatus('Tylko na urządzeniu · ponad limitem rankingu')
    else if (automatic) enqueue({ ...row })
  }

  function saveName(name, feedback) {
    nickname = name
    try { localStorage.setItem(nicknameKey, nickname) } catch { feedback.textContent = storageError }
  }

  form.onsubmit = e => {
    e.preventDefault()
    if (submit.disabled) return
    const name = cleanName(input.value)
    if (!name && input.value.trim()) {
      status.textContent = invalidName
      return input.focus()
    }
    status.textContent = 'Zapisano'
    saveName(name.toLowerCase() === anonymous ? '' : name, status)
    input.value = nickname
    input.blur()
    submit.disabled = true
  }

  function signatureStatus(message) {
    const feedback = $('signatureStatus')
    if (!feedback) return
    if (![invalidName, reservedName, storageError].includes(feedback.textContent)) feedback.textContent = message
    if (latest.name !== anonymous) {
      $('signedName').textContent = (latest.published ? '✓ ' : '') + latest.name
      $('signScore').hidden = true
    }
  }

  function offerSignature(run, target) {
    const box = document.createElement('div')
    box.id = 'signature'
    box.innerHTML = `
      <button id="addScore" aria-haspopup="dialog" aria-controls="board">Ranking <svg aria-hidden="true"><use href="#nextIcon"/></svg></button>
      <strong id="signedName"></strong>
      <form id="signScore">
        <label for="resultName">${run ? 'Podpisz wynik' : 'Pseudonim'}</label>
        <div><input id="resultName" placeholder="Twój pseudonim" autocomplete="off" autocapitalize="words" maxlength="16" spellcheck="false" enterkeyhint="done" required>
        <button class="gold" type="submit">Zapisz</button></div>
      </form>
      <p id="signatureStatus" role="status"></p>`
    target.after(box)
    $('addScore').onclick = () => show(run)
    const signing = $('signScore'), field = $('resultName'), feedback = $('signatureStatus')
    if (!run) field.value = nickname
    signing.onkeydown = signing.onkeyup = e => e.stopPropagation()
    field.oninput = () => { if ([invalidName, reservedName].includes(feedback.textContent)) feedback.textContent = '' }
    signing.onsubmit = e => {
      e.preventDefault()
      if (run && run.name !== anonymous) return
      const name = cleanName(field.value)
      if (!name || name.toLowerCase() === anonymous) {
        feedback.textContent = name ? reservedName : invalidName
        return field.focus()
      }
      if (!run) {
        feedback.textContent = 'Zapisano na kolejne rundy'
        saveName(name, feedback)
        field.blur()
        return
      }
      // Sign the original row even if its automatic upload is still in flight.
      Object.assign(run, { name, published: false, sign: true })
      signatureStatus(automatic ? 'W kolejce' : '')
      saveName(name, feedback)
      record(run)
      $('addScore').focus({ preventScroll: true })
    }
    if (run) signatureStatus('')
  }

  return {
    get open() { return dialog.open },
    offer(n, target) {
      if (n.lesson) return
      if (n.team || n.mod || n.phase !== 'finished' || n.score <= 0 || n.challenge || n.preset || n.coaching) {
        latest = null
        return offerSignature(null, target)
      }
      const run = { id: submissionId(), name: nickname || anonymous, score: n.score, served: n.served,
        version, day: dayInWarsaw(), published: false, auto: true }
      latest = run
      offerSignature(run, target)
      record(run)
    },
  }
}
