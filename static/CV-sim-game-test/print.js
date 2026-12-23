import { points } from './moments.mjs'

async function load(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

let lettering
function ready() {
  return (lettering ??= Promise.all([
    load('./assets/dekiel.svg'),
    load('./assets/cyrkiel.svg'),
    document.fonts.load('400 64px limelight', 'ŚĄAB'),
    document.fonts.load('600 40px jost', 'Złapano'),
    document.fonts.load('800 40px jost', 'PÓŁNOC'),
  ]))
}

// The same print goes on the end screen, in the album and into the file.
// Original photos keep the full viewfinder area, even on a portrait phone.
export async function printCard(card, src, original = false) {
  const canvas = document.createElement('canvas')
  const ink = '#102f2e',
    rust = '#b73d24',
    cream = '#fff4dc'
  const [[cap, cypher], picture] = await Promise.all([ready(), src ? load(src) : null])
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', [card.title, card.line, points(card.score), card.dare].join(' '))
  const ctx = canvas.getContext('2d')
  if (original && picture) {
    canvas.width = picture.naturalWidth
    canvas.height = picture.naturalHeight
    ctx.drawImage(picture, 0, 0)
    return canvas
  }
  canvas.width = 1080
  canvas.height = 1260
  function rect(x, y, w, h, fill) {
    ctx.fillStyle = fill
    ctx.fillRect(x, y, w, h)
  }
  function type(text, x, y, size, color, weight = 600, width = 990, align = 'left') {
    ctx.fillStyle = color
    ctx.textAlign = align
    do {
      ctx.font = weight === 'deco' ? size + 'px limelight' : weight + ' ' + size + 'px jost'
      size--
    } while (size > 20 && ctx.measureText(text).width > width)
    ctx.fillText(text, x, y, width)
  }
  rect(0, 0, 1080, 1260, cream)
  const w = 994,
    h = 797
  if (picture) {
    const scale = Math.max(w / picture.width, h / picture.height)
    const sw = w / scale,
      sh = h / scale
    ctx.drawImage(picture, (picture.width - sw) / 2, (picture.height - sh) * 0.47, sw, sh, 43, 43, w, h)
  } else {
    rect(43, 43, w, h, ink)
    ctx.drawImage(cap, 180, 185, 720, 493)
  }
  // An inked date tab and a cyrkiel postmark on the margin.
  rect(43, 43, 184, 78, ink)
  type(card.clock, 135, 99, 48, cream, 600, 160, 'center')
  ctx.save()
  ctx.translate(922, 864)
  ctx.rotate(-0.18)
  ctx.fillStyle = cream
  ctx.strokeStyle = rust
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(0, 0, 103, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, 92, 0, Math.PI * 2)
  ctx.stroke()
  ctx.drawImage(cypher, -83, -83, 166, 166)
  ctx.restore()
  type(card.title, 46, 948, 83, ink, 'deco', 760)
  type(card.line, 48, 1015, 42, ink, 600, 980)
  rect(48, 1051, 985, 3, ink)
  type(points(card.score), 48, 1127, 59, rust, 800, 404)
  type(card.dare, 1033, 1124, 41, ink, 600, 545, 'right')
  ctx.drawImage(cap, 39, 1159, 106, 73)
  type('Czarny Konwent', 161, 1196, 39, ink, 'deco', 435)
  type('PIERWSZA KNAJPA', 161, 1228, 26, ink, 600, 435)
  type(card.code ? 'WIECZÓR  ' + card.code : 'POCZTÓWKI Z KNAJPY', 1031, 1209, 32, ink, 800, 425, 'right')
  return canvas
}

export function asFile(canvas, card, original) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('PNG encoding failed'))
        return
      }
      const filename =
        'czarny-konwent-pierwsza-knajpa-' +
        (original ? 'zdjecie-' : '') +
        card.key
          .toLowerCase()
          .replace(/[^\p{L}0-9]+/gu, '-')
          .replace(/-$/, '') +
        '-' +
        card.clock.replace(':', '') +
        '.png'
      resolve(new File([blob], filename, { type: 'image/png' }))
    }, 'image/png')
  })
}

export function canSend(file) {
  try {
    return !!navigator.share && !!navigator.canShare?.({ files: [file] })
  } catch {
    return false
  }
}

export function download(file) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
