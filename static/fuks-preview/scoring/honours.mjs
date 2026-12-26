import { grade } from './evening.mjs'
import { presets } from './presets.mjs'

// The medal names are also the stable keys on older postcard rolls.
export const sections = [
  ['Za ladą', [
    ['Pierwszy kufel', 'light', 'Podaj pierwszy kufel'],
    ['Podwójnie w punkt', 'foamTall', 'Traf w środek przy kranie i przy stole'],
    ['Piana na życzenie', 'foamFlat', 'Podaj piwo z zamówioną pianą'],
    ['Suchą stopą', 'sink', 'Zakręć kran przed pierwszą kałużą'],
    ['W samą porę', 'tea', 'Obsłuż gościa, gdy grzeje się woda'],
    ['Na dwa gwizdki', 'tea', 'Zagotuj wodę w obu czajnikach naraz'],
    ['Jak zwykle', 'mugClean', 'Przypomnij sobie zamówienie gościa'],
    ['W pół drogi', 'tankard', 'Obsłuż gościa w drodze do kuchni'],
    ['Cały stół!', 'shelf', 'Podaj całą rundę na czas'],
    ['Rzutem na taśmę', 'trophy', 'Zamknij rundę w ostatnich 5 sekundach'],
    ['Zgrany duet', 'shelf', 'Niech drugi fuks poda 5 kufli'],
    ['Fuks nad fuksy', 'trophy', 'Zrób 4 szybkie podania z rzędu'],
    ['Suum cuique', 'trophy', 'Podaj 8 razy z rzędu bez pomyłki'],
  ]],
  ['Do północy', [
    ['Do rana', 'tankard', 'Wytrzymaj pełne 5 minut'],
    ['Zaliczone', 'trophy', 'Dotrwaj do północy z 1000 pkt w zwykłej grze'],
    ['Cantus', 'guidebook', 'Zaśpiewaj 3 pieśni z rzędu bez błędu'],
    ['Abstynent', 'zero', 'Ani toastu, ani eksa przez cały wieczór'],
    ['Ja prowadzę', 'zero', 'Bez piwa podaj więcej niż drugi fuks'],
    ['Trzeźwy jak filister', 'zero', 'Wytrzeźwiej przed północą'],
    ['Złoty środek', 'blend', 'Spędź 3 minuty na dwóch kuflach'],
    ['Jeszcze jeden i idę', 'dark', 'Wznieś toast po trzecim kuflu'],
    ['Klin klinem', 'mugDirty', 'Zrób idealny eks po co najmniej 3 piwach'],
    ['Nie po mnie widać', 'half', 'Po 4 piwach podaj 5 razy w punkt'],
  ]],
  ['Sekrety', [
    ['Lisia kita', 'keys', 'Poszukaj lisa za domem'],
    ['Słowo fuksa', 'keys', 'Oddaj lisowi kitę'],
    ['Lis w kadrze', 'camera', 'Zrób zdjęcie lisa'],
    ['Ostatni do zdjęcia', 'camera', 'Przyłap lisa na psuciu zdjęcia'],
    ['Fotoreporter', 'album', 'Sfotografuj 3 śpiących filistrów'],
    ['Podwójny podpis', 'guidebook', 'Wpisz się do księgi przed i po eksie'],
    ['Za moich czasów', 'guidebook', 'Wysłuchaj wszystkich opowieści filistrów'],
    ['Magister paucandi', 'keys', 'Znajdź rapier w sali'],
  ]],
  ['Wyzwania', presets.map(p => [p.title, p.icon, p.targets[0] + ' pkt do północy'])],
]
const known = new Set(sections.flatMap(([, rows]) => rows.map(([name]) => name)))
export const badgeCount = known.size
const key = 'preview-scoring.fuks.odznaki.v1'

export function collection(storage, fail) {
  const earned = new Set()
  const records = new Map()
  let code = false
  function read() {
    try {
      const data = JSON.parse(storage().getItem(key))
      if (!data) return
      code ||= data.code === true
      for (const name of data.earned || []) if (known.has(name)) earned.add(name)
      for (const { id } of presets) {
        const points = data.records?.[id]
        if (Number.isSafeInteger(points) && points > (records.get(id) || 0)) records.set(id, points)
      }
    } catch { fail() }
  }
  function save() {
    read()
    try {
      storage().setItem(key, JSON.stringify({ code, earned: [...earned], records: Object.fromEntries(records) }))
    } catch { fail() }
  }
  read()
  function award(names) {
    const fresh = []
    for (const name of names) if (known.has(name) && !earned.has(name)) {
      earned.add(name)
      fresh.push(name)
    }
    if (fresh.length) save()
    return fresh
  }
  return {
    earned, records, award, read,
    get unlocked() { return code || earned.has('Zaliczone') },
    unlock() { code = true; save() },
    restore(rolls) {
      const names = new Set()
      for (const roll of rolls) for (const card of roll.cards) {
        if (card.key === 'first') names.add('Pierwszy kufel')
        if (card.key?.startsWith('medal-')) names.add(card.key.slice(6))
        // High scores alone include lost games. Verify the actual closing card.
        if (!roll.preset && roll.finished && card.key === 'end' && card.title === 'Północ' && grade(card.score))
          names.add('Zaliczone')
      }
      award(names)
    },
    finish(n) {
      const p = n.preset
      if (n.phase === 'finished' && grade(n.score, p?.grades)) award([p?.title || 'Zaliczone'])
      if (!p) return
      const previous = records.get(p.id) || 0
      if (n.score > previous) {
        records.set(p.id, n.score)
        save()
      }
      return previous
    },
  }
}
