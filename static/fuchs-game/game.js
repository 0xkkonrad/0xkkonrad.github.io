import { start, step, nearest, gauge } from './night.js'
import { seats, drinks, clamp } from './map.mjs'
import { play, stop, melody, hush } from './sound.js'
import { sweep } from './timing.mjs'

const $ = (s) => document.querySelector(s)
const icon = (id) => '<img alt="" draggable="false" src="assets/icons/' + id + '.webp">'
const drink = (i) => icon(drinks[i]?.id || 'sink')
const portrait = (i) =>
  '<i class="face" style="background-position:' + (i % 5) * 25 + '% ' + (Math.floor(i / 5) * 100) / 3 + '%"></i>'
const clock = (t) => Math.floor(Math.ceil(t) / 60) + ':' + String(Math.ceil(t) % 60).padStart(2, '0')
function html(el, v) {
  if (v === el.lastValue) return
  el.innerHTML = v
  el.lastValue = v
}
const meter = '<span class="meter"><i></i><b></b></span>'
function updateMeter(root, { width, center, power }) {
  const band = root.querySelector('.meter i')
  band.style.left = (center - width) * 100 + '%'
  band.style.width = width * 200 + '%'
  root.querySelector('.meter b').style.left = power * 100 + '%'
}
function hud(el, t, c, team, player, outside, send) {
  const crowd = seats(outside)
  const who = team[player].name || c.novice + ' ' + (player + 1)
  el.innerHTML =
    '<div class="tickets"></div><div class="pins"></div><div class="inventory"></div><div class="call"></div><div class="bar"></div><button class="dash">»</button><button class="act"></button><div class="ritual" hidden></div>'
  const get = (cls) => el.querySelector('.' + cls)
  const pinNodes = [],
    bar = get('bar'),
    action = get('act'),
    dash = get('dash')
  for (const i of [3, 2, 0, 1, 4, 5]) {
    const b = document.createElement('button')
    b.dataset.go = i
    b.title = t[drinks[i]?.id || 'sink']
    b.innerHTML = drink(i) + '<small>' + b.title + '</small>'
    bar.append(b)
  }
  dash.title = t.dash
  const toss = document.createElement('button')
  toss.className = 'toss'
  toss.textContent = '⇄ ' + t.toss
  toss.title = t.passRule
  toss.hidden = true
  el.append(toss)
  const tea = bar.querySelector('[data-go="4"] small')
  const berry = bar.querySelector('[data-go="3"] small')
  const tickets = get('tickets')
  el.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b === toss) send({ pass: true })
    if (b === action) send({ a: true })
    if (b === dash) send({ dash: true })
    if (b.dataset.go) send({ go: +b.dataset.go })
    if (b.dataset.choice) send({ choice: +b.dataset.choice })
  }
  return (s, project, rect) => {
    const p = s.players[player]
    const near = nearest(s, p)
    toss.hidden = s.players.length !== 2 || !p.hands.length
    // Preserve button identity from pointer-down to pointer-up, even when a
    // clock ticks or a teammate finishes a delivery.
    for (const b of [...tickets.children]) if (!s.orders.some((o) => o.id === +b.dataset.order)) b.remove()
    for (const o of s.orders) {
      const id = crowd[o.seat].model,
        match = p.hands.some((h) => h.drink === o.drink)
      let b = tickets.querySelector('[data-order="' + o.id + '"]')
      if (!b) {
        b = document.createElement('button')
        b.dataset.order = o.id
        b.dataset.go = 6 + o.seat
        b.innerHTML = portrait(id) + drink(o.drink) + '<b></b><span>' + c.names[id] + '</span>'
        tickets.append(b)
      }
      const seconds = Math.ceil(o.end - s.t)
      b.classList.toggle('ready', match)
      b.classList.toggle('active', p.aim === 6 + o.seat || p.queued === 6 + o.seat)
      const counter = b.querySelector('b')
      counter.classList.toggle('urgent', seconds < 7)
      if (counter.textContent !== String(seconds)) counter.textContent = seconds
    }
    const pot = s.kettle
    tea.textContent =
      pot.phase === 'idle'
        ? t.tea
        : pot.phase === 'heating'
          ? '◷ ' + Math.ceil(pot.readyAt - s.t)
          : '✓ ' + Math.ceil(pot.boilAt - s.t)
    tea.parentElement.classList.toggle('hot', pot.phase === 'ready')
    berry.textContent = p.hands.some((h) => h.drink === 0) ? t.syrup : t.berry
    for (const b of bar.children) {
      const id = +b.dataset.go
      b.classList.toggle('active', p.aim === id || p.busy?.id === id || near === id)
      b.classList.toggle(
        'wanted',
        id === 5
          ? p.dirty === 4 || !s.clean
          : s.orders.some((o) => o.drink === id) && !p.hands.some((h) => h.drink === id),
      )
    }
    dash.style.opacity = p.dash ? 0.48 : 1
    let j = 0
    function pin(x, y, z, content, cls) {
      const [u, v] = project(x, y, z)
      if (u < 13 || u > rect.width - 13 || v < 18 || v > rect.height - 18) return
      const node = (pinNodes[j] ??= get('pins').appendChild(document.createElement('div')))
      node.hidden = false
      j++
      node.className = cls
      node.style.left = u + 'px'
      node.style.top = v + 'px'
      html(node, content)
    }
    for (const o of s.orders) {
      const pos = crowd[o.seat]
      pin(pos.x, 2.4, pos.z, '<button data-go="' + (o.seat + 6) + '">' + drink(o.drink) + '</button>', 'pin')
    }
    s.players.forEach((a, i) => {
      const note = a.flash > 0 ? (a.note.startsWith('+') ? a.note : Object.hasOwn(t, a.note) ? t[a.note] : '') : ''
      pin(
        a.x,
        2.34,
        a.z,
        (note || '') + ' ' + (i === 0 ? '①' : '②') + a.hands.map((h) => drink(h.drink)).join(''),
        'runner p' + i,
      )
    })
    for (; j < pinNodes.length; j++) pinNodes[j].hidden = true
    html(
      get('inventory'),
      '<strong></strong>' +
        p.hands.map((h) => drink(h.drink)).join('') +
        icon('mugDirty') +
        p.dirty +
        '/4 ' +
        icon('mugClean') +
        s.clean,
    )
    get('inventory').firstChild.textContent = who
    const hint =
      p.dirty >= 4 || (!s.clean && !p.hands.length) ? t.wash : !s.served && !p.hands.length ? t.help : ''
    const call = get('call')
    const b = p.busy
    const cue =
      s.orders.some((o) => o.drink === 3) && !p.hands.some((h) => h.drink === 3)
        ? icon('light') + ' + ' + icon('syrup') + ' → ' + drink(3)
        : pot.phase === 'heating'
          ? drink(4) + ' ' + t.boil
          : pot.phase === 'ready'
            ? drink(4) + ' ' + t.ready
            : ''
    html(
      call,
      b
        ? '<button class="shot">' + (b.id >= 6 ? t.serve : b.syrup ? t.syrup : t.pour) + meter + '</button>'
        : hint || cue,
    )
    if (b) updateMeter(call, gauge(s, p))
    call.onclick = () => {
      if (b) send({ a: true })
    }
    html(action, b ? '◆' : near >= 0 ? (near < 6 ? drink(near) : '↗') : '◆')
    action.title = t.action
    const e = s.event,
      event = get('ritual')
    event.hidden = !e
    if (e) {
      const chosen = e.picks[player]
      let body = ''
      if (chosen != null) body = chosen ? '✓ +35' : '×'
      else if (e.song != null) {
        const song = c.songs[e.song]
        body =
          t.next +
          '<h3>♫ ' +
          song.title +
          '</h3><p>' +
          song.lyrics.split('\n')[0] +
          '</p>' +
          [0, 1, 2]
            .map((i) => {
              const option = c.songs[(e.song + i - e.answer + 5) % 5]
              return (
                '<button data-choice="' +
                i +
                '">' +
                (player === 1 && el.parentElement.classList.contains('split') ? 'JKL'[i] : i + 1) +
                ' · ' +
                option.lyrics.split('\n')[1] +
                '</button>'
              )
            })
            .join('')
      } else body = '<h3>' + c.toast + '</h3><button class="toast">◆ ' + meter + '</button>'
      html(event, '<div><small></small>' + body + '</div>')
      event.querySelector('small').textContent = Math.ceil(e.left) + ' s'
      if (e.song == null && chosen == null)
        updateMeter(event, { center: 0.63, width: 0.17, power: sweep((e.total - e.left) / 1.3) })
      event.onclick = (ev) => {
        if (ev.target.closest('.toast')) send({ a: true })
      }
    }
  }
}

export function game({ view, team, rules, outside, t, c, options, split, room, guest = false, end, pause }) {
  let s = start(split || room ? 2 : 1, rules, outside),
    frame,
    last = performance.now(),
    sent = 0,
    stopped = false,
    paused = false
  const root = $('#game'),
    keys = new Set(),
    pending = [{}, {}],
    focus = guest ? 1 : 0
  document.body.classList.add('playing')
  root.hidden = false
  root.classList.toggle('split', split)
  root.innerHTML = '<div id="hud"></div><button id="pause">' + (room ? '×' : 'Ⅱ') + '</button>'
  const areas = [],
    updates = []
  for (let i = 0; i < (split ? 2 : 1); i++) {
    const el = document.createElement('div')
    el.className = 'area'
    root.append(el)
    areas.push(el)
    updates.push(hud(el, t, c, team, i + focus, outside, (data) => Object.assign(pending[i], data)))
    el.addEventListener('click', (e) => {
      if (e.target !== el || s.event) return
      const b = el.getBoundingClientRect()
      const floor = view.floor(i, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)
      if (floor) pending[i].floor = floor
    })
  }
  const controls = [
    ['KeyA', 'KeyW', 'KeyS', 'KeyD', 'Space', 'ShiftLeft'],
    ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'Enter', 'ShiftRight'],
  ]
  function read(i) {
    const [l, u, d, r, a, dash] = controls[i]
    const input = {
      x: +keys.has(r) - keys.has(l),
      z: +keys.has(d) - keys.has(u),
      a: false,
      dash: keys.has(dash),
      ...pending[i],
    }
    pending[i] = {}
    return input
  }
  const resume = () => {
    paused = false
    last = performance.now()
  }
  function menu() {
    if (paused) return
    if (room) {
      finish()
      return
    }
    paused = true
    keys.clear()
    pause(resume, () => finish())
  }
  $('#pause').onclick = menu
  window.onkeydown = (e) => {
    if (paused) return
    if (e.code === 'Escape') {
      menu()
      e.preventDefault()
      return
    }
    for (let i = 0; i < areas.length; i++) {
      const index = controls[i].indexOf(e.code)
      if (index >= 0) {
        e.preventDefault()
        if (index === 4 && !keys.has(e.code)) pending[i].a = true
        keys.add(e.code)
      }
      if (!e.repeat && e.code === (i ? 'Slash' : 'KeyE')) pending[i].pass = true
      const choice = (i ? ['KeyJ', 'KeyK', 'KeyL'] : ['Digit1', 'Digit2', 'Digit3']).indexOf(e.code)
      if (choice >= 0) pending[i].choice = choice
    }
  }
  window.onkeyup = (e) => keys.delete(e.code)
  window.onblur = () => keys.clear()
  let remote = {},
    lastInput = 0
  if (room)
    room.onData = (data) => {
      if (guest) s = data
      else {
        lastInput = performance.now()
        remote = { ...remote, ...data, a: remote.a || data.a, dash: remote.dash || data.dash }
      }
    }
  function finish(lost = false) {
    if (stopped) return
    stopped = true
    cancelAnimationFrame(frame)
    window.onkeydown = window.onkeyup = window.onblur = null
    room?.close()
    stop()
    root.hidden = true
    root.replaceChildren()
    const picture = $('#world').toDataURL('image/jpeg', 0.89)
    document.body.classList.remove('playing')
    end(s, lost && s.time > 0, picture)
  }
  if (options.music) play('walc', 0.16, true)
  if (options.fx) play('sala', 0.18, true)
  let served = 0,
    miss = 0,
    ritual = false,
    pouring = false
  function loop(now) {
    if (stopped) return
    const delta = clamp((now - last) / 1000, 0, 0.25)
    last = now
    if (!paused) {
      if (!guest) {
        const a = read(0),
          b = split ? read(1) : remote
        if (room && now - lastInput > 600) {
          b.x = 0
          b.z = 0
        }
        const slices = Math.max(1, Math.ceil(delta * 60))
        for (let i = 0; i < slices; i++) {
          step(s, [a, b], delta / slices)
          for (const input of [a, b]) {
            input.a = false
            delete input.pass
            delete input.go
            delete input.choice
            delete input.floor
          }
        }
        remote = { x: b.x, z: b.z }
      }
      if (room && (now - sent >= (guest ? 33 : 55) || s.time <= 0)) {
        if (!guest || s.time > 0) room.send(guest ? read(0) : s)
        sent = now
      }
      if (stopped) return
      if (options.fx) {
        if (s.served > served) play(s.combo % 5 ? 'stuk' : 'cheer')
        if (s.miss > miss) play('chuckle')
        const busy = s.players.some((p) => p.busy?.id < 5)
        if (busy && !pouring) play('nalewanie', 0.24)
        pouring = busy
        if (s.event && !ritual) {
          if (s.event.song != null) melody(c.songs[s.event.song])
          else play('toast')
        }
        if (!s.event && ritual) hush()
      }
      served = s.served
      miss = s.miss
      ritual = !!s.event
      const rects = areas.map((el) => el.getBoundingClientRect())
      const projects = view.draw(s, focus, rects, options.quality ? 1.55 : 1)
      $('#hud').textContent = clock(s.time) + '　★ ' + s.score + '　× ' + s.combo
      updates.forEach((fn, i) => fn(s, projects[i], rects[i]))
      if (s.time <= 0) {
        if (room && !guest) setTimeout(() => finish(), 500)
        else finish()
        return
      }
    }
    frame = requestAnimationFrame(loop)
  }
  frame = requestAnimationFrame(loop)
  return finish
}
