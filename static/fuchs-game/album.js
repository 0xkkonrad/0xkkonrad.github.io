import { culture } from './culture.js'

const key = 'fuchs.album.v1'
const capacity = 8
const inks = ['#143866', '#933629', '#175044']
const stamps = new WeakMap()

function element(tag, cls, text) {
  const x = document.createElement(tag)
  if (cls) x.className = cls
  if (text !== undefined) x.textContent = text
  return x
}

function action(text, fn, cls) {
  const b = element('button', cls, text)
  b.type = 'button'
  b.onclick = fn
  return b
}

function canvas(width, height, cls) {
  const el = element('canvas', cls)
  el.width = width
  el.height = height
  return el
}

async function image(src) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

function compact(photo) {
  // Cap the longest edge and the encoded size independently for noisy screenshots.
  for (const edge of [1080, 800, 540, 360]) {
    const k = Math.min(1, edge / Math.max(photo.width, photo.height))
    const page = canvas(Math.max(1, Math.round(photo.width * k)), Math.max(1, Math.round(photo.height * k)))
    page.getContext('2d').drawImage(photo, 0, 0, page.width, page.height)
    const result = page.toDataURL('image/jpeg', 0.79)
    if (result.length <= 204800) return result
  }
  throw Error()
}

function read() {
  const data = JSON.parse(localStorage.getItem(key) || '[]')
  if (
    !Array.isArray(data) ||
    data.length > capacity ||
    data.some(
      (entry) =>
        !Number.isSafeInteger(entry?.id) ||
        !Number.isFinite(new Date(entry.id).getTime()) ||
        !['en', 'pl', 'lv', 'et', 'de'].includes(entry.lang) ||
        !/^data:image\/jpeg;base64,/.test(entry.picture) ||
        (entry.ink && !/^data:image\/png;base64,/.test(entry.ink)) ||
        !Array.isArray(entry.team) ||
        ![1, 2].includes(entry.team.length) ||
        entry.team.some((p) => typeof p?.name !== 'string' || !Number.isFinite(p.points)) ||
        !['score', 'served', 'best', 'miss', 'songs', 'perfect'].every((k) => Number.isFinite(entry[k])),
    )
  )
    throw Error()
  return data
}

function awards(x, tr) {
  return [
    [x.served >= 1, '01', tr('First guest|Erster Gast|Pierwszy gość|Pirmais viesis|Esimene külaline')],
    [x.best >= 5, '5×', tr('Five in a row|Fünferserie|Pięć z rzędu|Pieci pēc kārtas|Viis järjest')],
    [
      x.perfect >= 3,
      '3★',
      tr(
        'Three perfect serves|Dreimal perfekt serviert|Trzy idealne podania|Trīs perfekti kausi|Kolm täpset serveeringut',
      ),
    ],
    [x.songs >= 1, '♫', tr('Song leader|Vorsänger|Śpiewak|Dziesmu vadītājs|Laulujuht')],
    [
      x.served >= 5 && !x.miss,
      '✓',
      tr('Flawless shift|Fehlerfreier Abend|Bez pomyłki|Bez kļūdām|Vigadeta vahetus'),
    ],
  ].filter(([earned]) => earned)
}

// Draw a single postcard for both the screen and the signed JPEG export.
function paint(page, entry, photo, ink, t, locale, medals) {
  const g = page.getContext('2d')
  const night = culture[entry.lang]
  const dark = '#0c3535',
    red = '#963729',
    brass = '#a06b2c',
    cream = '#fff0cc'
  const text = (value, x, y, size, color, width, align = 'left', font = '600 SIZEpx jost') => {
    g.font = font.replace('SIZE', size)
    g.textAlign = align
    g.fillStyle = color
    g.fillText(value, x, y, width)
  }
  const rule = (x, y, w, h = 2, color = brass) => {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  rule(0, 0, 1280, 920, cream)
  g.strokeStyle = brass
  for (const [a, b] of [
    [15, 4],
    [25, 1.5],
  ]) {
    g.lineWidth = b
    g.strokeRect(a, a, 1280 - a * 2, 920 - a * 2)
  }
  text('Fuchs!', 49, 100, 70, dark, 300, 'left', '400 SIZEpx limelight')
  text(
    night.city + '  ·  ' + (entry.outside ? t[34] : night.event),
    640,
    90,
    45,
    red,
    530,
    'center',
    'italic bold SIZEpx Georgia',
  )
  const date = new Date(entry.id)
  text(
    date.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' }),
    1226,
    76,
    33,
    dark,
    295,
    'right',
  )
  text(date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }), 1226, 111, 25, brass, 280, 'right')

  // Keep the entire scene, including the two halves of a portrait split-screen.
  const box = [50, 135, 778, 500]
  rule(...box, dark)
  const scale = Math.min(box[2] / photo.width, box[3] / photo.height)
  const w = photo.width * scale,
    h = photo.height * scale
  g.drawImage(photo, 439 - w / 2, 385 - h / 2, w, h)
  g.strokeStyle = brass
  g.lineWidth = 2
  g.strokeRect(45, 130, 788, 510)
  for (const [x, y, a, b] of [
    [48, 133, 1, 1],
    [830, 133, -1, 1],
    [48, 637, 1, -1],
    [830, 637, -1, -1],
  ]) {
    g.fillStyle = brass
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + a * 44, y)
    g.lineTo(x, y + b * 44)
    g.fill()
  }

  rule(858, 132, 370, 133, dark)
  text(entry.score, 1043, 214, 77, '#ffcd72', 335, 'center', '400 SIZEpx limelight')
  text(t[28], 1043, 250, 27, cream, 320, 'center')
  const stats = [
    [t.guests, entry.served],
    [t.streak, entry.best],
    [t[29], entry.miss],
  ]
  stats.forEach(([label, value], i) => {
    const y = 316 + i * 58
    text(label, 860, y, 32, dark, 270)
    text(value, 1225, y, 38, red, 80, 'right')
    rule(860, y + 14, 365, 1)
  })
  entry.team.forEach((p, i) => {
    const y = 516 + i * 65
    text(p.name || night.novice + ' ' + (i + 1), 860, y, 34, dark, 257)
    text('★ ' + p.points, 1225, y, 30, brass, 112, 'right')
  })

  rule(50, 669, 1178)
  for (let i = 0; i < 3; i++) rule(52, 741 + i * 60, 768, 1, '#c7af84')
  if (ink) g.drawImage(ink, 50, 680, 770, 198)
  else text(night.toast, 433, 788, 54, red, 736, 'center', 'italic SIZEpx Georgia')
  rule(840, 695, 2, 170)
  const medalsY = 758
  medals.forEach(([, glyph], i) => {
    const x = 1045 + (i - (medals.length - 1) / 2) * 70
    g.fillStyle = red
    g.fillRect(x - 18, medalsY + 10, 36, 45)
    for (const [r, color] of [
      [34, brass],
      [30, '#f3c464'],
      [25, dark],
    ]) {
      g.fillStyle = color
      g.beginPath()
      g.arc(x, medalsY, r, 0, Math.PI * 2)
      g.fill()
    }
    text(glyph, x, medalsY + 9, 27, '#ffe2a1', 44, 'center')
  })
  text(night.house, 1044, medals.length ? 855 : 792, 34, red, 350, 'center', 'italic bold SIZEpx Georgia')
}

// Raw pen movements stay in memory. Persist just a transparent print of the page.
function guestbook({ root, entry, t, tr, back, save, error }) {
  const stage = canvas(924, 238, 'signature')
  stage.setAttribute('aria-label', tr('Draw here|Hier zeichnen|Narysuj tutaj|Zīmē šeit|Joonista siia'))
  const ctx = stage.getContext('2d')
  ctx.lineWidth = 5.2
  ctx.lineCap = ctx.lineJoin = 'round'
  let active,
    color = inks[0],
    dirty = !!entry.ink
  const undo = []
  const tools = element('div', 'album-tools')
  const palette = element('div', 'album-tools')
  const labels = tr(
    'Blue,Red,Green|Blau,Rot,Grün|Niebieski,Czerwony,Zielony|Zils,Sarkans,Zaļš|Sinine,Punane,Roheline',
  ).split(',')
  for (const [i, ink] of inks.entries()) {
    const pen = action(
      '',
      () => {
        color = ink
        for (const b of palette.children) b.setAttribute('aria-pressed', String(b === pen))
      },
      'pen',
    )
    pen.style.setProperty('--ink-color', ink)
    pen.setAttribute('aria-label', labels[i])
    pen.setAttribute('aria-pressed', String(ink === color))
    palette.append(pen)
  }
  const reverse = action('↶ ' + tr('Undo|Zurück|Cofnij|Atsaukt|Võta tagasi'), () => {
    const prev = undo.pop()
    if (!prev) return
    dirty = prev.dirty
    ctx.putImageData(prev.pixels, 0, 0)
    reverse.disabled = !undo.length
  })
  reverse.disabled = true
  const remember = () => {
    if (undo.length >= 10) undo.shift()
    undo.push({ pixels: ctx.getImageData(0, 0, stage.width, stage.height), dirty })
    reverse.disabled = false
  }
  const clear = action(tr('Clear|Leeren|Wyczyść|Notīrīt|Tühjenda'), () => {
    remember()
    ctx.clearRect(0, 0, stage.width, stage.height)
    dirty = false
  })
  const commit = action(
    t.save,
    () => {
      const ink = dirty ? stage.toDataURL('image/png') : ''
      if (ink.length > 116000)
        return error(
          tr(
            'Drawing too large|Zeichnung zu groß|Za duży rysunek|Zīmējums ir pārāk liels|Joonistus on liiga suur',
          ),
        )
      save(ink)
    },
    'primary',
  )
  const draw = (ev) => {
    const bounds = stage.getBoundingClientRect()
    const x = ((ev.clientX - bounds.left) * stage.width) / bounds.width
    const y = ((ev.clientY - bounds.top) * stage.height) / bounds.height
    ctx.lineTo(x, y)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x, y)
  }
  stage.onpointerdown = (ev) => {
    if (active != null || ev.button !== 0) return
    active = ev.pointerId
    stage.setPointerCapture(active)
    remember()
    ctx.strokeStyle = color
    dirty = true
    ctx.beginPath()
    draw(ev)
    draw(ev) // A single tap also leaves an ink dot.
  }
  stage.onpointermove = (ev) => {
    if (ev.pointerId === active) draw(ev)
  }
  stage.onpointerup =
    stage.onpointercancel =
    stage.onlostpointercapture =
      (ev) => {
        if (ev.pointerId === active) active = null
      }
  tools.append(commit, action(t.cancel, back), reverse, clear)
  const board = element('div', 'page-sign')
  board.append(palette, stage, tools)
  root.replaceChildren(board)
  if (entry.ink) {
    board.inert = true
    image(entry.ink)
      .then((img) => ctx.drawImage(img, 0, 0))
      .catch(() => error(t[32]))
      .finally(() => {
        board.inert = false
      })
  }
}

export function album({ panel, t, c, result }) {
  const lang = Object.keys(culture).find((code) => culture[code] === c) || 'en'
  const locale = ['en', 'de', 'pl', 'lv', 'et'].indexOf(lang)
  const tr = (line) => line.split('|')[locale]
  const sign = tr(
    'Sign the guestbook|Ins Gästebuch schreiben|Wpis do księgi gości|Parakstīt viesu grāmatu|Kirjuta külalisteraamatusse',
  )
  const note = tr(
    'Last 8 completed shifts on this device|Die letzten 8 abgeschlossenen Runden auf diesem Gerät|Ostatnie 8 ukończonych rund na tym urządzeniu|Pēdējie 8 pabeigtie raundi šajā ierīcē|Viimased 8 lõpetatud vooru selles seadmes',
  )
  const empty = tr(
    'Finish a round to collect your first postcard.|Beende eine Runde für deine erste Postkarte.|Ukończ rundę, aby zdobyć pierwszą pocztówkę.|Pabeidz raundu, lai iegūtu pirmo pastkarti.|Lõpeta voor, et saada esimene postkaart.',
  )
  const aside = element('div', 'album')
  const issue = element('div', 'album-issue')
  const root = element('div', 'album-body')
  issue.setAttribute('role', 'alert')
  aside.append(issue, root)
  panel.append(aside)
  const error = (msg) => {
    issue.textContent = msg
  }
  let cards = []
  let transient
  try {
    cards = read()
  } catch {
    error(t.storage)
  }

  function store(update) {
    try {
      // Merge against the latest copy if two local tabs have finished a round.
      const next = update(read()).slice(0, capacity)
      const json = JSON.stringify(next)
      if (json.length > 2600000) throw Error()
      localStorage.setItem(key, json)
      cards = next
      issue.textContent = ''
      return true
    } catch {
      error(t.storage)
      return false
    }
  }

  function display(card) {
    root.replaceChildren()
    if (!card) {
      const icon = element('img', 'empty-book')
      icon.src = './assets/icons/album.webp'
      icon.alt = ''
      root.append(icon, element('p', '', empty))
      return
    }
    const all = transient ? [transient, ...cards] : cards
    const page = canvas(1280, 920, 'print')
    const medals = awards(card, tr)
    const stats = [
      t[28] + ' ' + card.score,
      t.guests + ' ' + card.served,
      t.streak + ' ' + card.best,
      t[29] + ' ' + card.miss,
    ]
    const date = new Date(card.id).toLocaleDateString(lang)
    page.setAttribute('role', 'img')
    page.setAttribute(
      'aria-label',
      [
        t.photo,
        date,
        ...stats,
        ...card.team.map((p, i) => (p.name || c.novice + ' ' + (i + 1)) + ' ' + p.points),
      ].join(', '),
    )
    const bar = element('div', 'album-tools')
    const download = action('↓ ' + t.photo, () => {
      try {
        const a = element('a')
        a.download = 'Fuchs-' + card.id + '.jpg'
        a.href = page.toDataURL('image/jpeg', 0.93)
        a.click()
      } catch {
        error(t[32])
      }
    })
    download.disabled = true
    const back = () => display(card)
    bar.append(
      action(
        sign,
        () =>
          guestbook({
            root,
            entry: card,
            t,
            tr,
            back,
            error,
            save: (ink) => {
              card.ink = ink
              if (card !== transient) {
                store((list) => {
                  const found = list.find((x) => x.id === card.id)
                  if (!found) throw Error()
                  found.ink = ink
                  return list
                })
              }
              back()
            },
          }),
        'primary',
      ),
      download,
    )
    if (card !== transient)
      bar.append(
        action(t.remove, () => {
          bar.replaceChildren(
            element('b', '', t.remove + '?'),
            action(t.cancel, back),
            action(
              t.remove,
              () => {
                if (store((list) => list.filter((x) => x.id !== card.id))) display(transient || cards[0])
              },
              'remove-print',
            ),
          )
        }),
      )
    root.append(page, bar)
    if (medals.length) {
      const tags = element('div', 'album-awards')
      for (const [, glyph, caption] of medals) {
        const badge = element('span')
        badge.append(element('b', '', glyph), document.createTextNode(caption))
        tags.append(badge)
      }
      root.append(tags)
    }
    const small = element('div', 'album-stats', stats.join('  ·  '))
    root.append(small)
    if (all.length > 1) {
      const strip = element('div', 'prints')
      for (const row of all) {
        const b = action('', () => display(row))
        const thumb = element('img')
        thumb.alt = ''
        thumb.src = row.picture
        thumb.loading = 'lazy'
        b.setAttribute('aria-label', new Date(row.id).toLocaleString(lang) + ' · ' + t[28] + ' ' + row.score)
        b.setAttribute('aria-pressed', String(card === row))
        b.append(thumb, element('span', '', '★ ' + row.score))
        strip.append(b)
      }
      root.append(strip)
      const current = strip.children[all.indexOf(card)]
      if (current) strip.scrollLeft = current.offsetLeft - strip.offsetLeft
    }
    root.append(
      element(
        'small',
        '',
        card === transient
          ? tr(
              'Not saved. Download to keep this postcard.|Nicht gespeichert. Lade die Postkarte herunter, um sie zu behalten.|Nie zapisano. Pobierz pocztówkę na pamiątkę.|Nav saglabāts. Lejupielādē pastkarti, lai to paturētu.|Salvestamata. Laadi postkaart alla, et see alles hoida.',
            )
          : note,
      ),
    )
    Promise.all([
      image(card.picture),
      card.ink ? image(card.ink) : null,
      document.fonts.load('400 70px limelight').catch(() => {}),
      document.fonts.load('600 32px jost', t.streak + card.team.map((p) => p.name).join('')).catch(() => {}),
    ])
      .then(([photo, ink]) => {
        if (!root.contains(page)) return
        paint(page, card, photo, ink, t, lang, medals)
        download.disabled = false
      })
      .catch(() => {
        if (root.contains(page)) error(t[32])
      })
  }

  if (!result) return display(cards[0])
  const { s, picture, team } = result
  const id = stamps.get(s) || Date.now()
  stamps.set(s, id)
  const previous = cards.find((row) => row.id === id)
  if (previous) return display(previous)
  if (typeof picture !== 'string' || !picture.startsWith('data:image/jpeg;base64,')) {
    error(t[32])
    return display(cards[0])
  }
  root.append(element('span', '', t.photo + ' …'))
  image(picture)
    .then((photo) => {
      const entry = {
        id,
        lang,
        picture: compact(photo),
        ink: '',
        outside: !!s.outside,
        score: s.score,
        served: s.served,
        best: s.best,
        miss: s.miss,
        songs: s.songs,
        perfect: s.players.reduce((sum, p) => sum + p.perfect, 0),
        team: s.players.map((p, i) => ({ name: team[i].name, points: p.points })),
      }
      if (s.time > 0 || !store((list) => [entry, ...list.filter((row) => row.id !== id)])) transient = entry
      display(entry)
    })
    .catch(() => error(t[32]))
}
