import { PI, sides, group, box, cyl, panel, ball, rod, facets, gold } from './models.js'

// These four houses use their own elevations and roofs. The masonry footprint
// matches the walking and camera bounds. Face-local +Z always points outside.
const snow = 0xf3f8ff, wood = 0x603322, steel = 0x233541, amber = 0xffc777
const front = 0, right = 1, rear = 2, left = 3

function elevationsOf(wall, light, build) {
  for (const [face, x, z] of [[front, 0, 0], [right, 6.6, -3.72], [rear, 0, -7.44], [left, -6.6, -3.72]]) {
    const part = parent => {
      const g = group(parent, x, 0, z)
      g.rotation.y = face * PI / 2
      return g
    }
    build(part(wall), part(light), face, face === front || face === rear)
  }
}

function foundation(wall, { plaster }, top, plinth, entryWidth = 5.2) {
  box(wall, plinth, 0, .4, -3.72, 13.31, 1.74, 7.62)
  box(wall, plinth, 0, .5, .2, entryWidth, 1.64, .5)
  box(wall, plaster, 0, (top + 1.25) / 2, -3.72, 13.2, top - 1.25, 7.44)
  box(wall, plaster, 0, 2.92, .16, entryWidth, 3.23, .45)
  // Recesses between dressed courses carry around the uphill elevation.
  for (let i = 0; i < 5; i++) {
    const y = 1.103 - i*.319
    box(wall, plinth, 0, y, -3.72, 13.392, .296, 7.696)
    box(wall, plinth, 0, y, .225, entryWidth+.051, .296, .528)
  }
  for (const k of sides) {
    const x = k*1.462
    panel(wall, wood, [x,1.311,.439], [x,-.179,2.284], [x,-.179,.439])
  }
}

// A tapered shaft with sixteen concave flutes. The grooves catch the light
// without the cost of making a circle of separate high-sided cylinders.
function column(wall, x, trim) {
  const z = .253, data = []
  const point = (i, y, radius) => {
    const angle = i * PI / 16
    const r = i % 2 ? radius - .033 : radius
    return [x + Math.sin(angle) * r, y, z + Math.cos(angle) * r]
  }
  for (let i = 0; i < 32; i++) {
    const a = point(i, 1.73, .292), b = point(i + 1, 1.73, .292)
    const c = point(i + 1, 7.41, .244), d = point(i, 7.41, .244)
    data.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  facets(wall, trim, data)
  for (const [y, w] of [[1.44,.8],[7.72,.82]]) box(wall, trim, x, y, z, w, .19, w)
  for (const [y, r, h] of [[1.58,.378,.15],[1.71,.328,.13],[7.34,.283,.11],[7.56,.375,.145]])
    cyl(wall, trim, x, y, z, r, r, h, 26)
  cyl(wall, trim, x, 7.45, z, .363, .24, .18, 26)
}

function portico(wall, light, winter, finish, windowBay) {
  const { plaster, roof, trim, seam } = finish
  foundation(wall, finish, 8.18, 0xb9a997, 3.884)
  for (const y of [1.32, 4.65, 7.9, 8.16])
    box(wall, trim, 0, y, -3.72, 13.54, .16, 7.82)
  elevationsOf(wall, light, (g, panes, face, broad) => {
    const positions = face === front ? [-5.37,5.37] : broad ? [-4.56,-1.5,1.5,4.56] : [-1.76,1.76]
    for (const x of positions) {
      windowBay(g, panes, x, 2.95, .04, false, amber, trim)
      windowBay(g, panes, x, 6.18, .04, false, x < 0 ? 0x576987 : 0xfeb363, trim)
      for (const y of [4.23,7.46]) box(g, trim, x, y, .085, 2.16, .11, .33)
    }
    for (const k of sides) {
      if (face === front) windowBay(g, panes, k * 1.13, 5.73, .04, true, 0xffd484, trim)
      const x = k * (broad ? 6.33 : 3.45)
      box(g, trim, x, 4.54, .032, .37, 6.55, .108)
      for (const y of [1.53,7.66]) box(g, trim, x, y, .061, .5, .27, .16)
    }
  })
  // A low hipped roof behind a projecting temple front.
  const tile = winter ? snow : roof
  box(wall, roof, 0, 8.29, -3.72, 13.91, .14, 8.23)
  for (const k of sides) {
    const edge = -3.72 + k * 4.12
    panel(wall, tile, [-6.96,8.35,edge], [6.96,8.35,edge], [3.65,9.81,-3.72], [-3.65,9.81,-3.72])
    panel(wall, tile, [k*6.96,8.35,.4], [k*6.96,8.35,-7.84], [k*3.65,9.81,-3.72])
    if (!winter) for (let i = -4; i <= 4; i++)
      rod(wall, seam, [i*1.53,8.36,edge], [i*.82,9.81,-3.72], .028)
    for (const x of [2.43,4.09]) column(wall, k * x, trim)
  }
  // Keep the frieze behind the winter garland at z=.72.
  for (const [y, h, width, depth] of [[1.31,.16,9.04,.81],[7.95,.36,9.17,.838],[8.29,.34,9.28,.92],[8.49,.12,9.54,1.857]])
    box(wall, trim, 0, y, .179, width, h, depth)
  for (let i = -15; i <= 15; i++) box(wall, trim, i*.296, 8.31, .702, .158, .185, .19)
  panel(wall, plaster, [-4.61,8.52,.89], [4.61,8.52,.89], [0,10.43,.89])
  for (const k of sides) {
    const end = k * 4.74
    panel(wall, tile, [end,8.51,1.11], [0,10.53,1.11], [0,10.53,-3.74], [end,8.51,-3.74])
    box(wall, trim, end / 2, 9.49, 1.08, 5.21, .22, .29).rotation.z = -k * .4
    box(wall, trim, k*2.03, 9.39, .971, 4.4, .078, .15).rotation.z = -k * .4
    panel(wall, roof, [0,10.52,-3.73], [end,8.51,-3.73], [0,8.51,-3.73])
  }
  // Sunburst over the entrance, recessed into the pediment.
  for (let i = 0; i < 13; i++) {
    const a = PI * i / 12
    const h = 1.08 - .49 * Math.sin(a)
    rod(wall, trim, [0,8.96,.955], [1.46*h*Math.cos(a),8.96+1.22*h*Math.sin(a),.955], .061, .025)
  }
  cyl(wall, trim, 0, 9.03, 1.01, .443, .443, .133, 34).rotation.x = PI / 2
  ball(wall, gold, 0, 9.03, 1.069, .301, .301, .091, true)
}

// Each carved board pinches in below the rail, leaving diamond-shaped openings.
function balcony(g, y, width, n, trim, winter) {
  const step = width / n
  box(g, wood, 0, y, .29, width+.24, .18, .81)
  for (const [h, thick] of [[.13,.14],[.88,.1],[.98,.079]])
    box(g, h === .98 ? wood : trim, 0, y+h, .61, width+.25, thick, .139)
  if (winter) box(g, snow, 0, y+1.065, .61, width+.28, .11, .17)
  for (let i = 0; i < n; i++) {
    const x = (i + .5 - n / 2) * step
    const point = (u, h) => [x + u * step, y + h, .614]
    const profile = [[.432,.16],[.432,.38],[.187,.55],[.435,.73],[.435,.86]]
    for (let j = 1; j < profile.length; j++) {
      const [a,b] = profile[j-1], [c,d] = profile[j]
      panel(g, trim, point(-a,b), point(a,b), point(c,d), point(-c,d))
    }
    if (i % 2) box(g, 0xf3cb85, x, y+.317, .63, .108, .108, .043).rotation.z = PI / 4
  }
  for (let i = 0; i <= n; i += 4) {
    const x = -width/2 + i*step
    box(g, wood, x, y+.52, .6, .11, 1.19, .158)
    box(g, trim, x, y+1.114, .6, .173, .099, .177)
    rod(g, wood, [x,y-.61,0], [x,y-.07,.565], .077)
  }
  for (const s of sides) box(g, wood, s*width/2, y+.94, .31, .137, .146, .66)
}

function chalet(wall, light, winter, finish) {
  const { plaster, roof, trim, seam } = finish
  foundation(wall, finish, 7.64, 0xa59a8c)
  const ridge = 12.22, half = 7.31, rise = 5.04
  for (const k of sides) {
    const pitch = -k * Math.atan2(rise, half)
    const span = Math.hypot(rise, half)
    box(wall, roof, k*half/2, ridge-rise/2, -3.72, span+.1, .216, 9.62).rotation.z = pitch
    if (winter) box(wall, snow, k*half/2, ridge-rise/2+.155, -3.72, span+.19, .174, 9.67).rotation.z = pitch
    else for (let i = 0; i <= 17; i++)
      box(wall, seam, k*half*i/17, ridge+.135-rise*i/17, -3.72, .068, .069, 9.63)
    for (let i = -5; i <= 5; i++)
      box(wall, wood, k*half/2, ridge-rise/2-.186, -3.72+i*.91, span, .172, .114).rotation.z = pitch
  }
  elevationsOf(wall, light, (g, panes, face, broad) => {
    box(g, wood, 0, 6.12, .026, broad ? 13.2 : 7.46, 3, .11)
    for (let i = 0; i < 11; i++)
      box(g, trim, 0, 4.692+i*.278, .08, broad ? 13.38 : 7.61, .202, .052)
    if (broad) {
      panel(g, wood, [-6.6,7.58,.024],[6.6,7.58,.024],[0,ridge-.08,.024])
      for (let i = -11; i <= 11; i++) {
        const h = 4.362 - Math.abs(i)*.391
        box(g, trim, i*.555, 7.59+h/2, .041, .501, h, .12)
      }
      for (const k of sides) {
        const pitch = -k * Math.atan2(rise, half)
        box(g, trim, k*half/2, ridge-rise/2-.082, 1.128, Math.hypot(rise,half)+.22, .314, .151).rotation.z = pitch
        box(g, plaster, k*half/2, ridge-rise/2-.062, 1.215, Math.hypot(rise,half)+.22, .061, .039).rotation.z = pitch
      }
      for (let i = -3; i <= 3; i++)
        box(g, wood, i*2.03, ridge-.399-Math.abs(i)*1.4, .583, .255, .346, 1.2)
      balcony(g, 4.62, 12.82, 36, trim, winter)
      balcony(g, 8.02, 5.73, 16, trim, winter)
      for (const x of [-1.52,0,1.52]) casement(x, 9.19, 1.063, 1.881, false)
    }
    function casement(x, y, width, h, shutters) {
      box(g, wood, x, y, .136, width+.19, h+.187, .149)
      box(panes, y > 5 && x < 0 ? 0x718094 : amber, x, y, .224, width, h, .041)
      box(g, wood, x, y, .25, .079, h, .049)
      box(g, wood, x, y+.228, .25, width, .095, .041)
      if (!shutters) return
      for (const k of sides) {
        const u = x + k*(width/2+.339)
        box(g, 0x244d42, u, y, .154, .431, h+.17, .124)
        for (const j of sides) box(g, 0x42745d, u, y+j*h*.34, .226, .411, .112, .055)
      }
    }
    for (const x of broad ? [-4.68,-1.5,1.5,4.68] : [-1.82,1.82]) {
      casement(x, 6.035, 1.58, 1.94, true)
      if (face === front && Math.abs(x) < 2) continue
      casement(x, 2.91, 1.715, 1.86, true)
      box(g, trim, x, 1.954, .24, 1.98, .301, .368)
      for (let j = -4; j <= 4; j++) {
        ball(g, 0x255349, x+j*.202, 2.12, .303, .227, .171, .18)
        if (!winter) ball(g, j % 3 ? 0xde4945 : 0xffedbe, x+j*.202, 2.17 + .061*Math.cos(j*4), .432, .127)
      }
      if (winter) box(g, snow, x, 2.246, .28, 2.084, .121, .36)
    }
  })
  box(wall, 0xb9997c, 3.8, 10.1, -4.89, .78, 2.64, .97)
  box(wall, roof, 3.8, 11.47, -4.89, .973, .17, 1.139)
  if (winter) box(wall, snow, 3.8, 11.62, -4.89, 1.022, .146, 1.174)
}

// A pane has an upper sky reflection and a lower warm or shaded pool. The
// diagonal horizon continues behind the mullions. A few occupied bays carry
// pendant lamps in silhouette, visible both in the studio and at dusk.
function glazing(g, panes, x, y, z, width, h, count, frame, lit, pendant = false) {
  const pitch = width / count, top = y + h/2
  box(g, frame, x, y, z, width+.146, h+.152, .074)
  for (let i = 0; i < count; i++) {
    const l = x-width/2+i*pitch, r = l+pitch, cx = l+pitch/2
    const warm = lit.includes(i)
    const pane = warm ? 0xfeb86c : 0x426078
    const reflection = warm ? 0xffd692 : 0x7294a4
    box(panes, pane, cx, y, z+.047, pitch, h, .023)
    const horizon = a => y + h*(.047+.254*a/count)
    panel(panes, reflection, [l,top,z+.064], [r,top,z+.064], [r,horizon(i+1),z+.064], [l,horizon(i),z+.064])
    if (i) box(g, frame, l, y, z+.079, .062, h+.097, .083)
    if (!warm || !pendant || i === lit[1]) continue
    const hang = y+.089*h
    box(g, steel, cx, (hang+top)/2, z+.09, .026, top-hang, .035)
    box(panes, 0xffefb7, cx, hang-.067, z+.091, .4, .11, .047)
    panel(g, frame, [cx-.277,hang,z+.11], [cx+.277,hang,z+.11], [cx+.134,hang+.186,z+.11], [cx-.134,hang+.186,z+.11])
  }
}

function slab(g, colour, winter, x, y, z, w, h, d) {
  box(g, colour, x, y, z, w, h, d)
  if (winter) box(g, snow, x, y+h/2+.061, z, w+.04, .129, d+.04)
}

// The ribbon window wraps the corner of the white cantilever. A glazed
// stairwell and a smaller penthouse rise through two separate roof terraces.
function bauhaus(wall, light, winter, finish) {
  const { plaster, roof, trim } = finish
  foundation(wall, finish, 8.19, 0x858681)
  const red = 0xc13e28
  box(wall, plaster, -2.05, 6.42, -3.67, 9.424, 3.63, 7.92)
  box(wall, plaster, 4.36, 5.85, -1.736, 3.64, 9.27, 4.24)
  box(wall, plaster, 1.52, 9.031, -5.14, 5.82, 1.86, 3.83)
  slab(wall, roof, winter, 0, 8.25, -3.72, 13.66, .163, 8.103)
  slab(wall, roof, winter, 4.36, 10.539, -1.736, 3.78, .135, 4.39)
  slab(wall, roof, winter, 1.52, 10.028, -5.14, 5.96, .163, 3.96)
  glazing(wall, light, .431, 9.137, -3.19, 2.951, 1.257, 3, trim, [0])
  glazing(wall, light, -1.386, 6.23, .326, 7.29, 1.673, 7, trim, [4,5,6])
  glazing(wall, light, -5.83, 6.23, .326, 1.54, 1.673, 2, trim, [])
  glazing(wall, light, -4.53, 3.09, .057, 3.53, 1.621, 4, trim, [2,3])
  box(wall, trim, -2.08, 5.33, .364, 9.233, .083, .204)
  slab(wall, red, winter, -.224, 4.578, .624, 5.826, .192, 1.161)
  box(wall, trim, -2.317, 2.946, .379, .415, 3.184, .142)
  box(wall, trim, 2.895, 5.88, .404, .207, 9.13, .099)
  // A single, tall glass slot broken by the intermediate stair landings.
  glazing(wall, light, 4.765, 5.918, .413, 1.917, 7.986, 2, trim, [1])
  for (let i = 0; i < 6; i++)
    box(wall, trim, 4.765, 2.97+i*1.218, .526, 2.033, .077, .088)
  // The railing follows the exposed front and left edge, returning to the
  // roof room on the garden side.
  for (const z of [.118,-7.528]) {
    const end = z > 0 ? 2.52 : -1.409
    for (const y of [8.764,9.214]) box(wall, trim, (end-6.548)/2, y, z, end+6.548, .076, .071)
    for (let i = 0; i <= 5; i++)
      box(wall, trim, -6.548+(end+6.548)*i/5, 8.767, z, .068, .928, .071)
  }
  for (const y of [8.764,9.214]) box(wall, trim, -6.548, y, -3.705, .071, .076, 7.646)
  for (let i = 1; i < 5; i++) box(wall, trim, -6.548, 8.767, .118-i*1.529, .068, .928, .071)
  elevationsOf(wall, light, (g, panes, face) => {
    if (face === front) return
    if (face === rear) {
      glazing(g, panes, .532, 6.23, .228, 11.091, 1.673, 11, trim, [4,5,6,9,10])
      glazing(g, panes, -1.52, 9.096, -.345, 4.938, 1.03, 5, trim, [0,1])
      glazing(g, panes, -2.4, 3.091, .051, 7.022, 1.621, 7, trim, [0,1,2,6])
      glazing(g, panes, 4.615, 3.091, .051, 2.363, 1.621, 2, trim, [0,1])
      slab(g, red, winter, 4.614, 4.196, .178, 2.647, .119, .55)
    } else {
      const wrapped = face === left
      glazing(g, panes, wrapped ? .688 : -.097, 6.23, wrapped ? .197 : .047, wrapped ? 6.35 : 5.91, 1.673, 6, trim, [0,1])
      glazing(g, panes, -.229, 3.091, .051, 5.915, 1.621, 6, trim, [2,3,4])
      if (wrapped) glazing(g, panes, -1.4, 9.096, -5.168, 2.97, 1.03, 3, trim, [2])
      else glazing(g, panes, -1.892, 9.412, -.378, 2.302, 1.171, 2, trim, [])
    }
  })
}

function glassHall(wall, light, winter, finish) {
  const { plaster, roof, trim, seam } = finish
  foundation(wall, finish, 8.168, 0x676466)
  // Thin recessed steelwork under the wide overhang, with a timber soffit.
  for (const y of [1.32,4.728,8.118]) {
    box(wall, roof, 0, y, -3.72, 13.699, .25, 7.973)
    box(wall, trim, 0, y+.061, -3.72, 13.753, .056, 8.026)
  }
  box(wall, plaster, 0, 8.202, -3.63, 15.486, .125, 10.113)
  slab(wall, roof, winter, 0, 8.406, -3.63, 15.562, .294, 10.221)
  for (let i = -6; i <= 6; i++)
    box(wall, trim, i*1.2, 8.083, -3.63, .099, .148, 10.085)
  for (const s of sides) {
    box(wall, seam, 0, 8.436, -3.63+s*5.122, 15.559, .071, .041)
    box(wall, seam, s*7.786, 8.436, -3.63, .041, .071, 10.24)
  }
  // An elevated strip of clerestory glass lights the middle of the hall.
  box(wall, seam, -.684, 8.95, -3.67, 9.125, .821, 2.262)
  for (const s of sides) {
    const row = group(light, -.684, 8.99, -3.67+s*1.132)
    for (let i = -4; i <= 4; i++) box(row, i < -1 ? 0x88afbb : 0xffcf88, i, 0, 0, .93, .61, .043)
    box(light, 0x88afbb, -.684+s*4.566, 8.99, -3.67, .058, .61, 2.065)
  }
  slab(wall, roof, winter, -.684, 9.431, -3.67, 9.69, .182, 2.684)
  // A cedar entrance and offset hearth interrupt the otherwise continuous
  // glass grid. The outer fins stand clear of the panes along every face.
  for (const s of sides) for (let i = 0; i < 6; i++)
    box(wall, trim, s*(1.788+i*.145), 2.939, .382, .043, 3.163, .061)
  slab(wall, trim, winter, 0, 4.578, .643, 5.433, .166, 1.176)
  box(wall, plaster, 4.94, 5.491, -6.832, 1.564, 8.653, 1.905)
  for (let i = 0; i < 27; i++)
    box(wall, trim, 4.94, 1.486+i*.312, -7.792, 1.568, .033, .031)
  slab(wall, roof, winter, 4.94, 9.896, -6.832, 1.786, .15, 2.12)
  elevationsOf(wall, light, (g, panes, face, broad) => {
    const span = broad ? 12.952 : 7.229
    if (face === front) {
      for (const k of sides) glazing(g, panes, k*4.579, 3.049, .014, 3.804, 2.968, 3, steel, k < 0 ? [1,2] : [0], true)
    } else {
      glazing(g, panes, 0, 3.049, .014, span, 2.968, broad ? 10 : 6, steel, [0,1,4,5,6], true)
    }
    glazing(g, panes, 0, 6.407, .014, span, 2.989, broad ? 10 : 6, steel, broad ? [3,4,5,6,9] : [1,2], true)
    for (const y of [3.815,7.127])
      box(g, steel, 0, y, .146, span+.079, .078, .083)
    for (let i = 0; i <= (broad ? 10 : 6); i += 2) {
      const x = (i/(broad ? 10 : 6)-.5)*span
      if (face === front && Math.abs(x) < 2.6) continue
      box(g, trim, x, 4.74, .157, .139, 6.702, .246)
    }
    if (face !== front) return
    for (const k of sides) {
      box(g, trim, k*2.568, 4.752, .194, .134, 6.775, .308)
      for (let i = 0; i < 4; i++) {
        const x = k*(5.285+i*.323)
        box(g, plaster, x, 6.412, .235, .089, 3.12, .424).rotation.y = .424
      }
    }
  })
}

export const elevations = { 5: portico, 6: chalet, 7: bauhaus, 8: glassHall }
