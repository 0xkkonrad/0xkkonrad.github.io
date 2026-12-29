import { link, edition } from './edition.js'
import { local } from './words.js'

// Two cameras and HUDs, one local Night. Neither seat needs a signalling
// server or a network snapshot. Focus can move freely between the two panes.
export function split() {
  const t = local(edition.lang)
  const home = new URLSearchParams(location.search).has('shuffle')
    ? '?lang=' + edition.lang : link(edition, edition.preview ? {preview:1} : {})
  const logo = document.querySelector('#startup .loadingLogo')
  document.body.replaceChildren()
  document.body.className = 'localPair'
  document.documentElement.lang = edition.lang
  document.title = 'Fuchs! · ' + t.duo
  const seats = []
  const owners = new Map()
  let started = false, closed = false
  const panes = [1,2].map(seat => {
    const f = document.createElement('iframe')
    f.src = link(edition, { seat, ...(edition.preview ? {preview:1} : {}) })
    f.title = t.player + ' ' + seat
    f.allow = 'fullscreen'
    document.body.append(f)
    return f
  })
  const curtain = document.createElement('div')
  curtain.id = 'pairCurtain'
  curtain.innerHTML = '<strong></strong><a></a>'
  curtain.prepend(logo)
  curtain.querySelector('strong').textContent = t.opening
  const back = curtain.querySelector('a')
  back.textContent = '‹ ' + t.menu
  back.href = home
  document.body.append(curtain)
  const timeout = setTimeout(()=>failure(t.unsupported),30000)
  function failure(message) {
    if (closed) return
    clearTimeout(timeout)
    curtain.querySelector('strong').textContent = message || t.unsupported
    curtain.hidden = false
  }
  function leave() {
    if (closed) return
    closed = true
    clearTimeout(timeout)
    for (const seat of seats) if (seat) seat.onData = null
    location.replace(home)
  }
  function togglePause() {
    if (!started || closed) return
    panes[0].contentWindow.focus()
    seats[0].pause?.()
  }
  function clearInput() {
    owners.clear()
    for (const seat of seats) seat?.reset?.()
  }
  function route(e) {
    if (e.synthetic || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return
    if (!started || closed) return
    // The host needs Enter and arrows for the page keypad, songbook and
    // pitch challenge. Keyup always returns to whoever got the keydown.
    const host = seats[0]
    const second = /^(Arrow(Left|Right|Up|Down)|NumpadEnter|ShiftRight|Slash|Period|Numpad0|Enter)$/.test(e.code)
    const destination = owners.get(e.code) ?? (second && !host.ritual?.() ? 1 : 0)
    if (e.type === 'keydown') owners.set(e.code, destination)
    else owners.delete(e.code)
    const win = panes[destination].contentWindow
    if (win === e.currentTarget) return
    e.preventDefault()
    e.stopImmediatePropagation()
    const forwarded = new win.KeyboardEvent(e.type,{bubbles:true,cancelable:true,code:e.code,key:e.key,repeat:e.repeat})
    Object.defineProperty(forwarded,'synthetic',{value:true})
    win.document.dispatchEvent(forwarded)
  }
  window.localSeats = (source, ready) => {
    const k = panes.findIndex(p=>p.contentWindow===source)
    if (k<0 || started || closed) return
    if (!ready) return failure(t.unsupported)
    for (const name of ['keydown','keyup']) source.addEventListener(name,route,true)
    seats[k] = { ready, onData:null, local:true, fail:failure, close:leave,
      togglePause, clearInput,
      send(packet,frozen) { if (!closed) seats[1-k]?.onData?.(packet,frozen) } }
    if (seats[0] && seats[1]) {
      seats[1].ready(seats[1],true)
      seats[0].ready(seats[0],false)
      started = true
      clearTimeout(timeout)
      curtain.hidden = true
      panes[0].contentWindow.focus()
    }
  }
  for(const name of ['keydown','keyup']) window.addEventListener(name,route,true)
  window.addEventListener('blur',()=>{
    setTimeout(()=>{
      if (!started || closed || document.hasFocus()) return
      clearInput()
      seats[0].pause?.(true)
    },0)
  })
}
