import { edition, read, api, post, languages, builtIn, custom, standard, link } from './edition.js'
import { houses, valid, encode } from './config.js'
import { culture } from './culture.js'
import { local } from './words.js'
import { market } from './market.js'
import { songURL } from './sound.js'

const { lang } = edition
const c = culture[lang], t = local(lang)
const tr = (line) => line.split('|')[['en','de','pl','lv','et'].indexOf(lang)]
const $ = (s) => document.querySelector(s)
const panel = $('#panel'), dialog = $('#extensions')
const q = new URLSearchParams(location.search)
const returned = q.get('session')
if (returned) history.replaceState(null, '', link(edition))
let { design, code, pack } = edition
let session = read('subscriber'), proof = read('proof')
let events, playing, pending, selected = false
const write = (key, value) => {
  try {
    localStorage.setItem('fuchs.' + key, value)
    return true
  } catch {
    problem(t.storage)
    return false
  }
}
const esc = (s) => String(s).replace(/[&<>"']/g, (x) => '&#' + x.charCodeAt(0) + ';')
function problem(message = t[32]) {
  if (dialog.open) {
    const err = $('#panel .problem') || panel.appendChild(document.createElement('div'))
    err.className = 'problem'
    err.textContent = message
    err.setAttribute('role', 'alert')
    err.scrollIntoView({ block: 'nearest' })
  } else events.problem(message)
}
function button(parent, label, fn, cls = '') {
  const b = document.createElement('button')
  b.textContent = label
  b.className = cls
  b.onclick = async () => {
    try {
      await fn(b)
    } catch {
      problem()
    }
  }
  parent.append(b)
  return b
}
function show(title, html = '') {
  stopSong()
  panel.innerHTML = '<h2 id="extensionTitle">' + esc(title) + '</h2>' + html
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function download(name, url, label) {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.textContent = '↓ ' + label
  panel.append(a)
}
function share(params) {
  $('#shared')?.remove()
  const wrap = document.createElement('div')
  wrap.id = 'shared'
  const area = document.createElement('textarea')
  area.readOnly = true
  area.value = link({ code, lang, pack }, params)
  area.onfocus = () => area.select()
  wrap.append(area)
  button(wrap, t.link, async (b) => {
    area.select()
    try {
      await navigator.clipboard.writeText(area.value)
      b.textContent = '✓ ' + t.link
    } catch {
      area.focus()
      area.select()
      problem(t[32])
    }
  })
  panel.append(wrap)
  area.select()
  wrap.scrollIntoView({ block: 'nearest' })
}
function shield(d, id) {
  const shape = [
    'M1 1H59V35Q59 59 30 69Q1 59 1 35Z',
    'M1 1H59V40L30 69L1 40Z',
    'M1 1Q30 12 59 1V42Q59 69 30 69Q1 69 1 42Z',
  ][d.shield - 1]
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="70" viewBox="0 0 60 70"><defs><linearGradient id="g' +
    id +
    '">' +
    d.colors
      .map(
        (x, i) =>
          '<stop offset="' +
          i / 3 +
          '" stop-color="' +
          x +
          '"/><stop offset="' +
          (i + 1) / 3 +
          '" stop-color="' +
          x +
          '"/>',
      )
      .join('') +
    '</linearGradient></defs><path d="' +
    shape +
    '" fill="url(#g' +
    id +
    ')" stroke="#ffcc72" stroke-width="2"/></svg>'
  )
}

function change(next, language = lang, mod = pack, params) {
  if (next === 'FUKS') {
    language = 'pl'
    mod = standard
  }
  write('lang', language)
  write('house', next)
  write('pack', encode(mod))
  location.assign(link({ code: next, lang: language, pack: mod }, params))
}

function store() {
  show(t[7] + ' · ' + t[33])
  const apply = p => { pack = p; selected = true }
  market({ panel, t, c, pack, apply, share(params) {
    share({ ...params, house: edition.classic ? 'F1' : code })
  } })
}
function stopSong() {
  playing?.pause()
  playing = null
}
function book() {
  show(c.songbook, '<small>' + [c.city, c.novice, c.senior, c.sash].join(' · ') + '</small>')
  for (const song of c.songs) {
    const el = document.createElement('details')
    el.name = 'song'
    el.innerHTML = '<summary>' + song.page + '　' + esc(song.title) + '</summary><p></p>'
    el.querySelector('p').textContent = song.lyrics
    const player = new Audio(songURL(song.id))
    player.preload = 'none'
    player.controls = true
    player.onplay = () => { if (playing !== player) stopSong(); playing = player }
    el.append(player)
    el.ontoggle = () => { if (!el.open) player.pause() }
    panel.append(el)
  }
}
function settings() {
  show('Fuchs!', '<div class="langs"></div><div class="editionGrid"></div>')
  for (const [id, label] of Object.entries(languages)) {
    const next = id === 'pl' ? 'FUKS' : edition.classic ? 'F1' : code
    button($('.langs'), label, () => change(next, id), id === lang ? 'active' : '').lang = id
  }
  const grid = $('.editionGrid')
  function item(id, icon, caption, fn) {
    const el = button(grid, caption, fn)
    el.id = id
    el.insertAdjacentHTML('afterbegin','<img alt="" src="./assets/' + icon + '">')
  }
  item('original','dekiel.svg','Fuks! · Warszawa',() => change('FUKS'))
  item('design','icons/shelf.webp',t.design, () => editor())
  item('friends','icons/tankard.webp',t.pairs, together)
  item('mods','icons/trophy.webp',t[7], store)
  item('songs','icons/guidebook.webp',c.songbook, book)
  item('about','icons/album.webp',tr('About the game|Über das Spiel|O grze|Par spēli|Mängust'), about)
  if (session && api)
    button(panel, t[31], async () => location.assign((await post('portal', { proof, session })).url))
}
function about() {
  show('Fuchs!', '<article class="about"><h3>' + t.headline + '</h3><p>' + t.pitch + '</p></article>')
  button($('.about'), t.play + ' →', () => { dialog.close(); events.play() }, 'primary')
  button($('.about'), t.invite, together)
  panel.insertAdjacentHTML('beforeend', '<h3>' + t.house + '</h3><div class="facades"></div>')
  houses.forEach((d,i) => {
    const el = button($('.facades'), '', () => change('F'+(i+1)))
    el.innerHTML = '<img src="houses/' + (i+1) + '.svg" alt="">' + t['house'+(i+1)]
  })
  button(panel, t.design, () => editor())
  button(panel, c.songbook + ' · 14', book)
  button(panel, 'Fuks! · Warszawa', () => change('FUKS'))
  button(panel, t[7], store)
}
async function load(key) {
  if (key.toUpperCase() === 'FUKS') return change('FUKS')
  if (!builtIn(key) && (!custom(key) || !valid((await post('load', {code: key})).config))) throw Error()
  change(key)
}
function exportHouse() {
  share({ house: code })
  const url = link({ code, lang, pack })
  const files = document.createElement('section')
  files.id = 'exports'
  $('#exports')?.remove()
  download(
    'Fuchs.txt',
    'data:text/plain;charset=utf-8,' + encodeURIComponent(code + '\n' + url + '\n'),
    t[15] + ' · ' + code,
  )
  files.append(panel.lastElementChild, document.createElement('br'))
  if (code !== 'FUKS') download('Fuchs.svg', 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(shield(design, 'export')), t[10])
  if (code !== 'FUKS') files.append(panel.lastElementChild)
  panel.append(files)
  files.scrollIntoView({ block: 'nearest' })
}
async function editor(initial = design) {
  const d = structuredClone(initial)
  show(
    c.house,
    '<div class="preview"></div><label>' +
      t.choose +
      ' <select id="style">' +
      houses.map((h) => '<option>' + t['house' + h.house] + '</option>').join('') +
      '</select></label>' +
      '<div class="row">' +
      t[9] +
      d.colors
        .map((v, i) => '<input aria-label="' + t[9] + ' ' + (i + 1) + '" type="color" value="' + v + '">')
        .join('') +
      ' ' +
      t[8] +
      ' <input aria-label="' +
      t[8] +
      '" type="color" value="' +
      d.wall +
      '"></div>' +
      '<label>' +
      t.cap +
      ' <select id="cap">' +
      c.hats.map((h) => '<option>' + h + '</option>').join('') +
      '</select></label>' +
      '<label>' +
      t[10] +
      ' <select id="shape"><option>Ⅰ</option><option>Ⅱ</option><option>Ⅲ</option></select></label><div id="look"></div>' +
      '<p>' +
      t[11] +
      (api ? ' ' + t.renew : '') +
      '</p>',
  )
  if (edition.preview) {
    button(panel, tr('Leave preview|Vorschau beenden|Zamknij podgląd|Aizvērt priekšskatījumu|Sulge eelvaade'), () => {
      sessionStorage.removeItem('fuchs.draft')
      location.assign(link(edition))
    }).id = 'endPreview'
  }
  const preview = $('.preview')
  const hats = await Promise.all(houses.map((h) => fetch('hats/' + h.hat + '.svg').then((r) => r.text())))
  if (preview !== $('.preview')) return
  function redraw() {
    preview.style.backgroundColor = d.wall
    preview.innerHTML =
      '<img src="houses/' +
      d.house +
      '.svg" alt="">' +
      shield(d, 'draft') +
      hats[d.hat - 1].replace(
        /#112233|#445566|#778899/g,
        (x) => d.colors[['#112233', '#445566', '#778899'].indexOf(x)],
      )
  }
  for (const [id, key] of [
    ['style', 'house'],
    ['cap', 'hat'],
    ['shape', 'shield'],
  ]) {
    const sel = $('#' + id)
    sel.selectedIndex = d[key] - 1
    sel.onchange = () => {
      d[key] = sel.selectedIndex + 1
      redraw()
    }
  }
  panel.querySelectorAll('input').forEach(
    (el, i) =>
      (el.oninput = () => {
        if (i === 3) d.wall = el.value
        else d.colors[i] = el.value
        redraw()
      }),
  )
  redraw()

  button($('#look'), t.preview, () => {
    sessionStorage.setItem('fuchs.draft', JSON.stringify(d))
    location.assign(link({ code: edition.classic ? 'F1' : code, lang, pack }, { preview: 1 }))
  })
  button(
    panel,
    !api ? t[13] : session ? t[14] : t[12] + ' · Stripe',
    async (b) => {
      b.disabled = true
      try {
        if (!session) {
          proof ??= Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) =>
            x.toString(16).padStart(2, '0'),
          ).join('')
          if (!write('proof', proof)) return
          sessionStorage.setItem('fuchs.draft', JSON.stringify(d))
          location.assign((await post('checkout', { proof })).url)
          return
        }
        const submitted = structuredClone(d)
        const result = await post('save', { proof, session, config: submitted })
        if (!/^H1-[\w-]{60}$/.test(result.code)) throw Error()
        change(result.code, lang, pack, { export: 1 })
      } finally {
        b.disabled = false
      }
    },
    'primary',
  ).disabled = !api
  panel.insertAdjacentHTML(
    'beforeend',
    '<h3>' + t[15] + '</h3><input id="code" maxlength="64" placeholder="FUKS · F1 – F4">',
  )
  button(panel, t[16], async () => {
    await load($('#code').value.trim())
  })
  button(panel, t.builtIn + ' · ' + (code.length === 2 ? code : t[15]), exportHouse)
  const row = panel.appendChild(document.createElement('div'))
  button(row, 'Fuks!', () => change('FUKS'))
  houses.forEach((h, i) =>
    button(
      row,
      'F' + (i + 1),
      () => {
        change('F' + (i + 1))
      },
      code === 'F' + (i + 1) ? 'active' : '',
    ),
  )
}
function online(invite = '') {
  show(
    t[4],
    '<p>' + t[35] + '</p><input id="room" maxlength="8" placeholder="' + t[39] + '"><div id="wait"></div>',
  )
  $('#room').value = invite
  button(panel, t[17], () => enter(''))
  button(
    panel,
    t[18],
    () => {
      const id = $('#room').value.trim()
      if (id && /^[a-z0-9]{8}$/i.test(id)) enter(id)
      else problem(t[39])
    },
    'primary',
  )
}

function together() {
  show(t.pairs, '<p>' + t.pairCopy + '</p><p>① WASD · E ' + t.action + ' · ' + t[30] + ' ' + t.dash +
    '<br>② ← ↑ ↓ → · Enter ' + t.action + ' · ⇧ ' + t.dash + '</p><p>' + t.passRule + '</p>')
  panel.insertAdjacentHTML('beforeend', '<p>① Q　② /　·　' + t.toss + '</p>')
  button(panel, t[3], () => location.assign(link(edition, { split: 1 })), 'primary').id = 'split'
  button(panel, t[4], () => online()).id = 'online'
}
async function enter(id) {
  pending?.close()
  $('#shared')?.remove()
  $('#wait').textContent = '…'
  const { connect } = await import('./rooms.js')
  if (!dialog.open || !$('#wait')) return
  const room = pending = connect({
    code: id,
    onCode(code) {
      $('#wait').innerHTML = '<p>' + t[19] + ' <strong>' + esc(code) + '</strong></p>'
      share({ room: code })
    },
    onStart(guest) {
      pending = null
      dialog.close()
      events.join(room, guest)
    },
    onLost() {
      if (!pending) events.menu()
      pending = null
      show(t[20], '<p>' + t.lost + '</p>')
    },
  })
}
async function init() {
  if (edition.invalid) problem(t[32])
  if (custom(code)) write('house',code)
  if (returned && proof && /^cs_(test|live)_[a-zA-Z0-9]{8,180}$/.test(returned)) {
    const d = JSON.parse(sessionStorage.getItem('fuchs.draft') || 'null')
    if (valid(d)) {
      const result = await post('save', { proof, session: returned, config: d })
      if (!custom(result.code)) throw Error()
      write('subscriber', returned)
      sessionStorage.removeItem('fuchs.draft')
      change(result.code, lang, pack, { export: 1 })
    }
  } else if (q.has('room')) online(q.get('room'))
  else if (q.has('export')) {
    history.replaceState(null, '', link(edition))
    await editor()
    exportHouse()
  } else if (q.has('about')) about()
  else if (q.has('design')) await editor()
}
export function extensions(handlers) {
  events = handlers
  document.documentElement.lang = lang
  if (lang !== 'pl') {
    $('#volume h2').textContent = c.songbook
    $('#volume .binding small').textContent = c.city + ' · 2026'
  }
  document.title = edition.classic ? 'Fuks!' : 'Fuchs! · ' + c.city
  if (!edition.classic) {
    $('h1').firstChild.nodeValue = 'Fuchs'
    document.body.classList.add('international')
  }
  const bar = $('#extraBar')
  bar.hidden = false
  $('#edition span').textContent = edition.preview ? t.preview : lang.toUpperCase()
  $('#edition').title = t[6]
  $('#edition').onclick = edition.preview ? () => editor() : settings
  $('#duo').onclick = together
  $('#duo').title = t.pairs
  $('#duo').setAttribute('aria-label', t.pairs)
  if (edition.rules) $('.sessionLength').textContent = Math.floor(pack.rules.seconds/60) + ':' + String(pack.rules.seconds%60).padStart(2,'0')
  dialog.onkeydown = dialog.onkeyup = e => e.stopPropagation()
  dialog.onclose = () => {
    stopSong()
    pending?.close()
    pending = null
    if (selected) change(edition.classic ? 'F1' : code, lang, pack)
  }
  init().catch(() => problem())
}
