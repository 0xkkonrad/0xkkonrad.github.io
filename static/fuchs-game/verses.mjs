import { shuffle } from './rules.mjs'

import { songsById } from './songbook.mjs'

const lines = Object.fromEntries([...songsById].map(([id, song]) => [id, song.lyrics.split('\n')]))

export function openingLines(id) {
  return lines[id].slice(0, 2)
}

export function nextVerse(id, n = { seed: 0, asked: 0 }) {
  const [prompt, ...options] = lines[id]
  const choices = shuffle(options, n, 'verse', n.asked)
  return { prompt, choices, correct: choices.indexOf(options[0]), active: true }
}
