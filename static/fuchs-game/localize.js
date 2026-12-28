import { guide } from './localize-guide.js'
import { cards } from './localize-cards.js'
import { edition } from './edition.js'
import { ui } from './localize-ui.js'
import { play } from './localize-play.js'
import { speech } from './localize-speech.js'
import { awards } from './localize-awards.js'
import { extra } from './localize-extra.js'
import { societyLine } from './societies.js'

// The simulation, saves, medal keys and order kinds retain their Polish identities.
// Resolve only strings that reach the display. The original preset installs no observer.
const column = edition.classic ? 0 : ['pl','en','de','lv','et'].indexOf(edition.lang)
const society = edition.classic ? undefined : edition.pack.society
const partnerModel = edition.classic ? undefined : edition.pack.cast[1].model
const active = column > 0 || society === 'women' || society === 'mixed' || partnerModel === 'woman'
const phrases = new Map()
const patterns = []
const cache = new Map()
const clean = value => value.trim().replace(/\s+/gu,' ')
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
if (active) {
  for (const section of [ui,play,speech,awards,guide,cards,extra]) {
    for (const raw of section.split('\n')) {
      const row = raw.split('|').map(clean)
      if (!row[0] || !row[column] || row.length !== 5) continue
      const [source] = row
      const output = societyLine(edition.lang, society, source, row[column], partnerModel)
      if (!column && output === source) continue
      if (!source.includes('{')) {
        phrases.set(source,output)
        continue
      }
      const fields = []
      const pieces = source.split(/(\{\d+\})/).map((chunk,i)=>{
        if (!(i%2)) return escape(chunk)
        fields.push(chunk)
        return '([^·]+?)'
      })
      patterns.push({regex:new RegExp('^'+pieces.join('')+'$'), fields, output, size:source.length})
    }
  }
  patterns.sort((a,b)=>b.size-a.size)
  // Drink names appear sentence-initially and in the middle of requests.
  for (const label of ['Jasne','Ciemne','Herbata','Malinowe','Pół na pół','Ciemne malinowe','Z pianą','Bez piany']) {
    const term = phrases.get(label)
    if (term) phrases.set(label.toLowerCase(),edition.lang === 'de' ? term : term.toLowerCase())
  }
}

function lookup(value, depth=0) {
  if (phrases.has(value)) return phrases.get(value)
  if (value.length > 650 || depth>6 || !/\p{L}/u.test(value)) return value
  const marked = /^([‹✓★←→♫♪ ]*)(.+?)([ ›]*)$/u.exec(value)
  if (marked && (marked[1] || marked[3])) {
    return marked[1] + lookup(marked[2],depth+1) + marked[3]
  }
  for (const {regex,fields,output} of patterns) {
    const match = regex.exec(value)
    if (match) return output.replace(/\{\d+\}/g,field=>{
      const capture=match[fields.indexOf(field)+1]
      return capture ? lookup(capture,depth+1) : field
    })
  }
  // Score, direction and timing fragments are composed independently at runtime.
  const bits = value.split(/(\s*·\s*|\s+→\s+|\s+\+\s+|\s+\+(?=\d))/u)
  if (bits.length > 1) return bits.map((part,i)=>i%2 ? part : lookup(part,depth+1)).join('')
  if (value.endsWith('!')) return lookup(value.slice(0,-1),depth+1) + '!'
  return value
}

export function translate(source) {
  if (!active || typeof source!=='string' || !source) return source
  if (cache.has(source)) return cache.get(source)
  if (phrases.has(source)) return phrases.get(source)
  if (!/\p{L}/u.test(source)) return source
  const key = clean(source)
  let result = lookup(key)
  if (result === key) result=source.includes('\n') ? source.split('\n').map(translate).join('\n') : source
  else result = source.slice(0,source.length-source.trimStart().length) + result + source.slice(source.trimEnd().length)
  if (cache.size>=1500) cache.clear()
  cache.set(source,result)
  return result
}

const ignore = '#extensions, [translate="no"], h1, script, style, noscript, textarea, [contenteditable], #playerTag, #signedName, #standings li, #songOpening h3, #songOpening p, #verseLine, #verseChoices, .leaves button, .pageTabs'
const labels = ['aria-label','title','placeholder','alt','aria-description']
function attribute(el,name) {
  const prior = el.getAttribute(name)
  const next = translate(prior)
  if (prior !== next) el.setAttribute(name,next)
}
function visit(node) {
  if (node.nodeType===3) {
    if (!node.data.trim()) return
    const text = translate(node.data)
    if (node.data!==text) node.data=text
    return
  }
  if (node.nodeType!==1 || node.matches(ignore)) return
  for (const name of labels) if (node.hasAttribute(name)) attribute(node,name)
  if (node.localName==='svg'||node.localName==='canvas') return
  for (let child=node.firstChild;child;child=child.nextSibling) visit(child)
}

let observer
export function localize() {
  if (!active || observer) return
  document.documentElement.lang=edition.lang
  visit(document.body)
  observer = new MutationObserver(records=>{
    for (const change of records) {
      const target = change.target
      if (!target.isConnected) continue
      if (change.type==='childList' && !change.addedNodes.length) continue
      const parent = target.nodeType===3 ? target.parentElement : target
      if (parent?.closest(ignore)) continue
      if (change.type==='attributes') attribute(target,change.attributeName)
      else if (change.type==='characterData') visit(target)
      else for(const child of change.addedNodes) if (child.parentNode===target) visit(child)
    }
    // Discard the synchronous text/attribute writes from this batch. No style,
    // movement, timer or class attributes are observed.
    observer.takeRecords()
  })
  observer.observe(document.body,{subtree:true, childList:true, characterData:true, attributeFilter:labels})
}
