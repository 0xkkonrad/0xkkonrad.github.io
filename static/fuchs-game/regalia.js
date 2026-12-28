// Protagonist regalia. models.js imports these dressers when fitting the
// moving joints, so only read the model primitives when a dresser runs.
import { group, panel, facets, box, cyl, rod, line, ball, dekiel } from './models.js'

const PI = Math.PI
const metal = {
  gold: [0xf8bd55, 0xffec9c, 0xa9642e],
  silver: [0xd6e5f7, 0xffffff, 0x7d91b4],
}
const capNames = ['house', 'teller', 'embroidered', 'barrel', 'sturmer']
const ink = 0x1b1c29
const shoulder = p => p.bandSide === 'left' ? 1 : -1
const finish = p => metal[p.metal] ?? metal.gold
const colour = (hex, fallback) => /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : fallback

// A small three-part clasp, mounted on the normal of the cloth.
function button(parent, finish, centre, radius, enamel) {
  const [alloy, glint, shade] = finish
  const stud = group(parent, ...centre)
  for (const [r, z, tint] of [[1, 0, shade], [.92, .16, alloy], [.68, .25, enamel], [.29, .33, glint]]) {
    cyl(stud, tint, 0, 0, z * radius, r * radius, r * radius, .18 * radius, 16).rotation.x = PI / 2
  }
  return stud
}

// A ribbon follows a sequence of cross-sections. Its edge vector can
// change at each section to fold the ribbon around the body or a loop.
function ribbon(parent, colors, edge, path) {
  const border = .075
  const bands = [edge, ...colors, edge]
  const stops = [1, ...Array.from({ length: colors.length + 1 },
    (_, i) => (1 - 2 * i / colors.length) * (1 - border)), -1]
  function point([x, y, z, dx, dy, dz = 0], t) {
    return [x + t * dx, y + t * dy, z + t * dz]
  }
  // One strip per yarn colour, two faces so a folded loop has a reverse.
  bands.forEach((c, i) => {
    const data = []
    let a = point(path[0], stops[i]), b = point(path[0], stops[i + 1])
    for (let k = 1; k < path.length; k++) {
      const u = point(path[k], stops[i]), v = point(path[k], stops[i + 1])
      data.push(...a, ...u, ...v, ...a, ...v, ...b, ...v, ...u, ...a, ...b, ...v, ...a)
      a = u
      b = v
    }
    facets(parent, c, data)
  })
}

// The front and rear runs share the same shoulder and hip seam. Keep
// clearance over the shirt, lapels, back belt and raised collar.
function sash(parent, colors, p) {
  const mirror = -shoulder(p)
  const hardware = finish(p)
  for (const side of [-1, 1]) {
    const route = [
      [-.231, 1.402, 0, .057, .005],
      [-.238, 1.39, .091, .057, .006],
      [-.248, 1.352, .164, .052, .017],
      [-.206, 1.277, .211, .041, .042],
      [-.124, 1.197, .231, .039, .043],
      [.016, 1.071, .234, .039, .043],
      [.152, .949, .223, .039, .043],
      [.267, .843, .172, .032, .049],
      [.326, .798, .093, .015, .055],
      [.341, .787, 0, 0, .057],
    ]
    ribbon(parent, colors, hardware[0], route.map(([x, y, z, dx, dy]) =>
      [mirror * x, y, side * z, mirror * dx, dy]))
  }
  button(parent, hardware, [mirror * .263, .85, .176], .043, colors[0]).rotation.y = mirror * .48
}

// Each watch-fob ribbon has two metal ends, a slider and its own link.
// The second piece is shorter and narrower, like a Weinzipfel.
function zipfel(parent, p, colors) {
  const side = shoulder(p)
  const [alloy, glint, shade] = finish(p)
  const clip = group(parent, side * .201, .858, .176)
  clip.rotation.y = side * .34
  button(clip, finish(p), [0, 0, .005], .026, colors[0])
  for (let i = 0; i < (p.zipfel === 'pair' ? 2 : 1); i++) {
    const fob = group(clip, 0, -.013, .008 + i * .018)
    fob.rotation.z = side * (i ? .37 : -.12)
    const w = i ? .022 : .033
    const end = i ? -.162 : -.209
    const r = .016
    for (const s of [-1, 1]) {
      rod(fob, alloy, [0, .004, 0], [s * r, -.012, 0], .004)
      rod(fob, shade, [s * r, -.012, 0], [0, -.029, 0], .004)
    }
    ribbon(fob, colors, alloy, [[0, -.029, 0, w, 0], [0, end, .009, w, 0]])
    for (const y of [-.029, end * .61, end]) {
      box(fob, alloy, 0, y, .008, w * 2.22, .022, .017)
      box(fob, glint, 0, y + .007, .017, w * 2.22, .005, .003)
    }
    ball(fob, shade, 0, end * .61, .018, .009)
  }
}

// A single loose F, a curled return and an exclamation stroke. This is
// a fictional monogram, shared by the raised wire pin and cap embroidery.
function zirkel(place, [alloy, glint]) {
  const thread = (color, height, points, width) =>
    line(place, color, points.map(([x, z]) => [x, height, z]), width, 10)
  thread(alloy, .004, [
    [-.127, -.041], [-.108, -.091], [-.023, -.089], [.058, -.073],
    [.078, -.088], [.028, -.106], [-.012, -.079], [-.04, .028],
    [-.072, .102], [-.119, .073], [-.069, .026],
  ], .009)
  thread(glint, .008, [
    [-.093, -.006], [-.066, -.027], [.015, -.022], [.048, .004],
    [.029, .054], [-.015, .068], [-.024, .012], [.021, -.048],
    [.046, -.027], [.054, .069], [.092, .021],
  ], .007)
  rod(place, alloy, [.129, 0, -.068], [.1, 0, .029], .014, .007)
  ball(place, glint, .092, .002, .065, .014)
}

function lapel(parent, p, colors) {
  const hardware = finish(p)
  // The sleeve option pairs a plain band with a pin over the heart.
  const s = p.band === 'arm' ? 1 : shoulder(p)
  const pin = group(parent, s * .183, 1.17, .216)
  pin.rotation.set(-.04, s * .3, -s * .095)
  if (p.band === 'pin' || p.band === 'arm') {
    const sign = group(pin, 0, 0, .009)
    sign.rotation.x = PI / 2
    sign.scale.setScalar(.41)
    zirkel(sign, hardware)
    return
  }
  if (p.band === 'folded') {
    // A flat crossed loop. The short top bridge turns away and disappears
    // under the front run. The two tails end in opposite oblique cuts.
    ribbon(pin, colors, hardware[0], [
      [-.054, -.114, .014, .03, -.002],
      [.026, .026, .04, .027, -.015],
      [.035, .063, .034, .03, .007],
      [.018, .078, .025, .017, .024],
      [-.018, .078, .019, -.017, .024],
      [-.035, .063, .013, -.03, .007],
      [-.026, .026, .009, -.027, -.015],
      [.057, -.108, .018, -.03, -.002],
    ])
  } else {
    // A gathered bow with separate front and reverse folds. The opening
    // between the two runs stays visible from a three-quarter view.
    for (const dir of [-1, 1]) {
      ribbon(pin, colors, hardware[0], [
        [0, 0, .012, .023, dir * .003],
        [dir * .031, -.062, .008, .029, dir * .012],
        [dir * .039, dir < 0 ? -.129 : -.112, .018, .033, -dir * .01],
      ])
      ribbon(pin, colors, hardware[0], [
        [0, 0, .021, 0, .022],
        [dir * .063, .014, .01, -.007 * dir, .042],
        [dir * .094, .017, .023, -.006 * dir, .045],
        [dir * .093, .017, .047, -.006 * dir, .044],
        [dir * .063, .012, .064, -.009 * dir, .038],
        [0, 0, .052, 0, .018],
      ])
    }
  }
  button(pin, hardware, [0, -.008, p.band === 'folded' ? .036 : .055], .026, colors[0])
}

export function dressBand(banda, costume, uniform) {
  const p = costume ?? {}
  const colors = uniform.colors
  const band = p.band ?? 'fox'
  if (band === 'repeat') sash(banda, [colors[0], colors[1], colors[0]], p)
  else if (band === 'single' || band === 'fox' || band === 'tricolour') {
    sash(banda, colors.slice(0, band === 'single' ? 1 : band === 'fox' ? 2 : 3), p)
  } else if (['folded', 'bow', 'pin', 'arm'].includes(band)) lapel(banda, p, colors)
  if (p.zipfel === 'single' || p.zipfel === 'pair') zipfel(banda, p, colors)
  return banda
}

// The limb is one local unit long from shoulder to elbow. The rig sets
// its final length and rotates the ornament with the upper sleeve.
export function dressArm(limb, costume, uniform, side) {
  if (costume?.band !== 'arm' || side !== shoulder(costume)) return
  const edge = finish(costume)[0]
  const stops = [.315, .331, .649, .665]
  const radius = y => .113 - .021 * y
  const bands = [edge, uniform.colors[0], edge]
  bands.forEach((tint, i) => {
    const a = stops[i], b = stops[i + 1]
    cyl(limb, tint, 0, (a + b) / 2, 0, radius(b), radius(a), b - a, 16)
  })
}

// Profiled caps use successive elliptical sections. The front follows
// the raised forehead seam of the game's dekiel. A shift in the centre
// line gives the Biedermeier its rearward tilt and the beret its drape.
function cloth(cap) {
  const count = 20
  let previous
  function section(tint, rx, rz, y, lift, x = 0, z = 0, fold = 0) {
    const ring = Array.from({ length: count }, (_, i) => {
      const t = 2 * PI * i / count
      const side = Math.sin(t), fore = Math.cos(t)
      const crease = fold * (.009 * Math.sin(5 * t) + .005 * Math.cos(7 * t))
      return [
        x + (rx + crease) * side,
        y + lift * Math.max(0, fore) ** 2 + fold * .033 * side + crease,
        z + (rz + crease) * fore,
      ]
    })
    const data = []
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count
      if (previous) data.push(...previous[i], ...previous[j], ...ring[i], ...ring[i], ...previous[j], ...ring[j])
      else data.push(0, .012, 0, ...ring[j], ...ring[i])
    }
    facets(cap, tint ?? 0x101018, data)
    previous = ring
  }
  function close(tint, centre) {
    const data = []
    for (let i = 0; i < count; i++) data.push(...centre, ...previous[i], ...previous[(i + 1) % count])
    facets(cap, tint, data)
  }
  section(null, .252, .258, -.035, .053)
  return { section, close }
}

// Pressed leather with a turned-down edge. A long Biedermeier peak
// projects well beyond the face. The Baltic peak is a smaller half moon.
function peak(cap, long) {
  const leather = [], edge = [], shine = []
  let prev
  for (let i = 0; i <= 16; i++) {
    const t = (i / 16 - .5) * (long ? 2.64 : 2.28)
    const x = Math.sin(t), z = Math.cos(t)
    const arc = Math.sin(PI * i / 16)
    const h = -.035 + .053 * z * z
    const a = [.235 * x, h, .24 * z]
    const b = [(.258 + (long ? .036 : .012) * arc) * x,
      h - (long ? .064 : .047) * arc, .26 * z + (long ? .194 : .105) * arc]
    const c = [b[0], b[1] - .011, b[2]]
    if (prev) {
      const [u, v, w] = prev
      const material = i === 4 ? shine : leather
      material.push(...u, ...v, ...b, ...u, ...b, ...a)
      edge.push(...v, ...w, ...c, ...v, ...c, ...b, ...u, ...a, ...c, ...u, ...c, ...w)
    }
    prev = [a, b, c]
  }
  facets(cap, 0x1b1b24, leather)
  facets(cap, 0x080a12, edge)
  facets(cap, 0x444758, shine)
}

function tailored(cap, type, colors, crown, trim) {
  const { section, close } = cloth(cap)
  if (type === 'beret') {
    section(ink, .255, .261, .005, .045)
    section(trim, .257, .262, .014, .044)
    section(crown, .302, .282, .042, .036, -.041, -.006, .86)
    section(crown, .319, .295, .077, .021, -.048, -.012, 1)
    section(crown, .288, .26, .129, .01, -.048, -.011, .84)
    section(crown, .205, .172, .156, 0, -.047, -.013, .36)
    close(crown, [-.045, .17, -.016])
    return
  }
  section(colors[2], .254, .26, -.006, .049)
  section(colors[1], .255, .261, .023, .045)
  section(colors[0], .256, .262, .052, .041)
  section(trim, .258, .264, .061, .041)
  if (type === 'bieder') {
    section(crown, .248, .25, .128, .02, 0, -.023)
    section(crown, .221, .224, .198, 0, 0, -.054)
    section(trim, .215, .217, .206, 0, 0, -.054)
    section(crown, .194, .195, .21, 0, 0, -.054)
    close(crown, [0, .21, -.054])
  } else {
    section(crown, .273, .276, .097, .014)
    section(crown, .271, .275, .123, 0)
    section(trim, .263, .267, .13, 0)
    section(crown, .235, .242, .132, 0)
    close(crown, [0, .132, 0])
  }
  peak(cap, type === 'bieder')
}

function drape(cap, colors, hardware) {
  for (const s of [-1, 1]) {
    const clasp = button(cap, hardware, [s * .254, .054, .007], .028, colors[0])
    clasp.rotation.y = s * PI / 2
  }
  colors.forEach((c, i) => {
    const cord = Array.from({ length: 11 }, (_, j) => {
      const t = j * PI / 10
      return [.262 * Math.cos(t), .07 - .017 * i + .009 * Math.sin(t), .271 * Math.sin(t)]
    })
    line(cap, c, cord, .008, 10)
  })
}

// The decoration lives in the plane of the actual top, including the
// forward fold on the Stürmer and the swept-back brimless Tönnchen.
function embroidery(cap, type, motif, colors, hardware) {
  if (motif === 'none') return
  const mark = group(cap, 0, .143, 0)
  switch (type) {
    case 'teller':
      mark.position.y = .151
      mark.scale.setScalar(1.33)
      break
    case 'barrel':
      mark.position.set(0, .191, -.060)
      mark.rotation.x = -.12
      mark.scale.setScalar(.81)
      break
    case 'sturmer':
      mark.position.set(0, .218, .129)
      mark.rotation.x = Math.atan(.45)
      mark.scale.setScalar(.76)
      break
    case 'baltic':
      mark.position.y = .137
      mark.scale.setScalar(1.13)
      break
    case 'bieder':
      mark.position.set(0, .215, -.054)
      mark.scale.setScalar(.96)
      break
    case 'beret':
      mark.position.set(.141, .159, .194)
      mark.rotation.set(.73, .7, 0, 'YXZ')
      mark.scale.setScalar(.43)
      cyl(mark, ink, 0, -.057, 0, .204, .169, .115, 24)
      break
  }
  const [alloy, glint, shade] = hardware
  if (motif === 'zirkel') return zirkel(mark, hardware)
  if (motif === 'rosette') {
    // Eight interlocking petal loops with a contrasting satin centre.
    for (let i = 0; i < 8; i++) {
      const petal = group(mark)
      petal.rotation.y = i * PI / 4
      line(petal, i % 2 ? glint : alloy, [
        [-.015, .001, .026], [-.058, .001, .098], [-.04, .002, .154],
        [0, .002, .186], [.046, .003, .13], [.042, .004, .081], [.01, .005, .025],
      ], .007, 10)
    }
  } else {
    // Alternating thread directions give each point two tones. On the
    // Baltic cap the open star is formed by two interleaved cord squares.
    const tip = (i, radius) => [radius * Math.sin(i * PI / 8), 0, radius * Math.cos(i * PI / 8)]
    for (let i = 0; i < 16; i += 2) {
      const a = tip(i, .187), left = tip(i - 1, .081), right = tip(i + 1, .081)
      if (type === 'baltic') {
        rod(mark, i % 4 ? alloy : glint, a, tip(i + 4, .187), .006, .006, 5)
        rod(mark, alloy, a, tip(i + 6, .187), .0045, .0045, 5)
      } else {
        panel(mark, colors[1], left, a, [0, 0, 0])
        panel(mark, i % 4 ? alloy : glint, a, right, [0, 0, 0])
        rod(mark, shade, left, a, .004, .004, 5)
        rod(mark, alloy, a, right, .004, .004, 5)
      }
    }
  }
  cyl(mark, alloy, 0, .005, 0, .053, .053, .01, 20)
  cyl(mark, colors[2], 0, .012, 0, .041, .041, .006, 20)
  ball(mark, glint, 0, .016, 0, .017, .011, .017)
}

export function dressCap(face, costume, uniform) {
  // Only a house cap inherits the communal trim. An individual cut keeps
  // its own defaults, even when it happens to match the house silhouette.
  const inherited = !costume?.cap || costume.cap === 'house'
  const p = { ...costume }
  if (inherited) {
    p.crown ??= uniform.crown
    if (!p.braid || p.braid === 'house') p.braid = uniform.braid
    if (!p.emblem || p.emblem === 'auto') p.emblem = uniform.emblem
  }
  const type = inherited ? capNames[uniform.hat] : p.cap
  const pos = [0, .171, -.015]
  const colors = uniform.colors
  const novice = type === 'black' || type === 'beret'
  const crown = colour(p.crown, novice ? ink : type === 'sturmer' ? 0xfff0d7 : colors[0])
  const braid = p.braid ?? 'house'
  const plain = braid === 'plain' || (novice && braid === 'house')
  // On a plain novice cap the monogram is a separate metal badge. Picking
  // silver for a Latvian candidate must leave the velvet edge untrimmed.
  const hardware = metal[braid] ?? (plain ? finish(p) : metal.gold)
  const trim = plain ? crown : hardware[0]
  const auto = !p.emblem || p.emblem === 'auto'
  const motif = auto ? ({ embroidered: 'star', baltic: 'star', barrel: 'zirkel', sturmer: 'zirkel' }[type] ?? 'none') : p.emblem
  const style = capNames.indexOf(type)
  let cap
  if (type === 'none') cap = group(face, ...pos)
  else if (style > 0 && braid === 'house' && auto && !p.crown) {
    // Untouched house caps keep the same meshes as all other members.
    cap = dekiel(face, 'fuks', ...pos, false, { hat: style, colors })
  } else {
    if (style > 0 || type === 'black') {
      const cloth = type === 'black' ? [crown, 0x15161e, 0x191b24]
        : type === 'sturmer' ? [plain ? crown : braid === 'house' ? colors[0] : trim, ...colors.slice(1)]
        : [crown, ...colors.slice(1)]
      cap = dekiel(face, 'fuks', ...pos, false, {
        hat: style > 0 ? style : 2, colors: cloth, bare: true, braidColor: trim, crownColor: crown,
      })
      if (type === 'sturmer' && !plain) drape(cap, colors, hardware)
    } else {
      cap = group(face, ...pos)
      tailored(cap, type, colors, crown, trim)
    }
    embroidery(cap, type, motif, colors, hardware)
  }
  cap.userData.raise = type === 'beret' ? .007 : 0
  cap.userData.exposed = type === 'none' ? 'full' : type === 'barrel' ? 'sides' : 'none'
  return cap
}
