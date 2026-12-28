import { mountPortrait } from './tailor.js'
import { faceDefaults } from './models.js'
import { defaultCast, beards, frames } from './config.js'

const beardNames = [
  'None|Ohne|Brak|Nav|Puudub',
  'Pencil|Bleistiftbart|Cienki wąs|Plānas ūsas|Peened vuntsid',
  'Curled|Gezwirbelt|Zakręcone wąsy|Uzliektas ūsas|Keerdvuntsid',
  'Handlebar|Kaiserbart|Wąsy cesarskie|Ķeizara ūsas|Keisrivuntsid',
  'Walrus|Walrossbart|Sumiaste wąsy|Valzirga ūsas|Morsavuntsid',
  'Horseshoe|Hufeisenbart|Podkowa|Pakava ūsas|Hobuserauavuntsid',
  'Sideburns|Koteletten|Baki|Vaigubārda|Põskhabe',
  'Goatee|Ziegenbart|Kozia bródka|Kazbārdiņa|Kitsehabe',
  'Full beard|Vollbart|Pełna broda|Pilnbārda|Täishabe',
  'Forked|Gabelbart|Rozwidlona broda|Dalīta bārda|Kahvelhabe',
  'Square|Kastenbart|Kwadratowa broda|Taisna bārda|Kandiline habe',
]
const frameNames = [
  beardNames[0],
  'Round|Rund|Okrągłe|Apaļas|Ümmargused',
  'Square|Eckig|Kwadratowe|Stūrainas|Kandilised',
  'Gold|Gold|Złote|Zelta|Kuldsed',
  'Monocle|Monokel|Monokl|Monoklis|Monokkel',
  'Pince-nez|Zwicker|Binokle|Knaibles|Näpitsprillid',
  'Cat eye|Katzenaugen|Kocie oczy|Kaķacis|Kassisilmaprillid',
]
function node(parent, name, cls, label) {
  const x = document.createElement(name)
  if (cls) x.className = cls
  if (label!=null) x.textContent=label
  parent.append(x)
  return x
}
const choose = a => a[Math.floor(Math.random()*a.length)]
const pickName = (t,i,cast) => cast[i].name.trim() || t.player + ' ' + (i+1)

function portraits(row, cast, design, t, click) {
  return cast.map((p,i)=>{
    const card=node(row,click?'button':'div','playerCard')
    if(click)card.type='button'
    card.dataset.seat=i
    const frame=node(card,'span','portraitFrame')
    const canvas=node(frame,'canvas')
    canvas.setAttribute('aria-hidden','true')
    node(frame,'b','seatNo',String(i+1))
    const name=node(card,'strong',null,pickName(t,i,cast))
    const rig=mountPortrait(canvas,p,i,design)
    if(click)card.onclick=()=>click(i)
    return {card,rig,name}
  })
}
export function editPlayers({root,t,tr,cast,design,seat,onSeat}) {
  const row=node(root,'div','duet')
  const cards=portraits(row,cast,design,t,select)
  const controls=node(root,'div','tailoring')
  const fields=node(controls,'div','outfit')
  function field(title,id,kind='select') {
    const label=node(fields,'label','',title)
    const input=node(label,kind)
    input.id=id
    return input
  }
  const name=field(t[36],'playerName','input')
  name.maxLength=16
  name.autocomplete='off'
  name.oninput=()=>{
    name.value=name.value.replace(/[<>\u0000-\u001f]/g,'')
    cast[seat].name=name.value
    cards[seat].name.textContent=pickName(t,seat,cast)
  }
  const face=field(t.face,'faceStyle')
  for(let i=0;i<19;i++)face.add(new Option(t.face+' '+(i+1),String(i)))
  const selectors={face}
  for (const [k,keys,names] of [['beard',beards,beardNames],['glasses',frames,frameNames]]) {
    const sel=selectors[k]=field(t[k],k)
    keys.forEach((value,i)=>sel.add(new Option(tr(names[i]),value)))
    sel.onchange=()=>{cast[seat][k]=sel.value; update()}
  }
  const swatches=node(controls,'div','swatches')
  for(const [k,text] of [['hair',t.hair],['jacket',t[37]],['tie',t.tie]]) {
    const color=selectors[k]=node(node(swatches,'label','',text),'input')
    color.type='color'
    color.id=k
    color.oninput=()=>{cast[seat][k]=color.value; update(false)}
  }
  const gallery=node(controls,'div','faces')
  gallery.setAttribute('aria-label',t.face)
  const faces=Array.from({length:19},(_,id)=>{
    const b=node(gallery,'button')
    b.type='button'
    b.setAttribute('aria-label',t.face+' '+(id+1))
    b.title=t.face+' '+(id+1)
    const f=node(b,'span')
    f.style.backgroundPosition=(id%5)*25+'% '+Math.floor(id/5)*100/3+'%'
    b.onclick=()=>setFace(id)
    return b
  })
  function setFace(id) {
    const p=cast[seat]
    // Choose a recognisable face with its own hair and glasses. Clothes stay on.
    cast[seat]={id,name:p.name,jacket:p.jacket,...(p.tie?{tie:p.tie}:{})}
    update()
  }
  face.onchange=()=>setFace(Number(face.value))
  const actions=node(controls,'div','minorActions')
  node(actions,'button','shuffle','⚄  '+t.randomize).onclick=()=>{
    const palette=['#773941','#133c3b','#1d385c','#70472d','#347558','#3b283e','#2a2827','#814232']
    cast[seat]={name:cast[seat].name,id:Math.floor(Math.random()*19),jacket:choose(palette),
      tie:choose(['#db9937','#b62336','#e9dfbc','#56b195']),beard:choose(beards),glasses:choose(frames)}
    update()
  }
  node(actions,'button','resetPlayer',t.reset).onclick=()=>{cast[seat]={...defaultCast[seat]};update()}
  function update(cheer=true) {
    root.closest('#panel').querySelector('#shared')?.remove()
    const p=cast[seat],defaults=faceDefaults(p.id)
    selectors.tie.parentNode.firstChild.nodeValue=defaults.bow?t.tie:t.tieLong
    face.value=p.id
    name.value=p.name
    name.placeholder=t.player+' '+(seat+1)
    for (const k of ['hair','tie','beard','glasses','jacket']) selectors[k].value=p[k]??defaults[k]
    faces.forEach((b,id)=>b.setAttribute('aria-pressed',String(id===p.id)))
    cards[seat].rig.update(p,design)
    cards[seat].name.textContent=pickName(t,seat,cast)
    if(cheer)cards[seat].rig.cheer()
  }
  function select(index) {
    seat=index
    onSeat(index)
    cards.forEach(({card},i)=>card.setAttribute('aria-pressed',String(i===index)))
    update(false)
  }
  select(seat)
  return ()=>cards.forEach(c=>c.rig.dispose())
}

export function lobby({root,t,cast,design,edit,button,split,online,muted}) {
  const row=node(root,'div','duet')
  const cards=portraits(row,cast,design,t,edit)
  mugs(row)
  const ready=[false,false]
  let starting=false,timeout
  const touch=matchMedia('(pointer:coarse)').matches
  cards.forEach(({card},i)=>{
    const badge=node(card,'span','editLink','✎ '+t.edit)
    badge.setAttribute('aria-hidden','true')
    card.title=t.edit+' · '+t.player+' '+(i+1)
    const keys=node(card,'div','commands')
    if(!touch) for(const [action,value] of [
      [t.move,i?'← ↑ ↓ →':'W A S D'],[t.action,i?'Enter':'E'],
      [t.dash,i?t.rightShift:t[30]],[t.toss,i?'.':'Q']
    ]) {
      const pair=node(keys,'span')
      node(pair,'small',null,action)
      node(pair,'kbd',null,value)
    }
  })
  const note=node(root,'p','duetHint',touch?t.startTip:t.pressBoth)
  note.setAttribute('aria-live','polite')
  const actions=node(root,'div','duetActions')
  const both=button(actions,t[3]+'  →',toast,'primary')
  both.id='split'
  button(actions,t[4],online).id='online'
  node(root,'small','duetFoot',t.shareKeys+'  ·  '+t.passRule)
  function toast(){
    if(starting)return
    starting=true
    for(const {card,rig} of cards){card.disabled=true;rig.cheer()}
    for(const b of actions.children)b.disabled=true
    row.classList.add('toastNow')
    note.textContent=t.clink
    if(!muted) {
      const glass=new Audio('./assets/toast.mp3')
      glass.volume=.45
      glass.play().catch(()=>{})
    }
    timeout=setTimeout(split,matchMedia('(prefers-reduced-motion: reduce)').matches?80:750)
  }
  const dialog=root.closest('dialog')
  function key(e) {
    if (e.altKey||e.ctrlKey||e.metaKey||e.repeat||starting) return
    const i=e.code==='KeyE'?0:['Enter','NumpadEnter'].includes(e.code)?1:-1
    if(i===-1 || (i===1 && !ready[0] && e.target.matches('button:focus-visible')))return
    e.preventDefault()
    ready[i]=true
    cards[i].card.classList.add('isReady')
    cards[i].rig.cheer()
    cards[i].card.querySelector('.editLink').textContent='✓ '+t.ready
    if(ready[0] && ready[1])toast()
  }
  dialog.addEventListener('keydown',key)
  return ()=>{
    dialog.removeEventListener('keydown',key)
    clearTimeout(timeout)
    cards.forEach(c=>c.rig.dispose())
  }
}

function mugs(row) {
  const clink=node(row,'i','clink')
  clink.innerHTML='<img src="./assets/icons/tankard.webp" alt=""><img src="./assets/icons/tankard.webp" alt="">'
}

export function onlineCast(root,cast,design,t) {
  const row=node(root,'div','duet')
  const cards=portraits(row,cast,design,t)
  mugs(row)
  cards.forEach(({rig})=>rig.cheer())
  return ()=>cards.forEach(c=>c.rig.dispose())
}
