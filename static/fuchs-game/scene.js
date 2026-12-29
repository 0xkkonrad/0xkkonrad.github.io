import { housePortraits } from './house-portraits.js'
import { edition } from './edition.js'
import * as T from './vendor/three.module.min.js'
import { PI, screenPass, candlelight, group, bake, ball, cyl, rod, line, put, silver, sides } from './models.js'
import { hall } from './hall.js'
import { snowFlight } from './snow.js'
import { motion, smooth, view } from './motion.mjs'
import { fuks, helper } from './fuks.js'
import { gardenScene } from './garden.js'
import { ground } from './garden.mjs'
import { postcardCamera, printAspect } from './postcard-camera.js'
import { reactions } from './reactions.js'
import { guest, celebrate, accents, gardenGuests, closingShot } from './party.js'
import { guests, clamp, stations } from './map.mjs'
import { guides } from './guides.js'

import { glassware, liquidColor, porcelain, porcelainFoam } from './glassware.js'
import { recipes } from './service.mjs'
import { glance } from './staging.mjs'
import { pixelBudget } from './resolution.mjs'
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const V = T.Vector3
const amber = 0xe99118
const cream = 0xfff1cd

// The glass stays upright. Only the liquid mesh shears, with zero displacement at the base.
export function stein(parent) {
  const root = group(parent),
    shell = group(root)
  for (const height of [0.008, 0.335]) {
    const rim = new T.Mesh(new T.TorusGeometry(0.124, 0.008, 3, 12))
    rim.userData.tint = new T.Color(0xffefcf)
    put(shell, rim, 0, height, 0).rotation.x = PI / 2
  }
  for (const s of sides) rod(shell, 0xdedbcf, [s * 0.124, 0, 0], [s * 0.124, 0.33, 0], 0.004)
  line(
    shell,
    silver,
    [
      [0.104, 0.257, 0],
      [0.186, 0.245, 0],
      [0.193, 0.157, 0],
      [0.181, 0.091, 0],
      [0.11, 0.07, 0],
    ],
    0.02,
    10,
  )
  cyl(shell, 0xc3bb99, 0, 0.014, 0, 0.123, 0.122, 0.021, 16)
  bake(shell)
  const liquid = group(root)
  cyl(liquid, amber, 0, 0.157, 0, 0.119, 0.119, 0.309, 16)
  cyl(liquid, 0xb05a11, 0, 0.042, 0, 0.12, 0.12, 0.05, 16)
  for (let i = 0; i < 16; i++) {
    const r = group(liquid)
    r.rotation.y = (i * PI) / 8
    rod(r, i % 4 === 0 ? 0xffef99 : 0xffbc47, [0, 0.022, 0.119], [0, 0.3, 0.119], 0.0035)
    ball(r, cream, 0.014, 0.15 + 0.104 * Math.sin(i * 42), 0.118, 0.0048)
  }
  const foam = group(root)
  cyl(foam, cream, 0, 0.022, 0, 0.122, 0.122, 0.048, 16)
  for (let i = 0; i < 14; i++) {
    const a = (PI * i) / 7
    ball(foam, cream, Math.cos(a) * 0.091, 0.037, Math.sin(a) * 0.091, 0.033, 0.019 + 0.009 * Math.sin(i * 3), 0.038)
  }
  ball(foam, 0xfffcdb, 0, 0.044, 0, 0.095, 0.026, 0.094)
  bake(foam)
  bake(liquid)
  const beer = liquid.children.find((c) => c.isMesh)
  const cup = porcelain(root)
  const crown = porcelainFoam(root)
  let teacup
  const positions = beer.geometry.attributes.position
  positions.setUsage(T.DynamicDrawUsage)
  const rest = positions.array.slice()
  let previousX, previousZ, previousAmount
  function fill(m, yaw, side = 1) {
    const tea = m.kind === 'tea'
    if (tea && !teacup) {
      teacup = group(root)
      cyl(teacup, cream, 0, .13, 0, .17, .11, .23, 16)
      cyl(teacup, 0x185446, 0, .196, 0, .16, .15, .026, 16)
      cyl(teacup, amber, 0, .252, 0, .151, .151, .009, 16)
      line(teacup, cream, [[.13,.205,0],[.233,.212,0],[.243,.135,0],[.116,.075,0]], .019)
      bake(teacup)
    }
    if (teacup) teacup.visible = tea
    cup.visible = !!m.porcelain && !tea
    shell.visible = !tea && !cup.visible
    if (tea) { liquid.visible = foam.visible = crown.visible = false; return }
    const x = (m.sx * Math.cos(yaw) + m.sz * Math.sin(yaw)) * side
    const z = m.sz * Math.cos(yaw) - m.sx * Math.sin(yaw)
    const amount = m.fill
    liquidColor(beer, m.kind)
    liquid.visible = amount > 0.01
    foam.visible = liquid.visible && !cup.visible
    crown.visible = liquid.visible && cup.visible
    if (!liquid.visible) return
    if (previousX !== x || previousZ !== z || previousAmount !== amount) {
      previousX = x
      previousZ = z
      previousAmount = amount
      for (let i = 0; i < positions.count; i++) {
        const tilt = (x * rest[3 * i] + z * rest[3 * i + 2]) / 0.119
        positions.setY(i, rest[3 * i + 1] * clamp(amount + tilt, 0.02, 1.14))
      }
      positions.needsUpdate = true
    }
    // At a normal pour the head reaches the taller lip. Give the crown
    // room to spread over the edge only as the beer reaches the top.
    const head = cup.visible ? crown : foam
    liquid.scale.y = cup.visible ? 1.55 : 1
    head.position.y = amount * (cup.visible ? .48 : .305)
    head.rotation.set(-Math.atan(z * 2.35), 0, Math.atan(x * 2.35))
    if (cup.visible) crown.scale.setScalar(.28 + .72 * clamp((amount - .5) / .3))
    else foam.scale.y = m.head === 'flat' ? .12 : m.head === 'tall' ? 1.22 : .74
    head.scale.y += m.foam * 5
  }
  return { root, fill }
}
function doubleVision() {
  const target = new T.WebGLRenderTarget(1, 1)
  const screen = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const mat = new T.ShaderMaterial({
    uniforms: { tex: { value: target.texture }, time: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;
      uniform sampler2D tex;
      uniform float time;
      void main(){
        vec2 shift=vec2(.011+.006*sin(time*1.7),.006*cos(time));
        gl_FragColor=mix(texture2D(tex,v),texture2D(tex,v+shift),.22);
        #include <colorspace_fragment>
      }`,
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat))
  return { target, screen, lens, mat }
}

export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.038, 36)
  const animate = motion()
  let movement, garden
  const ghost = doubleVision()
  const frustum = new T.Frustum(),
    projection = new T.Matrix4(),
    bounds = new T.Sphere(new V(), 1.02)
  renderer.autoClear = false
  scene.add(camera)
  scene.background = new T.Color(0x152022)
  scene.fog = new T.FogExp2(0x29242a, 0.049)
  const { halos, taps, clockwork, cutaway, props } = hall(scene)
  const players = guests.map((g) => guest(scene, g))
  housePortraits(renderer, players)
  // The title borrows seat two's wave, never its place in the guest list.
  // The first order, ticket portrait and tutorial must still refer to the real guest.
  const host = edition.cast && guest(scene, guests[2], { profile: edition.cast[0], design: edition.design })
  const comedy = reactions(scene, players)
  const assistant = fuks(scene, stein, true)
  const runner = helper(scene, stein)
  const bursts = accents(scene)
  const showSnow = snowFlight(scene)
  const markers = new T.Group()
  scene.add(markers)
  const guide = guides(markers, reduced)
  const lead = fuks(scene, stein)
  let hero = lead
  const glasses = glassware(scene)
  const atTap = stein(scene)
  atTap.root.position.set(-0.32, 1.081, 9.58)
  atTap.root.rotation.y = PI
  const spare = []
  const drops = new T.InstancedMesh(new T.OctahedronGeometry(0.049, 0), new T.MeshBasicMaterial(), 180)
  drops.frustumCulled = false
  scene.add(drops)
  const matrix = new T.Matrix4()
  const streak = new T.Vector3(),
    stretch = new T.Vector3(),
    direction = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0)
  const color = new T.Color()
  // A colour buffer added later would switch the mesh to a new program mid-play.
  drops.setColorAt(0, color)
  const specks = new Float32Array(400 * 3)
  for (let i = 0; i < specks.length; i++) specks[i] = Math.random() * (i % 3 === 1 ? 3.3 : 12) - (i % 3 === 1 ? 0 : 6)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(specks, 3))
  const dust = put(
    scene,
    new T.Points(
      geo,
      new T.PointsMaterial({ color: 0xffdd94, size: 0.011, transparent: true, opacity: 0.43, depthWrite: false }),
    ),
  )
  const adapt = pixelBudget(640000, 185000)
  let time = 0,
    budget = 640000,
    lastState = null,
    lastLens = null,
    caller = null,
    lean = 0
  function resize() {
    camera.aspect = innerWidth / innerHeight
    const ratio = Math.min(1.25, devicePixelRatio, Math.sqrt(budget / (innerWidth * innerHeight)))
    // Resize the buffer once. setPixelRatio also reallocates the old viewport.
    renderer.setDrawingBufferSize(innerWidth, innerHeight, ratio)
  }
  function frame(dt, state, cursor, lens = null, trip = null) {
    lastState = state
    lastLens = lens
    if (state && dt > 0) {
      const next = adapt(dt, canvas.width * canvas.height)
      if (next !== budget) {
        budget = next
        resize()
      }
    }
    if (state?.outside) {
      garden ??= gardenScene(stein, reduced)
      garden.frame(dt, state, camera, lens)
      garden.guests ??= gardenGuests(garden.scene)
      garden.guests(state, dt, reduced)
      garden.snow ??= snowFlight(garden.scene)
      garden.snow(state)
      renderer.render(garden.scene, camera)
      return state.aim
    }
    camera.far = 36
    time += dt
    const t = state?.t || 0,
      p = state?.p
    const sway = reduced ? 0 : 1,
      drunk = state?.impairment || 0
    const portrait = camera.aspect < 0.97
    const ceremony = state?.closing >= 3
    // Swap the rigs with the camera when this browser controls the second runner.
    hero = state?.second ? assistant : lead
    hero.root.visible = !!p && !lens && !ceremony
    markers.visible = !lens && !state?.looking && !ceremony
    let fall = 0
    if (lens) {
      camera.position.set(lens.x, lens.y, lens.z)
      camera.rotation.set(lens.pitch, lens.yaw, 0, 'YXZ')
      camera.fov = lens.fov
      camera.near = 0.04
    } else if (p) {
      movement = animate(dt, state, reduced)
      fall = movement.fall
      hero.animate(state, movement, dt)
      if (movement.step >= 0 && state.phase === 'play') state.effect('step', movement.run, movement.step)
      const v = view(p, movement, camera.aspect)
      // The wall shot is already composed around the room.
      const nudge = glance(p, caller, movement.drinkTime < 0 ? lean : 0, -v.pitch)
      camera.position.set(v.x + nudge.x, v.y + nudge.y, v.z + nudge.z)
      camera.rotation.set(v.pitch, v.yaw, v.bank, 'YXZ')
      camera.fov = v.fov
      camera.near = v.near
      // The service lock already spans the final flourish. Use its last
      // beat for the toast, leaving the final collapse and reduced motion alone.
      if (!reduced && state.eks?.active && state.eks.perfect && !state.eks.last && t - state.perfectEksAt > 0.57) {
        camera.position.set(0.16, 1.81, -3.13)
        camera.lookAt(0.298, 1.687, -5.58)
        camera.fov = portrait ? 65 : 44
      }
    } else {
      camera.near = 0.038
      camera.position.set(...(portrait ? [1.73, 1.91, -1.77] : [2.85, 1.996, -3.07]))
      camera.lookAt(...(portrait ? [1.608, 0.749, -5.65] : [0.454, 1.369, -5.675]))
      camera.fov = portrait ? 53 : Math.max(41, 63 / camera.aspect)
      camera.rotateY(0.013 * Math.sin(time * 0.49) * sway)
    }
    if (state?.looking && !lens) {
      // Look out from the glass into the room. Keep the lens ahead of
      // the opaque frame even when the player approaches along the wall.
      camera.position.set(p.x + 1.27, 1.42, p.z)
      camera.lookAt(p.x, 1.21, p.z)
      // Frame both shoulders on a narrow phone. Leave room below the
      // lapels for the controls on a short, wide screen.
      camera.fov = Math.max(62, (360 / PI) * Math.atan(0.42 / camera.aspect))
      camera.near = 0.045
    }
    if (ceremony) closingShot(camera, state.closing, reduced)
    camera.updateProjectionMatrix()
    const wallTime = state?.elapsed ?? t
    clockwork.minute.rotation.z = (-wallTime * PI) / 30
    clockwork.hour.rotation.z = (-(7 + wallTime / 60) * PI) / 6
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    cutaway(p, camera, frustum, !!lens || ceremony)
    props(state, reduced)
    const shown = (obj) => {
      bounds.center.set(obj.x, 1.2, obj.z)
      return frustum.intersectsSphere(bounds)
    }
    if (state) {
      state.visible ??= new Set()
      state.visible.clear()
    }
    comedy.prepare(state, camera, sway)
    if (host) celebrate(host, guests[2], 2, null, time, dt, portrait, sway, !state)
    for (let i = 0; i < players.length; i++) {
      const g = state?.people[i] || guests[i]
      const visible = p ? g.present && shown(g) && (lens || p.z < 9 || camera.position.z < p.z) : !host && i === 2
      if (visible) {
        const actor = players[i]
        // Keep priority faces detailed and avoid swapping meshes as guests
        // sway across the distance threshold. Both meshes use the same pose.
        const near =
          ceremony ||
          lens ||
          actor.beat.cup ||
          actor.beat.wipe ||
          actor.beat.sing ||
          g.order ||
          state?.singer?.g === g ||
          g.blocking ||
          g.applaudUntil > t ||
          g.toastAt + 2 > t ||
          g.buzz > 1
        const reach = (budget < 410000 ? 1.6 : 2.38) + (actor.distant ? 0 : 0.45)
        actor.distant = !!p && !near && (g.x - p.x) ** 2 + (g.z - p.z) ** 2 > reach ** 2
        actor.setDistant(actor.distant)
      }
      celebrate(players[i], g, i, state, time, dt, portrait, sway, visible)
      if (state && visible && project(g, 1.5)) state.visible.add(i)
    }
    comedy.finish(state, camera, frustum, sway)
    runner(state, !!p && !ceremony && shown(state.helper), dt, reduced, state?.second ? lead : assistant)
    if (state) state.hover = cursor ? pick(state, cursor) : null
    const aim = lens ? null : state?.aim
    if (!lens) guide(state, aim, trip)
    glasses(state, reduced, hero)
    showSnow(state)
    if (!lens) bursts(state, players, reduced, movement)
    const nightfall = state ? smooth(state.ambience || 0) : 0
    candlelight.value.set(1 + 0.105 * nightfall, 1 - 0.09 * nightfall, 1 - 0.215 * nightfall)
    halos.uniforms.warmth.value = 1 + 0.36 * nightfall
    halos.uniforms.seconds.value = time
    dust.visible = budget > 320000
    dust.position.y = 0.095 * Math.sin(time * 0.45) * sway
    dust.rotation.y = time * 0.009 * sway
    const demo = state?.lesson?.demo
    const tapsOpen = state?.taps
    for (const tap of taps) {
      tap.root.visible = !!tapsOpen?.includes(tap.station)
      const stuck = state?.leak?.tap.id === tap.id && state.t - state.leak.at > 0.16
      tap.flow.visible = (demo && tap.id === 'light') || stuck || (state?.pouring >= 0 && !state.pourFix?.high && state.tapKind === tap.id)
      tap.handle.rotation.x = tap.flow.visible ? 0.8 : 0
    }
    atTap.root.visible = !!demo || state?.pouring >= 0
    if (atTap.root.visible) {
      atTap.root.position.x = (demo ? 0 : state.spout.x) - 0.32
      atTap.root.scale.x = -1
      atTap.fill(demo || state.pourTiming?.preview || state.hands[state.pouring], PI, -1)
    }
    let used = 0
    if (state) for (const item of state.loose) showMug(item, used++)
    for (let i = used; i < spare.length; i++) spare[i].root.visible = false
    drops.count = Math.min(180, state?.drops.length || 0)
    for (let i = 0; i < drops.count; i++) {
      const d = state.drops[i]
      streak.set(d.vx, d.vy, d.vz)
      stretch.set(1.15, 1.3 + streak.length() * 0.48, 1.15)
      direction.setFromUnitVectors(up, streak.normalize())
      // The oversized mugs sit wider than the simulation's collision circles.
      // Ease from the visible rim onto the ballistic path before impact.
      const offset = d.offset * (1 - smooth((t - d.born) / 0.16))
      matrix.compose(streak.set(d.x + offset * Math.cos(d.yaw), d.y, d.z + offset * Math.sin(d.yaw)), direction, stretch)
      drops.setColorAt(i, color.setHex(i % 4 ? recipes[d.kind || 'light'].color : 0xfff0cc))
      drops.setMatrixAt(i, matrix)
    }
    if (drops.count) drops.instanceMatrix.needsUpdate = drops.instanceColor.needsUpdate = true
    const double = !lens && !ceremony && drunk >= 3 && !reduced && !fall
    if (double) {
      ghost.target.setSize(Math.ceil(canvas.width * 0.72), Math.ceil(canvas.height * 0.72))
      renderer.setRenderTarget(ghost.target)
    }
    screenPass.value = !double
    renderer.render(scene, camera)
    if (double) {
      renderer.setRenderTarget(null)
      ghost.mat.uniforms.time.value = time
      renderer.render(ghost.screen, ghost.lens)
    }
    return aim
  }
  const compose = postcardCamera()
  function drawPostcard() {
    const n = lastState
    const portrait = compose(n)
    const field = new T.Frustum().setFromProjectionMatrix(
      projection.multiplyMatrices(portrait.projectionMatrix, portrait.matrixWorldInverse),
    )
    const extras = []
    try {
      cutaway(n.p, portrait, field, true)
      for (const [i, actor] of players.entries()) {
        if (!actor.body.visible && n.people[i].present) {
          extras.push(actor)
          actor.body.visible = true
        }
      }
      renderer.render(scene, portrait)
    } finally {
      for (const actor of extras) actor.body.visible = false
      cutaway(n.p, camera, frustum)
    }
  }
  // WebGL discards the drawing buffer after presentation. Render the
  // exposed frame synchronously, with world guides and double vision
  // disabled, so even deferred captures are clean. Spend pixels only
  // on the photo itself, regardless of the live frame's adaptive budget.
  function snapshot(longEdge = 1440, automatic = false) {
    if (renderer.getContext().isContextLost()) return null
    const exposed = lastState?.outside ? garden.scene : scene
    const show = markers.visible
    const live = screenPass.value
    try {
      markers.visible = false
      screenPass.value = true
      if (automatic) {
        renderer.setDrawingBufferSize(longEdge, Math.round(longEdge / printAspect), 1)
        drawPostcard()
      } else {
        renderer.setDrawingBufferSize(innerWidth, innerHeight, longEdge / Math.max(innerWidth, innerHeight))
        renderer.render(exposed, camera)
      }
      const image = canvas.toDataURL('image/jpeg', 0.89)
      return image.startsWith('data:image/jpeg') ? image : null
    } finally {
      markers.visible = show
      screenPass.value = live
      resize()
      if (live) renderer.render(exposed, camera)
      else renderer.render(ghost.screen, ghost.lens)
    }
  }
  // An album capture during service: one extra draw into a small target of its
  // own, then a readback and JPEG encode that finish after the frame. The sRGB
  // target encodes the linear colours, as the double-vision pass does.
  const film = new T.WebGLRenderTarget(1, 1, { colorSpace: T.SRGBColorSpace })
  const print = document.createElement('canvas')
  function develop(longEdge = 850) {
    const gl = renderer.getContext()
    if (gl.isContextLost()) return Promise.resolve(null)
    const width = longEdge, height = Math.round(longEdge / printAspect)
    const show = markers.visible
    const live = screenPass.value
    let pixels
    try {
      markers.visible = false
      screenPass.value = false
      film.setSize(width, height)
      renderer.setRenderTarget(film)
      drawPostcard()
      // The pixels are copied into a GPU buffer now, so the target is free again.
      pixels = renderer.readRenderTargetPixelsAsync(film, 0, 0, width, height, new Uint8Array(width * height * 4))
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    } catch {
      return Promise.resolve(null)
    } finally {
      renderer.setRenderTarget(null)
      markers.visible = show
      screenPass.value = live
    }
    return pixels
      .then((rgba) => {
        const image = new ImageData(width, height)
        // GL rows run bottom up. The target's alpha carries blending, not coverage.
        for (let y = 0; y < height; y++) {
          image.data.set(rgba.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * width * 4)
        }
        for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255
        print.width = width
        print.height = height
        print.getContext('2d').putImageData(image, 0, 0)
        return new Promise((resolve) => print.toBlob(resolve, 'image/jpeg', 0.89))
      })
      .then(
        (blob) =>
          blob &&
          new Promise((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result)
            reader.onerror = () => resolve(null)
            reader.readAsDataURL(blob)
          }),
      )
      .catch(() => null)
  }
  function showMug(item, i) {
    const mug = (spare[i] ??= stein(scene))
    mug.root.visible = true
    mug.root.position.set(item.x, item.y, item.z)
    mug.fill(item.m, 0)
  }
  const pointerRay = new T.Raycaster(),
    pointerNdc = new T.Vector2()
  // Map the pointer to a body. The order and reach checks live in target().
  function pick(n, cursor) {
    let best = 1,
      selected = null
    function test(obj, height, radius) {
      const pos = project(obj, height)
      if (!pos) return
      const dx = (pos.x * innerWidth) / 100 - cursor.x
      const dy = (pos.y * innerHeight) / 100 - cursor.y
      const score = (dx * dx + dy * dy * 0.7) / (radius * radius)
      if (score < best) {
        best = score
        selected = obj
      }
    }
    const r = Math.max(26, Math.min(innerHeight * 0.091, innerWidth * 0.105))
    for (const g of n.people) if (n.visible.has(g.id)) test(g, 1.29 + (g.stand ? 0.31 : 0), r)
    for (const obj of n.taps) test(obj, obj.y, r * 0.89)
    for (const obj of Object.values(stations)) if (obj !== stations.tap) test(obj, obj.y, r * 1.04)
    if (n.cantus?.answer === null) test(n.book, n.book.y, r * 1.4)
    for (const e of n.empties) if (!e.slide) test(e, 1.08, r * 0.55)
    for (const e of n.shards) test(e, 0.11, r * 0.79)
    for (const e of n.puddles) test(e, 0.11, r * 0.79)
    if (n.hands.some(Boolean) || n.dirty || n.helper.job?.helpUntil > n.t || n.waterOffered || n.toastTarget === n.helper) test(n.helper, 1.24, r * 0.85)
    for (const item of n.loose) test(item, item.y + 0.18, r * 0.56)
    return selected
  }
  function pointRay(cursor) {
    pointerNdc.set((cursor.x / innerWidth) * 2 - 1, 1 - (cursor.y / innerHeight) * 2)
    pointerRay.setFromCamera(pointerNdc, camera)
  }
  // Only raycast on a throw. Ignore the player's back, sky, cutaways and HUD.
  function snowTarget(n, cursor) {
    if (lastState !== n) return null
    pointRay(cursor)
    const meshes = []
    function collect(obj) {
      if (!obj.visible || obj === markers || obj === hero.root || obj === garden?.hero.root || obj === garden?.dome) return
      if (obj.isMesh && obj.material.depthWrite && obj.material.visible) meshes.push(obj)
      for (const child of obj.children) collect(child)
    }
    collect(n.outside ? garden.scene : scene)
    const hit = pointerRay.intersectObjects(meshes, false)[0]
    if (!hit) return null
    for (let obj = hit.object; obj; obj = obj.parent) {
      if (obj.userData.guestModel == null) continue
      const guest = (n.outside ? n.visitors : n.people).find(g => g.model === obj.userData.guestModel)
      return { point: hit.point, guest }
    }
    return { point: hit.point }
  }
  // Where the pointer lands on the floor, for walking to that spot.
  function floorPoint(cursor) {
    pointRay(cursor)
    const { origin, direction } = pointerRay.ray
    const slope = lastState?.outside ? ground(1) : 0
    const vertical = direction.y - direction.z * slope
    if (vertical > -0.05) return null
    const d = (origin.z * slope - origin.y) / vertical
    const eye = { x: origin.x, y: origin.y, z: origin.z }
    return { x: origin.x + d * direction.x, z: origin.z + d * direction.z, eye }
  }
  function aimPoint(aim) {
    if (!aim) return null
    const { obj, type } = aim
    const height =
      type === 'person' || type === 'snow' || type === 'toast' || type === 'singer' || type === 'chat'
        ? 1.87 + (obj.stand ? 0.31 : 0)
        : type === 'helper'
          ? 1.39
          : type === 'loose'
            ? obj.y + 0.17
            : obj.y
    return project(obj, height + (lastState?.outside ? ground(obj.z) : 0))
  }
  const projected = new V()
  function project(g, y, offscreen = false) {
    const v = projected.set(g.x, y, g.z).project(camera)
    if (offscreen && v.z > 1) return { x: v.x > 0 ? 0 : 100, y: 100 }
    if (!offscreen && (v.z > 1 || v.z < -1 || Math.abs(v.x) > 0.99 || v.y < -0.99 || v.y > 1.08)) return null
    return { x: (1 + v.x) * 50, y: (1 - v.y) * 50 }
  }
  function screenPoint(g) {
    if (lastState?.outside) return project(g, ground(g.z) + 2.524)
    if (!players[g.id]?.body.visible) return null
    return project(g, 2.218 + (g.stand ? 0.306 : 0))
  }
  // Lean the follow camera towards a guest by an amount from 0 to 1.
  function lookTo(guest, amount) {
    caller = guest
    lean = reduced ? 0 : amount
  }
  // Programs compile on first use, and each draw into a render target needs a
  // linear-output copy of every program. Build them all, hidden rooms included,
  // before the title screen instead of in the frame where they first appear.
  function warm() {
    const hidden = []
    scene.traverse((o) => {
      if (o.visible) return
      hidden.push(o)
      o.visible = true
    })
    renderer.compile(scene, camera)
    renderer.setRenderTarget(ghost.target)
    renderer.compile(scene, camera)
    renderer.setRenderTarget(null)
    renderer.compile(ghost.screen, ghost.lens)
    for (const o of hidden) o.visible = false
  }
  warm()
  resize()
  addEventListener('resize', () => {
    resize()
    frame(0, lastState, null, lastLens)
  })
  return { frame, screenPoint, aimPoint, floorPoint, snowTarget, pick, project, snapshot, develop, lookTo }
}
