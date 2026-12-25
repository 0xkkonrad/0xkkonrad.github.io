import * as T from './vendor/three.module.min.js'
import { group, rod, box, bake, cyl, line, ball, sides, PI } from './models.js'
import { returnLimit } from './returns.mjs'
import { inventory, recipes } from './service.mjs'
import { hazardRadius, poolCapacity } from './map.mjs'

// Turn one continuous wall from the foot over the gold lip and back down
// the inside. The open well leaves room to see the beer rise at the tap.
let vessel, froth
export function porcelain(parent) {
  if (!vessel) {
    const mold = new T.Group()
    const white = 0xfaffff, gold = 0xf1ad2e, blue = 0x143772
    let start = new T.Vector2(0, 0)
    function band(tint, ...profile) {
      const points = [start, ...profile.map(([radius, y]) => new T.Vector2(radius, y))]
      const shell = new T.Mesh(new T.LatheGeometry(points, 24))
      shell.userData.tint = new T.Color(tint)
      mold.add(shell)
      start = points.at(-1)
    }
    band(white, [.151, 0], [.164, .016])
    band(gold, [.164, .026])
    band(white, [.162, .033], [.149, .042], [.147, .056])
    band(blue, [.146, .066])
    band(white, [.149, .082])
    band(blue, [.152, .092])
    band(white, [.155, .16], [.139, .314])
    band(blue, [.138, .324])
    band(white, [.138, .34])
    band(blue, [.14, .351])
    band(white, [.144, .365], [.143, .38])
    band(gold, [.145, .39], [.124, .39])
    band(white, [.124, .035], [0, .035])
    for (let i = 0; i < 6; i++) {
      const flower = group(mold, 0, .2, 0)
      flower.rotation.y = (i * PI) / 3
      const face = group(flower, 0, 0, .151)
      face.rotation.x = -.105
      for (let j = 0; j < 6; j++) {
        const petal = group(face)
        petal.rotation.z = (j * PI) / 3
        ball(petal, blue, 0, .037, 0, .014, .026, .008)
      }
      ball(face, gold, 0, 0, .007, .014, .014, .01)
    }
    line(mold, white, [
      [.114, .308, 0], [.197, .312, 0], [.241, .273, 0],
      [.247, .204, 0], [.212, .141, 0], [.133, .096, 0],
    ], .031, 10)
    vessel = bake(mold)
  }
  const cup = vessel.clone()
  cup.visible = false
  parent.add(cup)
  return cup
}

export function porcelainFoam(parent) {
  if (!froth) {
    const mold = new T.Group()
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6
      ball(mold, 0xfff1cf, .105 * Math.sin(a), .014, .105 * Math.cos(a), .048, .033 + .018 * Math.sin(i * 3), .045)
    }
    ball(mold, 0xfff2d8, 0, .034, 0, .11, .042, .11)
    ball(mold, 0xfff1d8, .066, -.01, .118, .023, .058, .024)
    froth = bake(mold)
  }
  const head = froth.clone()
  head.position.y = .39
  parent.add(head)
  return head
}

// Recolour the amber facets once per recipe change. Keep reflections, foam
// and the silver handle intact on both the player and the guest models.
export function liquidColor(mesh, kind = 'light') {
  if (mesh.userData.kind === kind) return
  const attr = mesh.geometry.attributes.color
  const source = (mesh.userData.original ??= attr.array.slice())
  mesh.userData.kind = kind
  const c = new T.Color(recipes[kind].color)
  for (let i = 0; i < attr.count; i++) {
    const r = source[3 * i],
      g = source[3 * i + 1],
      b = source[3 * i + 2]
    if (b > 0.18 || r < g * 1.1) continue
    const light = 0.64 + 0.52 * r
    if (kind === 'zero' && g > 0.39) attr.setXYZ(i, 0.12, 0.58, 1)
    else attr.setXYZ(i, c.r * light, c.g * light, c.b * light)
  }
  attr.needsUpdate = true
}

// Keep the dry rack fixed in kitchen coordinates. The count selects a prefix
// of one instance buffer, so even a full shelf needs a single glass draw.
function dryingRack(scene, glass) {
  const wood = group(scene, 5.36, 1.122, 9.99)
  box(wood, 0x5b3020, 0, 0.036, 0, 1.68, 0.072, 1.03)
  const clean = new T.InstancedMesh(glass.geometry.clone(), glass.material, inventory)
  const colors = clean.geometry.attributes.color
  for (let i = 0; i < colors.count; i++) {
    // Replace the dregs inside a dirty mug with reflected light on the base.
    if (colors.getZ(i) < 0.2) colors.setXYZ(i, 0.5, 0.83, 0.9)
  }
  const alert = new T.InstancedMesh(new T.RingGeometry(0.125, 0.165, 12), new T.MeshBasicMaterial(), inventory)
  const pose = new T.Object3D()
  for (let i = 0; i < inventory; i++) {
    const x = ((i % 4) - 1.5) * 0.406,
      z = i < 4 ? -0.245 : 0.245
    const base = i < 4 ? 0.194 : 0.081
    box(wood, 0xb57540, x, base / 2, z, 0.39, base, 0.47)
    cyl(wood, 0x311f18, x, base, z, 0.171, 0.171, 0.013, 16)
    pose.position.set(x, base + 0.009, z)
    pose.rotation.set(-PI / 2, 0, 0)
    pose.updateMatrix()
    alert.setMatrixAt(i, pose.matrix)
    pose.position.y = base + 0.331
    pose.rotation.set(PI, 0, 0)
    pose.updateMatrix()
    clean.setMatrixAt(i, pose.matrix)
  }
  for (const s of sides) {
    box(wood, 0x844420, s * 0.824, 0.12, 0, 0.04, 0.24, 1.05)
    box(wood, 0xe5ac5c, 0, s === 1 ? 0.082 : 0.19, s * 0.49, 1.64, 0.044, 0.039)
  }
  bake(wood)
  wood.add(clean, alert)
  const cup = porcelain(wood)
  cup.rotation.set(PI, PI / 2, 0)
  clean.computeBoundingSphere()
  return (n, t) => {
    wood.visible = !!n && n.p.z > 1.65
    if (!wood.visible) return
    clean.count = Math.min(n.clean, inventory)
    cup.visible = clean.count > 0 && n.mugOwner !== null && !n.personalMug
    if (cup.visible) {
      clean.getMatrixAt(--clean.count, pose.matrix)
      cup.position.setFromMatrixPosition(pose.matrix)
      cup.position.y += .39 - .322
    }
    clean.visible = clean.count > 0
    alert.visible = n.clean <= 2
    if (alert.visible) {
      alert.material.color.setHex(n.clean ? 0xffab22 : 0xff3224).multiplyScalar(0.72 + 0.28 * Math.cos(t * 9))
    }
  }
}

// Persistent floor marks share one draw. Update only when a pool is added
// or cleaned, even on a long night.
function spillMarks(scene) {
  const capacity = poolCapacity + inventory
  const geo = new T.PlaneGeometry()
  const tint = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
  geo.setAttribute('tint', tint)
  const surface = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 tint;
      varying vec4 liquid;
      varying vec2 coord;
      void main(){
        coord=position.xy*2.;
        liquid=tint;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec4 liquid;
      varying vec2 coord;
      void main(){
        vec2 p=coord;
        float d=min(length(p+vec2(.13,0.))-.77,length(p-vec2(.4,.1))-.48);
        d=min(d,length(p-vec2(.45,-.57))-.115);
        d=min(d,length(p+vec2(.7,.57))-.096);
        d=min(d,length(p-vec2(.8,.52))-.065);
        if(d>0.)discard;
        float glint=step(-.105,d)*step(d,-.047)*step(.26,p.y)*step(.47,abs(p.x+.12));
        gl_FragColor=vec4(mix(liquid.rgb,vec3(1.,.82,.64),glint),liquid.a);
        #include <colorspace_fragment>
      }`,
  })
  const pools = new T.InstancedMesh(geo, surface, capacity)
  pools.frustumCulled = false
  scene.add(pools)
  const pose = new T.Object3D(),
    color = new T.Color()
  let last,
    lastGlass,
    count = -1
  return (n) => {
    const puddles = n?.puddles || []
    const shards = n?.shards || []
    if (count === puddles.length + shards.length && last === puddles.at(-1) && lastGlass === shards.at(-1)) return
    count = puddles.length + shards.length
    last = puddles.at(-1)
    lastGlass = shards.at(-1)
    pools.count = 0
    for (const mark of puddles.concat(shards.filter((s) => s.kind))) {
      pose.position.set(mark.x, 0.051, mark.z)
      pose.rotation.set(-PI / 2, 0, mark.at * 11)
      pose.scale.set(2 * hazardRadius, 2 * hazardRadius, 1)
      pose.updateMatrix()
      color.setHex(recipes[mark.kind]?.color ?? 0x80caff)
      tint.setXYZW(pools.count, color.r, color.g, color.b, 0.88)
      pools.setMatrixAt(pools.count++, pose.matrix)
    }
    if (pools.count) tint.needsUpdate = pools.instanceMatrix.needsUpdate = true
  }
}

export function glassware(scene, hero) {
  const mold = new T.Group()
  const tube = new T.TorusGeometry(0.123, 0.013, 3, 10)
  for (const y of [0.015, 0.306]) {
    const rim = new T.Mesh(tube)
    rim.userData.tint = new T.Color(0xfff8d7)
    rim.position.y = y
    rim.rotation.x = PI / 2
    mold.add(rim)
  }
  for (const s of sides) rod(mold, 0xb7d8db, [s * 0.115, 0, 0], [s * 0.12, 0.304, 0], 0.014, 0.012, 5)
  box(mold, 0xe3f5f2, 0.18, 0.17, 0, 0.03, 0.152, 0.04)
  for (const h of [0.09, 0.245]) box(mold, 0xb7d8db, 0.155, h, 0, 0.082, 0.026, 0.034)
  cyl(mold, 0x96602c, 0, 0.032, 0, 0.12, 0.117, 0.037, 10)
  const glass = bake(mold)
  const stack = new T.InstancedMesh(glass.geometry, new T.MeshBasicMaterial({ vertexColors: true }), inventory)
  const stock = dryingRack(scene, stack)
  const cup = porcelain(scene)
  cup.matrixAutoUpdate = false
  const spills = spillMarks(scene)
  const shards = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: 0xd9fcff }), inventory * 11)
  const bubbles = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: 0xe8faff }), 22)
  const drawer = new T.Object3D()
  for (const mesh of [stack, shards, bubbles]) {
    scene.add(mesh)
    mesh.frustumCulled = false
  }
  function put(mesh, x, y, z, sx, sy = sx, sz = sx, rot = 0) {
    drawer.position.set(x, y, z)
    drawer.scale.set(sx, sy, sz)
    drawer.rotation.set(0, rot, 0)
    drawer.updateMatrix()
    if (mesh.count < mesh.instanceMatrix.count) mesh.setMatrixAt(mesh.count++, drawer.matrix)
  }
  return (n, reduced) => {
    stack.count = shards.count = bubbles.count = 0
    cup.visible = false
    stock(n, reduced ? 0 : n?.t)
    spills(n)
    if (!n) return
    for (const e of n.empties) {
      const turn = e.slide ? n.t * 5 : 0
      if (n.personalMug === e) {
        cup.visible = true
        cup.matrix.makeRotationY(turn).setPosition(e.x, e.y, e.z)
      } else put(stack, e.x, e.y, e.z, 1.08, 1.08, 1.08, turn)
    }
    for (const o of n.shards)
      for (let i = 0; i < 11; i++) {
        const a = i * 2.39,
          d = 0.075 + 0.041 * i
        put(shards, o.x + d * Math.cos(a), 0.053, o.z + d * Math.sin(a), 0.032, 0.04, 0.113, a + 0.8)
      }
    const t = reduced ? 0 : n.t
    if (n.dirty && hero.root.visible) {
      // Fingertips clutch the handles in the middle. Space the rims around
      // the moving wrist and keep the mugs in the shared table-glass batch.
      const count = Math.min(returnLimit, n.dirty)
      hero.returns.updateWorldMatrix(true, false)
      for (let i = 0; i < count && stack.count < stack.instanceMatrix.count; i++) {
        const angle = (i - (count - 1) / 2) * (count === 2 ? 1.65 : PI / 2)
        const special = i === 0 && n.personalMug === 'dirty'
        const reach = special ? .232 : .196
        drawer.position.set(reach * Math.cos(angle), special ? -.19 : -.16, reach * Math.sin(angle))
        drawer.scale.setScalar(0.94)
        drawer.rotation.set(0, PI - angle, 0)
        drawer.updateMatrix()
        drawer.matrix.premultiply(hero.returns.matrixWorld)
        if (special) {
          cup.visible = true
          cup.matrix.copy(drawer.matrix)
        } else stack.setMatrixAt(stack.count++, drawer.matrix)
      }
    }
    if (cup.visible) cup.matrixWorldNeedsUpdate = true
    if (n.recovery?.wash || n.recovery?.type === 'sweep') {
      const { obj, wash } = n.recovery
      for (let i = 0; i < 22; i++) {
        const a = i * 9.43,
          u = (i * 0.333 + t * 1.65) % 1
        put(
          bubbles,
          obj.x + Math.sin(a) * 0.37,
          (wash ? 1.12 : 0.05) + u * 0.54,
          obj.z + Math.cos(i * 2.39) * 0.28,
          0.074 * (1 - u),
        )
      }
    }
    for (const mesh of [stack, shards, bubbles]) if (mesh.count) mesh.instanceMatrix.needsUpdate = true
  }
}
