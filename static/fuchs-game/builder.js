import { defaultCast, styles, societies } from './config.js'
import { faceDefaults } from './models.js'
import { mountPortrait } from './tailor.js'
import { mark, el, button, dyes, addWheel, addSwatches, turntable, partMenu } from './studio-controls.js'
import { builderWords } from './builder-text.js'

// Sections rather than a gallery of the people already sitting in the hall.
const sections = {
  identity: ['name', 'society', 'model'],
  body: ['build','stature','skin','jacket','neck','tie'],
  face: ['jaw','gaze','nose','smile','scar'],
  hairdo: ['hairstyle','hair','beard','glasses'],
  hat: ['cap','crown','emblem','braid','tilt'],
  regalia: ['band','bandSide','metal','zipfel'],
}
const focus = {identity:'body',body:'body',face:'face',hairdo:'hair',hat:'cap',regalia:'band'}
const jewellery = {cap:'house',band:'fox',bandSide:'right',braid:'house',emblem:'auto',metal:'gold',zipfel:'none'}
const random = list => list[Math.floor(Math.random()*list.length)]
const copy = v => structuredClone(v)
function setModel(p,model) {
  if ((p.model ?? 'man') !== model) {
    // Drop the previous model's styling defaults when swapping a generated
    // outfit. Players can still explicitly choose any item afterwards.
    for (const key of ['beard','hairstyle','neck']) delete p[key]
  }
  p.model=model
}
function dressMember(p,i,society) {
  setModel(p,society==='women'||(society==='mixed'&&i===1)?'woman':'man')
}
function setSociety(pack,society) {
  if(society==='men')delete pack.society
  else pack.society=society
  pack.cast.forEach((p,i)=>dressMember(p,i,society))
}
function valuesFor(p,pack,d) {
  const v={...jewellery,...faceDefaults(p.id,p.model),...p,society:pack.society||'men'}
  v.tilt=styles.tilt.reduce((a,b)=>Math.abs(a-v.tilt)<Math.abs(b-v.tilt)?a:b)
  const form=v.cap==='house'?['','teller','embroidered','barrel','sturmer'][d.hat]:v.cap
  if(v.cap==='house')v.crown ??= d.crown
  v.crown ??= ['black','beret'].includes(form)?'#1b1c29':form==='sturmer'?'#fff0d7':d.colors[0]
  return v
}
export function editPlayers({root,t,tr,draft,onChange}) {
  const w=builderWords(tr)
  const {design,pack}=draft
  const states=draft.undo ??= []
  const future=draft.redo ??= []
  const player=()=>pack.cast[draft.seat]
  const panel=root.parentNode
  const current=()=>valuesFor(player(),pack,design)
  let tab=draft.section || 'identity'
  let inView=focus[tab]
  const sidebar=el(root,'aside','parts')
  const stage=el(root,'div','stage')
  const control=el(root,'div','detailsPane')
  const tabs=partMenu(sidebar,Object.keys(sections),w,select)
  const randomize=button(sidebar,'shuffle',t.randomize,surprise,'random')
  el(randomize,'span','',t.randomize)
  const roster=el(stage,'div','roster')
  const seats=pack.cast.map((_,i)=>{
    const b=button(roster,'seat','',()=>{
      draft.seat=i
      select(tab)
      rig.cheer()
    })
    b.dataset.seat=i
    el(b,'b','',i+1)
    el(b,'span','')
    return b
  })
  const well=el(stage,'div','dais')
  well.innerHTML='<i class="sunburst"></i><i class="arch"></i><i class="plinth"></i>'
  const canvas=el(well,'canvas','mannequin')
  canvas.id='mannequin'
  canvas.setAttribute('aria-label',w.rotate)
  const rig=mountPortrait(canvas,player(),draft.seat,design,true)
  if(canvas.dataset.unavailable)el(well,'div','problem',t.unsupported)
  turntable(stage,canvas,rig,w,()=>aim(inView==='body'?(focus[tab]==='body'?'face':focus[tab]):'body'))
  const tools=el(sidebar,'div','history')
  const undo=button(tools,'undo',w.undo,()=>recall(states,future),'undo')
  const redo=button(tools,'redo',w.redo,()=>recall(future,states),'undo')
  button(tools,'resetPlayer',t.reset,()=>{
    mutate(()=>{
      const p=pack.cast[draft.seat]=copy(defaultCast[draft.seat])
      if(pack.society)dressMember(p,draft.seat,pack.society)
    })
    select('identity')
  },'reset')
  const title=el(control,'h3','stepTitle')
  const fields=el(control,'div','wheels')
  const info=el(control,'div','footnote')
  const anchorKey=()=>document.activeElement?.dataset?.action
  function aim(next,angle) {
    inView=next
    well.dataset.view=next
    rig.focus(next,angle)
  }
  function snapshot() {
    return {cast:copy(pack.cast),society:pack.society,seat:draft.seat,tab}
  }
  function restore(s) {
    pack.cast=s.cast
    if(s.society)pack.society=s.society
    else delete pack.society
    draft.seat=s.seat
    select(s.tab)
  }
  function recall(from,to) {
    if(!from.length)return
    to.push(snapshot())
    restore(from.pop())
  }
  function record() {
    states.push(snapshot())
    if(states.length>60)states.shift()
    future.length=0
  }
  function markEdit() {
    onChange?.()
    panel.querySelector('#shared')?.remove()
    undo.disabled=!states.length
    redo.disabled=!future.length
    seats.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(draft.seat===i))
      b.lastChild.textContent=pack.cast[i].name.trim() || t.player+' '+(i+1)
    })
  }
  function select(id) {
    tab=draft.section=id
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===id)))
    title.textContent=w[id]
    control.scrollTop=0
    aim(focus[id])
    refresh()
  }
  function mutate(fn) {
    record()
    fn()
    refresh()
  }
  function change(key,value) {
    mutate(()=>{
      const p=player()
      if(key==='society')setSociety(pack,value)
      else if(key==='model')setModel(p,value)
      else if(value===undefined)delete p[key]
      else p[key]=value
    })
    if(key==='scar')aim('face',({left:-.57,right:.57,temple:-.65,pair:-.57})[value]??0)
    if(key==='hairstyle')aim('hair',['bun','braid'].includes(value)?-2.48:-.47)
    if(key==='beard'||key==='glasses')aim('face')
    if(key==='cap'||key==='emblem'||key==='braid')aim('cap')
    if(['model','society'].includes(key))rig.cheer()
  }
  function surprise() {
    const p=player(), model=p.model??'man'
    mutate(()=>{
      for(const field of ['jaw','nose','gaze','smile','stature','build','tilt'])p[field]=random(styles[field])
      p.hairstyle=random(model==='woman'?['bob','bun','braid']:['crop','part','curls'])
      p.neck=random(model==='woman'?['ribbon','bow']:['tie','bow'])
      p.beard=model==='man'?random(styles.beard):'none'
      p.glasses=random(styles.glasses)
      for(const key of ['skin','hair','jacket','tie'])p[key]=random(dyes[key])
    })
    rig.cheer()
  }
  function colors(k,v) {
    const defaults=valuesFor({...player(),[k]:undefined},pack,design)
    addSwatches({root,fields,t,w,k,paint:v[k],colors:dyes[k],preview:color=>rig.update({...player(),[k]:color},design),
      reset:defaults[k]??faceDefaults(player().id,player().model)[k]??defaultCast[draft.seat].jacket,
      change:(k,color)=>change(k,k==='jacket'&&color===undefined?defaultCast[draft.seat].jacket:color)})
  }
  function nameField() {
    const label=el(fields,'label','builderField')
    el(label,'span','fieldLabel',w.name)
    const editor=el(label,'span','houseName')
    editor.innerHTML=mark('pencil')
    const input=el(editor,'input','')
    input.id='playerName'
    input.placeholder=t.player+' '+(draft.seat+1)
    input.value=player().name
    input.maxLength=16
    input.autocomplete='off'
    let edited=false
    input.oninput=()=>{
      if(!edited)record()
      edited=true
      input.value=input.value.replace(/[<>\u0000-\u001f]/g,'')
      player().name=input.value
      markEdit()
    }
    input.onblur=()=>edited=false
  }
  function refresh() {
    const v=current()
    markEdit()
    rig.update(player(),design,draft.seat)
    const active=anchorKey()
    fields.replaceChildren()
    for(const k of sections[tab]) {
      if(tab==='hat' && v.cap==='none' && k!=='cap')continue
      if(tab==='regalia' && ['none','pin'].includes(v.band) && k==='bandSide')continue
      if(k==='name')nameField()
      else if(dyes[k])colors(k,v)
      else addWheel({root,fields,t,w,k,value:v[k],change,options:k==='society'?societies:styles[k]})
    }
    info.textContent=({face:w.scarNote,regalia:w.bandNote})[tab] || ''
    if(active)fields.querySelector('[data-action="'+active+'"]')?.focus({preventScroll:true})
  }
  select(tab)
  root.tabIndex=-1
  root.focus({preventScroll:true})
  return ()=>rig.dispose()
}
