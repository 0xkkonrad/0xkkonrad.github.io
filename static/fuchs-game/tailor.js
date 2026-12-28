import * as T from './vendor/three.module.min.js'
import { bake, ball, group, person, rod, sides } from './models.js'

// Each pair shares one offscreen WebGL context. A copied frame leaves the
// visible canvas reusable even if the lobby is closed and opened again.
let renderer, material, clients = 0

function draw(canvas, context, scene, camera) {
  const { width, height } = canvas
  const source = renderer.domElement
  if (source.width < width || source.height < height)
    renderer.setSize(Math.max(width, source.width), Math.max(height, source.height), false)
  renderer.setViewport(0, 0, width, height)
  renderer.render(scene, camera)
  context.globalCompositeOperation = 'copy'
  context.drawImage(source, 0, source.height - height, width, height, 0, 0, width, height)
}

function bust(scene, seat, preview) {
  const rig = person(scene, 9, seat ? 'runner' : 'hero', preview)
  const { body, suit, hat } = rig
  // In play the articulated arms are attached separately by the movement rig.
  const sleeves = group(body)
  for (const s of sides) {
    ball(sleeves, suit, s * 0.304, 1.26, 0, 0.109)
    rod(sleeves, suit, [s * 0.304, 1.26, 0], [s * 0.41, 0.75, 0.035], 0.108, 0.087)
  }
  bake(sleeves)
  body.traverse(node => {
    if (!node.isMesh) return
    // Isolate these portraits from late candlelight and the double-vision pass.
    if (!material) {
      material = node.material.clone()
      material.uniforms.screenPass.value = true
      material.uniforms.candlelight.value.set(1, 1, 1)
    }
    node.material = material
  })
  return { ...rig, tilt: hat.rotation.z, rest: hat.position.y }
}

function pose({ body, head, eyes, hat, mouth, tilt, rest }, seat, time, age) {
  const side = seat ? -1 : 1
  const beat = time * 1.85
  // Dip the brim, spring back with a grin, let the hat settle a beat later.
  const pulse = (start, length) => age > start && age < start + length
    ? Math.sin(Math.PI * (age - start) / length) ** 2 : 0
  const nod = pulse(0, 0.42), bounce = pulse(0.18, 0.49), lift = pulse(0.29, 0.51)
  const grin = pulse(0.08, 0.94)
  body.position.y = 0.009 * Math.sin(beat) - 0.025 * nod + 0.021 * bounce
  body.rotation.y = side * (0.17 + 0.038 * Math.sin(beat * 0.63))
  head.rotation.set(
    -0.07 + 0.023 * Math.cos(beat) + 0.32 * nod - 0.12 * bounce,
    side * (0.092 + 0.104 * Math.sin(beat * 0.8) - 0.24 * grin),
    side * (0.04 * Math.sin(beat * 0.79) + 0.09 * bounce),
  )
  eyes.scale.y = 1 - 0.93 * Math.max(nod, Math.max(0, 1 - Math.abs(time % 3.94 - 3.7) / 0.11))
  mouth.scale.set(1 + 0.37 * grin, 1 + 0.85 * grin, 1)
  hat.position.y = rest + 0.051 * lift
  hat.rotation.z = tilt * (1 - lift) - side * 0.1 * lift
}

export function mountPortrait(canvas, profile, seat, design) {
  const context = canvas.getContext('2d')
  try {
    renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch {
    // Keep the form usable on a device with unavailable WebGL.
    return { update() {}, cheer() {}, dispose() {} }
  }
  clients++
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 8)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const start = performance.now()
  let actor, key, pending, frame, last = -Infinity, cheerAt = -Infinity
  let disposed = false, visible = true

  function release() {
    actor?.body.traverse(node => node.geometry?.dispose())
    scene.clear()
    actor = null
  }

  function paint(now) {
    frame = null
    if (disposed || !visible || !canvas.width || !canvas.height) return
    const reduced = motion.matches
    if (now - last >= 1000 / 30 || reduced) {
      if (pending) {
        release()
        actor = bust(scene, seat, pending)
        const height = actor.body.scale.y
        const centre = height * actor.head.position.y + (pending.design?.hat === 4 ? 0.065 : 0.015)
          + 0.29 * Math.max(0, height * actor.head.scale.y - 1)
        camera.position.set(0, centre + 0.52, 3)
        camera.lookAt(0, centre, 0)
        pending = null
      }
      const time = reduced ? 0 : (now - start) / 1000 + seat * 1.17
      pose(actor, seat, time, reduced ? Infinity : (now - cheerAt) / 1000)
      draw(canvas, context, scene, camera)
      last = now
    }
    if (!reduced) frame = requestAnimationFrame(paint)
  }

  function refresh() {
    last = -Infinity
    if (frame == null && !disposed) frame = requestAnimationFrame(paint)
  }

  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    const scale = Math.min(512 / Math.max(width, height), Math.max(1.5, devicePixelRatio))
    if (canvas.width !== Math.round(width * scale)) canvas.width = Math.round(width * scale)
    if (canvas.height !== Math.round(height * scale)) canvas.height = Math.round(height * scale)
    if (!width || !height) return
    const aspect = width / height
    camera.top = Math.max(0.57, 0.5 / aspect)
    camera.right = camera.top * aspect
    camera.bottom = -camera.top
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    refresh()
  }

  function update(profile, design) {
    if (disposed) return
    const next = design ? JSON.stringify([profile?.id, profile?.jacket, profile?.hair, profile?.tie,
      profile?.beard, profile?.glasses, design.hat, design.colors]) : 'FUKS'
    if (key === next) return
    key = next
    // Dragging a colour picker can generate many changes between two frames.
    pending = { profile, design }
    refresh()
  }

  const size = new ResizeObserver(resize)
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) refresh()
  })
  size.observe(canvas)
  view.observe(canvas)
  motion.addEventListener('change', refresh)
  update(profile, design)
  resize()
  return {
    update,
    cheer() {
      cheerAt = performance.now()
      refresh()
    },
    dispose() {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(frame)
      size.disconnect()
      view.disconnect()
      motion.removeEventListener('change', refresh)
      release()
      context.clearRect(0, 0, canvas.width, canvas.height)
      if (!--clients) {
        material?.dispose()
        renderer.dispose()
        renderer.forceContextLoss()
        material = renderer = null
      }
    },
  }
}
