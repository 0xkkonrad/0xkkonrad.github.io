import { translate } from './localize.js'
import { aimLens, atCamera, firstPerson, focus, moveLens } from './camera.mjs'
import { clamp } from './map.mjs'
import { icon } from './icons.mjs'
import { gardenLens } from './garden.mjs'
import { steeringSide } from './stick.mjs'

const css = document.createElement('link')
css.rel = 'stylesheet'
css.href = new URL('./camera.css', import.meta.url)
document.head.append(css)

export function createCamera(room, canvas, { onShot, onExit }) {
  const panel = document.createElement('section')
  panel.id = 'viewfinder'
  panel.hidden = true
  panel.setAttribute('aria-label', 'Aparat fotograficzny')
  panel.innerHTML = `
    <div class="reticle" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></div>
    <div class="finderBrand" translate="no">Fuchs!</div>
    <button id="leaveCamera" type="button" aria-label="Odłóż aparat">Odłóż <kbd>Esc</kbd></button>
    <div id="finderStick" aria-hidden="true"><i></i></div>
    <div class="finderHelp">WASD · Ruch<br>Przeciągnij · Kadr</div>
    <button id="shutter" type="button" aria-label="Zrób zdjęcie" title="Zrób zdjęcie (Spacja)">
      ${icon('camera')}
    </button>
    <div class="zoomDial">
      <button id="zoomOut" type="button" aria-label="Oddal">−</button>
      <output id="magnification"></output>
      <button id="zoomIn" type="button" aria-label="Przybliż">+</button>
    </div>
    <p id="finderQuote" hidden></p>
    <p id="cameraError" role="alert" hidden>Nie udało się zrobić zdjęcia. Spróbuj ponownie.</p>
  `
  document.body.append(panel)
  const $ = (id) => panel.querySelector('#' + id)
  const stick = $('finderStick')
  const keys = new Set()
  let night, world, lens, previous, takenAt, originalFilter, pan, walk, dirty

  function zoom(value) {
    focus(lens, value, innerWidth / innerHeight)
    $('magnification').textContent = lens.zoom.toFixed(1).replace('.', ',') + '×'
    dirty = true
  }
  function draw() {
    // Let a short portrait pose play out. Keep the actual service clock paused.
    if (!night || !dirty) return
    room.frame(world.outside ? world.finder.time - world.finder.last : 0, world, null, lens)
    world.finder.last = world.finder.time
    const quote = $('finderQuote')
    if (quote.textContent !== translate(world.finder.caption)) {
      quote.textContent = translate(world.finder.caption)
      quote.hidden = !world.finder.caption
    }
    dirty = false
  }
  function reset() {
    keys.clear()
    pan = walk = null
    stick.firstElementChild.style.transform = ''
  }
  function enter(n) {
    if (night || (!n.outside && !atCamera(n))) return false
    night = n
    if (previous !== n || takenAt !== n.t) lens = n.outside ? gardenLens() : firstPerson(n)
    previous = n
    takenAt = n.t
    // Scene visibility and hover are frame-local. Never let a photographic
    // walk change which customers, glasses or prompts the player can reach.
    world = Object.assign(Object.create(n), { p: lens, visible: new Set(), hover: null, dirty: 0, photographing: true })
    world.finder = {
      time: 0,
      last: 0,
      until: 0,
      since: 0,
      caption: '',
      info: { outside: n.outside, fox: false, photobomb: false, sleepingFilistrzy: [] },
    }
    originalFilter = canvas.style.filter
    panel.hidden = false
    $('cameraError').hidden = true
    document.body.classList.add('photographing')
    reset()
    zoom(lens.zoom)
    draw()
    $('shutter').focus({ preventScroll: true })
    return true
  }
  function exit() {
    if (!night) return
    const n = night
    night = world = null
    panel.hidden = true
    reset()
    document.body.classList.remove('photographing')
    canvas.style.filter = originalFilter
    room.frame(0, n)
    onExit()
  }
  function expose() {
    if (!night) return
    draw()
    let image
    try {
      image = room.snapshot()
    } catch {
      image = null
    }
    if (!image) {
      $('cameraError').hidden = false
      return
    }
    night.effect('page', 1)
    const info = world.finder.info
    exit()
    onShot(image, info)
  }
  $('leaveCamera').onclick = exit
  $('shutter').onclick = expose
  $('zoomOut').onclick = () => zoom(lens.zoom - 0.25)
  $('zoomIn').onclick = () => zoom(lens.zoom + 0.25)
  panel.oncontextmenu = (e) => e.preventDefault()
  // Keep a fast drag from eating the next tap on a camera button.
  panel.addEventListener('touchstart', (e) => {
    if (!e.target.closest('button')) e.preventDefault()
  }, { passive: false })
  panel.addEventListener(
    'wheel',
    (e) => {
      if (!night) return
      e.preventDefault()
      zoom(lens.zoom * Math.exp(-e.deltaY * 0.0018))
    },
    { passive: false },
  )
  panel.onpointerdown = (e) => {
    if (!night || e.target.closest('button')) return
    e.preventDefault()
    panel.setPointerCapture(e.pointerId)
    if (steeringSide(e, 0.4) && !walk) {
      walk = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }
    } else if (!pan) pan = { id: e.pointerId, x: e.clientX, y: e.clientY, total: 0 }
  }
  panel.onpointermove = (e) => {
    if (!night) return
    if (e.pointerId === walk?.id) {
      const dx = e.clientX - walk.x,
        dy = e.clientY - walk.y
      const length = Math.max(42, Math.hypot(dx, dy))
      walk.dx = dx / length
      walk.dy = -dy / length
      stick.firstElementChild.style.transform = 'translate(' + walk.dx * 25 + 'px,' + -walk.dy * 25 + 'px)'
    } else if (e.pointerId === pan?.id) {
      const dx = e.clientX - pan.x,
        dy = e.clientY - pan.y
      pan.total += Math.abs(dx) + Math.abs(dy)
      pan.x = e.clientX
      pan.y = e.clientY
      const unit = 2.7 / Math.min(innerWidth, innerHeight)
      aimLens(lens, dx * unit, -dy * unit)
      dirty = true
    }
  }
  panel.onpointerup =
    panel.onpointercancel =
    panel.onlostpointercapture =
      (e) => {
        if (e.pointerId === walk?.id) {
          walk = null
          stick.firstElementChild.style.transform = ''
        }
        if (e.pointerId !== pan?.id) return
        const click = e.type === 'pointerup' && e.pointerType === 'mouse' && e.button === 0 && pan.total < 4
        pan = null
        if (click) expose()
      }
  const fire = ['KeyE', 'Space', 'Enter', 'NumpadEnter']
  window.addEventListener(
    'keydown',
    (e) => {
      if (!night || e.metaKey || e.ctrlKey || e.altKey || e.code === 'Tab') return
      e.preventDefault()
      e.stopPropagation()
      if (e.repeat) return
      if (e.code === 'Escape') exit()
      else if (fire.includes(e.code)) {
        if (
          (e.code === 'Enter' || e.code === 'NumpadEnter') &&
          panel.contains(document.activeElement) &&
          document.activeElement.tagName === 'BUTTON'
        )
          document.activeElement.click()
        else expose()
      } else keys.add(e.code)
    },
    true,
  )
  window.addEventListener('keyup', (e) => keys.delete(e.code), true)
  window.addEventListener('blur', reset)
  window.addEventListener('resize', () => {
    if (night) zoom(lens.zoom)
  })
  canvas.addEventListener('webglcontextlost', exit)

  const held = (...codes) => Number(codes.some((key) => keys.has(key)))
  function frame(dt) {
    if (!night) return
    const f = world.finder
    f.time += clamp(dt, 0, 0.24)
    if ((night.outside || f.last < f.until) && f.time - f.last >= 1 / 24) dirty = true
    if (keys.size || walk) {
      const seconds = clamp(dt, 0, 0.12)
      const right = held('KeyD') - held('KeyA') + (walk?.dx || 0)
      const forward = held('KeyW') - held('KeyS') + (walk?.dy || 0)
      const turn = held('ArrowRight') - held('ArrowLeft')
      const pitch = held('ArrowUp') - held('ArrowDown')
      const change = held('Equal', 'NumpadAdd') - held('Minus', 'NumpadSubtract')
      if (change) zoom(lens.zoom + change * seconds * 1.8)
      if (turn || pitch) aimLens(lens, turn * seconds * 1.9, pitch * seconds * 1.5)
      if (right || forward) moveLens(lens, night, right, forward, seconds * (held('ShiftLeft', 'ShiftRight') ? 4.7 : 2.55))
      if (right || forward || turn || pitch) dirty = true
    }
    draw()
  }
  return {
    get active() {
      return !!night
    },
    enter,
    exit,
    frame,
  }
}
