import { mountPortrait } from './tailor.js'
function node(parent, name, cls, label) {
  const x = document.createElement(name)
  if (cls) x.className = cls
  if (label!=null) x.textContent=label
  parent.append(x)
  return x
}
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
  const network=button(actions,t[4],online)
  network.id='online'
  if(!online) {
    network.disabled=true
    network.onclick=null
    node(network,'span','soon',t.soon)
  }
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
