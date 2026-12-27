import { culture } from './culture.js'
import { words } from './words.js'
import { basic, valid, start, step } from './rules.js'
import { view } from './view.js'
const api = ''
const $ = (s) => document.querySelector(s),
  panel = $('#panel'),
  dialog = $('dialog'),
  status = $('#status')
const q = new URLSearchParams(location.search),
  base = location.origin + location.pathname
const session = q.get('session') || localStorage.fuchsMember
if (q.has('session')) {
  history.replaceState(null, '', base)
  localStorage.fuchsMember = session
}
const esc = (s) => s.replace(/[&<>"']/g, (x) => '&#' + x.charCodeAt(0) + ';')
const presets = [
  basic,
  ...[
    ['#243969', '#ffffff', '#b4403a'],
    ['#782443', '#eed594', '#23312b'],
    ['#284765', '#ddddee', '#121722'],
  ].map((colors, i) => ({
    colors,
    wall: colors[0],
    house: i + 2,
    hat: i + 2,
    shield: (i % 3) + 1,
  })),
]
let config = basic,
  language = [
    q.get('lang'),
    localStorage.fuchsLang,
    navigator.language.slice(0, 2),
    'de',
  ].find((x) => Object.hasOwn(culture, x)),
  t,
  c,
  mod = 0,
  outside = false
const music = new Audio('walc.mp3')
music.loop = true
music.volume = 0.3
const profiles = [
  { name: '', id: 9, jacket: '#293050' },
  { name: '', id: 3, jacket: '#853640' },
]
function button(parent, label, action, active = false) {
  const el = document.createElement('button')
  el.textContent = label
  el.classList.toggle('active', active)
  el.onclick = async () => {
    try {
      await action(el)
    } catch (e) {
      console.error(e)
      ;(dialog.open ? panel : status).append(t[32] + ' · ' + e.message)
    }
  }
  parent.append(el)
  return el
}
function show(title, html = '') {
  panel.innerHTML = '<h2>' + esc(title) + '</h2>' + html
  dialog.showModal()
}
function shield(d, id = 'brand') {
  const paths = [
    'M1 1H59V35Q59 59 30 69Q1 59 1 35Z',
    'M1 1H59V40L30 69L1 40Z',
    'M1 1Q30 12 59 1V42Q59 69 30 69Q1 69 1 42Z',
  ]
  return (
    '<svg width="54" height="65" viewBox="0 0 60 70"><defs><linearGradient id="g' +
    id +
    '" x2="0" y2="1">' +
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
    '</linearGradient></defs><path stroke="#f8cb76" stroke-width="2" fill="url(#g' +
    id +
    ')" d="' +
    paths[d.shield - 1] +
    '"/></svg>'
  )
}
function home() {
  t = words(language)
  c = culture[language]
  document.documentElement.lang = language
  $('#lang').value = language
  $('#hero').style.setProperty(
    '--photo',
    'url(houses/' + config.house + '.svg)',
  )
  $('#brand').innerHTML =
    shield(config) + ' ' + c.house.toUpperCase() + ' · 1–2'
  $('#tag').textContent = t[0]
  $('#pitch').textContent = t[1]
  $('#play').replaceChildren()
  $('#menu').replaceChildren()
  ;[() => run(0), () => run(1), online].forEach((fn, i) =>
    button($('#play'), t[2 + i], fn),
  )
  ;[
    [c.house, editor],
    [t[5], book],
    [t[7], market],
    [t[6], settings],
  ].forEach(([name, fn]) => button($('#menu'), name, fn))
}
$('#lang').onchange = (e) => {
  language = e.target.value
  localStorage.fuchsLang = language
  home()
}
function book() {
  show(
    t[5],
    '<small>' +
      c.novice +
      ' · ' +
      c.senior +
      '</small>' +
      c.songs
        .map(
          (s) =>
            '<details><summary>' +
            s.title +
            '</summary>' +
            s.lyrics.replaceAll('\n', '<br>') +
            '</details>',
        )
        .join(''),
  )
  sound()
}
function sound() {
  button(panel, '♫ ' + t[21] + (music.paused ? ' ▶' : ' Ⅱ'), async (b) => {
    if (music.paused) await music.play()
    else music.pause()
    b.textContent = '♫ ' + t[21] + (music.paused ? ' ▶' : ' Ⅱ')
  })
}
function settings() {
  show(t[6], '<p>① WASD + ' + t[30] + '<br>② ← ↑ ↓ → + Enter</p>')
  sound()
  button(panel, t[34] + ' ' + (outside ? '✓' : '○'), () => {
    outside = !outside
    settings()
  })
  if (session)
    button(panel, t[31], async () =>
      location.assign((await post('portal', { session })).url),
    )
}
function market() {
  show(t[7] + ' · ' + t[33])
  for (let i = 0; i < 4; i++)
    button(
      panel,
      t[23 + i],
      () => {
        mod = i
        market()
      },
      i === mod,
    )
  profiles.forEach((p, i) => {
    const block = document.createElement('div')
    block.innerHTML =
      '<h3>' +
      t[22] +
      ' ' +
      (i + 1) +
      '</h3><input maxlength="12" placeholder="' +
      t[36] +
      '" value="' +
      esc(p.name) +
      '"> <select>' +
      [1, 2, 3, 4, 5, 6, 7, 9]
        .map(
          (v, j) =>
            '<option value="' +
            v +
            '" ' +
            (v === p.id ? 'selected' : '') +
            '>' +
            c.names[j] +
            '</option>',
        )
        .join('') +
      '</select><label>' +
      t[37] +
      ' <input type="color" value="' +
      p.jacket +
      '"></label>'
    block.oninput = () => {
      p.name = block.querySelector('input').value
      p.id = +block.querySelector('select').value
      p.jacket = block.querySelector('[type=color]').value
    }
    panel.append(block)
  })
  button(panel, t[38], () =>
    share(
      'mod=' + mod + '&cast=' + encodeURIComponent(JSON.stringify(profiles)),
    ),
  )
}
function share(params) {
  const area = document.createElement('textarea')
  area.readOnly = true
  area.value = base + '?lang=' + language + '&' + params
  panel.append(area)
  area.select()
}
async function post(path, data) {
  if (!api) throw Error(t[13])
  const res = await fetch(api + '/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw Error(t[32])
  return res.json()
}
async function load(code) {
  const d =
    presets.find((_, i) => code === 'F' + (i + 1)) ||
    (await post('load', { code })).config
  if (!valid(d)) throw Error(t[32])
  config = d
  home()
}
async function editor() {
  const d = structuredClone(config)
  show(
    c.house,
    '<div class="preview"></div><div id="styles"></div><label>' +
      t[9] +
      ' ' +
      d.colors.map((x) => '<input type="color" value="' + x + '">').join('') +
      ' ' +
      t[8] +
      ' <input type="color" value="' +
      d.wall +
      '"></label><select>' +
      c.hats.map((x) => '<option>' + x + '</option>').join('') +
      '</select> ' +
      t[10] +
      ' <select id="shape"><option>Ⅰ</option><option>Ⅱ</option><option>Ⅲ</option></select><p>' +
      t[11] +
      '</p>',
  )
  const hats = await Promise.all(
    [1, 2, 3, 4].map((i) => fetch('hats/' + i + '.svg').then((r) => r.text())),
  )
  if (!$('#styles')) return
  const cap = $('#panel select'),
    shape = $('#shape')
  function preview() {
    const box = $('.preview')
    box.style.setProperty('--wall', d.wall)
    box.innerHTML =
      '<img src="houses/' +
      d.house +
      '.svg">' +
      shield(d, 'draft') +
      hats[d.hat - 1].replace(
        /#112233|#445566|#778899/gi,
        (x) =>
          d.colors[['#112233', '#445566', '#778899'].indexOf(x.toLowerCase())],
      )
  }
  cap.selectedIndex = d.hat - 1
  shape.selectedIndex = d.shield - 1
  cap.onchange = () => {
    d.hat = cap.selectedIndex + 1
    preview()
  }
  shape.onchange = () => {
    d.shield = shape.selectedIndex + 1
    preview()
  }
  panel.querySelectorAll('input').forEach(
    (el, i) =>
      (el.oninput = () => {
        if (i === 3) d.wall = el.value
        else d.colors[i] = el.value
        preview()
      }),
  )
  presets.forEach((_, i) =>
    button($('#styles'), '⌂ ' + (i + 1), () => {
      d.house = i + 1
      preview()
    }),
  )
  preview()
  button(panel, !api ? t[13] : session ? t[14] : t[12], async () => {
    if (!session) {
      sessionStorage.draft = JSON.stringify(d)
      location.assign((await post('checkout', {})).url)
      return
    }
    const { code } = await post('save', { session, config: d })
    localStorage.fuchsCode = code
    config = d
    home()
    share('house=' + code)
    const a = document.createElement('a')
    a.href = 'data:text/plain,' + code
    a.download = 'Fuchs.txt'
    a.textContent = '↓ ' + code
    panel.append(a)
  }).disabled = !api
  panel.insertAdjacentHTML(
    'beforeend',
    '<h3>' + t[15] + '</h3><input id="code" placeholder="F1 – F4">',
  )
  button(panel, t[16], async () => {
    await load($('#code').value.trim())
    dialog.close()
  })
  presets.forEach((_, i) =>
    button(panel, 'F' + (i + 1), async () => {
      await load('F' + (i + 1))
      dialog.close()
    }),
  )
  button(panel, t[38] + ' · F1–F4', () => share('house=F' + d.house))
}
let peer, link, finish
function disconnect() {
  const old = peer
  peer = null
  link = null
  old?.destroy()
}
dialog.addEventListener('close', () => {
  if (!finish) disconnect()
})
function online() {
  show(
    t[4],
    '<p>' +
      t[35] +
      '</p><input id="room" placeholder="' +
      t[39] +
      '"><div id="wait"></div>',
  )
  button(panel, t[17], () => connect(false))
  button(panel, t[18], () => connect(true))
}
function connect(join) {
  disconnect()
  const code = join
    ? $('#room').value.trim().toLowerCase()
    : crypto.randomUUID().slice(0, 8)
  if (!/^[a-f0-9]{8}$/.test(code)) throw Error(t[39])
  const id = 'fuchs-v1-' + code
  const node = (peer = new Peer(join ? undefined : id, {
    config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
  }))
  const lost = () => {
    if (peer !== node) return
    if (finish && roundOver) {
      finish()
      return
    }
    finish?.(true)
    disconnect()
    show(t[20])
  }
  node.on('error', lost)
  $('#wait').textContent = '…'
  const timer = setTimeout(() => {
    if (!finish) lost()
  }, 90000)
  function attach(conn) {
    if (link || peer !== node) {
      conn.close()
      return
    }
    link = conn
    conn.on('error', lost)
    conn.on('close', lost)
    conn.on('open', () => {
      clearTimeout(timer)
      if (join) conn.send({ profile: profiles[0] })
    })
    conn.on('data', (data) => {
      if (peer !== node) return
      if (finish) {
        network(data)
        return
      }
      if (!join && profile(data?.profile)) {
        const team = [profiles[0], data.profile]
        conn.send({ team, config, mod, outside })
        run(2, team)
      } else if (
        join &&
        valid(data?.config) &&
        Array.isArray(data.team) &&
        data.team.length === 2 &&
        data.team.every(profile) &&
        [0, 1, 2, 3].includes(data.mod)
      ) {
        run(3, data.team, data.config, data.mod, !!data.outside)
      }
    })
  }
  node.on('open', () => {
    if (join)
      attach(node.connect(id, { reliable: true, serialization: 'json' }))
    else $('#wait').textContent = t[19] + ' · ' + code
  })
  node.on('connection', (conn) => (join ? conn.close() : attach(conn)))
}
function profile(p) {
  return (
    p &&
    typeof p.name === 'string' &&
    p.name.length <= 12 &&
    [1, 2, 3, 4, 5, 6, 7, 9].includes(p.id) &&
    /^#[0-9a-f]{6}$/i.test(p.jacket)
  )
}
let network,
  roundOver = false
function run(mode, team = profiles, d = config, m = mod, garden = outside) {
  roundOver = false
  const split = mode === 1,
    guest = mode === 3
  let s = start(mode ? 2 : 1, m),
    last = performance.now(),
    sent = 0,
    frame
  const people = team
    .slice(0, s.players.length)
    .map((p, i) => ({ ...p, name: p.name || c.novice + ' ' + (i + 1) }))
  const v = view(d, people, c, split, garden)
  $('#hint').textContent =
    '① WASD + ' + t[30] + (split ? '　② ← ↑ ↓ → + Enter' : '')
  const keys = new Set(),
    actions = [false, false],
    controls = [
      ['KeyA', 'KeyW', 'KeyS', 'KeyD', 'Space'],
      ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'Enter'],
    ]
  const down = (k) => {
    if (!keys.has(k))
      controls.forEach((a, i) => {
        if (k === a[4]) actions[i] = true
      })
    keys.add(k)
  }
  window.onkeydown = (e) => {
    if (controls.flat().includes(e.code)) {
      e.preventDefault()
      down(e.code)
    }
  }
  window.onkeyup = (e) => keys.delete(e.code)
  window.onblur = () => keys.clear()
  $('#touch').replaceChildren()
  controls.slice(0, split ? 2 : 1).forEach((set) => {
    const row = document.createElement('div')
    $('#touch').append(row)
    set.forEach((k, i) => {
      const b = button(row, '←↑↓→◆'[i], () => {})
      b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId)
        down(k)
      }
      b.onlostpointercapture = () => keys.delete(k)
    })
  })
  const read = (i) => {
    const [l, u, b, r] = controls[i].map((k) => +keys.has(k))
    const a = actions[i]
    actions[i] = false
    return { x: r - l, z: b - u, a }
  }
  let remote = {}
  network = (data) => {
    if (guest) {
      if (
        Array.isArray(data?.players) &&
        data.players.length === 2 &&
        data.players.every(
          (p) => p && [p.x, p.z, p.angle].every(Number.isFinite),
        ) &&
        Array.isArray(data.orders) &&
        data.orders.length === 3 &&
        data.orders.every((o) => o && Number.isFinite(o.left)) &&
        Number.isFinite(data.time)
      )
        s = data
    } else if (
      data &&
      [-1, 0, 1].includes(data.x) &&
      [-1, 0, 1].includes(data.z)
    )
      remote = { x: data.x, z: data.z, a: remote.a || data.a === true }
  }
  finish = (lost = false) => {
    cancelAnimationFrame(frame)
    window.onkeydown = window.onkeyup = window.onblur = null
    v.dispose()
    $('#game').hidden = true
    finish = null
    disconnect()
    if (!lost) {
      show(t[28] + ' · ' + s.score, '<p>' + t[29] + ' · ' + s.miss + '</p>')
      button(panel, t[27], () => (mode < 2 ? run(mode) : online()))
    }
  }
  $('#quit').onclick = () => finish()
  dialog.close()
  $('#game').hidden = false
  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    if (!guest) {
      step(s, [read(0), split ? read(1) : remote], dt)
      remote.a = false
    }
    if (link?.open && (now - sent > 40 || s.time <= 0)) {
      link.send(guest ? read(0) : s)
      sent = now
    }
    $('#hud').textContent =
      '◷ ' +
      Math.ceil(s.time) +
      '　★ ' +
      s.score +
      '　× ' +
      s.combo +
      '　✕ ' +
      s.miss
    v.draw(s, +guest)
    if (s.time <= 0) {
      roundOver = true
      if (mode === 2) {
        network = () => {}
        const end = finish
        setTimeout(() => {
          if (finish === end) end()
        }, 500)
      } else finish()
      return
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}
if (q.has('mod') && [0, 1, 2, 3].includes(+q.get('mod'))) mod = +q.get('mod')
try {
  const team = JSON.parse(q.get('cast'))
  if (Array.isArray(team) && team.length === 2 && team.every(profile))
    profiles.splice(0, 2, ...team)
} catch {}
home()
const code = q.get('house') || localStorage.fuchsCode
if (code) load(code).catch((e) => (status.textContent = e.message))
if (q.has('session') && sessionStorage.draft) {
  const d = JSON.parse(sessionStorage.draft)
  if (valid(d)) {
    config = d
    editor()
  }
}
