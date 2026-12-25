import * as T from './vendor/three.module.min.js'
import { group, rod, box, bake, cyl, sides, PI } from './models.js'
import { returnLimit } from './returns.mjs'
import { inventory, recipes } from './service.mjs'
import { hazardRadius, poolCapacity } from './map.mjs'

// All views share the same gold monogram on a green enamel band. A letter on
// each face keeps it legible as a mug turns in flight or hangs upside down.
let stamp
export function monogram(parent) {
  if (!stamp) {
    const mold = new T.Group()
    const gold = 0xffce52
    cyl(mold, 0x07392e, 0, 0.16, 0, 0.136, 0.136, 0.15, 24)
    for (const y of [0.085, 0.235]) cyl(mold, gold, 0, y, 0, 0.14, 0.14, 0.018, 24)
    for (let i = 0; i < 4; i++) {
      const face = group(mold)
      face.rotation.y = (i * PI) / 2
      box(face, gold, -0.027, 0.16, 0.136, 0.021, 0.102, 0.012)
      box(face, gold, 0, 0.204, 0.136, 0.075, 0.018, 0.012)
      box(face, gold, -0.005, 0.16, 0.136, 0.064, 0.017, 0.012)
    }
    stamp = bake(mold)
  }
  const seal = stamp.clone()
  seal.visible = false
  parent.add(seal)
  return seal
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
  const seal = monogram(wood)
  seal.position.set(-1.5 * 0.406, 0.525, -0.245)
  seal.rotation.x = PI
  clean.computeBoundingSphere()
  return (n, t) => {
    wood.visible = !!n && n.p.z > 1.65
    if (!wood.visible) return
    clean.count = Math.min(n.clean, inventory)
    clean.visible = clean.count > 0
    seal.visible = clean.visible && n.mugOwner !== null && !n.personalMug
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
  const seal = monogram(scene)
  seal.matrixAutoUpdate = false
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
    seal.visible = false
    stock(n, reduced ? 0 : n?.t)
    spills(n)
    if (!n) return
    for (const e of n.empties) {
      put(stack, e.x, e.y, e.z, 1.08, 1.08, 1.08, e.slide ? n.t * 5 : 0)
      if (n.personalMug === e) {
        seal.visible = true
        seal.matrix.copy(drawer.matrix)
      }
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
        drawer.position.set(0.196 * Math.cos(angle), -0.16, 0.196 * Math.sin(angle))
        drawer.scale.setScalar(0.94)
        drawer.rotation.set(0, PI - angle, 0)
        drawer.updateMatrix()
        drawer.matrix.premultiply(hero.returns.matrixWorld)
        if (i === 0 && n.personalMug === 'dirty') {
          seal.visible = true
          seal.matrix.copy(drawer.matrix)
        }
        stack.setMatrixAt(stack.count++, drawer.matrix)
      }
    }
    if (seal.visible) seal.matrixWorldNeedsUpdate = true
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
