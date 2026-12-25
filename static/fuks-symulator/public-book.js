import { compactInk, validDrawing } from './guestbook.mjs'
import { sheetRequest, submissionId } from './ranking.js'

// The previous deployment serves scores on every GET. Never show a publish
// button until the script explicitly confirms it handles guestbook requests.
let check
let retryAfter = 0
export function available() {
  if (Date.now() < retryAfter) return false
  check ??= sheetRequest('?book=1&check=1')
    .then(data => data.book === 1 && data.ready === true)
    .catch(() => false)
    .then(ready => {
      if (!ready) {
        retryAfter = Date.now() + 60000
        check = null
      }
      return ready
    })
  return check
}

const batches = new Map()
let revision = 0

export async function publish(page, prompt, side) {
  const ink = compactInk(page.signed)
  if (!ink) throw new Error('size')
  page.id ??= submissionId()
  const data = await sheetRequest('', { book: 1, prompt, side, id: page.id, ink: JSON.stringify(ink) })
  if (data.book !== 1 || data.saved !== true) throw new Error()
  revision++
  batches.clear()
}

export async function readBatch(cursor) {
  const batch = batches.get(cursor)
  if (batch && Date.now() - batch.time < 60000) return batch
  const started = revision
  const data = await sheetRequest('?book=1' + (cursor ? '&before=' + cursor : ''))
  const { entries, before } = data
  if (data.book !== 1 || !Array.isArray(entries) || entries.length > 6 ||
      !Number.isSafeInteger(before) || before < 0 || (cursor && before >= cursor)) throw new Error()
  const result = { entries: entries.filter(validDrawing), before, time: Date.now() }
  if (started === revision) {
    batches.set(cursor, result)
    if (batches.size > 3) batches.delete(batches.keys().next().value)
  }
  return result
}

// Reconstruct only the drawing currently on screen. A one-point path is a dot.
export function paths(ink) {
  return ink.map(line => {
    const path = new Path2D()
    const x = line[0] % 1024, y = Math.floor(line[0] / 1024)
    path.moveTo(x, y)
    if (line.length === 1) path.lineTo(x + 0.01, y)
    for (let i = 1; i < line.length; i++) path.lineTo(line[i] % 1024, Math.floor(line[i] / 1024))
    return { path }
  })
}
