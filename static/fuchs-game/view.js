import * as T from './vendor/three.module.min.js'
import { person, tankard, group, box, cyl, rod, ball, bake, gold, packBody, candlelight } from './models.js'
import { hall, shade, batchLights } from './hall.js'
import { courtyard } from './architecture.js'
import { seats, clamp, tapPoint, drinks } from './map.mjs'
import { dress } from './regalia.mjs'

let renderer
function garden(scene, config) {
  const set = group(scene)
  courtyard(set, config)
  for (const z of [-3.45, 3.8]) {
    box(set, 0x542a22, 0, 0.5, z, 12, 1, 0.75)
    box(set, 0xad6931, 0, 1, z, 12.1, 0.14, 0.95)
    box(set, 0x381e16, 0, 1.08, z, 12.15, 0.06, 0.96)
    for (const x of [-5.8, -3.15, -1, 1, 3.15, 5.8]) {
      box(set, gold, x, 0.56, z + 0.4, 0.04, 0.96, 0.04)
      cyl(set, gold, x, 1.18, z, 0.09, 0.13, 0.14)
      cyl(set, 0xffe6b2, x, 1.39, z, 0.044, 0.044, 0.28)
      ball(set, new T.Color(4, 2, 0.7), x, 1.6, z, 0.055, 0.14, 0.055)
    }
  }
  drinks.forEach(({ color }, i) => {
    const { x } = tapPoint(true, i)
    cyl(set, gold, x, 1.5, 3.7, 0.08, 0.14, 0.78)
    ball(set, color, x, 1.98, 3.7, 0.16)
    tankard(set, x + 0.44, 1.1, 3.7)
  })
  bake(set)
  batchLights(set)
}
function runner(scene, profile) {
  const actor = person(scene, profile.id, true, profile.jacket)
  const { body, skin, suit, hat } = actor
  const legs = [-1, 1].map((side) => {
    const thigh = group(body, side * 0.145, 0.723, 0)
    cyl(thigh, suit, 0, -0.278, 0, 0.139, 0.103, 0.656)
    ball(thigh, 0x141019, 0, -0.627, 0.061, 0.126, 0.101, 0.21)
    bake(thigh)
    return thigh
  })
  const sleeves = [-1, 1].map((side) => {
    const arm = group(body, side * 0.305, 1.28, 0)
    const elbow = [side * 0.159, -0.32, 0.072]
    rod(arm, suit, [0, 0, 0], elbow, 0.116, 0.084)
    ball(arm, suit, ...elbow, 0.091)
    rod(arm, suit, elbow, [side * 0.19, -0.177, 0.335], 0.093, 0.081)
    rod(arm, 0xffeed9, [side * 0.19, -0.177, 0.335], [side * 0.182, -0.159, 0.37], 0.078)
    ball(arm, skin, side * 0.187, -0.139, 0.404, 0.092, 0.113, 0.079)
    bake(arm)
    return arm
  })
  const tray = group(sleeves[0], -0.189, -0.062, 0.422)
  cyl(tray, gold, 0, 0, 0, 0.358, 0.34, 0.036, 16)
  bake(tray)
  const cups = [
    [-0.16, 0],
    [0.15, -0.1],
    [0.09, 0.19],
  ].map(([x, z]) => {
    const cup = tankard(tray, x, 0.016, z)
    bake(cup)
    return cup
  })
  const cheers = tankard(sleeves[1], 0.017, -0.25, 0.408)
  cheers.rotation.y = 0
  bake(cheers)
  const hatY = hat.position.y,
    tilt = hat.rotation.z
  packBody(body, [tray, cheers])
  const shadow = shade(scene, 0, 0.027, 0, 1.53, 1.19)
  function pose(a, t, hero = false) {
    const u = a.slip ? Math.sin((Math.PI * a.slip) / 0.85) : 0
    const gait = a.walk ? Math.sin(t * 14) : 0
    body.position.set(a.x, 0.03 + Math.abs(gait) * 0.057 + 0.09 * u, a.z)
    shadow.position.set(a.x, 0.03, a.z)
    body.rotation.set(-0.83 * u, a.angle, 0.51 * u, 'YXZ')
    hat.position.y = hatY + u * 0.88
    hat.rotation.z = tilt + u * 5.7
    legs.forEach((leg, j) => (leg.rotation.x = (j ? 1 : -1) * gait * 0.61 - u * 0.64))
    actor.head.rotation.y = hero ? -0.14 + 0.08 * Math.sin(t * 1.14) : Math.sin(t) * 0.05
    actor.head.rotation.x = hero ? 0.04 + Math.sin(t * 1.3) * 0.03 : 0
    actor.eyes.scale.y = t % 3.8 > 3.64 ? 0.08 : 1
    sleeves[0].rotation.x = a.hands.length ? -0.03 : 0.47 + 0.31 * gait
    sleeves[1].rotation.x = hero ? -0.91 + Math.sin(t * 1.5) * 0.084 : a.busy ? -0.5 : 0.5 - 0.31 * gait
    cheers.visible = hero
    if (hero) cheers.rotation.x = 0.83
    tray.visible = a.hands.length > 0
    cups.forEach((c, j) => (c.visible = j < a.hands.length))
  }
  return { body, pose, shadow }
}

export function makeView(config, team, words, outside) {
  dress(config)
  const canvas = document.querySelector('#world')
  renderer ??= new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  const scene = new T.Scene()
  scene.background = new T.Color(outside ? 0x20243b : 0x091c20)
  const room = outside ? garden(scene, config) : hall(scene, words)
  const diners = seats(outside).map((g) => {
    const a = person(scene, g.model)
    a.body.position.set(g.x, outside ? 0.126 : -0.03, g.z)
    a.body.rotation.y = g.look
    a.legs.forEach((l) => (l.rotation.x = -0.64))
    return a
  })
  const players = team.map((p) => runner(scene, p))
  const slides = team.map(() => {
    const cup = tankard(scene, 0, 0, 0)
    bake(cup)
    return cup
  })
  const pools = Array.from({ length: 5 }, () => {
    const pool = group(scene)
    ball(pool, 0x9b4917, 0, 0, 0, 0.58, 0.013, 0.48, true)
    ball(pool, 0xffd691, 0.13, 0.007, 0.08, 0.21, 0.01, 0.081)
    ball(pool, 0xf5a83b, -0.24, 0.006, -0.17, 0.094, 0.009, 0.056)
    bake(pool)
    return pool
  })
  const hero = new T.PerspectiveCamera(42, 1, 0.04, 80)
  const cameras = players.map(() => new T.OrthographicCamera(-7, 7, 6, -6, 0.05, 80))
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4()
  let w, h, scale
  function resize(quality) {
    if (w === canvas.clientWidth && h === canvas.clientHeight && scale === quality) return
    w = canvas.clientWidth
    h = canvas.clientHeight
    scale = quality
    renderer.setPixelRatio(Math.min(quality, devicePixelRatio, Math.sqrt(2350000 / (w * h))))
    renderer.setSize(w, h, false)
  }
  function crowd(t, state) {
    if (room) {
      room.halos.uniforms.seconds.value = t
      room.clockwork.minute.rotation.z = -t * 0.1
      room.clockwork.hour.rotation.z = -t * 0.009
      const tap = state?.players.find((a) => a.busy?.id < 5)?.busy?.id
      for (const fixture of room.taps) {
        fixture.flow.visible = fixture.station === drinks[tap]
        fixture.handle.rotation.x = fixture.flow.visible ? 0.61 : 0
      }
      room.props({ t, p: { z: 0 }, kettle: state?.kettle || { phase: 'idle' } }, false)
    }
    diners.forEach((a, i) => {
      const active = state?.orders.some((o) => o.seat === i)
      const wave = !!state?.event || active || (!state && i % 3 === 0)
      const phase = t + i * 1.23
      a.setDistant(!!state && !active)
      a.head.rotation.y = 0.42 * Math.sin(phase)
      a.head.rotation.x = 0.085 * Math.cos(phase * 2)
      a.arm.rotation.x = wave ? -0.87 + 0.22 * Math.sin(phase * 5) : 0.42
      a.arm.rotation.z = wave ? 0.4 : 0.03
      a.eyes.scale.y = phase % 4 > 3.85 ? 0.035 : 1
      a.mouth.scale.y = wave ? 1 + 0.7 * Math.sin(phase * 10) : 1
    })
  }
  function render(camera, focus, left, top, width, height) {
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    room?.cutaway(focus, camera, frustum)
    renderer.setScissorTest(true)
    renderer.setScissor(left, h - top - height, width, height)
    renderer.setViewport(left, h - top - height, width, height)
    renderer.render(scene, camera)
  }
  function poster(t, quality, wide = false) {
    resize(quality)
    crowd(t)
    candlelight.value.set(1.38, 1.33, 1.24)
    const aspect = w / h
    hero.aspect = aspect
    // A close portrait in the doorway, with the dinner tables behind it.
    const z = outside ? 2.36 : 4.43
    const x = outside ? 1.32 : 1.75
    players[0].body.visible = !wide
    players[1].body.visible = false
    players.forEach((p) => (p.shadow.visible = false))
    players[0].pose({ x, z, angle: -0.23, hands: [] }, t, true)
    slides.forEach((m) => (m.visible = false))
    pools.forEach((m) => (m.visible = false))
    if (wide) {
      hero.position.set(0, outside ? 4.7 : 5.7, outside ? 11 : 8)
      hero.lookAt(0, outside ? 2.7 : 1.2, -2)
    } else {
      const dist = Math.max(2.17, 1.84 / aspect)
      const dx = aspect > 0.94 ? Math.min(0.33 * aspect, 0.95) : 0
      hero.position.set(x - dx + 0.13 * Math.cos(t * 0.17), 1.72, z + dist)
      hero.lookAt(x - dx, 1.317, z)
    }
    render(hero, { z: 1 }, 0, 0, w, h)
  }
  function draw(s, focus, areas, quality) {
    resize(quality)
    const t = s.t + (s.event ? s.event.total - s.event.left : 0)
    crowd(t, s)
    candlelight.value.set(1.34, 1.24, 1.15)
    players.forEach(({ body, pose, shadow }, i) => {
      const a = s.players[i]
      body.visible = shadow.visible = !!a
      if (a) pose(a, t)
      const obj = slides[i],
        toss = a?.toss && s.t - a.toss.at < 0.5,
        pass = toss ? a.toss : a?.pass
      obj.visible = !!pass && s.t - pass.at < 0.5
      if (obj.visible) {
        const g = toss ? s.players[1 - i] : seats(outside)[pass.seat],
          u = (s.t - pass.at) * 2
        obj.position.set(
          pass.x + (g.x - pass.x) * u,
          1 + 0.38 * Math.sin(Math.PI * u),
          pass.z + (g.z - pass.z) * u,
        )
      }
    })
    pools.forEach((o, i) => {
      const pool = s.pools[i]
      o.visible = !!pool
      if (pool) o.position.set(pool.x, 0.038, pool.z)
    })
    return areas.map(({ left, top, width, height }, i) => {
      const a = s.players[areas.length === 2 ? i : focus],
        camera = cameras[i]
      const ratio = width / height
      const span = outside ? Math.max(14.8, 12.6 * ratio) : Math.max(8.7, Math.min(15, ratio * 12), ratio * 9.5)
      camera.left = -span / 2
      camera.right = span / 2
      camera.top = span / (2 * ratio)
      camera.bottom = -camera.top
      const x = outside ? 0.09 * a.x : clamp(a.x, -Math.max(0.5, 7.6 - span / 2), Math.max(0.5, 7.6 - span / 2))
      const z = outside ? -1.25 : clamp(a.z - 1.15, -3.65, ratio < 0.68 ? 3.5 : 5.7)
      const y = outside ? 2.5 : 0.6
      camera.position.set(x, y + 7.7, z + (outside ? 10.7 : 6))
      camera.lookAt(x, y, z)
      render(camera, a, left, top, width, height)
      return (x, y, z) => {
        const v = new T.Vector3(x, y, z).project(camera)
        return [((v.x + 1) * width) / 2, ((1 - v.y) * height) / 2]
      }
    })
  }
  function floor(i, x, y) {
    const ray = new T.Raycaster()
    ray.setFromCamera({ x: x * 2 - 1, y: 1 - y * 2 }, cameras[i])
    const v = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3())
    if (v)
      return {
        x: clamp(v.x, outside ? -5.6 : -6, outside ? 5.6 : 6),
        z: clamp(v.z, outside ? -3 : -10, outside ? 3 : 8.8),
      }
  }
  function dispose() {
    diners.forEach((a) => a.disposeGeometry())
    scene.traverse((o) => {
      o.geometry?.dispose()
      o.material?.map?.dispose()
      o.material?.dispose()
      if (o.isInstancedMesh) o.dispose()
    })
  }
  return { poster, draw, floor, dispose }
}
