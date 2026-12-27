import { identify } from './partner.mjs'
import { stationFor } from './orders.js'
import { local } from './words.js'
import { edition } from './edition.js'

// All client actions go through the same command pipe, even in the adjacent
// viewport. Send down/up as separate events so a quick press survives a frame.
export function partnerControls(channel,n,scene,leave) {
  const keys = new Set()
  const abort = new AbortController()
  const listen = (type,cb) => window.addEventListener(type, cb, {capture:true,signal:abort.signal,passive:false})
  const pad = document.getElementById('stick')
  const ready = document.createElement('output')
  ready.id = 'partnerWait'
  document.body.append(ready)
  const t = local(edition.lang)
  let stick, using, sprint, at = 0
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
    e.stopImmediatePropagation()
    e.preventDefault()
    if (e.repeat) return
    if (e.type==='keydown' && e.code==='Escape') return leave()
    if (e.type==='keydown') keys.add(e.code)
    else keys.delete(e.code)
    send({pass:e.type==='keydown' && ['Slash','KeyQ'].includes(e.code)})
  }
  listen('keydown',key)
  listen('keyup',key)
  function block(e) {
    e.stopImmediatePropagation()
    if (e.cancelable) e.preventDefault()
  }
  listen('pointerdown', e => {
    if (e.target.closest('#tools')) {
      if (e.target.closest('#pause')) { block(e); leave() }
      return
    }
    block(e)
    const touch = e.pointerType==='touch'
    document.body.classList.toggle('touch',touch)
    const point={x:e.clientX,y:e.clientY}, id=e.pointerId
    e.target.setPointerCapture?.(id)
    let extra
    if (e.target.closest('#use')) using=id
    else if (e.target.closest('#dash')) sprint=id
    else if (touch && e.clientX<innerWidth*.45 && !e.target.dataset.recipe && !stick) {
      stick={id,...point}
      pad.hidden=false
      pad.style.left=point.x+'px'
      pad.style.top=point.y+'px'
    } else {
      const obj=e.target.dataset.recipe ? stationFor(e.target) : scene.pick(n,point)
      const to=identify(n,obj)
      if (to!=null) {
        extra={to}
        if (obj === n.aim?.obj) using=id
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
    block(e)
    if (using===e.pointerId) using=null
    if (sprint===e.pointerId) sprint=null
    if (stick?.id===e.pointerId) { stick=null; pad.hidden=true }
    send()
  }
  listen('pointerup',end)
  listen('pointercancel',end)
  listen('blur',()=>{
    keys.clear()
    stick=using=sprint=null
    pad.hidden=true
    send({reset:true})
  })
  return {
    render(now) {
      if (now-at>200) { send(); at=now }
      const message = n.phase==='lost' || n.phase==='finished' ? t[28] + ' · ' + n.score :
        n.frozen ? t[19] : ''
      if (ready.textContent!==message) ready.textContent=message
    },
    close(){ abort.abort(); ready.remove() },
  }
}
