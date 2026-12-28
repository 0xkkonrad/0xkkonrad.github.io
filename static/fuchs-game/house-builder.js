import { houses, houseIds, houseOptions, housePaints, normalizeCode, builtIn, welecjaCode } from './config.js'
import { colours } from './regalia.mjs'
import { houseWords } from './house-words.js'
import { mountHouse } from './house-stage.js'
import { exteriorColors } from './architecture.js'
import { interiorColors } from './hall-design.js'
import { shieldSVG } from './shield.js'
import { addSwatches, addWheel, button, dyes, el, mark, modal, paintPicker, partMenu, turntable } from './studio-controls.js'

const stripeKeys=['first','second','third']
const sections={
  exterior:['house','plaster','roof','trim'],
  hall:['wall','floor','wood','cloth'],
  colours:[...stripeKeys,'flag','banners'],
  crest:['shield','division','rim'],
  hat:['hat','crown','emblem','braid'],
  presets:[],
}
const options={...houseOptions,house:houseIds,hat:[1,2,3,4],shield:[1,2,3]}
const paints={
  plaster:['#edc688','#ffe6bc','#a8563b','#d3c4a4','#99a69a','#c58073','#6593a4','#555767'],
  roof:['#934438','#5f302b','#414457','#496777','#28524a','#241f2b','#875068','#b37445'],
  trim:['#ffe9bd','#fff6e2','#be9965','#936247','#632d26','#244843','#254159','#232330'],
  wall:['#365556','#61303b','#4b586c','#463850','#6a6843','#976a45','#d4b992','#243239'],
  wood:['#583328','#80482c','#573935','#a77144','#423240','#233a37','#261f22','#dcc294'],
  floor:['#92542f','#c38e55','#784b35','#7b3b32','#51302b','#45383a','#8a8275','#e2c29f'],
  cloth:['#215649','#8f1f3a','#f7edd1','#233357','#682847','#108090','#c08a32','#171c29'],
  crown:dyes.crown,
}
const enamel=['#e9c661','#e8e4d7','#1b222e','#942e38','#1c4868','#285948','#622761','#226c85']
const palettes=[
  ['#243960','#f4e3b9','#a73435'], ['#215347','#f5cd70','#8d3135'],
  ['#611b3b','#f2e9db','#243446'], ['#111e27','#efc55a','#236576'],
  ['#38294a','#eee3bb','#668e75'], ['#eed9ab','#923429','#132a39'],
]
const choose=list=>list[Math.floor(Math.random()*list.length)]
const materialKeys=[...housePaints,'wall']
const clone=d=>structuredClone(d)
const key=d=>JSON.stringify([d.colors,...materialKeys.map(k=>d[k]),...Object.keys(options).map(k=>d[k])])
export const presetCode=d=>{
  const i=houses.findIndex(p=>key(p)===key(d))
  return i>=0?'F'+(i+1):null
}
export const sameHouse=(a,b)=>key(a)===key(b)
function values(d) {
  return {
    ...exteriorColors(d),...interiorColors(d),house:d.house,hat:d.hat,shield:d.shield,
    division:d.division??1,rim:d.rim??1,flag:d.flag??1,banners:d.banners??1,
    braid:d.braid??'house',emblem:d.emblem??'auto',crown:d.crown??(d.hat===4?'#fff0d7':d.colors[0]),
    first:d.colors[0],second:d.colors[1],third:d.colors[2],
  }
}
function file(parent,label,filename,data) {
  const a=el(parent,'a','download')
  a.href=data
  a.download=filename
  a.innerHTML=mark('download')
  el(a,'span','',label)
  return a
}
const svgFile=(p,d,t)=>file(p,t[10]+' · SVG','Fuchs.svg','data:image/svg+xml;charset=utf-8,'+encodeURIComponent(shieldSVG(d)))
const contrast=hex=>[.299,.587,.114].reduce((sum,k,i)=>sum+k*parseInt(hex.slice(1+i*2,3+i*2),16),0)>146?'#061b1f':'#fff8df'

// Colour the four local illustrations with the same dyes as the 3D cap.
const capArt=new Map()
async function capThumbnail(img,i,d) {
  const path='hats/'+i+'.svg'
  if(!capArt.has(i))capArt.set(i,fetch(path).then(r=>r.ok?r.text():null).catch(()=>null))
  const template=await capArt.get(i)
  if(!img.isConnected)return
  if(!template){img.src=path;return}
  const palette={'#112233':i===4?d.colors[0]:d.crown??d.colors[0],'#445566':d.colors[1],'#778899':d.colors[2]}
  if(i===4 && d.crown)palette['#fff6e3']=palette['#f3e7cf']=d.crown
  const svg=template.replace(/#[a-f0-9]{6}/g,c=>palette[c]??c)
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}

export function editHouse({root,row,draft,t,tr,activeCode,shareUrl,apply,load,save,saveLabel,leave,classic}) {
  const w=houseWords(t,tr)
  // Only an already loaded Welecja code has this read-only model. It is
  // absent from the editable presets and the signed design format.
  if(classic && !draft.originalHouse && !draft.undo?.length) {
    draft.design={...houses[0],house:0,colors:colours.welecja.map(n=>'#'+n.toString(16).padStart(6,'0'))}
  }
  draft.originalHouse??=clone(draft.design)
  const initial=draft.originalHouse
  const undoList=draft.houseUndo??=[]
  const redoList=draft.houseRedo??=[]
  let tab=draft.design.house===0?'presets':draft.houseSection??'exterior'
  let active=true
  const sidebar=el(root,'aside','parts')
  const stage=el(root,'div','stage')
  const control=el(root,'div','detailsPane')
  const tabs=partMenu(sidebar,Object.keys(sections),w,select)
  const stripe=el(stage,'div','houseRibbon')
  const stripes=stripeKeys.map(k=>{
    const b=button(stripe,'','',()=>mixStripe(k))
    b.dataset.stripe=k
    return b
  })
  const well=el(stage,'div','dais')
  well.innerHTML='<i class="sunburst"></i><i class="arch"></i>'
  const canvas=el(well,'canvas','houseModel')
  canvas.id='houseModel'
  canvas.setAttribute('aria-label',w.rotate+' · '+t.building)
  const rig=mountHouse(canvas)
  if(canvas.dataset.unavailable)el(well,'div','problem',t.unsupported)
  turntable(stage,canvas,rig,w,rig.zoom)
  if(leave)button(control,'endPreview',w.return,leave).id='endPreview'
  const title=el(control,'h3','stepTitle')
  const fields=el(control,'div','wheels')
  const note=el(control,'div','footnote')

  const history=el(row,'div','history')
  const undo=button(history,'undo',w.undo,()=>recall(undoList,redoList),'undo')
  const redo=button(history,'redo',w.redo,()=>recall(redoList,undoList),'undo')
  button(history,'resetPlayer',t.reset,()=>commit(clone(initial)),'reset')
  const surprise=button(row,'shuffle',t.randomize,shuffle,'random')
  el(surprise,'span','',t.randomize)
  const more=button(row,'shareHouse',w.export,exportMenu,'share')
  more.id='shareHouse'
  el(more,'span','',w.export)
  const use=button(row,'primary','',apply)
  use.id='applyEditor'

  function snapshot() {return {design:clone(draft.design),tab}}
  function recall(from,to) {
    if(!from.length)return
    to.push(snapshot())
    const prior=from.pop()
    draft.design=prior.design
    if(prior.tab===tab)refresh()
    else select(prior.tab)
  }
  function commit(d) {
    if(sameHouse(draft.design,d)){display(d);return}
    undoList.push(snapshot())
    if(undoList.length>60)undoList.shift()
    redoList.length=0
    draft.design=d
    if(d.house===0 && tab!=='presets')return select('presets')
    refresh()
  }
  function select(id) {
    if(id!=='presets' && draft.design.house===0)commit(clone(houses[0]))
    tab=draft.houseSection=id
    title.textContent=w[tab]
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===tab)))
    control.scrollTop=0
    refresh()
  }
  function display(d) {
    if(!active)return
    stripes.forEach((b,i)=>{
      const color=d.colors[i]
      b.style.setProperty('--swatch',color)
      b.style.color=contrast(color)
      b.textContent=color.toUpperCase()
      b.disabled=d.house===0
      b.title=b.disabled?welecjaCode:w[stripeKeys[i]]+' · '+w.custom
      b.setAttribute('aria-label',w[stripeKeys[i]]+' '+color)
    })
    rig.update(d,tab)
  }
  function edited(k,value) {
    const d=clone(draft.design)
    const i=stripeKeys.indexOf(k)
    if(i>=0)d.colors[i]=value??initial.colors[i]
    else if(k==='wall')d.wall=value??initial.wall
    else if(value===undefined||houseOptions[k]?.[0]===value)delete d[k]
    else d[k]=value
    return d
  }
  const change=(k,value)=>commit(edited(k,value))
  function mixStripe(k) {
    const i=stripeKeys.indexOf(k)
    paintPicker({root,t,w,label:w[k],value:draft.design.colors[i],reset:initial.colors[i],palette:enamel,
      preview:color=>display(edited(k,color)),apply:color=>change(k,color)})
  }
  function swatches(k,v) {
    const defaults=edited(k,undefined)
    addSwatches({root,fields,t,w,k,paint:v[k],colors:paints[k]??enamel,
      change,reset:values(defaults)[k],preview:color=>display(edited(k,color))})
  }
  function shuffle() {
    const d=clone(draft.design)
    if(tab==='hall')for(const k of sections.hall)d[k]=choose(paints[k])
    else if(tab==='hat'){
      d.hat=choose(options.hat)
      d.crown=choose(dyes.crown)
      d.emblem=choose(options.emblem)
      d.braid=choose(options.braid)
    }else if(tab==='crest'){
      for(const k of sections.crest)d[k]=choose(options[k])
      d.colors=[...choose(palettes)]
    }else if(tab==='colours') {
      d.colors=[...choose(palettes)]
      d.flag=choose([1,2])
      d.banners=choose(options.banners)
    }else {
      d.house=choose(options.house)
      d.plaster=choose(paints.plaster)
      d.trim=choose(paints.trim)
      d.roof=choose(paints.roof)
      d.colors=[...choose(palettes)]
    }
    commit(d)
  }
  function thumbnails(k,d) {
    const gallery=el(fields,'div','miniatures '+k+'Styles')
    const isPreset=k==='presets'
    const list=isPreset?houseIds:options[k]
    for(const i of list) {
      const label=isPreset?'F'+i:w.options[k][i-1]
      const b=button(gallery,'','',()=>isPreset?commit(clone(houses[i-1])):change(k,i))
      b.title=isPreset?label+' · '+t['house'+i]:label
      b.setAttribute('aria-label',b.title)
      b.setAttribute('aria-pressed',String(isPreset?sameHouse(d,houses[i-1]):d[k]===i))
      b.dataset.action=k+'-'+i
      if(k==='shield')b.innerHTML=shieldSVG({...d,shield:i})
      else {
        const img=el(b,'img','')
        if(k==='hat')capThumbnail(img,i,d)
        else img.src='houses/'+i+'.svg'
        img.alt=''
        img.draggable=false
      }
      if(isPreset){
        const caption=el(b,'span','',label)
        for(const c of houses[i-1].colors)el(caption,'i','').style.background=c
      }
    }
  }
  function presets(d) {
    const loadRow=el(fields,'div','loadHouse')
    const input=el(loadRow,'input','')
    input.id='code'
    input.placeholder=t[15]
    input.maxLength=102
    input.autocomplete='off'
    input.autocapitalize='none'
    input.spellcheck=false
    if(d.house===0){
      input.value=welecjaCode
      input.onfocus=()=>input.select()
    }
    input.setAttribute('aria-label',t[15])
    const submit=button(loadRow,'',t[16],async()=>{
      const k=normalizeCode(input.value)
      if(builtIn(k)){
        commit(clone(builtIn(k)))
        select('exterior')
        return
      }
      submit.disabled=true
      try { await load(k) }
      catch { error.textContent=w.badCode; input.setAttribute('aria-invalid','true'); input.focus() }
      finally { submit.disabled=false }
    })
    const error=el(loadRow,'span','')
    error.setAttribute('role','alert')
    input.oninput=()=>{error.textContent='';input.removeAttribute('aria-invalid')}
    input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit.click()}}
    thumbnails('presets',d)
  }
  function refresh() {
    const d=draft.design,v=values(d)
    const focused=document.activeElement?.dataset.action
    undo.disabled=!undoList.length
    redo.disabled=!redoList.length
    use.textContent=activeCode(d)?t.apply:t.preview
    fields.replaceChildren()
    if(tab==='presets')presets(d)
    for(const k of sections[tab]) {
      if(options[k])addWheel({root,fields,t,w,k,value:v[k],change,options:options[k]})
      else swatches(k,v)
      if(['house','shield','hat'].includes(k))thumbnails(k,d)
      if(k==='third') {
        const reorder=el(fields,'div','reorder')
        button(reorder,'',w.reverse,()=>commit({...d,colors:[...d.colors].reverse()}))
        button(reorder,'',w.cycle,()=>commit({...d,colors:[d.colors[1],d.colors[2],d.colors[0]]}))
      }
    }
    if(tab==='crest')svgFile(fields,d,t)
    note.textContent=({presets:d.house===0?t.copyEdition:w.presetNote,hat:w.capNote,exterior:classic?t.copyEdition:''})[tab]||''
    display(d)
    if(focused)fields.querySelector('[data-action="'+focused+'"]')?.focus({preventScroll:true})
  }

  function exportMenu() {
    const d=draft.design
    const code=activeCode(d)
    const box=modal(root,w.export,t)
    box.classList.add('houseExport')
    const banner=el(box,'div','exportBanner')
    banner.innerHTML=d.house===0?'<img src="./assets/dekiel.svg" alt="">':shieldSVG(d)
    const links=el(banner,'div','exports')
    if(d.house!==0)svgFile(links,d,t)
    if(rig.snapshot){
      const art=file(links,w.art+' · PNG','Fuchs-'+tab+'.png','#')
      art.onclick=()=>{art.href=rig.snapshot()}
    }
    if(code){
      const url=shareUrl(code)
      file(links,t[15]+' · TXT','Fuchs.txt','data:text/plain;charset=utf-8,'+encodeURIComponent(code+'\n'+url+'\n'))
      const wrap=el(box,'div','houseSharing')
      wrap.id='shared'
      const field=el(wrap,'textarea','')
      field.value=url
      field.readOnly=true
      field.onfocus=()=>field.select()
      field.setAttribute('aria-label',t[38])
      const copy=button(wrap,'primary',t.link,async()=>{
        field.select()
        try {await navigator.clipboard.writeText(url);copy.textContent='✓ '+t.link}
        catch {field.focus();field.select();error.textContent=t[32]}
      })
    } else if(save) {
      el(box,'p','supportNote',t[11]+' '+t.renew)
      const submit=button(box,'primary',saveLabel,async()=>{
        submit.disabled=true
        try {await save()}
        catch {error.textContent=t[32]}
        finally {submit.disabled=false}
      })
      submit.id='saveHouse'
    } else el(box,'p','supportNote',w.try)
    const error=el(box,'div','exportError')
    error.setAttribute('role','alert')
    box.showModal()
  }
  select(tab)
  root.tabIndex=-1
  root.focus({preventScroll:true})
  return {dispose(){active=false;rig.dispose()},exportMenu}
}
