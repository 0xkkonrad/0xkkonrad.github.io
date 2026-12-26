// Stripe order from the crown down. Keep the low-poly colours legible in candlelight.
export const colours = {
  welecja: [0x086447, 0xebeff2, 0x78bff4],
  polonia: [0xc12052, 0x6bb8f4, 0xfffcf4],
  arkonia: [0x192f65, 0xfffcf4, 0x159453],
  fuks: [0x23252e, 0x15161e, 0x191b24],
}
// A fuks wears a black dekiel and a single, plain green banda.
export const bandColours = { ...colours, fuks: [colours.welecja[0]] }
export const affiliation = (id) =>
  id === 9 ? 'fuks' : [4, 7, 12, 14].includes(id) ? 'polonia' : [6, 8, 15, 16].includes(id) ? 'arkonia' : 'welecja'
export const isFilister = (id) => [1, 7, 11, 16].includes(id)
