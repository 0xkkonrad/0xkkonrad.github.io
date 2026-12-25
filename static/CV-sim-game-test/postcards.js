import { challenge } from './challenge.js'
import { newNight, track, closeNight, takePhoto, signPage, recordSubjects, points, decimal } from './moments.mjs'
import { printCard, asFile, canSend, download } from './print.js'
import { icon as picture } from './icons.mjs'

const arrow = '<svg aria-hidden="true"><use href="#nextIcon"/></svg>'
const glyph = (shape) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + shape + '</svg>'
const closeMark = glyph('<path d="M5 5l14 14M19 5L5 19"/>')
const saveMark = glyph('<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>')
const shareMark = glyph('<path d="M12 15V3m-5 5 5-5 5 5M8 10H4v11h16V10h-4"/>')
const cameraMark = glyph('<path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/>')
const dots = glyph('<path stroke-width="4" d="M5 12h0m7 0h0m7 0h0"/>')
const cap = '<img src="./assets/dekiel.svg" alt="">'
const icon = picture('album')
const el = (tag, copy) => {
  const item = document.createElement(tag)
  item.textContent = copy
  return item
}
function panel(id, name, content, close) {
  const box = document.createElement('dialog')
  box.id = id
  box.setAttribute('aria-label', name)
  box.innerHTML = content
  document.body.append(box)
  box.onclose = () => {
    box.remove()
    close?.()
  }
  box.showModal()
  return box
}

function details(n) {
  const box = panel('breakdown', 'Statystyki', '<h2>Statystyki</h2><article></article><button class="gold">Wróć</button>')
  box.querySelector('button').onclick = () => box.close()
  function column(heading, rows) {
    const group = el('section', '')
    group.append(el('h3', heading))
    const list = el('dl', '')
    for (const [name, value, id] of rows) {
      const metric = el('dd', value)
      if (id) metric.id = id
      list.append(el('dt', name), metric)
    }
    group.append(list)
    box.querySelector('article').append(group)
  }
  column('Przy stołach', [
    ['Wszystkie podania', n.served],
    ['Twoje podania', n.served - n.delegated],
    ['Z pamięci', n.remembered],
    ['Idealne podania z rzędu', n.bestPerfect],
    ['Najdłuższa seria', n.bestChain],
    ['Szybkie podania z rzędu', n.bestRun],
    ['Obsłużone stoły', n.rounds],
    ['W ostatniej chwili', n.saves],
    ['Najdłuższe podanie', n.longSlide ? decimal(n.longSlide) + ' m' : '—'],
    ['Pieśni bez pomyłki', n.asked ? n.sung + ' / ' + n.asked : '—'],
  ])
  column('Na sali', [
    ['Twoje złapane kufle', n.catches],
    ['Drugi fuks · podane', n.delegated],
    ['Drugi fuks · umyte', n.helper.washed],
    ['Drugi fuks · złapane', n.helper.catches],
    ['Rozlano', decimal(n.spilled, 2) + ' l'],
    ['Oblani goście', n.soaked, 'splashed'],
    ['Stłuczone kufle', n.broken],
    ['Toasty', n.toasts],
    ['Eksy', n.penalties],
    ['Koniec knajpy', n.clock],
  ])
}
import { grades, grade } from './evening.mjs'
export function renderEnding(ending, n, best, roll, { play, menu, gallery }) {
  const cover = roll.cards[0]
  const rank = grade(n.score), end = n.phase === 'finished'
  const title = end ? (grades[rank - 1]?.title || 'Do poprawki') : 'WASTED'
  const last = n.asked ? ['Pagina', n.sung + '/' + n.asked] : ['Złapane', n.catches]
  ending.innerHTML = `
    <div class="finalSpread">
      <section class="finalScore">
        <div class="lastCall">${cap}<span>${end ? 'Północ' : 'Piąty kufel'}</span><i></i>${n.clock}</div>
        <h2 class="wasted ${end ? 'verdict' : ''}">${title}</h2>
        <div class="dekle" role="img" aria-label="Dekle ${rank} z 3">${grades.map((_, i) => '<img alt="" class="' + (i < rank ? 'earned' : '') + '" src="./assets/dekiel.svg">').join('')}</div>
        <div class="resultScore">${points(n.score)}</div>
        <div class="bestScore">${roll.best ? 'Nowy rekord' + (best ? '  +' + points(n.score - best) : '') : best ? 'Rekord  ' + points(best) : 'Koniec knajpy'}</div>
        <small>${rank < grades.length ? grades[rank].points - n.score + ' pkt do oceny „' + grades[rank].title + '”' : best > n.score ? (best - n.score + 1) + ' pkt do rekordu' : ''}</small>
        <dl>${[['Podano', n.served], ['Seria', n.bestChain], last].map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('')}</dl>
        <div class="duet">Ty <b>${n.served - n.delegated}</b> · Drugi fuks <b>${n.delegated}</b></div>
        <div id="rematch"></div>
        <div class="finalActions">
          <button id="again" class="gold">Jeszcze raz ${arrow}</button><button id="toMenu">Menu</button>
        </div>
        <button id="details">Statystyki ${arrow}</button>
      </section>
      <button id="openPrints"><span class="cover"></span><span>${icon}Pocztówki <b>${roll.cards.length}</b></span></button>
    </div>`
  const $ = (s) => ending.querySelector(s)
  $('#again').onclick = () => play(n.challenge || { seed: n.seed })
  challenge.ending($('#rematch'), n)
  $('#toMenu').onclick = menu
  $('#details').onclick = () => details(n)
  $('#openPrints').onclick = gallery
  const mount = $('.cover')
  printCard(cover, roll.frames[cover.frame])
    .then((canvas) => mount.append(canvas))
    .catch(() => (mount.textContent = cover.title))
  $('#again').focus({ preventScroll: true })
}

// The browser holds at most five recent evenings and one older record.
// A denied or full database never prevents playing or exporting a photo.
function archive(onError) {
  const rolls = new Map()
  let db
  function prune(store) {
    const sorted = list()
    const record = sorted.find((r) => r.best)
    for (const r of sorted.slice(5)) {
      if (r === record) continue
      rolls.delete(r.id)
      store?.delete(r.id)
    }
  }
  function list() {
    return [...rolls.values()].sort((a, b) => b.id - a.id)
  }
  const ready = new Promise((resolve, reject) => {
    // Preserve postcards already saved under the playtest storage key.
    const req = indexedDB.open('charny-convent', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('nights', { keyPath: 'id' })
    req.onerror = req.onblocked = reject
    req.onsuccess = () => {
      db = req.result
      const read = db.transaction('nights').objectStore('nights').getAll()
      read.onerror = reject
      read.onsuccess = () => {
        for (const roll of read.result) if (!rolls.has(roll.id)) rolls.set(roll.id, roll)
        resolve()
      }
    }
  }).catch(onError)
  function save(roll) {
    rolls.set(roll.id, roll)
    ready
      .then(() => {
        if (!db) {
          prune()
          return
        }
        const tx = db.transaction('nights', 'readwrite')
        tx.onabort = onError
        const store = tx.objectStore('nights')
        store.put(roll)
        prune(store)
      })
      .catch(onError)
  }
  return { ready, list, save }
}

function browse(box, rolls, requested, retake, remember) {
  const $ = (s) => box.querySelector(s)
  const status = $('#exportStatus'),
    stage = $('#printStage'),
    save = $('#savePrint'),
    send = $('#sharePrint')
  let turn = 0,
    current,
    roll,
    file,
    original = false
  const nightMenu = $('#evening')
  const labels = $('#cardList')
  const more = $('#morePrint')
  const options = $('#printOptions')
  function expand(open) {
    more.setAttribute('aria-expanded', String(open))
    options.hidden = !open
  }
  more.onclick = () => expand(options.hidden)
  function dismiss(event) {
    if (!options.hidden && !event.target.closest('.printTools')) expand(false)
  }
  box.addEventListener('pointerdown', dismiss)
  box.addEventListener('focusin', dismiss)
  box.oncancel = (event) => {
    if (options.hidden) return
    event.preventDefault()
    expand(false)
    more.focus()
  }
  const warning = () => (status.textContent = 'Nie udało się zapisać obrazu. Spróbuj ponownie.')
  function draw() {
    const token = ++turn
    const card = roll.cards[current]
    const manual = card.category === 'Zdjęcie'
    const frame = manual ? card.frame : (card.choice ?? card.frame)
    $('#position').textContent = current + 1 + ' / ' + roll.cards.length
    $('.printNav').hidden = labels.hidden = roll.cards.length === 1
    $('#typePrint').hidden = !manual
    $('#typePrint').textContent = original ? 'Dodaj ramkę' : 'Pokaż oryginał'
    $('#typePrint').onclick = () => {
      original = !original
      expand(false)
      more.focus()
      draw()
    }
    $('#another').hidden = !retake
    $('#another').onclick = () => box.close('again')
    const choices = $('#ownFrames')
    choices.replaceChildren()
    const shots = roll.cards.filter((c) => c.category === 'Zdjęcie')
    choices.hidden = manual || card.category === 'Księga gości' || !shots.length
    if (!choices.hidden) {
      choices.append(el('span', 'Zmień zdjęcie'))
      for (const [i, shot] of [card, ...shots].entries()) {
        const btn = el('button', '')
        btn.setAttribute('aria-label', i ? 'Zdjęcie ' + i : 'Oryginalny kadr')
        btn.setAttribute('aria-pressed', String(frame === shot.frame))
        const thumb = new Image()
        thumb.src = roll.frames[shot.frame] || './assets/dekiel.svg'
        thumb.alt = ''
        btn.append(thumb)
        btn.onclick = () => {
          card.choice = shot.frame
          labels.children[current].querySelector('img').src = thumb.src
          remember(roll)
          expand(false)
          more.focus()
          draw()
        }
        choices.append(btn)
      }
    }
    for (const [i, button] of [...labels.children].entries()) button.setAttribute('aria-current', String(i === current))
    if (!labels.hidden) labels.children[current].scrollIntoView({ block: 'nearest', inline: 'nearest' })
    stage.setAttribute('aria-label', card.title)
    stage.replaceChildren()
    status.textContent = ''
    file = null
    const dare = $('#dareButton')
    challenge.offer(dare, card, () => file)
    more.hidden = !manual && choices.hidden && dare.hidden
    send.disabled = save.disabled = true
    printCard(card, roll.frames[frame], original)
      .then((canvas) => {
        if (turn !== token || !box.open) return
        stage.append(canvas)
        return asFile(canvas, card, original)
      })
      .then((result) => {
        if (!result || turn !== token || !box.open) return
        file = result
        save.disabled = false
        send.hidden = !canSend(file)
        send.disabled = false
      })
      .catch(() => {
        if (turn === token) warning()
      })
  }
  function select(index) {
    current = (index + roll.cards.length) % roll.cards.length
    original = roll.cards[current].category === 'Zdjęcie'
    expand(false)
    draw()
  }
  function showNight(i) {
    roll = rolls[i]
    labels.replaceChildren()
    for (const [j, card] of roll.cards.entries()) {
      const button = el('button', '')
      const thumb = new Image()
      thumb.alt = ''
      thumb.loading = 'lazy'
      thumb.src = roll.frames[card.choice ?? card.frame] || './assets/dekiel.svg'
      const title = card.category === 'Zdjęcie' ? card.line.replace(' nr ', ' ') : card.title
      button.title = title
      button.setAttribute('aria-label', title + ', ' + card.clock)
      button.append(thumb, el('b', title), el('time', card.clock))
      button.onclick = () => select(j)
      labels.append(button)
    }
    select(Math.max(0, roll.cards.indexOf(requested)))
  }
  for (const [i, r] of rolls.entries()) {
    const date = new Date(r.id).toLocaleString('pl-PL', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
    const label = r.finished ? ' · ' + points(r.cards[0].score) : ''
    nightMenu.add(new Option(date + label, String(i)))
  }
  nightMenu.hidden = rolls.length < 2
  nightMenu.onchange = () => showNight(nightMenu.selectedIndex)
  // Swipe the image. Let the browser scroll the strip of thumbnails.
  let start
  stage.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0 || !options.hidden) return
    start = { id: event.pointerId, x: event.clientX, y: event.clientY }
    stage.setPointerCapture(event.pointerId)
  }
  stage.onpointercancel = () => (start = null)
  stage.onpointerup = (event) => {
    if (event.pointerId !== start?.id) return
    const dx = event.clientX - start.x, dy = event.clientY - start.y
    start = null
    if (roll.cards.length > 1 && Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.4)) select(current + (dx < 0 ? 1 : -1))
  }
  $('#previousPrint').onclick = () => select(current - 1)
  $('#nextPrint').onclick = () => select(current + 1)
  box.onkeydown = (e) => {
    if (e.target === nightMenu || !options.hidden || roll.cards.length < 2) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      select(current + (e.key === 'ArrowRight' ? 1 : -1))
    }
  }
  save.onclick = () => {
    try {
      download(file)
    } catch {
      warning()
    }
  }
  send.onclick = async () => {
    if (!file) return
    const card = roll.cards[current]
    try {
      await navigator.share({
        files: [file],
        title: 'Czarny Konwent: Pierwsza knajpa',
        text: ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
          ? card.dare
          : card.dare + ' ' + location.origin + location.pathname,
      })
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = 'Nie udało się udostępnić. Pobierz obraz i wyślij go znajomym.'
    }
  }
  const initial = Math.max(0, rolls.findIndex((r) => r.cards.includes(requested)))
  nightMenu.selectedIndex = initial
  showNight(initial)
}

export function postcards(onChange) {
  let box,
    roll,
    observe,
    snapshot,
    temporary = false
  function failure() {
    temporary = true
    const warning = box?.querySelector('#storageStatus')
    if (warning) warning.hidden = false
  }
  const store = archive(failure)
  const tag = document.createElement('span')
  tag.id = 'albumNotice'
  tag.hidden = true
  document.getElementById('hud').append(tag)
  let until = 0
  function notify(n, unlocked) {
    if (unlocked?.category !== 'Odznaka') return unlocked
    tag.innerHTML = icon
    tag.append(unlocked.title)
    until = n.t + 2.8
    return unlocked
  }
  async function show(mode, requested, retake) {
    if (box?.open) return
    const closeLabel =
      retake || requested?.category === 'Księga gości'
        ? 'Wróć do gry'
        : mode === 'menu'
          ? 'Menu'
          : mode === 'play'
            ? 'Pauza'
            : 'Wynik'
    const sheet = panel(
      'postcards',
      'Pocztówki',
      `
      <header class="albumTop"><h2>Pocztówki</h2>
        <select id="evening" aria-label="Wybierz wieczór" hidden></select>
        <button id="closeAlbum" title="${closeLabel}" aria-label="Zamknij · ${closeLabel}">${closeMark}</button>
      </header>
      <p id="storageStatus" role="alert" hidden>Brak zapisu. Pobierz zdjęcia przed zamknięciem karty.</p>
      <div id="noPictures" hidden>${icon}<h3>Pusty album</h3><p>Podaj pierwszy kufel albo zrób zdjęcie aparatem przy fortepianie.</p></div>
      <div id="collection" hidden>
        <div id="printStage" role="group"></div>
        <nav id="cardList" aria-label="Wybierz pocztówkę"></nav>
        <div class="printBar">
          <nav class="printNav" aria-label="Przeglądaj">
            <button id="previousPrint" aria-label="Poprzednia">${arrow}</button>
            <span id="position" aria-live="polite"></span>
            <button id="nextPrint" aria-label="Następna">${arrow}</button>
          </nav>
          <div class="printActions">
            <button id="another" title="Kolejne zdjęcie" aria-label="Kolejne zdjęcie">${cameraMark}</button>
            <button id="sharePrint" title="Udostępnij" aria-label="Udostępnij" hidden disabled>${shareMark}</button>
            <button id="savePrint" title="Pobierz PNG" aria-label="Pobierz PNG" class="gold" disabled>${saveMark}<span>Pobierz</span></button>
            <div class="printTools">
              <button id="morePrint" title="Więcej" aria-label="Więcej" aria-expanded="false" aria-controls="printOptions">${dots}</button>
              <div id="printOptions" role="group" aria-label="Opcje pocztówki" hidden>
                <button id="typePrint"></button>
                <div id="ownFrames"></div>
                <div id="dareButton"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p id="exportStatus" role="status"></p>`,
      () => {
        onChange()
        if (sheet.returnValue === 'again') retake?.()
      },
    )
    box = sheet
    onChange()
    box.querySelector('#closeAlbum').onclick = () => sheet.close()
    await store.ready
    if (!sheet.open) return
    const rolls = store.list()
    sheet.querySelector('#storageStatus').hidden = !temporary
    sheet.querySelector('#noPictures').hidden = !!rolls.length
    if (!rolls.length) return
    sheet.querySelector('#collection').hidden = false
    browse(sheet, rolls, requested, retake, store.save)
  }
  return {
    // Still open until the close event has told the game: a frame may run in between.
    get open() {
      return !!box?.isConnected
    },
    // A postcard earned in play develops after its frame. Until then the roll
    // holds a placeholder, which stays the cap picture if developing fails.
    start(capture, develop = capture) {
      snapshot = () => {
        try {
          return capture()
        } catch {
          return null
        }
      }
      const night = (roll = newNight())
      let developing = 0
      const later = () => {
        let image
        try {
          image = develop()
        } catch {
          return null
        }
        if (typeof image?.then !== 'function') return image
        const mark = './assets/dekiel.svg#developing-' + ++developing
        image.then((url) => {
          const frame = night.frames.indexOf(mark)
          if (!url || frame < 0) return
          night.frames[frame] = url
          store.save(night)
        })
        return mark
      }
      observe = track(roll, later, store.save)
      until = 0
    },
    observe(n) {
      notify(n, observe(n))
      const hidden = n.t >= until || !!n.eks || !!n.cantus || n.phase !== 'play' || !!n.charge || n.pouring >= 0
      if (tag.hidden !== hidden) tag.hidden = hidden
    },
    reply(card) {
      const frame = snapshot()
      if (frame) card.frame = roll.frames.push(frame) - 1
      roll.cards.push(card)
      store.save(roll)
    },
    async pastEntries() {
      await store.ready
      return store.list().filter((r) => r !== roll).flatMap((r) => r.cards
        .filter((c) => c.category === 'Księga gości' && r.frames[c.frame])
        .map((c) => ({ title: c.title, image: r.frames[c.frame] })))
    },
    guestbook(n, entry) {
      const page = signPage(roll, n, entry)
      if (!notify(n, observe(n, entry.image))) store.save(roll)
      return page
    },
    photo(n, image, again, subjects) {
      const card = takePhoto(roll, n, image, subjects?.outside)
      recordSubjects(n, subjects)
      notify(n, observe(n, image))
      store.save(roll)
      show('play', card, again)
    },
    finish(n, best) {
      closeNight(roll, n, best, snapshot)
      store.save(roll)
      return roll
    },
    show,
  }
}
