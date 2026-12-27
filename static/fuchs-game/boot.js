const params = new URLSearchParams(location.search)
if (params.has('split') && self === top) {
  const { split } = await import('./split.js')
  split()
} else {
  await import('./game.js')
}
