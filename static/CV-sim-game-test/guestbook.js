import { portrait } from './olderman.js'
import { atLectern, entryCaption, firstSubject, guestbookDares, nibPosition } from './guestbook.mjs'

const css = document.createElement('link')
css.rel = 'stylesheet'
css.href = new URL('./guestbook.css', import.meta.url)
document.head.append(css)

const label = ['Na trzeźwo', 'Po piwie']
const reply = '„Za moich czasów dało się to przeczytać.”'
const subjectArrow = '<svg aria-hidden="true"><use href="#nextIcon"/></svg>'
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
  for (const stroke of strokes) ctx.stroke(stroke)
}

// Fit the existing postcard window. Leave its clock and postmark clear.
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
  for (const [i, leaf] of pair.entries()) {
    if (!leaf.signed) continue
    const width = double ? 425 : 780
    const center = double ? 260 + 474 * i : 497
    const y = double ? 221 : 109
    ctx.fillStyle = '#93381e'
    ctx.font = '600 35px jost'
    ctx.fillText(label[i] + '  ·  ' + leaf.clock, center, y - 25)
    ctx.save()
    ctx.translate(center - width / 2, y)
    ctx.scale(width / paperWidth, width / paperWidth)
    paper(ctx, leaf.signed)
    ctx.restore()
  }
  if (double) {
    ctx.fillStyle = '#885020'
    ctx.fillRect(496, 130, 2, 425)
    ctx.fillStyle = '#183e39'
    ctx.font = '600 36px jost'
    ctx.fillText(reply, 497, 654, 866)
    ctx.fillStyle = '#93381e'
    ctx.font = '400 27px limelight'
    ctx.fillText('FILISTER', 497, 705)
  }
  return page.toDataURL('image/png')
}

function makeDialog() {
  const dialog = document.createElement('dialog')
  dialog.id = 'guestbook'
  dialog.setAttribute('aria-labelledby', 'guestTitle')
  dialog.innerHTML = `
    <div class="bindingLeft">
      <h2 id="guestTitle">Księga gości</h2>
      <div class="keeper">${portrait}
        <figure hidden><canvas width="960" height="720"></canvas><figcaption></figcaption></figure>
      </div>
      <div class="subject"><strong>Olderman</strong><p id="guestDare"></p></div>
      <nav aria-label="Temat wpisu">
        <button id="prevDare" aria-label="Poprzedni temat">${subjectArrow}</button>
        <span id="guestSubject" role="img">${'<i></i>'.repeat(guestbookDares.length)}</span>
        <button id="nextDare" aria-label="Następny temat">${subjectArrow}</button>
      </nav>
      <button id="openLedger" aria-controls="oldLedger" hidden>Wcześniejsze wpisy</button>
    </div>
    <div class="bindingRight">
      <div class="inkHead"><span id="guestMood"></span><time></time>
        <button id="closeGuestbook" aria-label="Zamknij księgę"><svg viewBox="0 0 24 24"><path d="M5 5l14 14m0-14L5 19"/></svg></button>
      </div>
      <div class="inkWell">
        <div class="inkSheet">
          <canvas id="guestInk" width="960" height="720" aria-label="Pisz lub rysuj" aria-describedby="guestHint guestDare"></canvas>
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
        <button id="rewriteInk">Od nowa</button>
        <button id="viewEntry">Pocztówki ${subjectArrow}</button>
      </div>
    </div>
    <section id="oldLedger" hidden>
      <img alt="Wpis z poprzedniej knajpy">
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

export function createGuestbook({ onChange, save, view, prompt, pastEntries }) {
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
    show = $('#viewEntry')
  let night, pages, subject, side, pair, current, pointer, last, stroke

  function update() {
    const signed = !!current.signed && !current.editing
    dialog.classList.toggle('inkSaved', signed)
    $('#guestMood').textContent = label[side]
    $('time').textContent = signed ? current.clock : night.clock
    undo.hidden = discard.hidden = sign.hidden = signed
    rewrite.hidden = !signed
    show.hidden = !signed || !view || !pair.card
    undo.disabled = sign.disabled = !current.draft.length
    discard.disabled = !current.draft.length && !current.editing
    hint.textContent = signed ? reply : side ? 'Pióro chodzi na odwrót.' : 'Miejsce na podpis lub rysunek'
  }

  const ledger = $('#oldLedger')
  let archive = [],
    leaf = 0
  function browse(index) {
    if (!archive.length) return
    release()
    leaf = (index + archive.length) % archive.length
    const saved = archive[leaf]
    ledger.querySelector('img').src = saved.image
    $('#entryTitle').textContent = saved.title + ' · ' + (leaf + 1) + '/' + archive.length
    $('#olderEntry').disabled = $('#newerEntry').disabled = archive.length === 1
    if (ledger.hidden) {
      ledger.hidden = false
      dialog.setAttribute('aria-labelledby', 'entryTitle')
      $('#backToInk').focus()
    }
  }
  function write() {
    ledger.hidden = true
    dialog.setAttribute('aria-labelledby', 'guestTitle')
    if (dialog.open) $('#openLedger').focus()
  }
  $('#openLedger').onclick = () => browse(0)
  $('#olderEntry').onclick = () => browse(leaf - 1)
  $('#newerEntry').onclick = () => browse(leaf + 1)
  $('#backToInk').onclick = write
  function release() {
    if (pointer != null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
    pointer = stroke = last = null
    nib.setAttribute('hidden', '')
  }

  function turn(delta) {
    release()
    subject = (subject + delta + guestbookDares.length) % guestbookDares.length
    pair = pages[subject] ??= [{ draft: [] }, { draft: [] }]
    current = pair[side]
    $('#guestDare').textContent = guestbookDares[subject]
    const markers = $('#guestSubject')
    markers.setAttribute('aria-label', 'Temat ' + (subject + 1) + ' z ' + guestbookDares.length)
    for (const [i, mark] of [...markers.children].entries()) mark.classList.toggle('current', i === subject)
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
      stroke = new Path2D()
      stroke.moveTo(...last)
      current.draft.push(stroke)
      update()
    }
    stroke.lineTo(...point)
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
    if (pointer != null || e.button !== 0 || sign.hidden) return
    e.preventDefault()
    pointer = e.pointerId
    canvas.setPointerCapture(pointer)
    last = point(e)
    // Let a finger see the landing point before motion lays down ink.
  }
  canvas.onpointermove = (e) => {
    if (sign.hidden || (pointer != null && pointer !== e.pointerId)) return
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
    current.draft = []
    current.editing = false
    turn(0)
  }
  rewrite.onclick = () => {
    current.editing = true
    turn(0)
  }
  sign.onclick = () => {
    release()
    if (!current.draft.length) return
    const signed = { signed: current.draft, draft: [], clock: night.clock }
    const next = pair.slice()
    next[side] = signed
    try {
      const entry = entryCaption(subject, !!pair[1 - side].signed)
      pair.card = save(night, { ...entry, image: printPage(next) })
    } catch {
      hint.textContent = 'Nie udało się zapisać. Spróbuj jeszcze raz.'
      return
    }
    pair[side] = signed
    turn(0)
  }
  $('#nextDare').onclick = () => turn(1)
  $('#prevDare').onclick = () => turn(-1)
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
        browse(leaf + (e.key === 'ArrowLeft' ? -1 : 1))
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
    onChange()
  }
  return {
    get open() {
      return dialog.open
    },
    close,
    enter(n) {
      if (dialog.open || !atLectern(n)) return false
      if (night !== n) {
        night = n
        subject = firstSubject(n, prompt?.(n))
        pages = []
      }
      write()
      $('#openLedger').hidden = true
      pastEntries?.().then((entries) => {
        if (night !== n) return
        archive = entries
        $('#openLedger').hidden = !entries.length
      })
      side = Number(n.impairment > 0)
      turn(0)
      dialog.showModal()
      onChange()
      return true
    },
  }
}
