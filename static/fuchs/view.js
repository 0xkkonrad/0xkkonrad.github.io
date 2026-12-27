import * as T from './vendor/three.module.min.js'
import { box, group, person, bake, tankard, cyl, ball, gold } from './models.js'
import { dress } from './regalia.mjs'
import { lanes } from './rules.js'
let renderer
const drinks = ['🍺', '☕', '🍷']
export function view(config, people, c, split, outside) {
  const canvas = document.querySelector('canvas'),
    labels = document.querySelector('#labels')
  renderer ??= new T.WebGLRenderer({ canvas, antialias: true })
  const r = renderer,
    scene = new T.Scene(),
    camera = new T.OrthographicCamera(-7, 7, 6, -6, 0.1, 80)
  dress(config)
  const set = group(scene),
    wood = 0x663426,
    trim = 0xc28746
  scene.background = new T.Color(0x160f1b)
  for (let i = 0; i < 32; i++)
    box(
      set,
      i % 2 ? 0x704132 : 0x643828,
      0,
      -0.08,
      i * 0.31 - 4.6,
      14,
      0.15,
      0.302,
    )
  if (outside) {
    const tex = new T.TextureLoader().load('houses/' + config.house + '.svg')
    tex.colorSpace = T.SRGBColorSpace
    const backdrop = new T.Mesh(
      new T.PlaneGeometry(15, 9.375),
      new T.MeshBasicMaterial({ map: tex }),
    )
    backdrop.position.set(0, 4.4, -5)
    scene.add(backdrop)
  } else {
    box(set, config.wall, 0, 2, -5, 15, 6, 0.2)
    for (let i = -7; i <= 7; i++) {
      box(set, wood, i, 2, -4.85, 0.09, 6, 0.11)
      box(set, trim, i, 2, -4.78, 0.018, 6, 0.03)
    }
    for (const x of lanes) {
      for (let i = 0; i < 3; i++)
        box(set, config.colors[i], x + (i - 1) * 0.52, 3.2, -4.66, 0.52, 3, 0.1)
      for (const side of [-1, 1]) {
        const u = x + side * 1.35
        cyl(set, gold, u, 2.52, -4.5, 0.16, 0.06, 0.22)
        ball(set, 0xffdb87, u, 2.79, -4.5, 0.14, 0.26, 0.14)
      }
    }
  }
  // A woven runner between the service counters.
  box(set, 0x55202d, 0, 0.005, 0, 10.8, 0.012, 4.7)
  for (const side of [-1, 1]) {
    for (const offset of [0, 0.12]) {
      box(set, trim, 0, 0.018, side * (2.25 - offset), 10.65, 0.01, 0.03)
      box(set, trim, side * (5.32 - offset), 0.018, 0, 0.03, 0.01, 4.5)
    }
    for (let i = -9; i <= 9; i++)
      box(
        set,
        trim,
        i * 0.54,
        0.021,
        side * 1.94,
        0.09,
        0.01,
        0.09,
      ).rotation.y = 0.785
    for (let i = -2; i <= 2; i++) {
      const x = side * 6.51,
        z = i * 1.75
      cyl(set, wood, x, 0.52, z, 0.58, 0.47, 1, 14)
      for (const y of [0.15, 0.85])
        cyl(set, trim, x, y, z, 0.58, 0.58, 0.06, 14)
      cyl(set, 0x244431, x, 1.21, z, 0.092, 0.116, 0.43)
      cyl(set, 0x244431, x, 1.51, z, 0.04, 0.05, 0.22)
      cyl(set, 0xe9c999, x, 1.21, z, 0.113, 0.119, 0.14)
      tankard(set, x + 0.29, 1.04, z + 0.12)
    }
  }
  const guests = []
  for (const [i, x] of lanes.entries()) {
    const guest = person(scene, [1, 5, 7][i], true)
    guest.body.position.set(x, 0.34, -4)
    guests.push(guest)
    for (const z of [-3.45, 3.7]) {
      box(set, wood, x, 0.52, z, 3.92, 1, 0.75)
      box(set, trim, x, 1, z, 3.98, 0.12, 0.92)
      box(set, 0x371c19, x, 1.1, z, 3.98, 0.09, 0.96)
      for (const a of [-1, 1])
        box(set, gold, x + a * 1.8, 0.52, z + 0.39, 0.05, 0.95, 0.03)
    }
    cyl(set, gold, x, 1.5, 3.7, 0.08, 0.14, 0.78)
    ball(set, config.colors[i], x, 1.98, 3.7, 0.17)
    tankard(set, x + 0.45, 1.15, 3.7)
  }
  for (const x of [-5.6, -2, 2, 5.6]) {
    cyl(set, gold, x, 1.27, -3.38, 0.05, 0.13, 0.26)
    cyl(set, 0xffe6b2, x, 1.58, -3.38, 0.055, 0.055, 0.39)
    ball(set, 0xffbc47, x, 1.85, -3.38, 0.055, 0.14, 0.055)
  }
  bake(set)
  const actors = people.map((p, i) => {
    const body = person(scene, p.id, true, p.jacket).body
    for (const a of [-1, 1]) {
      cyl(body, p.jacket, a * 0.36, 0.99, 0, 0.11, 0.08, 0.65)
      cyl(body, 0x171420, a * 0.15, 0.38, 0, 0.13, 0.1, 0.76)
      ball(body, 0x100f16, a * 0.15, 0.085, 0.07, 0.13, 0.09, 0.22)
    }
    const cup = tankard(body, 0.38, 0.76, 0.22)
    bake(cup)
    bake(body)
    return { body, cup }
  })
  let w, h
  const tags = []
  function draw(s, focus) {
    if (w !== innerWidth || h !== innerHeight) {
      w = innerWidth
      h = innerHeight
      r.setPixelRatio(Math.min(1.6, devicePixelRatio))
      r.setSize(w, h, false)
    }
    const vertical = split && w < h,
      W = split && !vertical ? w / 2 : w,
      H = vertical ? h / 2 : h
    let count = 0
    r.setScissorTest(true)
    for (let i = 0; i < (split ? 2 : 1); i++) {
      const left = vertical ? 0 : i * W,
        top = vertical ? i * H : 0
      r.setViewport(left, h - top - H, W - 1, H - 1)
      r.setScissor(left, h - top - H, W - 1, H - 1)
      const p = s.players[split ? i : focus],
        width = Math.max(15, (12 * W) / H)
      camera.left = -width / 2
      camera.right = width / 2
      camera.top = (width * H) / W / 2
      camera.bottom = -camera.top
      const x = split ? p.x * 0.1 : 0,
        z = split ? p.z * 0.13 : 0
      camera.position.set(x, 12, z + 11)
      camera.lookAt(x, 1, z)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      function tag(x, y, z, t, color = '#fff0c8') {
        const v = new T.Vector3(x, y, z).project(camera)
        const el = (tags[count] ??= labels.appendChild(
          document.createElement('span'),
        ))
        count++
        el.style.left = left + ((v.x + 1) * W) / 2 + 'px'
        el.style.top = top + ((1 - v.y) * H) / 2 + 'px'
        el.style.color = color
        if (el.textContent !== t) el.textContent = t
      }
      lanes.forEach((x, k) => {
        const o = s.orders[k]
        tag(
          x,
          2.83,
          -4,
          (W > 550 ? c.names[k] + ' ' : '') +
            drinks[o.drink] +
            ' ' +
            Math.ceil(o.left),
          o.left < 5 ? '#ff846b' : undefined,
        )
        tag(x, 1, 4.55, drinks[k])
        guests[k].head.rotation.y = 0.35 * Math.sin(s.time + k)
      })
      actors.forEach(({ body, cup }, k) => {
        const a = s.players[k]
        body.position.set(
          a.x,
          a.walk ? Math.abs(Math.sin(s.time * 14)) * 0.11 : 0,
          a.z,
        )
        body.rotation.y = a.angle
        cup.visible = a.cup >= 0
        tag(
          a.x,
          2.2,
          a.z,
          (a.flash && a.cup < 0 ? (a.good ? '✓ ' : '✕ ') : '') +
            (W > 500 ? people[k].name : k + 1) +
            (drinks[a.cup] || ''),
          k === (split ? i : focus) ? '#ffcd67' : '#82eaff',
        )
      })
      r.render(scene, camera)
    }
  }
  return {
    draw,
    dispose() {
      labels.replaceChildren()
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.map?.dispose()
          o.material.dispose()
        }
      })
    },
  }
}
