import { builtIn, cleanProfile, houses } from './config.js'

// These positions are part of shared codes, so keep the order stable.
// Each base face supplies its own jaw, complexion, brows and expression.
const men = [
  { id: 2, hairstyle: 'part', beard: 'handlebar', neck: 'bow' },
  { id: 3, hairstyle: 'curls', beard: 'none', neck: 'tie', smile: 'grin' },
  { id: 9, hairstyle: 'crop', beard: 'none', neck: 'bow', hair: '#36221c', skin: '#9e603e' },
  { id: 8, hairstyle: 'part', beard: 'pencil', neck: 'tie', gaze: 'arch' },
  { id: 12, hairstyle: 'crop', beard: 'goatee', neck: 'tie', glasses: 'gold' },
  { id: 13, hairstyle: 'curls', beard: 'none', neck: 'bow', glasses: 'round', nose: 'button' },
  { id: 0, hairstyle: 'part', beard: 'beard', neck: 'tie', gaze: 'merry' },
  { id: 17, hairstyle: 'curls', beard: 'curl', neck: 'bow', smile: 'laugh', skin: '#c18254' },
]
const women = [
  { id: 9, hairstyle: 'bob', hair: '#432821', neck: 'ribbon' },
  { id: 3, hairstyle: 'braid', glasses: 'round', neck: 'ribbon', smile: 'grin' },
  { id: 14, hairstyle: 'bun', glasses: 'cat', neck: 'bow' },
  { id: 8, hairstyle: 'bob', hair: '#d99b55', gaze: 'merry', neck: 'ribbon' },
  { id: 12, hairstyle: 'bun', hair: '#22191c', skin: '#874e37', glasses: 'gold', neck: 'ribbon' },
  { id: 2, hairstyle: 'braid', hair: '#753521', neck: 'bow' },
  { id: 17, hairstyle: 'bob', smile: 'grin', glasses: 'none', neck: 'ribbon' },
  { id: 4, hairstyle: 'bun', glasses: 'none', nose: 'chisel', neck: 'ribbon' },
]
// Pair a dark formal jacket and contrasting neckwear with each house's
// colours. The cap, ribbons, shield and interiors inherit the same house.
const tailoring = [
  ['#1d2938', '#314839', '#ad2839', '#deb259'],
  ['#222941', '#582930', '#a52840', '#e3b764'],
  ['#212935', '#4b2636', '#9c2a43', '#ddb96d'],
  ['#192333', '#2c4951', '#27768d', '#a52e32'],
  ['#2b2838', '#502936', '#953040', '#d2a554'],
  ['#2a3535', '#462d38', '#ab3438', '#d0994a'],
  ['#172941', '#344451', '#d99826', '#20528a'],
  ['#25323a', '#2e4247', '#b65330', '#148183'],
]
const groups = { M:'men', W:'women', X:'mixed' }
const pick = (list, random) => list[Math.floor(random() * list.length)]
const indices = [1,2,3,4,5,6,7,8]

export function randomLook(previous = '', random = Math.random) {
  const house = pick(houses.filter(d => 'F' + d.house !== previous.slice(0,2)), random)
  const group = pick(Object.keys(groups), random)
  const first = pick(indices.filter(n => n !== Number(previous[4])), random)
  const second = pick(indices.filter(n => n !== first), random)
  return 'F' + house.house + '-' + group + first + second
}

export function readLook(value) {
  const match = /^(F[1-8])-([MWX])([1-8])([1-8])$/.exec(value?.toUpperCase())
  if (!match) return null
  const [look, code, group, first, second] = match
  const colors = tailoring[builtIn(code).house - 1]
  const cast = [first, second].map((n, seat) => {
    const woman = group === 'W' || (group === 'X' && seat === 1)
    const outfit = woman ? women[n - 1] : men[n - 1]
    return cleanProfile({
      name:'', ...outfit, model:woman ? 'woman' : 'man',
      beard:woman ? 'none' : outfit.beard, jacket:colors[seat], tie:colors[seat + 2],
      cap:'house', band:'tricolour', tilt:[0, -.13, .13][n % 3],
    })
  })
  return { look, code, pack:{ version:1, cast, society:groups[group] } }
}

// A different house, edited profile or new nickname requires the full link.
export function matchingLook(look, code, pack) {
  if (!look) return null
  const preset = readLook(look)
  return preset?.code === code && JSON.stringify(preset.pack) === JSON.stringify(pack) ? preset.look : null
}
