import { songsById } from './songbook.mjs'

export function songURL(id) {
  const song = songsById.get(id)
  if (!song) throw new RangeError('Unknown song')
  return song.recording ? './assets/local-songs/' + song.recording + '.mp3' : './assets/clips/' + id + '.mp3'
}
