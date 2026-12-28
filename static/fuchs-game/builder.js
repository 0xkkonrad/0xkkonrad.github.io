import { defaultCast, styles, societies, rgb } from './config.js'
import { faceDefaults } from './models.js'
import { mountPortrait } from './tailor.js'
import { builderWords } from './builder-text.js'

// Sections rather than a gallery of the people already sitting in the hall.
const sections = {
  identity: ['name', 'society', 'model', 'origin'],
  body: ['build','stature','skin','jacket','neck','tie'],
  face: ['jaw','gaze','nose','smile','scar'],
  hairdo: ['hairstyle','hair','beard','glasses'],
  hat: ['cap','crown','emblem','braid','tilt'],
  regalia: ['band','bandSide','metal','zipfel'],
}
const focus = {identity:'body',body:'body',face:'face',hairdo:'hair',hat:'cap',regalia:'band'}
const jewellery = {cap:'house',band:'fox',bandSide:'right',braid:'house',emblem:'auto',metal:'gold',zipfel:'none'}
const costumes = {
  fuchs:{}, fux:{cap:'teller',metal:'silver'},
  fuks:{cap:'black',band:'single'}, adeptka:{cap:'beret',band:'arm',metal:'silver'},
  fuksis:{cap:'black',band:'none'}, meitene:{cap:'beret',band:'none',emblem:'zirkel',metal:'silver'},
  rebane:{cap:'black',band:'none',emblem:'zirkel'}, naisrebane:{cap:'black',band:'none',emblem:'zirkel',metal:'silver'},
}
const dyes = {
  skin:['#ffe2c3','#ffc594','#f6ac76','#d38b59','#ae6740','#874e37','#613725','#40251f'],
  hair:['#201a1b','#432821','#613224','#af592d','#ce833c','#e9c275','#ddd5bd','#777477'],
  jacket:['#191e2a','#26374c','#354f7c','#2d5549','#67354e','#86383c','#7d543f','#cdaf79'],
  tie:['#20232b','#994135','#ca2d42','#e5a535','#f4e3ba','#379477','#3b649b','#673568'],
  crown:['#191c27','#e5d6b7','#882a3c','#17365e','#5b3874','#20674e','#317f91','#efaf2e'],
}
const icons = {
  identity:'M4 13 2 4l7 3 3-2 3 2 7-3-2 9-3 5-5 4-5-4Z M2 4l7 11 3 5 3-5 7-11 M5 12l4 2 M19 12l-4 2 M10.5 19h3',
  body:'M7 3h10l5 4-2 6-3-1 1 9H6l1-9-3 1-2-6Z M7 3l5 11 5-11 M7 3 6 8l2 1-1 2 5 3 5-3-1-2 2-1-1-5 M12 14v7',
  face:'M6 4Q12 0 18 4l1 7-2 6-5 5-5-5-2-6Z M7 9h3m4 0h3m-8 2v1m6-1v1m-5 4q2 1.8 4 0 M5 10 3 9v4l3 2m13-5 2-1v4l-3 2',
  hairdo:'M3 9Q1 4 8 4Q11 0 16 3Q22 3 21 9l-5-2-2 3-5-2-6 2Z M11 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm10 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm-10 0q1-2 2 0',
  hat:'M4 13 2 9Q0 5 10 4q9-2 12 4l-2 5Q17 16 4 16Z M4 13q10 0 16-3 M7 16q5 6 15 1l-2-4 M4 10Q15 9 21 7',
  regalia:'M4 3h6l6 8 1 7L4 6Z M10 3H4l5 10 1 4 7 4 3-6-4-4 M10 17l-2 4-2-2-3 1 4-8 M11 13l6 3M5 5l11 9',
  random:'M3 6h3c6 0 6 12 12 12h3m-4-4 4 4-4 4 M3 18h3q2 0 4-3M14 9q2-3 4-3h3m-4-4 4 4-4 4',
  undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',
  reset:'M4 3v6h6M4 9a9 9 0 1 1 0 6',
  zoom:'M2 9V3h6m8 0h6v6m0 6v6h-6m-8 0H2v-6 M8 13a4 4 0 1 1 8 0 4 4 0 1 1-8 0Z',
  turn:'M6 8C1 9 0 14 8 15c12 2 19-4 10-7M6 4v7l6-3',
  arrow:'m9 5 7 7-7 7',
  share:'M12 16V2m-5 5 5-5 5 5M5 10H3v11h18V10h-2',
  check:'m3 13 6 6 12-14',
  pencil:'m4 15 12-12 5 5-12 12-6 1ZM13 6l5 5',
  close:'m6 6 12 12m0-12L6 18',
}
function mark(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
}
function el(p, tag, cls, text) {
  const x = document.createElement(tag)
  x.className=cls
  if(text!=null)x.textContent=text
  p.append(x)
  return x
}
function button(p,cls,label,fn,icon) {
  const b=el(p,'button',cls)
  b.type='button'
  if(icon) {
    b.innerHTML=mark(icon)
    b.title=label
    b.setAttribute('aria-label',label)
  } else b.textContent=label
  b.onclick=fn
  return b
}
function modal(p,title,t) {
  const box=el(p,'dialog','choices')
  box.setAttribute('aria-label',title)
  const head=el(box,'div','choiceHead')
  el(head,'h3','',title)
  button(head,'',t.cancel,()=>box.close(),'close')
  box.onclose=()=>box.remove()
  box.onkeydown=e=>e.stopPropagation()
  box.onclick=e=>{
    if(e.target!==box)return
    const r=box.getBoundingClientRect()
    if(e.clientX<r.left || e.clientY<r.top || e.clientX>r.right || e.clientY>r.bottom)box.close()
  }
  return box
}
const hexByte = x => Math.round(x*255).toString(16).padStart(2,'0')
function toHex([h,s,l]) {
  const a=s/100*Math.min(l/100,1-l/100)
  const channel=n=>{
    const k=(n+h/30)%12
    return hexByte(l/100-a*Math.max(-1,Math.min(k-3,9-k,1)))
  }
  return '#'+channel(0)+channel(8)+channel(4)
}
function toHsl(hex) {
  const [r,g,b]=hex.slice(1).match(/../g).map(c=>parseInt(c,16)/255)
  const min=Math.min(r,g,b), max=Math.max(r,g,b), d=max-min, l=(max+min)/2
  const h=d===0?0:max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4
  return [Math.round((h*60+360)%360),d?100*d/(1-Math.abs(2*l-1)):0,l*100]
}
// The same in-game colour mixer dresses the players and paints the house.
// Cancel reverses the live preview, including when Escape closes the dialog.
export function paintPicker({root,label,t,w,value,reset,preview,apply,palette=dyes.crown}) {
  const box=modal(root,label,t)
  box.classList.add('colourDialog')
  const row=el(box,'div','mixResult')
  const paint=el(row,'span','paintSample')
  const input=el(row,'input','paintHex')
  input.maxLength=7
  input.autocomplete='off'
  input.spellcheck=false
  input.setAttribute('aria-label','Hex')
  const quick=el(box,'div','paintChoices')
  const sliders=el(box,'div','paintSliders')
  const actions=el(box,'div','paintActions')
  let committed=false, hex=value, hsl=toHsl(hex)
  const slots=[w.hue,w.saturation,w.lightness].map((title,i)=>{
    const l=el(sliders,'label','',title)
    const control=el(l,'input','')
    control.type='range'
    control.min=0
    control.max=i===0?360:100
    control.oninput=()=>{
      hsl[i]=Number(control.value)
      hex=toHex(hsl)
      display()
    }
    return control
  })
  function finish() {
    if(!rgb(hex))return
    committed=true
    box.close()
    apply(hex)
  }
  button(actions,'',w.auto,()=>set(reset))
  const ok=button(actions,'primary',t.apply,finish)
  function display(editing=false) {
    const [h,s,l]=hsl
    paint.style.backgroundColor=hex
    if(!editing)input.value=hex
    input.setAttribute('aria-invalid','false')
    ok.disabled=false
    slots.forEach((slot,i)=>slot.value=Math.round(hsl[i]))
    const hsv = (a,b) => 'hsl('+h+' '+a+'% '+b+'%)'
    slots[1].style.setProperty('--gradient','linear-gradient(to right,'+hsv(0,l)+','+hsv(100,l)+')')
    slots[2].style.setProperty('--gradient','linear-gradient(to right,#000,'+hsv(s,50)+',#fff)')
    for(const b of quick.children)b.setAttribute('aria-pressed',String(b.dataset.paint===hex))
    preview(hex)
  }
  function set(color, editing=false) {
    hex=color
    hsl=toHsl(hex)
    display(editing)
  }
  input.oninput=()=>{
    const v=input.value.replace(/^#?/,'#').toLowerCase()
    ok.disabled=!rgb(v)
    input.setAttribute('aria-invalid',String(ok.disabled))
    if(!ok.disabled)set(v,true)
  }
  input.onkeydown=e=>{if(e.key==='Enter'&&!ok.disabled)finish()}
  for(const c of new Set([...palette,...dyes.jacket,...dyes.tie])) {
    const b=button(quick,'paintChip','',()=>set(c))
    b.dataset.paint=c
    b.setAttribute('aria-label',c)
    b.style.setProperty('--paint',c)
  }
  box.addEventListener('close',()=>{ if(!committed)preview(value) })
  display()
  box.showModal()
}
const random = list => list[Math.floor(Math.random()*list.length)]
const copy = v => structuredClone(v)
function switchTradition(p, origin) {
  // A new outfit keeps the face and the player's personal details.
  for(const k of [...Object.keys(jewellery),'crown','tilt'])delete p[k]
  Object.assign(p,{origin},costumes[origin])
}
function dressMember(p,i,society) {
  const woman=society==='women'||(society==='mixed'&&i===1)
  p.model=woman?'woman':'man'
  const previous=p.origin||'fuchs'
  if(!['fuchs','fux'].includes(previous))return
  // A change of roster should keep the player's own trim, band and cap.
  p.origin=woman?'fux':'fuchs'
  for(const k of ['cap','metal']) {
    if(p[k]!==costumes[previous][k])continue
    if(costumes[p.origin][k])p[k]=costumes[p.origin][k]
    else delete p[k]
  }
}
function setSociety(pack,society) {
  if(society==='men')delete pack.society
  else pack.society=society
  pack.cast.forEach((p,i)=>dressMember(p,i,society))
}
function valuesFor(p,pack,d) {
  const v={...jewellery,origin:'fuchs',...faceDefaults(p.id,p.model),...p,society:pack.society||'men'}
  v.tilt=styles.tilt.reduce((a,b)=>Math.abs(a-v.tilt)<Math.abs(b-v.tilt)?a:b)
  const form=v.cap==='house'?['','teller','embroidered','barrel','sturmer'][d.hat]:v.cap
  v.crown ??= ['black','beret'].includes(form)?'#1b1c29':form==='sturmer'?'#fff0d7':d.colors[0]
  return v
}
export function editPlayers({root,t,tr,draft}) {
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
  const menu=el(sidebar,'div','partMenu')
  const tabs=Object.keys(sections).map(id=>{
    const b=button(menu,'part',w[id],()=>select(id),id)
    b.dataset.part=id
    el(b,'span','',w[id])
    b.insertAdjacentHTML('beforeend',mark('arrow'))
    return b
  })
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
  const turns=el(stage,'div','turns')
  button(turns,'turnLeft',w.rotate+' · '+w.left,()=>rig.turn(-Math.PI/4),'turn')
  button(turns,'zoom',w.zoom,()=>aim(inView==='body'?(focus[tab]==='body'?'face':focus[tab]):'body'),'zoom')
  button(turns,'turnRight',w.rotate+' · '+w.right,()=>rig.turn(Math.PI/4),'turn')
  let drag
  canvas.onpointerdown=e=>{
    if(e.button)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX}
  }
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x
    drag.x=e.clientX
    rig.turn(dx*5/canvas.clientWidth,true)
  }
  canvas.onlostpointercapture=()=>drag=null
  const tools=el(sidebar,'div','history')
  const undo=button(tools,'undo',w.undo,()=>recall(states,future),'undo')
  const redo=button(tools,'redo',w.redo,()=>recall(future,states),'undo')
  const reset=button(tools,'resetPlayer',t.reset,()=>{
    mutate(()=>{
      const p=pack.cast[draft.seat]=copy(defaultCast[draft.seat])
      if(pack.society)dressMember(p,draft.seat,pack.society)
    })
    select('identity')
  },'reset')
  const title=el(control,'h3','stepTitle')
  const fields=el(control,'div','wheels')
  const info=el(control,'div','footnote')
  const warning=panel.querySelector('.classicCopy')
  if(warning)control.append(warning)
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
    if(warning)warning.hidden=id!=='identity'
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
      else if(key==='origin')switchTradition(p,value)
      else {
        p[key]=value
        if(key==='cap') {
          delete p.crown
          delete p.emblem
          delete p.braid
        }
      }
    })
    if(key==='scar')aim('face',({left:-.57,right:.57,temple:-.65,pair:-.57})[value]??0)
    if(key==='hairstyle')aim('hair',['bun','braid'].includes(value)?-2.48:-.47)
    if(key==='beard'||key==='glasses')aim('face')
    if(key==='cap'||key==='emblem'||key==='braid')aim('cap')
    if(['model','society','origin'].includes(key))rig.cheer()
  }
  function surprise() {
    const p=player(), model=p.model??'man'
    mutate(()=>{
      for(const field of ['jaw','nose','gaze','smile','hairstyle','stature','build','neck','tilt'])p[field]=random(styles[field])
      p.beard=model==='man'?random(styles.beard):'none'
      p.glasses=random(styles.glasses)
      for(const key of ['skin','hair','jacket','tie'])p[key]=random(dyes[key])
    })
    rig.cheer()
  }
  function wheel(k,v) {
    const options=k==='society'?societies:styles[k]
    const labels=w.options[k]
    const at=options.indexOf(v[k])
    const line=el(fields,'div','builderField')
    line.dataset.field=k
    const label=el(line,'span','fieldLabel',w[k])
    label.id='field-'+k
    const row=el(line,'div','wheel')
    row.setAttribute('role','group')
    row.setAttribute('aria-labelledby',label.id)
    const cycle=dir=>change(k,options[(at+dir+options.length)%options.length])
    const prev=button(row,'prev',w.previous+' · '+w[k],()=>cycle(-1),'arrow')
    const pick=button(row,'pick',labels[at],()=>{
      const box=modal(root,w[k],t)
      const list=el(box,'div','pickList')
      options.forEach((item,i)=>{
        const b=button(list,'',labels[i],()=>{box.close(); change(k,item)})
        b.setAttribute('aria-pressed',String(i===at))
      })
      box.showModal()
    })
    pick.id=k
    pick.dataset.value=String(v[k])
    pick.setAttribute('aria-haspopup','dialog')
    const next=button(row,'next',w.next+' · '+w[k],()=>cycle(1),'arrow')
    for(const b of [prev,pick,next]) {
      b.dataset.action=k+'-'+b.className
      b.onkeydown=e=>{
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault()
          cycle(e.key==='ArrowLeft'?-1:1)
        }
      }
    }
  }
  function colors(k,v) {
    const line=el(fields,'div','builderField')
    line.dataset.field=k
    el(line,'span','fieldLabel',w[k])
    const swatches=el(line,'div','dyes')
    const defaults=valuesFor({...player(),[k]:undefined},pack,design)
    const palette=[...dyes[k]]
    const paint=v[k]
    if(!palette.includes(paint))palette[0]=paint
    for(const color of palette) {
      const tile=button(swatches,'paintChip','',()=>change(k,color))
      tile.style.setProperty('--paint',color)
      tile.dataset.action=k+'-'+color.slice(1)
      tile.setAttribute('aria-label',w[k]+' '+color)
      tile.setAttribute('aria-pressed',String(paint===color))
    }
    const edit=button(swatches,'paintChip mixer','',()=>paintPicker({
      root,t,w,label:w[k],value:paint,reset:defaults[k]??faceDefaults(player().id,player().model)[k]??defaultCast[draft.seat].jacket,
      palette:dyes[k],preview:color=>rig.update({...player(),[k]:color},design),apply:color=>change(k,color),
    }))
    edit.id=k
    edit.dataset.action=k+'-paint'
    edit.dataset.value=paint
    edit.title=w.custom
    edit.setAttribute('aria-label',w.custom+' · '+w[k])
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
      else wheel(k,v)
    }
    info.textContent=({identity:w.notes[v.origin],face:w.scarNote,regalia:w.bandNote,hat:w.capNote})[tab] || ''
    if(active)fields.querySelector('[data-action="'+active+'"]')?.focus({preventScroll:true})
  }
  select(tab)
  root.tabIndex=-1
  root.focus({preventScroll:true})
  return ()=>rig.dispose()
}
