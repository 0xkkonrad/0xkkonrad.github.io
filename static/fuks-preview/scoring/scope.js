// Loaded only on loopback with ?director=1. Never writes to the simulation.
export function createScope() {
  const panel = document.createElement('aside')
  Object.assign(panel.style, {
    position: 'fixed',
    top: '19%',
    left: '10px',
    background: '#061d21f2',
    color: '#fff2d6',
    padding: '12px',
    zIndex: 5,
    font: '600 14px/1.35 jost',
    pointerEvents: 'none',
    maxWidth: '94vw',
  })
  const title = document.createElement('strong')
  const history = document.createElement('div')
  const graph = document.createElement('canvas')
  graph.width = 288
  graph.height = 80
  graph.style.display = 'block'
  const ctx = graph.getContext('2d')
  panel.append(title, graph, history)
  document.getElementById('hud').append(panel)
  let current,
    next = 0
  return (n) => {
    if (current !== n) {
      current = n
      next = 0
      ctx.clearRect(0, 0, 288, 80)
    }
    if (n.t < next) return
    next = n.t + 0.25
    const d = n.director
    title.textContent = d.state + '   ·   obciążenie ' + Math.round(100 * d.heat) + '%'
    ctx.drawImage(graph, -1, 0)
    ctx.clearRect(287, 0, 1, 80)
    ctx.fillStyle = d.heat > 0.7 ? '#ff9279' : '#79f4be'
    ctx.fillRect(287, 80, 1, -Math.ceil(78 * d.heat))
    ctx.fillStyle = '#ffcc72'
    ctx.fillRect(287, 78 - Math.round(78 * d.tempo(n)), 1, 2)
    ctx.fillStyle = '#afe2ff'
    ctx.fillRect(287, 78 - Math.round(78 * d.intensity), 1, 2)
    history.style.whiteSpace = 'pre-line'
    history.textContent = [
      'Tempo ' + Math.round(100 * d.tempo(n)) + '% · Forma ' + Math.round(100 * d.service.form) + '%',
      'Złoto · tempo   Błękit · napięcie',
      ...d.history.slice(-4).map((h) => Math.round(h.at) + ' s · ' + h.reason),
    ].join('\n')
  }
}
