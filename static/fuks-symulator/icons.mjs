// Art deco pictograms: one cut-out picture per name in assets/icons. An art direction is a folder of these files,
// so another direction means other files under the same names. The art comes from an image model and is never
// drawn in code.
const drinks = ['light', 'dark', 'zero', 'berry', 'tea', 'blend', 'darkBerry']
const marks = ['mugClean', 'mugDirty', 'shelf', 'foamFlat', 'foamTall', 'half', 'syrup', 'sink', 'tankard', 'guidebook', 'keys', 'trophy', 'album', 'camera']
export const iconNames = [...drinks, ...marks]
export function iconFile(name) {
  if (!iconNames.includes(name)) throw new RangeError('Unknown icon: ' + name)
  return './assets/icons/' + name + '.webp'
}
// The pictures are decoration. The control or the words next to each one carry its name.
export const icon = (name, role = '') =>
  '<img class="icon' + (role && ' ' + role) + '" src="' + iconFile(name) + '" alt="" draggable="false" />'
