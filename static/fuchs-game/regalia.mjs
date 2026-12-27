export const colours = { welecja: [0x234d41, 0xffe6af, 0x852f33] }
export const bandColours = colours
export const affiliation = () => 'welecja'
export const isFilister = (id) => [1, 7, 11, 16].includes(id)
export let style = 1
export let design
export function dress(config) {
  design = config
  style = config.hat
  colours.welecja.splice(0, 3, ...config.colors.map((s) => parseInt(s.slice(1), 16)))
}
