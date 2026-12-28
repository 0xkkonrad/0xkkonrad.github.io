import { recipes } from './service.mjs'
import { guests, stations } from './map.mjs'

// The data channel has a strict direction. A client can request a walk or
// press/release a button, never choose a position, score, outcome or clock.
const finite = (n,limit = 1e6) => Number.isFinite(n) && Math.abs(n) <= limit
const seat = i => Number.isInteger(i) && i >= 0 && i < guests.length
const target = id => seat(id) || (typeof id === 'string' && (
  Object.hasOwn(stations,id) || id === 'helper' || /^(?:empties|shards|puddles|loose):\d{1,3}$/.test(id) ||
  /^tap:(?:light|dark|zero|tea|berry)$/.test(id)))
export function controls(data) {
  if (!data || !finite(data.x,1) || !finite(data.forward,1)) return
  const cmd = { x: data.x, forward: data.forward, act: data.act === true, dash: data.dash === true,
    pass: data.pass === true, reset: data.reset === true }
  if (target(data.to)) cmd.to = data.to
  if (finite(data.spot?.x,9) && finite(data.spot?.z,13)) cmd.spot = { x:data.spot.x,z:data.spot.z }
  return cmd
}

// Only the presentation needs to cross the wire. Encode fixed sets of
// primitives as tuples; restore object identity for guest orders and targets.
const world = 't unscaled served score combo patience clean stockAlert ambience lastOrders lastCall ovationUntil cheerUntil singingUntil toastBonusUntil reserveUsed pianoUsed rapierUsed windowOpen needZero teaOrdered mugOwner'.split(' ')
const body = 'x z yaw goal speed stride spin vx vz dashUntil nextDash stumbleUntil'.split(' ')
const guest = 'x z look stand present buzz beers glass sleepUntil wetAt wetKind toastAt kind splash until words blocking applaudUntil slideAt'.split(' ')
const order = 'kind requested at end limit level head soberOnly porcelain repeat revealed'.split(' ')
const mug = 'kind fill foam sx sz ready head porcelain'.split(' ')
const clock = 'at phase rate boost stage skill floor'.split(' ')
const band = 'center width power error gold perfect'.split(' ')
const mark = 'x z y kind at spill'.split(' ')
const slide = 'x z at dx dz toX toZ duration moving'.split(' ')
const tuple = (obj,keys) => obj ? keys.map(k=>obj[k] ?? null) : null
const read = (keys, values, obj = {}) => {
  if (!Array.isArray(values) || values.length !== keys.length) throw Error()
  keys.forEach((key,i) => {
    const v=values[i]
    if (!(v === null || typeof v === 'boolean' || finite(v) ||
         (typeof v === 'string' && v.length <= 180 && !/[<>]/.test(v)))) throw Error()
    if (v !== null && ['kind','requested','wetKind'].includes(key) && !Object.hasOwn(recipes,v)) throw Error()
    obj[key]=v
  })
  return obj
}
const hand = m => tuple(m,mug)
function packActor(n) {
  return [tuple(n.p,body),n.hands.map(hand),n.pouring,n.tapKind,n.dirty,
    n.charge ? [n.charge.obj.id, n.charge.at, n.charge.hand,tuple(n.charge.timing,clock)] : null,
    n.pouring >= 0 ? [tuple(n.pourTiming,clock),hand(n.pourTiming.preview),n.pourHead,n.splitPour,
      n.pourFix ? [n.pourFix.at,n.pourFix.total,n.pourFix.high,tuple(n.pourFix.shot,band)] : null] : null,
    tuple(n.p.slip,['at','until']), n.recovery && [n.recovery.type, n.recovery.at,n.recovery.total],
    n.gestures.map(g=>tuple(g,['kind','at'])),
    tuple(n.prep,['kind','at','total']),n.prepared ?? null,n.mixture ?? null]
}
const list = (a,size) => Array.isArray(a) && a.length === size
function actor(n, data) {
  if (!list(data,13)) throw Error()
  const [pose,hands,pouring,tap,dirty,charging,fill,slip,chore,gestures,prep,prepared,mixture]=data
  if (!list(hands,3) || !list(gestures,3) || ![-1,0,1,2].includes(pouring) ||
     !['light','dark','zero','berry','tea'].includes(tap) || !Number.isInteger(dirty) || !finite(dirty,4) || dirty<0) throw Error()
  read(body,pose,n.p)
  if (!finite(n.p.x,16) || !finite(n.p.z,16)) throw Error()
  n.hands=hands.map(h=>h && read(mug,h))
  if (n.hands.some(m=>m && (!m.kind || !finite(m.fill,1) || !finite(m.foam,2)))) throw Error()
  n.gestures=gestures.map(g=>g && ['pass','serve','drink','throw','down'].includes(g[0]) && finite(g[1]) ? {kind:g[0],at:g[1]} : null)
  n.dirty=dirty
  n.tapKind=tap
  if (![null,'zero'].includes(prepared) || ![null,'berry','darkBerry'].includes(mixture) ||
      (tap==='berry' && pouring>=0 && !mixture)) throw Error()
  n.prepared=prepared
  n.mixture=mixture
  n.prep=prep && read(['kind','at','total'],prep)
  if (n.prep && (n.prep.kind!=='zero' || !finite(n.prep.at) || !finite(n.prep.total,2) || n.prep.total<=0)) throw Error()
  n.pouring=pouring
  n.charge=n.pourFix=n.recovery=null
  n.p.slip=slip && read(['at','until'],slip)
  if (charging && seat(charging[0]) && finite(charging[1]) && [0,1,2].includes(charging[2])) {
    if (!n.hands[charging[2]]) throw Error()
    n.charge={type:'person',obj:n.people[charging[0]],at:charging[1],hand:charging[2],timing:read(clock,charging[3])}
  }
  if (pouring>=0) {
    if (!fill || !n.hands[pouring] || tap==='tea') throw Error()
    n.pourTiming={...read(clock,fill[0]),preview:read(mug,fill[1])}
    n.pourHead=['flat','tall'].includes(fill[2])?fill[2]:null
    n.splitPour=!!fill[3]
    const fix=fill[4]
    if (fix && finite(fix[0]) && finite(fix[1])) n.pourFix={at:fix[0],total:fix[1],high:!!fix[2],shot:read(band,fix[3])}
  }
  if (chore && ['sink','sweep','kettleClean','toast','sofa'].includes(chore[0]) && finite(chore[1]) && finite(chore[2])) {
    const type=chore[0]
    n.recovery={type,at:chore[1],total:chore[2],wash:type==='sink',obj:stations[type] || n.p}
  }
}

export function snapshot(n,paused=false) {
  const r=n.partner
  return {
    w:tuple(n,world), a:packActor(r), b:packActor(n), phase:n.phase, paused,
    g:n.people.map(g=>[tuple(g,guest),tuple(g.order,order),tuple(g.toastFrom,['x','z','yaw','hand','duration','perfect','long'])]),
    k:tuple(n.kettle,['phase','readyAt','boilAt']),
    e:n.empties.map(o=>[tuple(o,mark),tuple(o.slide,slide),tuple(o.slide?.landing,['x','z']),o.guest?.id]),
    h:n.shards.map(o=>tuple(o,mark)), u:n.puddles.map(o=>tuple(o,mark)),
    cup:n.personalMug ? [n.people.indexOf(n.personalMug),n.empties.indexOf(n.personalMug),r.personalMug==='dirty'] : null,
    caught:finite(r.catchAt) ? r.catchAt : null,
    l:n.loose.map(o=>[tuple(o,mark),hand(o.m)]),
    note:r.notice?.text || '', leak:n.leak && [n.leak.tap.id,n.leak.at,n.leak.until],
  }
}
export function receive(n,s) {
  if (!s || !['play','fall','lost','finished'].includes(s.phase) || !list(s.g,guests.length)) return false
  try {
    read(world,s.w,n)
    if (![n.t,n.score,n.served,n.unscaled,n.combo,n.clean,n.patience].every(x=>finite(x))) return false
    n.phase=s.phase
    n.frozen=s.paused===true
    for (const [i,[values,o,from]] of s.g.entries()) {
      const g=read(guest,values,n.people[i])
      if (typeof g.words!=='string' || !finite(g.x,16) || !finite(g.z,16)) return false
      g.order=o ? read(order,o,g.order?.at===o[2]?g.order:{}) : null
      if (g.order && (!g.order.kind || !finite(g.order.end) || !finite(g.order.limit))) return false
      g.toastFrom=from && read(['x','z','yaw','hand','duration','perfect','long'],from)
    }
    n.kettle=read(['phase','readyAt','boilAt'],s.k)
    n.leak=s.leak && ['light','dark'].includes(s.leak[0]) && finite(s.leak[1]) && finite(s.leak[2]) ?
      {tap:recipes[s.leak[0]],at:s.leak[1],until:s.leak[2]}:null
    n.catchAt=finite(s.caught) ? s.caught : -20
    if (!Array.isArray(s.e) || s.e.length>256) return false
    n.empties=s.e.map(([o,run,landing,id])=>{
      const item=read(mark,o)
      if (seat(id)) item.guest=n.people[id]
      if (run) {
        if (!item.guest) throw Error()
        item.slide={...read(slide,run),landing:read(['x','z'],landing)}
      }
      return item
    })
    n.personalMug=null
    if (s.cup) {
      if (!list(s.cup,3) || !Number.isInteger(s.cup[1])) return false
      const [owner,empty,dirty]=s.cup
      n.personalMug=seat(owner) ? n.people[owner] : dirty ? 'dirty' : n.empties[empty] || 'occupied'
    }
    for (const [key,items] of [['shards',s.h],['puddles',s.u]]) {
      if (!Array.isArray(items) || items.length>256) return false
      n[key]=items.map(item=>read(mark,item))
    }
    if (!Array.isArray(s.l) || s.l.length>10) return false
    n.loose=s.l.map(([o,m])=>({...read(mark,o),m:read(mug,m)}))
    n.second=true
    n.partner.t=n.t
    n.partner.people=n.people
    actor(n,s.a)
    actor(n.partner,s.b)
    if (s.note && typeof s.note==='string' && s.note.length<200) n.note(s.note)
    else n.notice=null
    return true
  } catch { return false }
}
