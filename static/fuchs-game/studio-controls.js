import { rgb } from './config.js'

export const dyes = {
  skin:['#ffe2c3','#ffc594','#f6ac76','#d38b59','#ae6740','#874e37','#613725','#40251f'],
  hair:['#201a1b','#432821','#613224','#af592d','#ce833c','#e9c275','#ddd5bd','#777477'],
  jacket:['#191e2a','#26374c','#354f7c','#2d5549','#67354e','#86383c','#7d543f','#cdaf79'],
  tie:['#20232b','#994135','#ca2d42','#e5a535','#f4e3ba','#379477','#3b649b','#673568'],
  crown:['#191c27','#e5d6b7','#882a3c','#17365e','#5b3874','#20674e','#317f91','#efaf2e'],
}
const icons = {
  exterior:'M2 21h20M4 20V10L12 3l8 7v10M2 10l10-9 10 9M9 21v-7h6v7M6 12h1m10 0h1M11 8h2v2h-2Z',
  hall:'M2 21h20M4 18h16M6 17V9m4 8V9m4 8V9m4 8V9M2 7h20L12 2Zm10-2h.1',
  colours:'M5 22V2m0 2c5-5 9 4 16 0v12c-7 4-11-5-16 0M5 8c5-5 9 4 16 0M5 12c5-5 9 4 16 0',
  crest:'M3 3q4 2 9-1 5 3 9 1v7q0 8-9 12-9-4-9-12ZM8 4l12 11M3 8l13 12',
  presets:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  download:'M4 14v6h16v-6m-8 1V2M7 10l5 5 5-5',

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
export function mark(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
}
export function el(p, tag, cls, text) {
  const x = document.createElement(tag)
  x.className=cls
  if(text!=null)x.textContent=text
  p.append(x)
  return x
}
export function button(p,cls,label,fn,icon) {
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
export function modal(p,title,t) {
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
  let committed=false, automatic=false, hex=value, hsl=toHsl(hex)
  const slots=[w.hue,w.saturation,w.lightness].map((title,i)=>{
    const l=el(sliders,'label','',title)
    const control=el(l,'input','')
    control.type='range'
    control.min=0
    control.max=i===0?360:100
    control.oninput=()=>{
      automatic=false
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
    apply(hex,automatic)
  }
  button(actions,'',w.auto,()=>{set(reset); automatic=true})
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
    automatic=false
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

export function partMenu(sidebar,ids,w,select) {
  const menu=el(sidebar,'div','partMenu')
  return ids.map(id=>{
    const b=button(menu,'part',w[id],()=>select(id),id)
    b.dataset.part=id
    el(b,'span','',w[id])
    b.insertAdjacentHTML('beforeend',mark('arrow'))
    return b
  })
}

export function turntable(stage,canvas,rig,w,zoom) {
  const turns=el(stage,'div','turns')
  button(turns,'turnLeft',w.rotate+' · '+w.left,()=>rig.turn(-Math.PI/4),'turn')
  button(turns,'zoom',w.zoom,zoom,'zoom')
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
}

export function addWheel({root,fields,t,w,k,value,change,options}) {
  const labels=w.options[k]
  const at=options.indexOf(value)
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
  pick.dataset.value=String(value)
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

export function addSwatches({root,fields,t,w,k,paint,change,colors,preview,reset}) {
  const line=el(fields,'div','builderField')
  line.dataset.field=k
  el(line,'span','fieldLabel',w[k])
  const swatches=el(line,'div','dyes')
  const palette=[...colors]
  if(!palette.includes(paint))palette[0]=paint
  for(const color of palette) {
    const tile=button(swatches,'paintChip','',()=>change(k,color))
    tile.style.setProperty('--paint',color)
    tile.dataset.action=k+'-'+color.slice(1)
    tile.setAttribute('aria-label',w[k]+' '+color)
    tile.setAttribute('aria-pressed',String(paint===color))
  }
  const edit=button(swatches,'paintChip mixer','',()=>paintPicker({
    root,t,w,label:w[k],value:paint,reset,palette:colors,preview,
    apply:(color,automatic)=>change(k,automatic?undefined:color),
  }))
  edit.id=k
  edit.dataset.action=k+'-paint'
  edit.dataset.value=paint
  edit.title=w.custom
  edit.setAttribute('aria-label',w.custom+' · '+w[k])
}
