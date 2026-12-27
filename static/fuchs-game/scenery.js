import * as T from './vendor/three.module.min.js'
import { bake } from './models.js'

// The garden's fixed meshes span the whole plot. Keep one draw per mesh,
// uploading indices only when the set of visible cells changes. Keep
// triangle order for coplanar faces. Each cell encloses all three vertices
// even when a triangle straddles the grid.
export function scenery(parent, material) {
  const mesh = bake(parent)
  mesh.material = material
  const geometry = mesh.geometry
  const { position } = geometry.attributes
  const cells = new Map(), runs = []
  const v = new T.Vector3()
  let previous
  for (let i = 0; i < position.count; i += 3) {
    v.fromBufferAttribute(position, i)
    const key = Math.round(v.x / 5) + Math.round(v.z / 5) * 64 + Math.floor(v.y / 4) * 4096
    let cell = cells.get(key)
    if (!cell) {
      cell = { box: new T.Box3() }
      cells.set(key, cell)
    }
    cell.box.expandByPoint(v)
    cell.box.expandByPoint(v.fromBufferAttribute(position, i + 1))
    cell.box.expandByPoint(v.fromBufferAttribute(position, i + 2))
    if (cell !== previous) runs.push({ cell, first: i, end: i + 3 })
    else runs[runs.length - 1].end = i + 3
    previous = cell
  }
  for (const cell of cells.values()) cell.box.applyMatrix4(parent.matrixWorld)
  const Index = position.count > 65535 ? Uint32Array : Uint16Array
  const indices = new Index(position.count)
  const index = new T.BufferAttribute(indices, 1).setUsage(T.DynamicDrawUsage)
  geometry.setIndex(index)
  mesh.frustumCulled = false
  mesh.userData.select = visible => {
    let changed = false
    for (const cell of cells.values()) {
      const shown = visible(cell.box)
      if (shown !== cell.shown) changed = true
      cell.shown = shown
    }
    if (!changed) return
    let count = 0
    for (const run of runs) {
      if (!run.cell.shown) continue
      for (let i = run.first; i < run.end; i++) indices[count++] = i
    }
    mesh.visible = count > 0
    geometry.setDrawRange(0, count)
    if (count) {
      index.clearUpdateRanges()
      index.addUpdateRange(0, count)
      index.needsUpdate = true
    }
  }
  return mesh
}

// A cell can be behind the house even when it's inside the camera frustum.
// Its entire box must project inside the solid wall, including the corners
// closest to the camera. Keep rooflines, edges and elevated views intact.
function behindHouse(eye, box) {
  const { min, max } = box
  const front = eye.z > .1 && max.z < -.1
  const rear = eye.z < -7.6 && min.z > -7.36
  if (!front && !rear) return false
  const depth = (front ? -.1 : -7.36) - eye.z
  const a = depth / (min.z - eye.z), b = depth / (max.z - eye.z)
  const inside = f => eye.x + (min.x - eye.x) * f > -6.55 && eye.x + (max.x - eye.x) * f < 6.55 &&
    eye.y + (min.y - eye.y) * f > -.4 && eye.y + (max.y - eye.y) * f < 8.2
  return inside(a) && inside(b)
}

export function sceneryView(root) {
  const frustum = new T.Frustum(), projection = new T.Matrix4()
  const previous = new T.Matrix4(), eye = new T.Vector3()
  const visible = box => frustum.intersectsBox(box) && !behindHouse(eye, box)
  const selectors = []
  root.traverse(obj => {
    if (obj.userData.select) selectors.push(obj.userData.select)
  })
  return camera => {
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (previous.equals(projection)) return visible
    previous.copy(projection)
    eye.copy(camera.position)
    frustum.setFromProjectionMatrix(projection)
    for (const select of selectors) select(visible)
    return visible
  }
}
