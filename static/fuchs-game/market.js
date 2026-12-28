import { rules, cleanProfile, packValid, encode, decode } from './config.js'
import { culture } from './culture.js'
import { mountPortrait } from './tailor.js'

const storageKey = 'fuchs.mods.v1'
const clock = (seconds) => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')

// Only the rules, society and player descriptions can cross the file boundary.
function clean(p) {
  if (!packValid(p)) throw Error('mod')
  const { seconds, speed, patience, spills, music } = p.rules
  return {
    version: 1,
    title: p.title.trim(),
    rules: { seconds, speed, patience, spills, music },
    cast: p.cast.map(cleanProfile),
    ...(p.society ? {society:p.society} : {}),
  }
}

function node(tag, cls, text) {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (text !== undefined) el.textContent = text
  return el
}

function button(label, fn, cls) {
  const b = node('button', cls, label)
  b.type = 'button'
  b.onclick = fn
  return b
}

function portrait(player) {
  const canvas = node('canvas', 'm-face')
  canvas.style.setProperty('--coat', player.jacket)
  canvas.setAttribute('aria-hidden', 'true')
  return canvas
}

function saveFile(p) {
  const blob = new Blob([JSON.stringify(clean(p), null, 2)], { type: 'application/json' })
  const link = node('a')
  link.download = 'fuchs-' + (p.title.replace(/[^\p{L}\p{N}-]+/gu, '-') || 'mod') + '.json'
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}

export function market({ panel, t, c, design, pack, apply, share }) {
  const locale = [culture.en, culture.de, culture.pl, culture.lv, culture.et].indexOf(c)
  const tr = (row) => row.split('|')[Math.max(0, locale)]
  const edit = tr('Edit|Bearbeiten|Edytuj|Rediģēt|Muuda')
  const mine = tr('My mods|Meine Mods|Moje mody|Mani modi|Minu modid')
  const title = tr('Mod name|Mod-Name|Nazwa moda|Moda nosaukums|Modi nimi')
  const invalid = tr(
    'Invalid mod. Check the names and file.|Ungültiger Mod. Prüfe Namen und Datei.|Niepoprawny mod. Sprawdź nazwy i plik.|Nederīgs mods. Pārbaudi vārdus un failu.|Vigane mod. Kontrolli nimesid ja faili.',
  )
  const download = tr('Export|Exportieren|Eksportuj|Eksportēt|Ekspordi')
  const songs = tr('Song challenges|Liederraten|Zagadki muzyczne|Dziesmu minēšana|Laulumäng')
  const builtin = rules.map((r) => clean({ version: 1, title: '', rules: r, cast: pack.cast, society:pack.society }))
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const name = (p) => {
    const index = builtin.findIndex((x) => equal(x, p))
    return p.title || (index === -1 ? t[7] : t[23 + index])
  }
  let active = clean(pack)
  let library = []
  let blocked = false
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '[]')
    library = data.map(clean)
  } catch {
    blocked = true
  }
  const root = node('div', 'market')
  panel.append(root)
  const status = node('div', 'm-error')
  status.setAttribute('role', 'alert')

  // Remove only this view and the link controls appended by the parent.
  let portraits = []
  function release() {
    portraits.forEach(rig => rig.dispose())
    portraits = []
  }
  function reset() {
    release()
    panel.closest('#panel').querySelector('#shared')?.remove()
    status.textContent = blocked ? t.storage : ''
    root.replaceChildren(status)
    const dialog = panel.closest('dialog')
    if (dialog) dialog.scrollTop = 0
    panel.scrollTop = 0
  }

  function store(items) {
    try {
      if (blocked) throw Error()
      localStorage.setItem(storageKey, JSON.stringify(items))
      library = items
      return true
    } catch {
      status.textContent = t.storage
      status.scrollIntoView({ block: 'nearest' })
      return false
    }
  }

  function choose(p) {
    active = clean(p)
    apply(clean(active))
    browse()
  }

  function card(p, icon) {
    const on = equal(p, active)
    const el = button('', () => choose(p), 'm-card')
    el.setAttribute('aria-pressed', String(on))
    const art = node('img')
    art.src = './assets/icons/' + (icon || 'tankard') + '.webp'
    art.alt = ''
    el.append(art)
    const label = node('span')
    label.append(
      node('b', '', name(p)),
      node('small', '', clock(p.rules.seconds) + ' · ' + t.speed + ' ' + p.rules.speed + '%'),
    )
    el.append(label)
    return el
  }

  function browse() {
    reset()
    const actions = node('div', 'm-row')
    actions.append(
      button('＋ ' + t.create, () => editor(active), 'm-main'),
      button(t.load, importView),
    )
    const cards = node('div', 'm-grid')
    builtin.forEach((p, i) => cards.append(card(p, ['tankard', 'tea', 'trophy', 'foamTall'][i])))
    root.append(actions, cards)
    if (library.length) {
      const mineGrid = node('div', 'm-grid')
      library.forEach((p) => mineGrid.append(card(p)))
      root.append(node('h3', '', mine), mineGrid)
    }
    const i = library.findIndex((p) => equal(p, active))
    const selected = node('div', 'm-selection')
    const summary = node('div', 'm-summary')
    const label = node('div')
    label.append(
      node('strong', '', name(active)),
      node('small', '', active.cast.map((p, n) => p.name || t.player + ' ' + (n + 1)).join('  ·  ')),
    )
    const faces = active.cast.map(portrait)
    summary.append(...faces, label)
    const r = active.rules
    const details = node('div', 'm-facts')
    const facts = [
      t.duration + ' ' + clock(r.seconds),
      t.speed + ' ' + r.speed + '%',
      t.patience + ' ' + r.patience + '%',
      (r.spills ? '✓ ' : '– ') + t.spills,
      (r.music ? '✓ ' : '– ') + songs,
    ]
    for (const text of facts) details.append(node('span', '', text))
    const tools = node('div', 'm-row')
    const showLink = button(t[38], () => {
      showLink.disabled = true
      share({ mod: encode(active) })
    })
    tools.append(
      button(edit, () => editor(active, i)),
      showLink,
      button(download, () => saveFile(active)),
    )
    if (i !== -1) {
      tools.append(
        button(t.remove, () => {
          tools.replaceChildren(
            node('b', '', t.remove + '?'),
            button(t.cancel, browse),
            button(
              t.remove,
              () => {
                if (store(library.filter((_, k) => k !== i))) choose(builtin[0])
              },
              'm-danger',
            ),
          )
        }),
      )
    } else if (!builtin.some((b) => equal(b, active))) {
      tools.prepend(button(t.save, () => editor(active), 'm-main'))
    }
    selected.append(summary, details, tools)
    root.append(selected)
    portraits = faces.map((canvas, i) => mountPortrait(canvas, active.cast[i], i, design))
  }

  function importView() {
    reset()
    const label = node(
      'label',
      'm-field',
      tr('Shared link|Freigabelink|Udostępniony link|Kopīgotā saite|Jagatud link'),
    )
    const link = node('input')
    link.type = 'url'
    link.placeholder = 'https://…?mod=…'
    label.append(link)
    const open = button(
      t.load,
      () => {
        try {
          const url = new URL(link.value)
          const code = url.searchParams.get('mod') || new URLSearchParams(url.hash.slice(1)).get('mod')
          editor(clean(decode(code)))
        } catch {
          status.textContent = invalid
        }
      },
      'm-main',
    )
    const file = node('input')
    file.type = 'file'
    file.accept = '.json,application/json'
    file.hidden = true
    file.onchange = async () => {
      const item = file.files[0]
      if (!item) return
      file.value = ''
      try {
        if (item.size > 8192) throw Error()
        const p = clean(JSON.parse(await item.text()))
        if (root.contains(file)) editor(p)
      } catch {
        status.textContent = invalid
      }
    }
    link.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        open.click()
      }
    }
    const bar = node('div', 'm-row')
    bar.append(
      open,
      button(t.load + ' .json', () => file.click()),
      button(t.cancel, browse),
      file,
    )
    root.append(label, bar)
  }

  function editor(source, index = -1) {
    reset()
    const draft = clean(source)
    const taken = (value) => library.some((p, i) => i !== index && p.title === value)
    if (index === -1 && (!draft.title || taken(draft.title))) {
      let n = 1
      do {
        draft.title = c.novice + ' № ' + n++
      } while (taken(draft.title))
    }
    const top = node('div', 'm-row')
    const field = (label, obj, key, max) => {
      const l = node('label', 'm-field', label)
      const input = node('input')
      input.type = 'text'
      input.maxLength = max
      input.value = obj[key]
      input.oninput = () => {
        obj[key] = input.value
      }
      l.append(input)
      return l
    }
    const commit = button(
      t.save,
      () => {
        let p
        try {
          p = clean(draft)
          if (!p.title) throw Error()
        } catch {
          status.textContent = invalid
          status.scrollIntoView({ block: 'nearest' })
          return
        }
        if (taken(p.title)) {
          status.textContent = tr(
            'Name already used|Name bereits vergeben|Ta nazwa jest już zajęta|Nosaukums jau ir izmantots|Nimi on juba kasutusel',
          )
          top.querySelector('input').focus()
          return
        }
        const next = library.slice()
        next[index === -1 ? next.length : index] = p
        if (store(next)) choose(p)
      },
      'm-main',
    )
    top.append(field(title, draft, 'title', 32), commit, button(t.cancel, browse))
    const sliders = node('div', 'm-sliders')
    const mod = draft.rules
    for (const [key, label, min, max] of [
      ['seconds', t.duration, 60, 600],
      ['speed', t.speed, 70, 160],
      ['patience', t.patience, 60, 200],
    ]) {
      const row = node('label', '', label)
      const slider = node('input')
      slider.type = 'range'
      slider.min = min
      slider.max = max
      slider.value = mod[key]
      const value = node('output')
      slider.oninput = () => {
        mod[key] = Number(slider.value)
        value.textContent = key === 'seconds' ? clock(mod[key]) : mod[key] + '%'
        slider.setAttribute('aria-valuetext', value.textContent)
      }
      slider.oninput()
      row.append(slider, value)
      sliders.append(row)
    }
    const toggles = node('div', 'm-row')
    for (const [key, label] of [
      ['spills', t.spills],
      ['music', songs],
    ]) {
      const l = node('label', 'm-toggle', label)
      const checkbox = node('input')
      checkbox.type = 'checkbox'
      checkbox.checked = mod[key]
      checkbox.onchange = () => {
        mod[key] = checkbox.checked
      }
      l.prepend(checkbox)
      toggles.append(l)
    }
    const backup = button(download + ' .json', () => {
      try {
        saveFile(draft)
      } catch {
        status.textContent = invalid
      }
    })
    root.append(top, sliders, toggles, backup)
  }

  browse()
  return release
}
