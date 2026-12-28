import { edition, read, api, post, languages, builtIn, custom, standard, link } from './edition.js'
import { houses, valid, encode, decode, packValid, cleanProfile } from './config.js'
import { culture } from './culture.js'
import { local } from './words.js'
import { lobby, onlineCast } from './players.js'
import { editPlayers } from './builder.js'
import { editHouse, sameHouse, presetCode } from './house-builder.js'
import { societyTerms } from './societies.js'
import { market } from './market.js'
import { songURL } from './sound.js'

// Keep room invitations and creation behind the same switch. Local play uses neither.
const onlineEnabled = false
const { lang } = edition
const c = culture[lang], t = local(lang)
const tr = (line) => line.split('|')[['en','de','pl','lv','et'].indexOf(lang)]
const $ = (s) => document.querySelector(s)
const panel = $('#panel'), dialog = $('#extensions')
const q = new URLSearchParams(location.search)
const returned = q.get('session')
if (returned) history.replaceState(null, '', link(edition))
let { design, code, pack } = edition
let session = read('subscriber'), proof = read('proof')
let events, playing, pending, cleanup, draft
function releasePanel() {
  stopSong()
  cleanup?.()
  cleanup = null
  pending?.close()
  pending = null
  delete dialog.dataset.page
  delete dialog.dataset.tab
}
const write = (key, value) => {
  try {
    localStorage.setItem('fuchs.' + key, value)
    return true
  } catch {
    problem(t.storage)
    return false
  }
}
const esc = (s) => String(s).replace(/[&<>"']/g, (x) => '&#' + x.charCodeAt(0) + ';')
function problem(message = t[32]) {
  if (dialog.open) {
    const err = $('#panel .problem') || panel.appendChild(document.createElement('div'))
    err.className = 'problem'
    err.textContent = message
    err.setAttribute('role', 'alert')
    err.scrollIntoView({ block: 'nearest' })
  } else events.problem(message)
}
function button(parent, label, fn, cls = '') {
  const b = document.createElement('button')
  b.textContent = label
  b.className = cls
  b.onclick = async () => {
    try {
      await fn(b)
    } catch {
      problem()
    }
  }
  parent.append(b)
  return b
}
function show(title, html = '') {
  releasePanel()
  panel.innerHTML = '<h2 id="extensionTitle">' + esc(title) + '</h2>' + html
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function share(params, active = {code,lang,pack}) {
  $('#shared')?.remove()
  const wrap = document.createElement('div')
  wrap.id = 'shared'
  const area = document.createElement('textarea')
  area.readOnly = true
  area.value = link(active, params)
  area.onfocus = () => area.select()
  wrap.append(area)
  button(wrap, t.link, async (b) => {
    area.select()
    try {
      await navigator.clipboard.writeText(area.value)
      b.textContent = '✓ ' + t.link
    } catch {
      area.focus()
      area.select()
      problem(t[32])
    }
  })
  if (dialog.dataset.tab==='characters') {
    const close=button(wrap, '×', () => { wrap.remove(); $('#sharePlayers').focus() })
    close.setAttribute('aria-label', t.cancel)
  }
  panel.append(wrap)
  area.select()
  wrap.scrollIntoView({ block: 'nearest' })
}
function change(next, language = lang, mod = pack, params) {
  if (next === 'FUKS') {
    language = 'pl'
    mod = standard
  }
  if (!write('lang', language) || !write('house', next) || (next !== 'FUKS' && !write('pack', encode(mod)))) {
    // The URL remains usable if local storage is unavailable.
    share(params, {code:next, lang:language, pack:mod})
    return
  }
  location.assign(link({ code: next, lang: language, pack: mod }, params))
}

function studio(tab='characters',seat=0,fromLobby=false) {
  draft = { pack: structuredClone(pack), design: structuredClone(design), seat, fromLobby }
  return openTab(tab)
}
const editor = () => studio('design')
const store = () => studio('mods')
function tabBar(tab) {
  dialog.dataset.page='studio'
  dialog.dataset.tab=tab
  const bar=document.createElement('div')
  bar.id='editorTabs'
  for (const [id,label] of [['characters',t.characters],['design',t.building],['mods',t.mods]]) {
    const b=button(bar,label,()=>openTab(id))
    b.id=id
    b.setAttribute('aria-pressed',String(tab===id))
  }
  $('#extensionTitle').after(bar)
}
function activeCode(d) {
  return custom(code)&&sameHouse(d,edition.baseDesign) ? code : presetCode(d)
}
function draftEdition() {
  if (!packValid(draft.pack)) throw Error('Invalid editor settings')
  return {code:activeCode(draft.design) || (edition.classic?'F1':code),lang,pack:{...draft.pack,cast:draft.pack.cast.map(cleanProfile)}}
}
function applyEditor() {
  const next=draftEdition()
  const params=draft.fromLobby?{duo:1}:{}
  if (!activeCode(draft.design)) {
    if (!valid(draft.design))return problem()
    try {sessionStorage.setItem('fuchs.draft',JSON.stringify(draft.design))}
    catch {return problem(t.storage)}
    params.preview=1
  }
  change(next.code,lang,next.pack,params)
}
async function openTab(tab) {
  show(t.editor)
  tabBar(tab)
  if (edition.classic && tab!=='design') panel.insertAdjacentHTML('beforeend','<small class="classicCopy">'+t.copyEdition+'</small>')
  const root=panel.appendChild(document.createElement('section'))
  const row=panel.appendChild(document.createElement('div'))
  row.className='editorActions'
  if(tab==='design') {
    root.className='builderPane housePane'
    const builder=editHouse({
      root,row,t,tr,draft,activeCode,load,apply:applyEditor,classic:edition.classic,
      shareUrl:house=>link({...draftEdition(),code:house}),
      save:api?saveHouse:null, saveLabel:session?t[14]:t[12]+' · Stripe',
      leave:edition.preview?leavePreview:null,
    })
    cleanup=builder.dispose
    return builder
  }
  if(tab==='characters') {
    root.className='builderPane characterPane'
    root.oninput=()=>$('#shared')?.remove()
    cleanup=editPlayers({root,t,tr,draft,lang})
  } else {
    root.className='modPane'
    cleanup=market({panel:root,t,c,design:draft.design,pack:draft.pack,apply:p=>{draft.pack=p; draft.undo=[]; draft.redo=[]},share:params=>share(params,draftEdition())})
  }
  if(tab==='characters') {
    row.append(root.querySelector('.history'),root.querySelector('.shuffle'))
    button(row,t[38],()=>{
      if ($('#shared')) $('#shared').remove()
      else share({},draftEdition())
    }).id='sharePlayers'
  }
  button(row,draft.fromLobby?t.usePair:t.apply,applyEditor,'primary').id='applyEditor'
}
function stopSong() {
  playing?.pause()
  playing = null
}
function book() {
  const terms = societyTerms(lang, pack.society)
  show(c.songbook, '<small>' + [terms.novice, terms.senior, c.sash].join(' · ') + '</small>')
  for (const song of c.songs) {
    const el = document.createElement('details')
    el.name = 'song'
    el.innerHTML = '<summary>' + song.page + '　' + esc(song.title) + '</summary><p></p>'
    el.querySelector('p').textContent = song.lyrics
    const player = new Audio(songURL(song.id))
    player.preload = 'none'
    player.controls = true
    player.onplay = () => { if (playing !== player) stopSong(); playing = player }
    el.append(player)
    el.ontoggle = () => { if (!el.open) player.pause() }
    panel.append(el)
  }
}
function settings() {
  show(t.language, '<div class="langs"></div><div class="editionGrid"></div>')
  for (const [id, label] of Object.entries(languages)) {
    // Selecting a language keeps the current team. The original preset has its own button.
    button($('.langs'), label, () => {
      if (id === lang) return dialog.close()
      if (!edition.classic) return change(code, id, pack, edition.preview ? {preview:1} : {})
      let previous = standard
      const saved = read('pack')
      if (saved) {
        try { previous = decode(saved) } catch { /* Leave unusable old settings behind. */ }
      }
      change('F1', id, previous)
    }, id === lang ? 'active' : '').lang = id
  }
  const grid = $('.editionGrid')
  function item(id, icon, caption, fn) {
    const el = button(grid, caption, fn)
    el.id = id
    el.insertAdjacentHTML('afterbegin','<img alt="" src="./assets/' + icon + '">')
  }
  item('original','dekiel.svg','Fuks!',() => change('FUKS'))
  item('studioLink','icons/shelf.webp',t.editor, () => studio())
  item('songs','icons/guidebook.webp',c.songbook, book)
  item('about','icons/album.webp',tr('About the game|Über das Spiel|O grze|Par spēli|Mängust'), about)
  if (session && api)
    button(panel, t[31], async () => location.assign((await post('portal', { proof, session })).url))
}
function about() {
  show('Fuchs!', '<article class="about"><h3>' + t.headline + '</h3><p>' + t.pitch + '</p></article>')
  button($('.about'), t.play + ' →', () => { dialog.close(); events.play() }, 'primary')
  button($('.about'), onlineEnabled ? t.invite : t[3], together)
  panel.insertAdjacentHTML('beforeend', '<h3>' + t.house + '</h3><div class="facades"></div>')
  houses.forEach((d,i) => {
    const el = button($('.facades'), '', () => change('F'+(i+1)))
    el.innerHTML = '<img src="houses/' + (i+1) + '.svg" alt="">' + t['house'+(i+1)]
  })
  button(panel, t.design, () => editor())
  button(panel, c.songbook + ' · 14', book)
  button(panel, 'Fuks!', () => change('FUKS'))
  button(panel, t[7], store)
}
async function load(key) {
  if (key.toUpperCase() === 'FUKS') return change('FUKS',lang,standard,draft.fromLobby?{duo:1}:{})
  if (!builtIn(key) && (!custom(key) || !valid((await post('load', {code: key})).config))) throw Error()
  change(key, lang, draftEdition().pack, draft.fromLobby?{duo:1}:{})
}
function leavePreview() {
  sessionStorage.removeItem('fuchs.draft')
  change(code,lang,draftEdition().pack,draft.fromLobby?{duo:1}:{})
}
async function saveHouse() {
  const submitted=structuredClone(draft.design)
  const players=draftEdition().pack
  if(!session) {
    proof ??= Array.from(crypto.getRandomValues(new Uint8Array(32)), x=>x.toString(16).padStart(2,'0')).join('')
    if(!write('proof',proof))throw Error()
    sessionStorage.setItem('fuchs.draft',JSON.stringify(submitted))
    sessionStorage.setItem('fuchs.checkoutPack',encode(players))
    location.assign((await post('checkout',{proof})).url)
    return
  }
  const result=await post('save',{proof,session,config:submitted})
  if(!custom(result.code))throw Error()
  change(result.code,lang,players,{export:1})
}
function online(invite = '') {
  show(t[4], '<section id="invite"></section><div id="wait" role="status"></div>')
  dialog.dataset.page='online'
  const card=$('#invite')
  cleanup=onlineCast(card,pack.cast,edition.classic?null:design,t)
  const actions=document.createElement('div')
  actions.className='roomActions'
  card.append(actions)
  const invited=/^[a-z0-9]{8}$/i.test(invite)
  if (!invited) {
    const hint=tr('Create a room and send your friend the link.|Erstelle einen Raum und schick deinem Mitspieler den Link.|Utwórz pokój i wyślij znajomemu link.|Izveido istabu un nosūti draugam saiti.|Loo tuba ja saada sõbrale link.')
    actions.insertAdjacentHTML('beforeend','<p>'+hint+'</p>')
    button(actions,t[17],()=>enter(''),'primary')
  }
  actions.insertAdjacentHTML('beforeend','<div class="codeEntry"><input id="room" autocomplete="off" maxlength="8"></div>')
  const field=$('#room')
  field.value=invited?invite:''
  field.placeholder=t[39]
  field.setAttribute('aria-label',t[39])
  const join=button($('.codeEntry'),t[18],()=>enter(field.value.trim()),invited?'primary':'')
  function refresh() { join.disabled = !/^[a-z0-9]{8}$/i.test(field.value.trim()) }
  field.oninput=refresh
  field.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();join.click()}
  }
  refresh()
  card.insertAdjacentHTML('beforeend','<small>'+t[35]+'</small>')
  button(panel,'‹ '+t.duo,together).id='backDuo'
}

function together(){
  show(t.pairs)
  dialog.dataset.page='duo'
  const root=panel.appendChild(document.createElement('div'))
  root.id='lobby'
  cleanup=lobby({
    root,t,cast:pack.cast,design:edition.classic?null:design,button,
    muted:events.muted(),
    edit:i=>studio('characters',i,true),
    split:()=>location.assign(link(edition,{split:1,...(edition.preview?{preview:1}:{})})),
    online:onlineEnabled ? ()=>online() : null,
  })
  // Take Enter on the lobby itself. Keyboard users can still Tab to every button.
  root.tabIndex=-1
  root.focus({preventScroll:true})
}
async function enter(id) {
  pending?.close()
  $('#shared')?.remove()
  const wait=$('#wait')
  wait.textContent=t.opening
  $('.roomActions').hidden=true
  const { connect } = await import('./rooms.js').catch(() => {
    if(wait.isConnected) online(id)
    throw Error('Offline')
  })
  if (!dialog.open || !wait.isConnected) return
  const room = pending = connect({
    code: id,
    onCode(code) {
      wait.innerHTML = '<p>' + t[19] + ' <strong>' + esc(code) + '</strong></p>'
      share({ room: code })
      panel.append($('#backDuo'))
    },
    onStart(guest) {
      pending = null
      dialog.close()
      events.join(room, guest)
    },
    onLost() {
      if (!pending) events.menu()
      pending = null
      show(t[20], '<p>' + t.lost + '</p>')
      button(panel,'‹ '+t.duo,together,'primary')
    },
  })
}
async function init() {
  if (edition.invalid) problem(t[32])
  if (custom(code)) write('house',code)
  if (returned && proof && /^cs_(test|live)_[a-zA-Z0-9]{8,180}$/.test(returned)) {
    const d = JSON.parse(sessionStorage.getItem('fuchs.draft') || 'null')
    if (valid(d)) {
      const result = await post('save', { proof, session: returned, config: d })
      if (!custom(result.code)) throw Error()
      write('subscriber', returned)
      sessionStorage.removeItem('fuchs.draft')
      const saved=sessionStorage.getItem('fuchs.checkoutPack')
      sessionStorage.removeItem('fuchs.checkoutPack')
      change(result.code, lang, saved ? decode(saved) : pack, { export: 1 })
    }
  } else if (q.has('room')) {
    if (onlineEnabled) online(q.get('room'))
    else {
      history.replaceState(null, '', link(edition))
      together()
    }
  }
  else if (q.has('export')) {
    history.replaceState(null, '', link(edition))
    const builder=await editor()
    builder.exportMenu()
  } else if (q.has('duo')) {
    history.replaceState(null,'',link(edition,edition.preview?{preview:1}:{}))
    together()
  } else if (q.has('editor')) studio(['characters','design','mods'].includes(q.get('editor'))?q.get('editor'):'characters')
  else if (q.has('about')) about()
  else if (q.has('design')) await editor()
}
export function extensions(handlers) {
  events = handlers
  document.documentElement.lang = lang
  if (!edition.classic) $('#volume h2').textContent = lang==='pl' ? 'Śpiewnik' : c.songbook
  document.title = edition.classic ? 'Fuks!' : 'Fuchs!'
  $('#volume .binding small').textContent = document.title
  if (!edition.classic) {
    $('h1').firstChild.nodeValue = 'Fuchs'
    document.body.classList.add('international')
  }
  const bar = $('#extraBar')
  bar.hidden = false
  $('#edition span').textContent = lang.toUpperCase()
  $('#edition').title = t.language
  $('#edition').onclick = settings
  $('#play').setAttribute('translate','no')
  $('#play').firstChild.textContent = t.play+' '
  $('#duo b').textContent = t.duo
  const modes = onlineEnabled ? t[3]+' · '+t[4] : t[3]
  $('#duo small').textContent = modes
  $('#studio b').textContent = t.editor
  $('#studio small').textContent = [t.characters,t.building,t.mods].join(' · ')
  $('#studio').onclick = ()=>studio(edition.preview?'design':'characters')
  if(edition.preview)button(bar,t.preview,editor,'previewLink').id='previewLink'
  $('#duo').onclick = together
  $('#duo').title = t.pairs
  $('#duo').setAttribute('aria-label', t.duo+' · '+modes)
  if (edition.rules) $('.sessionLength').textContent = Math.floor(pack.rules.seconds/60) + ':' + String(pack.rules.seconds%60).padStart(2,'0')
  dialog.onkeydown = dialog.onkeyup = e => e.stopPropagation()
  dialog.onclose = () => {
    if (dialog.open) return
    const back=dialog.dataset.page==='studio' && draft?.fromLobby
    releasePanel()
    draft=null
    if(back)together()
  }
  $('#duo').disabled = $('#studio').disabled = $('#edition').disabled = false
  init().catch(() => problem())
}
