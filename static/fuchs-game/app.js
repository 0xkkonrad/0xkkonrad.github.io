import { edition, regular, read, api, post, languages, custom, standard, link } from './edition.js'
import { houses, welecjaCode, normalizeCode, builtIn, valid, encode, decode, packValid, cleanProfile } from './config.js'
import { culture } from './culture.js'
import { local } from './words.js'
import { lobby, onlineCast } from './players.js'
import { editPlayers } from './builder.js'
import { editHouse, sameHouse, presetCode, originalHouse } from './house-builder.js'
import { houseWords } from './house-words.js'
import { societyTerms } from './societies.js'
import { shieldSVG } from './shield.js'
import { songURL } from './sound.js'
import { matchingLook, readLook } from './looks.js'
import { mark } from './studio-controls.js'
import { browserContext, browserHelp } from './browser-help.js'

// Keep room invitations and creation behind the same switch. Local play uses neither.
const onlineEnabled = false
const { lang } = edition
const c = culture[lang], t = local(lang)
const songbook = edition.classic ? 'Śpiewnik welecki' : c.songbook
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
  area.setAttribute('aria-label', t[38])
  area.value = link(active, params, dialog.dataset.page === 'share')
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
function change(next, language = regular.lang, players = regular.pack, params = {}, look = edition.look) {
  const special = next === welecjaCode
  const target = special ? {code:next,lang:'pl',pack:standard} : {code:next,lang:language,pack:players,look}
  // Keep the regular house and pair when visiting the fixed Polish preset.
  // A fresh URL also removes obsolete preset/code aliases and preview flags.
  let remembered = next
  if (special) {
    remembered = regular.code
    if (!edition.classic) {
      const selected = activeCode(draft.design)
      if (selected) remembered = selected
      else if (!savePreview(remembered)) return
      try {
        if (selected) sessionStorage.removeItem('fuchs.returnPreview')
        else sessionStorage.setItem('fuchs.returnPreview',remembered)
      } catch { /* The URL works even without session storage. */ }
    }
  }
  const saved = write('house', remembered) &&
    write('lang', language) && write('pack', encode(players)) &&
    write('look', matchingLook(look, remembered, players) || '')
  const url = link(target, saved ? params : {...params,temporary:1})
  if (edition.classic) location.replace(url)
  else location.assign(url)
}
function leaveClassic(language = regular.lang) {
  let preview = false
  try {
    preview = sessionStorage.getItem('fuchs.returnPreview') === regular.code
    sessionStorage.removeItem('fuchs.returnPreview')
  } catch { /* A regular house still works without a preview. */ }
  change(regular.code,language,regular.pack,preview?{preview:1}:{},regular.look)
}
function savePreview(base) {
  if (!valid(draft.design)) return problem()
  try {
    sessionStorage.setItem('fuchs.draft',JSON.stringify(draft.design))
    sessionStorage.setItem('fuchs.draftBase',base)
    return true
  } catch { problem(t.storage) }
}

function studio(tab='characters',seat=0,fromLobby=false,houseSection) {
  // Create the read-only exhibit once. Tab changes and resets must never
  // reconstruct it from the running game after the user starts editing.
  draft = { pack: structuredClone(regular.pack), design: structuredClone(design), seat, fromLobby, houseSection }
  if (edition.classic && tab === 'design') draft.design = originalHouse()
  return openTab(tab)
}
const editor = () => studio('design')
const houseCodes = () => studio('design',0,false,'presets')
function tabBar(tab) {
  dialog.dataset.page='studio'
  dialog.dataset.tab=tab
  const bar=document.createElement('div')
  bar.id='editorTabs'
  for (const [id,label] of [['characters',t.characters],['design',t.building]]) {
    const b=button(bar,label,()=>openTab(id))
    b.id=id
    b.setAttribute('aria-pressed',String(tab===id))
  }
  $('#extensionTitle').after(bar)
}
function activeCode(d) {
  if(edition.classic && d.house===0)return welecjaCode
  return custom(code)&&sameHouse(d,edition.baseDesign) ? code : presetCode(d)
}
function draftEdition() {
  if (!packValid(draft.pack)) throw Error('Invalid editor settings')
  const key=activeCode(draft.design) || (edition.classic?'F1':code)
  return {code:key,look:edition.look,lang:key===welecjaCode?'pl':regular.lang,pack:{...draft.pack,cast:draft.pack.cast.map(cleanProfile)}}
}
function applyEditor() {
  if (draft.input !== undefined) return $('.loadHouse').requestSubmit()
  const next=draftEdition()
  const params=draft.fromLobby?{duo:1}:{}
  if (!activeCode(draft.design)) {
    if (!savePreview(next.code)) return
    params.preview=1
  }
  change(next.code,regular.lang,next.pack,params)
}
function codeEntry() {
  const area=document.createElement('form')
  area.className='loadHouse'
  area.innerHTML='<label for="code"></label><input id="code" maxlength="128" autocapitalize="none" autocomplete="off" spellcheck="false" enterkeyhint="go" aria-describedby="codeError"><button type="submit"></button><span id="codeError" role="alert"></span>'
  panel.append(area)
  const input=area.querySelector('input'), submit=area.querySelector('button'), error=area.querySelector('span')
  area.querySelector('label').textContent=t[15]
  submit.textContent=t[16]
  input.placeholder='F1–F8'
  function displayCode() {
    const house = activeCode(draft.design)
    input.value = draft.input ?? matchingLook(edition.look, house, draft.pack) ?? house ?? ''
  }
  displayCode()
  input.onfocus=()=>input.select()
  input.oninput=()=>{
    draft.input=input.value
    error.textContent=''
    input.removeAttribute('aria-invalid')
  }
  area.onsubmit=async e=>{
    e.preventDefault()
    if (submit.disabled) return
    const source=input.value
    const key=normalizeCode(source) || (edition.classic ? regular.code : '')
    submit.disabled=true
    try {
      const preset=readLook(key)
      const params=draft.fromLobby?{duo:1}:{}
      if (preset) return change(preset.code,regular.lang,preset.pack,params,preset.look)
      if (!builtIn(key) && key!==welecjaCode && !(custom(key) && valid((await post('load',{code:key})).config))) throw Error()
      if (!area.isConnected || !dialog.open || input.value!==source) return
      change(key,regular.lang,draftEdition().pack,params)
    } catch {
      error.textContent=houseWords(t,tr).badCode
      input.setAttribute('aria-invalid','true')
      input.focus()
      input.select()
    } finally { submit.disabled=false }
  }
  return (reset=true)=>{
    if (reset) {
      delete draft.input
      error.textContent=''
      input.removeAttribute('aria-invalid')
    }
    displayCode()
  }
}
async function openTab(tab) {
  show(t.editor)
  tabBar(tab)
  if (tab==='characters' && draft.design.house===0) draft.design=structuredClone(houses[0])
  const syncCode=codeEntry()
  const root=panel.appendChild(document.createElement('section'))
  const row=panel.appendChild(document.createElement('div'))
  row.className='editorActions'
  if(tab==='design') {
    root.className='builderPane housePane'
    const builder=editHouse({
      root,row,t,tr,draft,activeCode,syncCode,apply:applyEditor,
      shareUrl:house=>link({...draftEdition(),code:house}),
      save:api?saveHouse:null, saveLabel:session?t[14]:t[12]+' · Stripe',
      leave:edition.preview?leavePreview:null,
    })
    cleanup=builder.dispose
    return builder
  }
  root.className='builderPane characterPane'
  root.oninput=()=>$('#shared')?.remove()
  cleanup=editPlayers({root,t,tr,draft,lang,onChange:()=>syncCode(false)})
  row.append(root.querySelector('.history'),root.querySelector('.shuffle'))
  button(row,t[38],()=>{
    if ($('#shared')) $('#shared').remove()
    else share({},draftEdition())
  }).id='sharePlayers'
  button(row,draft.fromLobby?t.usePair:t.apply,applyEditor,'primary').id='applyEditor'
}
function stopSong() {
  playing?.pause()
  playing = null
}
function book() {
  const terms = societyTerms(lang, pack.society)
  show(songbook, '<small>' + [terms.novice, terms.senior, c.sash].join(' · ') + '</small>')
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
    button($('.langs'), label, () => {
      if (edition.classic) return leaveClassic(id)
      if (id === lang) return dialog.close()
      if (edition.look && !edition.preview) {
        write('lang', id)
        return location.assign(link({...edition,lang:id}))
      }
      change(code, id, pack, edition.preview ? {preview:1} : {})
    }, id === lang ? 'active' : '').lang = id
  }
  const grid = $('.editionGrid')
  if (edition.classic) button(grid,t.leaveClassic,()=>leaveClassic(),'leaveClassic')
  else if (read('house') && !edition.preview && !q.has('saved')) {
    const resume=tr('Last applied settings|Zuletzt angewendete Einstellungen|Ostatnie ustawienia|Pēdējie lietotie iestatījumi|Viimati kasutatud seaded')
    button(grid,resume,()=>location.assign('?saved=1'),'leaveClassic').id='restoreLook'
  }
  function item(id, icon, caption, fn) {
    const el = button(grid, caption, fn)
    el.id = id
    el.insertAdjacentHTML('afterbegin',icon ? '<img alt="" src="./assets/' + icon + '">' : shieldSVG(design))
  }
  item('studioLink','icons/shelf.webp',t.editor, () => studio())
  item('houseLink',edition.classic?'dekiel.svg':null,edition.classic?t[15]+' · '+code:t[15],houseCodes)
  item('songs','icons/guidebook.webp',songbook,book)
  item('about','icons/album.webp',tr('About the game|Über das Spiel|O grze|Par spēli|Mängust'), about)
  if (session && api)
    button(panel, t[31], async () => location.assign((await post('portal', { proof, session })).url))
}
function about() {
  show('Fuchs!', '<article class="about"><h3>' + t.headline + '</h3><p>' + t.pitch + '</p></article>')
  dialog.dataset.page = 'about'
  const title = $('#extensionTitle')
  title.innerHTML = '<img src="./assets/fuchs.webp" width="1536" height="1024" alt="Fuchs!">'
  $('.about').prepend(title)
  button($('.about'), t.play + '\u00a0→', () => { dialog.close(); events.play() }, 'primary')
  button($('.about'), onlineEnabled ? t.invite : t[3], together)
  panel.insertAdjacentHTML('beforeend', '<h3>' + t.house + '</h3><div class="facades"></div>')
  houses.forEach((d,i) => {
    const el = button($('.facades'), '', () => change('F'+(i+1)))
    el.innerHTML = '<img src="houses/' + (i+1) + '.svg" alt="">' + t['house'+(i+1)]
  })
  button(panel, t.design, () => editor())
  button(panel, t[15], houseCodes)
  button(panel, songbook + ' · ' + c.songs.length, book)
}
function leavePreview() {
  sessionStorage.removeItem('fuchs.draft')
  sessionStorage.removeItem('fuchs.draftBase')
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
  change(result.code,regular.lang,players,{export:1})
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
    split:()=>location.assign(link(edition,{split:1,...(edition.fresh?{shuffle:1}:{}),...(edition.preview?{preview:1}:{})})),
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
  if (edition.invalid) events.storageProblem(houseWords(t,tr).badCode)
  if (q.has('temporary')) problem(t.storage)
  if (normalizeCode(read('house'))===welecjaCode) write('house',regular.code)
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
      change(result.code, regular.lang, saved ? decode(saved) : pack, { export: 1 })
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
  } else if (q.get('editor') === 'presets') houseCodes()
  else if (q.has('editor')) studio(q.get('editor')==='design'?'design':'characters')
  else if (q.has('about')) about()
  else if (q.has('design')) await editor()
}
function lookTools(bar) {
  if (edition.preview) return
  const tools = document.createElement('div')
  tools.id = 'lookTools'
  function action(id, icon, label, fn) {
    const control = button(tools, label, fn)
    control.id = id
    control.title = label
    control.setAttribute('aria-label', label)
    control.innerHTML = mark(icon)
  }
  if (!edition.classic) action('shuffleMenu', 'random', t.randomize, () => {
    try { sessionStorage.setItem('fuchs.lastLook', edition.look || code) } catch {}
    location.assign('?lang=' + lang)
  })
  const context = browserContext(navigator.userAgent, navigator.maxTouchPoints)
  const help = browserHelp(tr, context.apple)
  function showShare(manual = false) {
    show(t[38])
    dialog.dataset.page = 'share'
    const label = panel.appendChild(document.createElement('p'))
    label.textContent = t[15]
    const value = label.appendChild(document.createElement('strong'))
    value.id = 'lookCode'
    value.textContent = edition.look || code
    if (custom(code)) value.className = 'long'
    if (!edition.look && edition.cast) {
      const note = panel.appendChild(document.createElement('p'))
      note.textContent = tr('Use the full link to include both characters.|Mit dem vollständigen Link teilst du auch beide Figuren.|Pełny link zawiera też obie postacie.|Pilnā saite ietver arī abus tēlus.|Täielik link sisaldab ka mõlemat tegelast.')
    }
    if (context.mobile) {
      const guide = panel.appendChild(document.createElement('details'))
      guide.className = 'browserGuide'
      guide.open = manual || context.embedded
      guide.appendChild(document.createElement('summary')).textContent = help.title
      guide.appendChild(document.createElement('p')).textContent = help.steps + ' ' + help.paste
    }
    share({}, edition)
    if (manual) {
      const linkField = $('#shared textarea')
      linkField.focus()
      linkField.select()
    }
  }
  action('shareMenu', 'share', t[38], () => showShare())
  bar.prepend(tools)
  if (self !== top || !context.mobile || q.has('session') || navigator.standalone || matchMedia('(display-mode: standalone)').matches) return
  if (!context.embedded && !$('#play').disabled) return
  try { if (sessionStorage.getItem('fuchs.browserTipClosed')) return } catch {}
  const tip = $('#home').appendChild(document.createElement('aside'))
  tip.id = 'browserTip'
  tip.setAttribute('aria-label',help.title)
  tip.appendChild(document.createElement('strong')).textContent = help.title
  const close = button(tip, help.close, () => {
    tip.remove()
    try { sessionStorage.setItem('fuchs.browserTipClosed','1') } catch {}
  }, 'dismiss')
  close.setAttribute('aria-label',help.close)
  close.innerHTML = mark('close')
  tip.appendChild(document.createElement('p')).textContent = help.steps
  const copy = button(tip, t.link, async b => {
    try {
      await navigator.clipboard.writeText(link(edition, {}, true))
      b.textContent = '✓ ' + help.copied
    } catch { showShare(true) }
  }, 'copyLink')
  copy.setAttribute('aria-live','polite')
}
export function extensions(handlers) {
  events = handlers
  document.documentElement.lang = lang
  $('#volume h2').textContent = songbook
  const seal = $('#home .signature i')
  if (edition.classic) seal.className='monogram'
  else seal.innerHTML = shieldSVG(design)
  const bar = $('#extraBar')
  bar.hidden = false
  lookTools(bar)
  $('#edition span').textContent = lang.toUpperCase()
  $('#edition').title = t.language
  $('#edition').onclick = settings
  $('#play').setAttribute('translate','no')
  $('#play').firstChild.textContent = t.play+' '
  $('#duo b').textContent = t.duo
  const modes = onlineEnabled ? t[3]+' · '+t[4] : t[3]
  $('#duo small').textContent = modes
  $('#studio b').textContent = t.editor
  $('#studio small').textContent = [t.characters,t.building].join(' · ')
  $('#studio').onclick = ()=>studio(edition.preview?'design':'characters')
  if(edition.preview)button(bar,t.preview,editor,'previewLink').id='previewLink'
  if (edition.classic) {
    const exit=button(bar,welecjaCode+' ×',()=>leaveClassic(),'leaveClassic')
    exit.setAttribute('aria-label',t.leaveClassic)
    exit.title=t.leaveClassic
    exit.id='leaveClassic'
  }
  $('#duo').onclick = together
  $('#duo').title = t.pairs
  $('#duo').setAttribute('aria-label', t.duo+' · '+modes)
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
