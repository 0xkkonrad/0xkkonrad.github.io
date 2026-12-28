import { identify } from './partner.mjs'
import { stationFor } from './orders.js'
import { local } from './words.js'
import { edition } from './edition.js'
import { steeringSide } from './stick.mjs'

// Both adjacent and remote runners use the same commands. Preserve individual
// button edges, even when a quick press begins and ends between paints.
export function partnerControls(channel,current,scene,leave) {
  const keys = new Set()
  const abort = new AbortController()
  const listen = (type,cb) => window.addEventListener(type, cb, {capture:true,signal:abort.signal,passive:false})
  const pad = document.getElementById('stick')
  const ready = document.createElement('output')
  ready.id = 'partnerWait'
  document.body.append(ready)
  const t = local(edition.lang)
  let stick, using, sprint, at = 0, frozen = true
  function send(extra) {
    const h = (a,b) => keys.has(a) || (!channel.local && keys.has(b))
    const b = x => Math.min(1,Math.max(-1,x))
    channel.send({
      x:b((stick?.dx || 0)+Number(h('ArrowRight','KeyD'))-Number(h('ArrowLeft','KeyA'))),
      forward:b((stick?.dy || 0)+Number(h('ArrowUp','KeyW'))-Number(h('ArrowDown','KeyS'))),
      dash:sprint!=null || h('ShiftRight','Space') || (!channel.local && keys.has('ShiftLeft')),
      act:using!=null || h('Enter','KeyE') || keys.has('NumpadEnter'),
      ...extra,
    })
  }
  function key(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    block(e)
    if (!channel.local && e.code==='Escape' && e.type==='keydown') return leave()
    if (e.repeat || current()?.frozen) return
    if (e.type==='keydown') keys.add(e.code)
    else keys.delete(e.code)
    send({pass:e.type==='keydown' && ['Slash','Period','Numpad0','KeyQ'].includes(e.code)})
  }
  listen('keydown',key)
  listen('keyup',key)
  function block(e) {
    e.stopImmediatePropagation()
    if (e.cancelable) e.preventDefault()
  }
  listen('pointerdown', e => {
    if (e.target.closest('#tools, #passDrink')) return
    block(e)
    const n=current()
    if (!n || n.frozen || e.button!==0) return
    const touch = e.pointerType==='touch'
    document.body.classList.toggle('touch',touch)
    const point={x:e.clientX,y:e.clientY}, id=e.pointerId
    // Tap labels disappear during a pour. Keep the release on the canvas.
    document.getElementById('world').setPointerCapture(id)
    const ticket=e.target.closest('[data-guest]')
    const tag=e.target.closest('[data-recipe]')
    let extra
    if (e.target.closest('#use')) using=id
    else if (e.target.closest('#dash')) sprint=id
    else if (steeringSide(e) && !tag && !ticket && !stick) {
      stick={id,...point}
      pad.hidden=false
      pad.style.left=point.x+'px'
      pad.style.top=point.y+'px'
      pad.style.setProperty('--reach','76px')
      pad.firstElementChild.style.transform=''
    } else {
      const obj=tag ? stationFor(tag) : ticket ? n.people[Number(ticket.dataset.guest)] : scene.pick(n,point)
      const to=identify(n,obj)
      if (to!=null) {
        extra={to}
        using=id
      } else {
        const spot=scene.floorPoint(point)
        if (spot) extra={spot:{x:spot.x,z:spot.z}}
      }
    }
    send(extra)
  })
  listen('pointermove',e=>{
    block(e)
    if (stick?.id!==e.pointerId) return
    stick.dx=(e.clientX-stick.x)/38
    stick.dy=(stick.y-e.clientY)/38
    const d=Math.max(1,Math.hypot(stick.dx,stick.dy))
    pad.firstElementChild.style.transform='translate('+stick.dx/d*27+'px,'+-stick.dy/d*27+'px)'
    send()
  })
  function end(e) {
    if (e.target.closest('#tools, #passDrink') && e.pointerId!==using && e.pointerId!==sprint && e.pointerId!==stick?.id) return
    block(e)
    if (using===e.pointerId) using=null
    if (sprint===e.pointerId) sprint=null
    if (stick?.id===e.pointerId) { stick=null; pad.hidden=true }
    send()
  }
  listen('pointerup',end)
  listen('pointercancel',end)
  function reset(){
    keys.clear()
    stick=using=sprint=null
    pad.hidden=true
    send({reset:true})
  }
  if (!channel.local) listen('blur',reset)
  return {
    reset,
    handoff(){send({pass:true})},
    render(now) {
      const n=current()
      if (n.frozen && !frozen) reset()
      frozen=n.frozen
      if (!channel.local && now-at>200) { send(); at=now }
      const message = n.phase==='lost' || n.phase==='finished' ? t[28] + ' · ' + n.score :
        n.frozen ? (channel.local ? t.waitFirst : t[19]) : ''
      if (ready.textContent!==message) ready.textContent=message
    },
    close(){ abort.abort(); ready.remove() },
  }
}
