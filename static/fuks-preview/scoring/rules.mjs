// Gameplay randomness is addressed by opportunity, not by call order. Asking
// again while a guest is busy must not redraw the next offer. Art, idle chatter
// and music variations can keep using Math.random without changing a replay.
export function newSeed() {
  const values = new Uint32Array(1)
  if (globalThis.crypto?.getRandomValues) return globalThis.crypto.getRandomValues(values)[0]
  return Math.floor(Math.random() * 4294967296)
}

export function draw(n, domain, opportunity, part = 0) {
  let x = n.seed
  for (let i = 0; i < domain.length; i++) x = Math.imul(x ^ domain.charCodeAt(i), 16777619)
  x = Math.imul(x ^ opportunity, 0x9e3779b1) ^ Math.imul(part, 0x85ebca77)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

export function choose(n, domain, opportunity, items, part = 0) {
  return items[Math.floor(draw(n, domain, opportunity, part) * items.length)]
}

// Use only when an event actually begins. Order, song and guest opportunities
// already have stable indices in the model and don't need mutable counters.
export function nextOpportunity(n, domain) {
  const index = n.opportunities[domain] || 0
  n.opportunities[domain] = index + 1
  return index
}

export function shuffle(items, n, domain, opportunity) {
  const values = items.slice()
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(draw(n, domain, opportunity, i) * (i + 1))
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  return values
}
