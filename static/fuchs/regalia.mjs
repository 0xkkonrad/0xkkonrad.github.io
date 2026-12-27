export const colours = { welecja: [0x275547, 0xffdd99, 0x842f32] }
export const bandColours = colours
export const affiliation = () => 'welecja'
export const isFilister = (id) => [1, 7, 11, 16].includes(id)
export let style = 1
export function dress(c) {
  colours.welecja = c.colors.map((s) => parseInt(s.slice(1), 16))
  style = c.hat
}
