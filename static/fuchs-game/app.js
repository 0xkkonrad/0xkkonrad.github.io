import { culture } from './culture.js'
import { local } from './words.js'
import { houses, rules, defaultCast, valid, encode, decode } from './config.js'
import { makeView } from './view.js'
import { game } from './game.js'
import { album } from './album.js'
import { market } from './market.js'
import { connect } from './rooms.js'
import { unlock, melody, hush } from './sound.js'

const api = '' // Provision a dedicated Worker before enabling purchases.
const $ = (s) => document.querySelector(s)
const panel = $('#panel'),
  dialog = $('dialog'),
  status = $('#status')
const q = new URLSearchParams(location.search),
  base = location.origin + location.pathname
const returned = q.get('session')
if (q.has('session')) history.replaceState(null, '', base)
const read = (key) => {
  try {
    return localStorage.getItem('fuchs.' + key)
  } catch {
    return null
  }
}
const write = (key, value) => {
  try {
    localStorage.setItem('fuchs.' + key, value)
    return true
  } catch {
    problem(t.storage)
    return false
  }
}
const prefs = {
  music: true,
  fx: true,
  quality: true,
  animate: !matchMedia('(prefers-reduced-motion: reduce)').matches,
}
for (const key of Object.keys(prefs)) if (read(key) != null) prefs[key] = read(key) === 'true'
let lang = [q.get('lang'), read('lang'), navigator.language.slice(0, 2), 'de'].find((x) =>
  Object.hasOwn(culture, x),
)
let t = local(lang),
  c = culture[lang],
  design = houses[0],
  code = 'F1'
let outside = q.has('yard') ? q.get('yard') === '1' : read('yard') === '1'
let pack = { version: 1, title: '', rules: rules[0], cast: defaultCast }
let session = read('subscriber'),
  proof = read('proof')
let stage,
  last = 0,
  sceneKey,
  room,
  finish,
  returning
const esc = (s) => String(s).replace(/[&<>"']/g, (x) => '&#' + x.charCodeAt(0) + ';')
function problem(message = t[32]) {
  if (dialog.open) {
    const err = $('#panel .problem') || panel.appendChild(document.createElement('div'))
    err.className = 'problem'
    err.textContent = message
    err.setAttribute('role', 'alert')
    err.scrollIntoView({ block: 'nearest' })
  } else status.textContent = message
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
  panel.innerHTML = '<h2>' + esc(title) + '</h2>' + html
  dialog.showModal()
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
  area.value = base + '?' + new URLSearchParams({ lang, ...params })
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
function build(d = design, cast = pack.cast, yard = outside) {
  const key = JSON.stringify([d, cast, yard, lang])
  if (key !== sceneKey) {
    stage?.dispose()
    stage = makeView(d, cast, t, yard)
    sceneKey = key
  }
  return stage
}
function animate(now) {
  if (
    !document.body.classList.contains('inspecting') &&
    !finish &&
    !dialog.open &&
    !document.hidden &&
    stage &&
    (last === 0 || (prefs.animate && now - last > 66))
  ) {
    last = now
    stage.poster(prefs.animate ? now / 1000 : 0, prefs.quality ? 1.55 : 1)
  }
  requestAnimationFrame(animate)
}
window.onresize = () => (last = 0)
function syncUrl() {
  const url = new URL(location.href)
  url.searchParams.set('lang', lang)
  url.searchParams.set('house', code)
  url.searchParams.set('yard', +outside)
  url.searchParams.delete('mod')
  url.searchParams.delete('room')
  url.searchParams.delete('session')
  history.replaceState(null, '', url)
}
function apply(p) {
  pack = p
  write('pack', encode(p))
  syncUrl()
  home()
}
function store() {
  show(t[7] + ' · ' + t[33])
  market({ panel, t, c, pack, apply, share })
}
function gallery() {
  show(t.album)
  album({ panel, t, c })
}
function home() {
  document.documentElement.lang = lang
  document.title = 'Fuchs! · ' + c.city + ' · ' + c.house
  $('#lang').value = lang
  $('#brand').textContent = c.city + '  ·  ' + c.event + '  ·  1–2'
  $('#tag').textContent = outside ? t[34] + ' · ' + t['house' + design.house] : t.headline
  $('#pitch').textContent = t.pitch
  const menu = $('#menu')
  menu.replaceChildren()
  for (const [name, fn, img] of [
    [c.house, () => editor(), 'shelf'],
    [c.songbook, book, 'guidebook'],
    [t[7], store, 'trophy'],
    [t[6], settings, 'keys'],
  ]) {
    const b = button(menu, name, fn)
    b.insertAdjacentHTML('afterbegin', '<img alt="" src="assets/icons/' + img + '.webp">')
  }
  const play = $('#play')
  play.replaceChildren()
  button(play, t.play, () => run(false))
  button(play, t[3], () => run(true))
  button(play, t[4], () => online())
  $('#how').textContent = 'ⓘ  ' + t.how
  $('#how').onclick = guide
  $('#venue').replaceChildren()
  ;[t.hall, t[34]].forEach((label, i) =>
    button(
      $('#venue'),
      label,
      () => {
        outside = !!i
        write('yard', String(i))
        syncUrl()
        home()
      },
      outside === !!i ? 'active' : '',
    ),
  )
  $('#yourHouse').textContent = t.house
  $('#design').textContent = t.design + '  →'
  $('#design').onclick = () => editor().catch(() => problem())
  $('#houses').replaceChildren()
  houses.forEach((h, i) => {
    const b = button($('#houses'), '', () => set(h, 'F' + (i + 1)), code === 'F' + (i + 1) ? 'active' : '')
    b.innerHTML =
      '<img alt="" src="houses/' +
      (i + 1) +
      '.svg">' +
      shield(h, 'preset' + i) +
      '<span>' +
      t['house' + (i + 1)] +
      '</span>'
  })
  const features = [
    [t.pairs, t.pairCopy, t.invite, () => online()],
    [t.verse, t.songCopy, c.songbook, book],
    [t.souvenir, t.souvenirCopy, t.album, gallery],
  ]
  document.querySelectorAll('.flyer').forEach((el, i) => {
    const [title, copy, cta, go] = features[i]
    el.querySelector('h2').textContent = title
    el.querySelector('p').textContent = copy
    const action = el.querySelector('button')
    action.textContent = cta + ' →'
    action.onclick = go
  })
  const footer = $('footer')
  const builtin = rules.findIndex((r) => JSON.stringify(r) === JSON.stringify(pack.rules))
  footer.textContent =
    c.toast +
    '   ·   ' +
    Math.floor(pack.rules.seconds / 60) +
    ':' +
    String(pack.rules.seconds % 60).padStart(2, '0') +
    '   ·   ' +
    (pack.title || (builtin < 0 ? t[7] : t[23 + builtin]))
  if (!$('#world').getContext('webgl2', { antialias: true, preserveDrawingBuffer: true })) {
    status.textContent = t.unsupported
    document.body.classList.add('unsupported')
    play.querySelectorAll('button').forEach((b) => (b.disabled = true))
    return
  }
  build()
  last = 0
}
$('#lang').onchange = (e) => {
  lang = e.target.value
  t = local(lang)
  c = culture[lang]
  write('lang', lang)
  syncUrl()
  home()
}
function legend() {
  return (
    '<p>① WASD · ' +
    t.action +
    ' [' +
    t[30] +
    '] · ' +
    t.dash +
    ' [⇧] · ♫ 1 2 3<br>② ← ↑ ↓ → · ' +
    t.action +
    ' [Enter] · ' +
    t.dash +
    ' [⇧] · ♫ J K L<br>⇄ ' +
    t.toss +
    ' [E /] · ' +
    t.passRule +
    '</p>'
  )
}
function guide() {
  show(
    t.how,
    '<div class="guide">' +
      ['light', 'mugDirty', 'trophy', 'tea']
        .map(
          (img, i) =>
            '<p><img alt="" src="assets/icons/' +
            img +
            '.webp"> ' +
            (i === 3 ? t.brew : t['guide' + (i + 1)]) +
            '</p>',
        )
        .join('') +
      legend(),
  )
  button(panel, t.play, () => run(false), 'primary')
}
function settings() {
  show(t[6], legend())
  for (const [k, label] of [
    ['music', t[21]],
    ['fx', t.voice],
    ['quality', t.quality],
    ['animate', t.animate],
  ]) {
    const row = document.createElement('label')
    row.textContent = label
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.checked = prefs[k]
    box.onchange = () => {
      prefs[k] = box.checked
      write(k, String(box.checked))
      last = 0
    }
    row.append(box)
    panel.append(row)
  }
  button(panel, t.how, guide)
  button(panel, t.album, gallery)
  if (session && api)
    button(panel, t[31], async () => location.assign((await post('portal', { proof, session })).url))
}
function book() {
  show(c.songbook, '<small>' + [c.city, c.novice, c.senior, c.sash].join(' · ') + '</small>')
  c.songs.forEach((song, i) => {
    const el = document.createElement('details')
    el.name = 'song'
    el.innerHTML = '<summary>0' + (i + 1) + '　' + esc(song.title) + '</summary><p></p>'
    const lines = song.lyrics.split('\n')
    const highlight = (k) =>
      (el.querySelector('p').innerHTML = lines
        .map((l, j) => (k === j ? '<b>' + esc(l) + '</b>' : esc(l)))
        .join('<br>'))
    highlight(-1)
    let singing = false
    const b = button(el, '▶  ' + t[21], () => {
      if (singing) {
        hush()
        return
      }
      melody(song, highlight, () => {
        singing = false
        highlight(-1)
        b.textContent = '▶  ' + t[21]
      })
      singing = true
      b.textContent = '■  ' + t[21]
    })
    el.ontoggle = () => {
      if (!el.open && singing) hush()
    }
    panel.append(el)
  })
}
async function post(path, data) {
  if (!api) throw Error()
  const res = await fetch(api + '/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'omit',
    redirect: 'error',
  })
  if (!res.ok) throw Error()
  return res.json()
}
function set(d, key, update = true) {
  if (!valid(d)) throw Error()
  design = d
  code = key
  if (update) syncUrl()
  write('house', key)
  home()
}
async function load(key, update = true) {
  if (/^F[1-4]$/.test(key)) return set(houses[Number(key[1]) - 1], key, update)
  if (!/^H1-[\w-]{60}$/.test(key)) throw Error()
  set((await post('load', { code: key })).config, key, update)
}
function exportHouse() {
  share({ house: code, yard: +outside })
  const url = base + '?' + new URLSearchParams({ house: code, yard: +outside, lang })
  const files = document.createElement('section')
  files.id = 'exports'
  $('#exports')?.remove()
  download(
    'Fuchs.txt',
    'data:text/plain;charset=utf-8,' + encodeURIComponent(code + '\n' + url + '\n'),
    t[15] + ' · ' + code,
  )
  files.append(panel.lastElementChild, document.createElement('br'))
  download('Fuchs.svg', 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(shield(design, 'export')), t[10])
  files.append(panel.lastElementChild)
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
  for (const [i, name] of [t.hall, t[34]].entries())
    button($('#look'), t.preview + ' · ' + name, () => {
      dialog.close()
      const cover = $('#hero')
      const back = button(
        cover,
        '‹ ' + t.design,
        async () => {
          document.body.classList.remove('inspecting')
          back.remove()
          build()
          last = 0
          await editor(d)
        },
        'return',
      )
      document.body.classList.add('inspecting')
      build(d, pack.cast, !!i).poster(1, 1.5, true)
      back.focus()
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
        set(submitted, result.code)
        exportHouse()
      } finally {
        b.disabled = false
      }
    },
    'primary',
  ).disabled = !api
  panel.insertAdjacentHTML(
    'beforeend',
    '<h3>' + t[15] + '</h3><input id="code" maxlength="64" placeholder="F1 – F4">',
  )
  button(panel, t[16], async () => {
    await load($('#code').value.trim())
    dialog.close()
  })
  button(panel, t.builtIn + ' · ' + (code.length === 2 ? code : t[15]), exportHouse)
  const row = panel.appendChild(document.createElement('div'))
  houses.forEach((h, i) =>
    button(
      row,
      'F' + (i + 1),
      () => {
        set(h, 'F' + (i + 1))
        dialog.close()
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
      if (id) enter(id)
      else problem(t[39])
    },
    'primary',
  )
}
function enter(id) {
  unlock()
  room?.close()
  $('#shared')?.remove()
  $('#wait').textContent = '…'
  room = connect({
    code: id,
    profile: pack.cast[0],
    config: design,
    rules: pack.rules,
    outside,
    onCode(code) {
      $('#wait').innerHTML = '<p>' + t[19] + '<strong>' + esc(code) + '</strong></p>'
      share({ room: code })
    },
    onStart: (info) => run(false, info),
    onLost() {
      if (finish) finish(true)
      else show(t[20], '<p>' + t.lost + '</p>')
    },
  })
}
function run(split, info = null) {
  status.textContent = ''
  hush()
  unlock()
  if (dialog.open) dialog.close()
  const args = info || { team: pack.cast, rules: pack.rules, config: design, outside }
  const view = build(args.config, args.team, args.outside)
  finish = game({
    ...args,
    t,
    c,
    view,
    options: prefs,
    split,
    room: info ? room : null,
    pause(resume, quit) {
      returning = resume
      show(t[6], legend() + '<p>' + t.guide3 + '</p>')
      button(panel, t.continue, () => dialog.close(), 'primary')
      button(panel, t.leave, () => {
        returning = null
        quit()
      })
    },
    end(s, lost, image) {
      finish = null
      room = null
      build()
      last = 0
      if (lost) {
        show(t[20], '<p>' + t.lost + '</p>')
        return
      }
      const recordKey = 'best.' + JSON.stringify(args.rules) + '.' + s.players.length + '.' + s.outside
      const best = Math.max(Number(read(recordKey)) || 0, s.time > 0 ? 0 : s.score)
      show(
        t[28] + ' · ' + s.score,
        '<small>' +
          t.best +
          ' · ' +
          best +
          '</small><p>' +
          t.guests +
          ' ' +
          s.served +
          '　' +
          t.streak +
          ' ' +
          s.best +
          '　' +
          t[29] +
          ' ' +
          s.miss +
          '</p>' +
          s.players
            .map((a, i) => '<p>' + esc(args.team[i].name || c.novice + ' ' + (i + 1)) + '　★ ' + a.points + '</p>')
            .join(''),
      )
      if (!s.time) write(recordKey, String(best))
      button(panel, t[27], () => (info ? online() : run(split)), 'primary')
      album({ panel, t, c, result: { s, picture: image, team: args.team } })
    },
  })
}
dialog.addEventListener('close', () => {
  hush()
  if (!finish) {
    room?.close()
    room = null
  }
  returning?.()
  returning = null
})
async function init() {
  const mod = q.get('mod') || read('pack')
  if (mod)
    try {
      pack = decode(mod)
    } catch {
      problem(t[32])
    }
  const key = q.get('house') || read('house') || 'F1'
  try {
    await load(key, false)
  } catch {
    home()
    problem(t[32])
  }
  requestAnimationFrame(animate)
  if (returned && proof && /^cs_(test|live)_[a-zA-Z0-9]{8,180}$/.test(returned)) {
    const d = JSON.parse(sessionStorage.getItem('fuchs.draft') || 'null')
    if (valid(d)) {
      const result = await post('save', { proof, session: returned, config: d })
      session = returned
      write('subscriber', session)
      sessionStorage.removeItem('fuchs.draft')
      set(d, result.code)
      await editor()
      exportHouse()
    }
  } else if (q.has('room')) online(q.get('room'))
  else if (q.has('mod')) store()
}
init().catch(() => problem())
