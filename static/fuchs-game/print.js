import { edition } from './edition.js'
async function load(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

// The same print goes on the end screen, in the album and into the file.
// Original photos keep the full viewfinder area, even on a portrait phone.
export async function printCard(card, src, original = false) {
  const canvas = document.createElement('canvas')
  const picture = src ? await load(src) : null
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', card.title)
  const ctx = canvas.getContext('2d')
  if (original && picture) {
    canvas.width = picture.naturalWidth
    canvas.height = picture.naturalHeight
    ctx.drawImage(picture, 0, 0)
    return canvas
  }
  canvas.width = 1080
  canvas.height = 1260
  ctx.fillStyle = '#fff4dc'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const w = 994, h = 994
  if (picture) {
    if (card.category === 'Księga gości') {
      // A signature at the edge of the page belongs in the export too.
      const scale = Math.min(w / picture.width, h / picture.height)
      const width = picture.width * scale, height = picture.height * scale
      ctx.drawImage(picture, 43 + (w - width) / 2, 43 + (h - height) / 2, width, height)
    } else {
      const scale = Math.max(w / picture.width, h / picture.height)
      const sw = w / scale, sh = h / scale
      ctx.drawImage(picture, (picture.width - sw) / 2, (picture.height - sh) * 0.47, sw, sh, 43, 43, w, h)
    }
  } else {
    ctx.drawImage(await load('./assets/dekiel.svg'), 180, 277, 720, 493)
  }
  return canvas
}

export function asFile(canvas, card, original) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('PNG encoding failed'))
        return
      }
      const key = original ? card.key.replace(/^photo-/, '') : card.key
      const filename =
        'fuchs-' +
        (original ? edition.lang === 'pl' ? 'zdjecie-' : 'photo-' : '') +
        key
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
