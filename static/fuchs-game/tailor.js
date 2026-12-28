import * as T from './vendor/three.module.min.js'
import { addStandingPose, person } from './models.js'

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
  if (canvas===source) return
  context.globalCompositeOperation = 'copy'
  context.drawImage(source, 0, source.height - height, width, height, 0, 0, width, height)
}

function bust(scene, seat, preview) {
  const rig = person(scene, 9, seat ? 'runner' : 'hero', preview)
  const { body, hat } = rig
  const stance = addStandingPose(rig)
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
  const bounds = new T.Box3().setFromObject(body)
  return { ...rig, ...stance, tilt: hat.rotation.z, rest: hat.position.y, top: bounds.max.y }
}

function pose({ body, head, eyes, hat, mouth, arms, tilt, rest }, seat, time, age, studioYaw) {
  const side = seat ? -1 : 1
  const beat = time * 1.85
  // Dip the brim, spring back with a grin, let the hat settle a beat later.
  const pulse = (start, length) => age > start && age < start + length
    ? Math.sin(Math.PI * (age - start) / length) ** 2 : 0
  const nod = pulse(0, 0.42), bounce = pulse(0.18, 0.49), lift = pulse(0.29, 0.51)
  const grin = pulse(0.08, 0.94)
  const standing = studioYaw != null
  for (const [i, arm] of arms.entries()) {
    arm.rotation.x = 0.04 * Math.cos(beat + i * Math.PI) + (i ? 0 : -0.56 * lift)
  }
  body.position.y = standing ? 0 : 0.009 * Math.sin(beat) - 0.025 * nod + 0.021 * bounce
  body.rotation.y = standing ? studioYaw : side * (0.17 + 0.038 * Math.sin(beat * 0.63))
  head.rotation.set(
    -0.07 + 0.023 * Math.cos(beat) + 0.32 * nod - 0.12 * bounce,
    standing ? .041 * Math.sin(beat * .57) : side * (0.092 + 0.104 * Math.sin(beat * 0.8) - 0.24 * grin),
    side * (0.04 * Math.sin(beat * 0.79) + 0.09 * bounce),
  )
  eyes.scale.y = 1 - 0.93 * Math.max(nod, Math.max(0, 1 - Math.abs(time % 3.94 - 3.7) / 0.11))
  mouth.scale.set(1 + 0.37 * grin, 1 + 0.85 * grin, 1)
  hat.position.y = rest + 0.051 * lift
  hat.rotation.z = tilt * (1 - lift) - side * 0.1 * lift
}

export function mountPortrait(canvas, profile, seat, design, studio = false) {
  // A single, large stage paints directly into its own canvas. The small
  // side-by-side previews in the lobby use one shared offscreen context.
  const context = studio ? null : canvas.getContext('2d', { willReadFrequently:true })
  try {
    renderer ??= new T.WebGLRenderer({ ...(studio ? {canvas}:{}), alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch {
    // Keep the form usable on a device with unavailable WebGL.
    canvas.dataset.unavailable='true'
    return { update() {}, cheer() {}, turn() {}, focus() {}, dispose() {} }
  }
  clients++
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 8)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const start = performance.now()
  let view = 'body', targetYaw = -.15, yaw = targetYaw, cameraHeight, centreY, elevation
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
        pending = null
      }
      const time = reduced ? 0 : (now - start) / 1000 + seat * 1.17
      const age = reduced ? Infinity : (now - cheerAt) / 1000
      const faceY = actor.body.scale.y * actor.head.position.y
      const aspect = canvas.width / canvas.height
      const fromHead = Math.max(.39, actor.top - faceY)
      // Use the soles and the top of the selected hat to frame even a tall
      // Stürmer. For the cap angle, show the embroidery from above.
      const views = {
        body:[Math.max(1.02,actor.top * .49), Math.max(1.15,actor.top * .565, .61 / aspect), .105],
        face:[faceY + .025, Math.max(.555, fromHead + .046, .465 / aspect), .07],
        hair:[faceY - .045, Math.max(.64, fromHead + .12, .5 / aspect), .12],
        cap:[faceY + .135, Math.max(.49, .49 / aspect), .62],
        band:[faceY * .745, Math.max(.76, .64 / aspect), .079],
      }
      const [y,half,pitch] = studio ? views[view] : [faceY + .04, Math.max(.57, fromHead + .014, .5 / aspect), .167]
      const slide = (a,b) => a==null || reduced || !studio || Math.abs(b-a)<.0006 ? b : a+(b-a)*.32
      cameraHeight = slide(cameraHeight,half)
      centreY = slide(centreY,y)
      elevation = slide(elevation,pitch)
      yaw = slide(yaw,targetYaw)
      camera.top = cameraHeight
      camera.right = cameraHeight * aspect
      camera.bottom = -camera.top
      camera.left = -camera.right
      camera.updateProjectionMatrix()
      camera.position.set(0, centreY + 3*Math.sin(elevation), 3*Math.cos(elevation))
      camera.lookAt(0, centreY, 0)
      pose(actor, seat, time, age, studio ? yaw : null)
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
    const scale = Math.min((studio ? 1280 : 512) / Math.max(width, height), Math.max(1.5, devicePixelRatio))
    if (!width || !height) return
    const w=Math.round(width * scale), h=Math.round(height * scale)
    if (w !== canvas.width || h !== canvas.height) {
      if (studio) renderer.setSize(w,h,false)
      else {canvas.width=w; canvas.height=h}
    }
    refresh()
  }

  function update(profile, design, nextSeat = seat) {
    if (disposed) return
    seat = nextSeat
    const next = design ? JSON.stringify([seat, profile, design.hat, design.colors, design.crown, design.braid, design.emblem]) : 'classic'
    if (key === next) return
    key = next
    // Dragging a colour picker can generate many changes between two frames.
    pending = { profile, design }
    refresh()
  }

  const size = new ResizeObserver(resize)
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) refresh()
  })
  size.observe(canvas)
  observer.observe(canvas)
  motion.addEventListener('change', refresh)
  update(profile, design)
  resize()
  return {
    update,
    focus(next, angle = -.15) {
      view = next
      targetYaw = yaw + Math.atan2(Math.sin(angle - yaw), Math.cos(angle - yaw))
      refresh()
    },
    turn(step, immediate = false) {
      targetYaw += step
      if (immediate) yaw = targetYaw
      refresh()
    },
    cheer() {
      cheerAt = performance.now()
      refresh()
    },
    dispose() {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(frame)
      size.disconnect()
      observer.disconnect()
      motion.removeEventListener('change', refresh)
      release()
      context?.clearRect(0, 0, canvas.width, canvas.height)
      if (!--clients) {
        material?.dispose()
        renderer.dispose()
        renderer.forceContextLoss()
        material = renderer = null
      }
    },
  }
}
