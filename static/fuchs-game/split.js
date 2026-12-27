import { link, edition } from './edition.js'

// Two normal game viewports retain the real mobile HUD, touch targets and
// camera aspect ratios. Only seat one advances the original simulation.
export function split() {
  document.body.replaceChildren()
  document.body.className = 'localPair'
  document.title = 'Fuchs! · 1 + 2'
  const panes = [1,2].map(seat => {
    const f = document.createElement('iframe')
    f.src = link(edition,{ seat })
    f.title = 'Fuchs! ' + seat
    f.allow = 'fullscreen'
    document.body.append(f)
    return f
  })
  const seats = []
  function leave() { location.replace(link(edition)) }
  window.localSeats = (source, ready) => {
    const k = panes.findIndex(p=>p.contentWindow===source)
    if (k<0) return
    // Register before seat two captures play keys, even when it gets focus.
    for (const name of ['keydown','keyup']) source.addEventListener(name,route,true)
    seats[k] = { ready, onData:null, local:true, fail:leave, close:leave,
      send(packet) { seats[1-k]?.onData?.(packet) } }
    if (seats[0] && seats[1]) {
      seats[1].ready(seats[1],true)
      seats[0].ready(seats[0],false)
      panes[0].contentWindow.focus()
    }
  }
  function route(e) {
    if (e.synthetic || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return
    const destination = /^(Arrow|NumpadEnter|ShiftRight|Slash|Enter)/.test(e.code) ? 1 : 0
    const win = panes[destination].contentWindow
    if (win === e.currentTarget || !seats[destination]) return
    e.preventDefault()
    e.stopImmediatePropagation()
    const forwarded = new win.KeyboardEvent(e.type,{bubbles:true,cancelable:true,code:e.code,key:e.key,repeat:e.repeat})
    Object.defineProperty(forwarded,'synthetic',{value:true})
    win.document.dispatchEvent(forwarded)
  }
  for(const name of ['keydown','keyup']) {
    window.addEventListener(name,route,true)
  }
}
