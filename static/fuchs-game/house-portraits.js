import * as T from './vendor/three.module.min.js'
import { edition } from './edition.js'
import { defaultCast } from './config.js'
import { person } from './models.js'

// One pass before the opening frame, using the same guest rigs and camera
// angles as the original atlas. Never replace the artwork on classic.
export function housePortraits(renderer, players) {
  if (edition.classic || document.getElementById('house-portraits')) return
  const tile = 128, width = tile * 5, height = tile * 4
  const target = new T.WebGLRenderTarget(width, height)
  const previous = renderer.getRenderTarget()
  const autoClear = renderer.autoClear
  const clear = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha()
  const camera = new T.OrthographicCamera(-0.43, 0.43, 0.43, -0.43, 0.1, 12)
  const bytes = new Uint8Array(4 * width * height)
  // The runner occupies the one spare slot in the 18 guest portraits.
  const runner = person(new T.Group(), 9)
  try {
    renderer.autoClear = false
    renderer.setRenderTarget(target)
    renderer.setClearColor(0, 0)
    renderer.clear()
    for (const { body, head, id } of [...players, runner]) {
      const centre = 1.55 * body.scale.y + 0.078
      const angle = body.rotation.y + (id % 2 ? -0.13 : 0.105)
      const { x, z } = body.position
      camera.position.set(x + Math.sin(angle) * 2.8, centre + 0.61, z + Math.cos(angle) * 2.8)
      camera.lookAt(x, centre, z)
      camera.zoom = 1 / Math.max(1, body.scale.y * head.scale.y)
      camera.updateProjectionMatrix()
      target.viewport.set((id % 5) * tile, height - (1 + Math.floor(id / 5)) * tile, tile, tile)
      renderer.setRenderTarget(target)
      renderer.render(body, camera)
    }
    renderer.readRenderTargetPixels(target, 0, 0, width, height, bytes)
  } finally {
    renderer.autoClear = autoClear
    renderer.setRenderTarget(previous)
    renderer.setClearColor(clear, alpha)
    target.dispose()
    runner.body.traverse(node => {
      if (!node.isMesh) return
      node.geometry.dispose()
      if (node.material.uniforms?.bones) node.material.dispose()
    })
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const image = ctx.createImageData(width, height)
  for (let y = 0; y < height; y++) {
    image.data.set(bytes.subarray((height - y - 1) * width * 4, (height - y) * width * 4), y * width * 4)
  }
  ctx.putImageData(image, 0, 0)
  const style = document.createElement('style')
  style.id = 'house-portraits'
  const helper = (edition.cast ?? defaultCast)[1].id
  const [a,b,c] = edition.design.colors
  style.textContent = `
    .face, .market .m-face, .faces button span, #tickets .ticket.runner::before, #notice.runner::before {
      background-image: url("${canvas.toDataURL('image/webp', 0.94)}");
    }
    #tickets .ticket.runner::before, #notice.runner::before {
      background-position: ${(helper % 5) * 25}% ${Math.floor(helper / 5) * 100 / 3}%;
    }
    .elder path[fill="#076949"], .elder path[fill="#075439"] { fill: ${a}; }
    .elder path[fill="#0b7650"] { fill: ${a}; stroke: ${b}; filter: brightness(1.25); }
    .elder path[fill="#fff"], .elder path[fill="#dce8f1"] { fill: ${b}; }
    .elder path[fill="#79bff4"], .elder path[fill="#81bdef"] { fill: ${c}; }
    .elder image[href$="rozeta.svg"] { display: none; }`
  document.head.append(style)
}
