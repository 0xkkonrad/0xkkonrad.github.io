const params = new URLSearchParams(location.search)
if (params.has('split') && !params.has('seat')) {
  const { split } = await import('./split.js')
  split()
} else {
  await import('./game.js')
}
