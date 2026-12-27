import { translate } from './localize.js'
import { portrait } from './olderman.js'
import { atLectern, hasDrawing, inkPoint, maxStrokes, nibPosition } from './guestbook.mjs'
import * as shared from './public-book.js'

const css = document.createElement('link')
css.rel = 'stylesheet'
css.href = new URL('./guestbook.css', import.meta.url)
document.head.append(css)

const label = ['Na trzeźwo', 'Po piwie']
function publicIcon(id, label) {
  return `<span id="${id}" role="img" aria-label="${label}" title="${label}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg></span>`
}
const paperWidth = 960,
  paperHeight = 720

function paper(ctx, strokes) {
  ctx.fillStyle = '#ffefce'
  ctx.fillRect(0, 0, paperWidth, paperHeight)
  ctx.strokeStyle = '#9b854861'
  ctx.lineWidth = 1.5
  for (let i = 1; i < 10; i++) {
    ctx.beginPath()
    ctx.moveTo(0, i * 72)
    ctx.lineTo(paperWidth, i * 72)
    ctx.stroke()
  }
  ctx.strokeStyle = '#ba513b8c'
  ctx.strokeRect(70, 0, 5, paperHeight)
  ctx.strokeStyle = '#142e58'
  ctx.lineWidth = 7
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const stroke of strokes) ctx.stroke(stroke.path)
}

// Save just a flattened image to IndexedDB, never the player's pen movements.
function printPage(pair) {
  const page = document.createElement('canvas')
  page.width = 994
  page.height = 797
  const ctx = page.getContext('2d')
  const double = !!(pair[0].signed && pair[1].signed)
  ctx.fillStyle = '#f6e5bb'
  ctx.fillRect(0, 0, page.width, page.height)
  ctx.strokeStyle = '#885020'
  ctx.lineWidth = 2
  for (const inset of [12, 19]) ctx.strokeRect(inset, inset, page.width - inset * 2, page.height - inset * 2)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#93381e'
  ctx.font = '400 38px limelight'
  ctx.fillText(translate('Księga Gości'), 497, double ? 146 : 82, 910)
  for (const [i, leaf] of pair.entries()) {
    if (!leaf.signed) continue
    const width = double ? 425 : 780
    const center = double ? 260 + 474 * i : 497
    const y = double ? 221 : 109
    ctx.save()
    ctx.translate(center - width / 2, y)
    ctx.scale(width / paperWidth, width / paperWidth)
    paper(ctx, leaf.signed)
    ctx.restore()
  }
  if (double) {
    ctx.fillStyle = '#885020'
    ctx.fillRect(496, 190, 2, 384)
  }
  return page.toDataURL('image/png')
}

function makeDialog() {
  const dialog = document.createElement('dialog')
  dialog.id = 'guestbook'
  dialog.setAttribute('aria-labelledby', 'guestTitle')
  dialog.innerHTML = `
    <div class="bindingLeft">
      <h2 id="guestTitle">Księga Gości</h2>
      <div class="keeper">${portrait}
        <figure hidden><canvas width="960" height="720"></canvas><figcaption></figcaption></figure>
      </div>
      <div class="guestLinks">
        <button id="openLedger" aria-controls="oldLedger" hidden>Moje wpisy</button>
        <button id="publicLedger" aria-controls="oldLedger" hidden>Wpisy gości</button>
      </div>
    </div>
    <div class="bindingRight">
      <div class="inkHead">${publicIcon('guestPrivacy', 'Wpis publiczny po zapisaniu')}
        <button id="closeGuestbook" aria-label="Zamknij księgę"><svg viewBox="0 0 24 24"><path d="M5 5l14 14m0-14L5 19"/></svg></button>
      </div>
      <div class="inkWell">
        <div class="inkSheet">
          <canvas id="guestInk" width="960" height="720" aria-label="Pisz lub rysuj" aria-describedby="guestPrivacy guestHint"></canvas>
          <svg id="guestNib" aria-hidden="true" viewBox="0 0 40 44" hidden>
            <circle cx="7" cy="37" r="6" fill="#c6371c" stroke="#fff9dc" stroke-width="2"/>
            <path d="M7 37l4-21 12-6 10 10-6 13z" fill="#ffce72" stroke="#122d46"/>
            <path d="M7 37l12-12M23 10l5-6 11 11-6 5z" fill="#122d46" stroke="#122d46"/>
            <circle cx="19" cy="25" r="3" fill="#122d46" stroke="none"/>
          </svg>
        </div>
      </div>
      <p id="guestHint" role="status"></p>
      <div class="inkActions">
        <button id="undoInk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5L2 11l6 6M2 11h13q7 0 7 9"/></svg>Cofnij</button>
        <button id="discardInk">Odrzuć</button>
        <button id="signPage">Zapisz wpis</button>
        <button id="publishInk" hidden>Ponów</button>
        <button id="rewriteInk">Od nowa</button>
        <button id="viewEntry">Pocztówki</button>
      </div>
    </div>
    <section id="oldLedger" hidden>
      <img alt="Wpis z poprzedniej knajpy">
      <canvas id="publicInk" hidden aria-label="Rysunek gościa"></canvas>
      <button id="retryLedger" hidden>Spróbuj ponownie</button>
      <p id="entryTitle" aria-live="polite"></p>
      <nav aria-label="Wcześniejsze wpisy">
        <button id="olderEntry" aria-label="Poprzedni wpis">‹</button>
        <button id="backToInk">Wróć do wpisu</button>
        <button id="newerEntry" aria-label="Następny wpis">›</button>
      </nav>
    </section>`
  document.body.append(dialog)
  return dialog
}

export function createGuestbook({ onChange, save, view, pastEntries }) {
  const dialog = makeDialog()
  const $ = (selector) => dialog.querySelector(selector)
  const canvas = $('#guestInk'),
    ctx = canvas.getContext('2d')
  const nib = $('#guestNib'),
    hint = $('#guestHint')
  const undo = $('#undoInk'),
    discard = $('#discardInk'),
    sign = $('#signPage')
  const rewrite = $('#rewriteInk'),
    show = $('#viewEntry'),
    publish = $('#publishInk')
  let night, side, pair, current, pointer, last, stroke
  let final
  const sheet = $('.inkSheet')
  const well = $('.inkWell')

  async function connect() {
    if (!await shared.available()) return
    $('#publicLedger').hidden = false
  }

  function update() {
    if (final) {
      const limit = final.querySelector('#endLimit')
      const text = current.draft.length >= maxStrokes ? `Limit ${maxStrokes} kresek. Cofnij ostatnią.` : ''
      if (limit.textContent !== text) limit.textContent = text
      final.querySelector('#endUndo').disabled = final.querySelector('#endClear').disabled = !current.draft.length
      return
    }
    const signed = !!current.signed && !current.editing
    dialog.classList.toggle('inkSaved', signed)
    undo.hidden = discard.hidden = sign.hidden = signed
    rewrite.hidden = !signed
    show.hidden = !signed || !view || !pair.card
    publish.hidden = !signed || !current.retry
    undo.disabled = sign.disabled = !current.draft.length
    discard.disabled = !current.draft.length && !current.editing
    hint.textContent = signed ? current.status || '' : ''
  }

  async function send(page) {
    page.retry = false
    page.status = 'Publikowanie…'
    update()
    try {
      await shared.publish(page, side)
      page.status = 'Opublikowano'
    } catch (error) {
      page.retry = !['size', 'local'].includes(error.message)
      page.status = error.message === 'size' ? 'Za dużo kresek. Limit to 128.'
        : error.message === 'local' ? 'Zapisano lokalnie'
        : error.message === 'limit' ? 'Spróbuj za minutę.' : 'Nie udało się potwierdzić. Spróbuj ponownie.'
    } finally {
      if (current === page && dialog.open) update()
    }
  }
  publish.onclick = () => send(current)

  const ledger = $('#oldLedger')
  const image = $('#oldLedger img'), publicInk = $('#publicInk'), retry = $('#retryLedger')
  const title = $('#entryTitle'), prev = $('#olderEntry'), next = $('#newerEntry')
  let archive = [],
    leaf = 0
  let readingPublic = false, readId = 0, batch, cursors

  function openLedger(isPublic) {
    release()
    readingPublic = isPublic
    image.hidden = isPublic
    publicInk.hidden = retry.hidden = true
    ledger.hidden = false
    dialog.setAttribute('aria-labelledby', 'entryTitle')
    $('#backToInk').focus()
  }

  function browse(index) {
    if (!archive.length) return
    leaf = (index + archive.length) % archive.length
    const saved = archive[leaf]
    image.src = saved.image
    title.textContent = 'Księga Gości · ' + (leaf + 1) + '/' + archive.length
    prev.disabled = next.disabled = archive.length === 1
  }

  function display(index) {
    leaf = index
    const entry = batch.entries[leaf]
    prev.disabled = leaf <= 0 && cursors.length === 1
    next.disabled = leaf >= batch.entries.length - 1 && !batch.before
    publicInk.hidden = !entry
    if (!entry) {
      title.textContent = 'Brak wpisów'
      return
    }
    if (publicInk.width !== paperWidth) {
      publicInk.width = paperWidth
      publicInk.height = paperHeight
    }
    paper(publicInk.getContext('2d'), shared.paths(entry.ink))
    const date = entry.day.split('-').reverse().join('.')
    title.textContent = ['Księga Gości', label[entry.side], date].join(' · ')
  }

  async function loadBatch(stack, backwards = false) {
    const id = ++readId
    title.textContent = 'Wczytywanie…'
    publicInk.hidden = retry.hidden = prev.disabled = next.disabled = true
    try {
      const result = await shared.readBatch(stack.at(-1))
      if (id !== readId) return
      cursors = stack
      batch = result
      display(backwards ? Math.max(0, batch.entries.length - 1) : 0)
    } catch {
      if (id !== readId) return
      title.textContent = 'Nie udało się wczytać wpisów'
      retry.hidden = false
      retry.onclick = () => loadBatch(stack, backwards)
    }
  }

  function flip(step) {
    if (!readingPublic) return browse(leaf + step)
    if (leaf + step < 0) return loadBatch(cursors.slice(0, -1), true)
    if (leaf + step >= batch.entries.length) return loadBatch([...cursors, batch.before])
    display(leaf + step)
  }
  function write() {
    readId++
    batch = cursors = null
    retry.onclick = null
    ledger.hidden = true
    dialog.setAttribute('aria-labelledby', 'guestTitle')
    if (final && dialog.open) {
      dialog.close()
      final.querySelector('#endLedger').focus({ preventScroll: true })
      onChange()
    } else if (dialog.open) $(readingPublic ? '#publicLedger' : '#openLedger').focus()
  }
  $('#openLedger').onclick = () => {
    openLedger(false)
    browse(0)
  }
  $('#publicLedger').onclick = () => {
    openLedger(true)
    loadBatch([0])
  }
  prev.onclick = () => flip(-1)
  next.onclick = () => flip(1)
  $('#backToInk').onclick = write
  function release() {
    if (pointer != null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
    pointer = stroke = last = null
    nib.setAttribute('hidden', '')
  }

  function renderPage() {
    release()
    current = pair[side]
    const previous = pair[1 - side]
    $('.keeper figure').hidden = !previous.signed
    $('.keeper .elder').toggleAttribute('hidden', !!previous.signed)
    if (previous.signed) {
      paper($('.keeper canvas').getContext('2d'), previous.signed)
      $('.keeper figcaption').textContent = label[1 - side] + ' · ' + previous.clock
    }
    paper(ctx, current.editing ? current.draft : current.signed || current.draft)
    update()
  }

  function point(e) {
    const [u, v] = nibPosition(canvas.getBoundingClientRect(), e.clientX, e.clientY, side)
    nib.removeAttribute('hidden')
    nib.style.left = u * 100 + '%'
    nib.style.top = v * 100 + '%'
    return [u * paperWidth, v * paperHeight]
  }
  function draw(point) {
    // Safari paints nothing for a segment of zero length. Let a tap leave a dot.
    if (point[0] === last[0] && point[1] === last[1]) point = [point[0] + 0.01, point[1]]
    if (!stroke) {
      stroke = { path: new Path2D(), points: [inkPoint(last)] }
      stroke.path.moveTo(...last)
      current.draft.push(stroke)
      update()
    }
    stroke.path.lineTo(...point)
    const packed = inkPoint(point)
    if (packed !== stroke.points[stroke.points.length - 1]) stroke.points.push(packed)
    ctx.beginPath()
    ctx.moveTo(...last)
    ctx.lineTo(...point)
    ctx.stroke()
    last = point
  }
  // Keep a fast finger stroke from starting a browser fling. That gesture
  // otherwise consumes the next tap on Undo, even with touch-action: none.
  canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false })
  canvas.onpointerdown = (e) => {
    if (pointer != null || e.button !== 0 || (!final && sign.hidden)) return
    e.preventDefault()
    if (final && current.draft.length >= maxStrokes) return
    pointer = e.pointerId
    canvas.setPointerCapture(pointer)
    last = point(e)
    // Let a finger see the landing point before motion lays down ink.
  }
  canvas.onpointermove = (e) => {
    if ((!final && sign.hidden) || (pointer != null && pointer !== e.pointerId)) return
    const pos = point(e)
    if (pointer != null) draw(pos)
  }
  canvas.onpointerleave = () => {
    if (pointer == null) nib.setAttribute('hidden', '')
  }
  canvas.onpointerup = (e) => {
    if (pointer !== e.pointerId) return
    draw(point(e))
    release()
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (pointer === e.pointerId) release()
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  undo.onclick = () => {
    release()
    current.draft.pop()
    paper(ctx, current.draft)
    update()
  }
  discard.onclick = () => {
    release()
    current.draft = []
    current.editing = false
    if (final) {
      paper(ctx, current.draft)
      update()
      return
    }
    renderPage()
  }
  rewrite.onclick = () => {
    current.editing = true
    renderPage()
  }
  sign.onclick = () => {
    release()
    if (!current.draft.length) return
    const signed = { signed: current.draft, draft: [], clock: night.clock }
    const next = pair.slice()
    next[side] = signed
    try {
      pair.card = save(night, { double: !!pair[1 - side].signed, image: printPage(next) })
    } catch {
      hint.textContent = 'Nie udało się zapisać. Spróbuj jeszcze raz.'
      return
    }
    pair[side] = signed
    renderPage()
    if (hasDrawing(signed.signed)) send(signed)
  }
  $('#closeGuestbook').onclick = close
  show.onclick = () => {
    close()
    view(pair.card)
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    if (ledger.hidden) close()
    else write()
  }
  dialog.onkeydown = (e) => {
    if (!ledger.hidden) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        $(e.key === 'ArrowLeft' ? '#olderEntry' : '#newerEntry').click()
      }
      return
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      if (!undo.hidden) undo.click()
    }
  }
  function close() {
    if (!dialog.open) return
    release()
    dialog.close()
    write()
    onChange()
  }

  // Reuse the pen and paper, but start a separate, steady hand on the
  // result screen. An unfinished lectern page must never be published here.
  function result(n, panel) {
    night = n
    side = 0
    current = { draft: [] }
    final = panel
    panel.innerHTML = `
      <header><h3 id="bookTitle">Księga Gości</h3>
        <button id="endLedger" aria-label="Przeglądaj wpisy gości" title="Przeglądaj wpisy gości">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>
        </button>
      </header>
      <footer>
        ${publicIcon('endPrivacy', 'Wpis publiczny po wyjściu')}
        <span id="endLimit" role="status"></span>
        <button id="endUndo" aria-label="Cofnij">${undo.querySelector('svg').outerHTML}</button>
        <button id="endClear" aria-label="Wyczyść"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg></button>
      </footer>`
    panel.querySelector('footer').before(sheet)
    canvas.setAttribute('aria-describedby', 'endPrivacy endLimit')
    panel.querySelector('#endUndo').onclick = undo.onclick
    panel.querySelector('#endClear').onclick = discard.onclick
    panel.querySelector('#endLedger').onclick = () => {
      openLedger(true)
      dialog.showModal()
      onChange()
      loadBatch([0])
    }
    paper(ctx, current.draft)
    update()
  }

  function leaveResult() {
    if (!final) return
    release()
    well.append(sheet)
    canvas.setAttribute('aria-describedby', 'guestPrivacy guestHint')
    final = null
    if (hasDrawing(current.draft)) {
      const page = { signed: current.draft, clock: night.clock }
      shared.publish(page, side).catch(() => { /* Retried from the public outbox. */ })
      try {
        const image = printPage([page, {}])
        save(night, { final: true, image })
      } catch { /* A local postcard failure should never block the next round. */ }
    }
    night = null
    current = null
  }
  window.addEventListener('pagehide', e => { if (!e.persisted) leaveResult() })
  return {
    result,
    leaveResult,
    get open() {
      return dialog.open
    },
    close,
    enter(n) {
      if (dialog.open || !atLectern(n)) return false
      if (night !== n) {
        night = n
        pair = [{ draft: [] }, { draft: [] }]
      }
      write()
      $('#openLedger').hidden = true
      pastEntries?.().then((entries) => {
        if (night !== n) return
        archive = entries
        $('#openLedger').hidden = !entries.length
      })
      side = Number(n.impairment > 0)
      renderPage()
      dialog.showModal()
      connect()
      onChange()
      return true
    },
  }
}
