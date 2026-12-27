import { edition } from './edition.js'
import { culture } from './culture.js'

const lang = edition.classic ? 'pl' : edition.lang
const regional = lang !== 'pl'
const house = culture[lang]
export const songsById = new Map(house.songs.map(song => [song.id, song]))
export const deck = house.songs.map(({ id, title, page }) => ({ id, title, page }))
export const index = regional
  ? deck.slice().sort((a, b) => a.title.localeCompare(b.title, lang))
  : deck

// Labels are presentation only. AI, service rules and guest poses continue
// to use the original machine-readable rank, role and model keys.
const roles = {
  de: ['Fuchsmajor', 'Alter Herr', 'Pianist'],
  en: ['Mentor', 'Alumnus', 'Pianist'],
  lv: ['Oldermanis', 'Filistrs', 'Pianists'],
  et: ['Vanamees', 'Vilistlane', 'Pianist'],
}
export function localGuest(g) {
  if (!regional) return
  const [mentor, elder, musician] = roles[lang]
  const labels = { olderman: mentor, pianist: musician, filister: elder }
  g.name = house.names[g.model]
  g.rankLabel = labels[g.role] || (g.rank === 'filister' ? elder : house.senior)
}

export const script = {
  pl: {
    calls: ['Fuksie! Chcę zaśpiewać!', 'Chcę zaśpiewać!', 'Chcę zaśpiewać, fuksie!'],
    later: 'Ech, to innym razem.',
    missed: n => 'Pieśń przepadła  ·  −' + n + ' cierpliwości',
    hurry: 'Fuksie, chodźże!',
    ask: title => 'Śpiewamy „' + title + '”! Fuks, pagina!',
    memory: '„Kiedyś znaliśmy na pamięć!”',
    hall: 'Numer podaj na sali',
    trio: 'Czysty tercet!  −1 kufel',
  },
  de: {
    calls: ['Fuchs! Ein Lied!', 'Ich will singen!', 'Fuchs, stimm mit ein!'],
    later: 'Ach, dann ein andermal.',
    missed: n => 'Lied verpasst  ·  −' + n + ' Geduld',
    hurry: 'Fuchs, komm her!',
    ask: title => 'Wir singen „' + title + '“! Fuchs, welche Seite?',
    memory: '„Früher konnten wir das auswendig!“',
    hall: 'Sag die Seitenzahl im Saal an',
    trio: 'Dreimal richtig!  −1 Krug',
  },
  en: {
    calls: ['Hey, let’s sing!', 'Time for a song!', 'Come sing with me!'],
    later: 'Ah, another time.',
    missed: n => 'Song missed  ·  −' + n + ' patience',
    hurry: 'Over here!',
    ask: title => 'Let’s sing “' + title + '”! What page?',
    memory: '“We used to know it by heart!”',
    hall: 'Call out the page in the hall',
    trio: 'Three in tune!  −1 mug',
  },
  lv: {
    calls: ['Fuksi, dziedāsim!', 'Gribu dziedāt!', 'Fuksi, laiks dziesmai!'],
    later: 'Nu tad citreiz.',
    missed: n => 'Dziesma izpalika  ·  −' + n + ' pacietības',
    hurry: 'Fuksi, nāc šurp!',
    ask: title => 'Dziedāsim „' + title + '”! Fuksi, kura lappuse?',
    memory: '„Agrāk zinājām no galvas!”',
    hall: 'Nosauc lappusi zālē',
    trio: 'Trīs pēc kārtas!  −1 kauss',
  },
  et: {
    calls: ['Rebane, laulame!', 'Tahaks laulda!', 'Rebane, löö kaasa!'],
    later: 'Eks siis teine kord.',
    missed: n => 'Laul jäi ära  ·  −' + n + ' kannatust',
    hurry: 'Rebane, tule siia!',
    ask: title => 'Laulame „' + title + '“! Rebane, mis lehekülg?',
    memory: '„Vanasti oskasime seda peast!“',
    hall: 'Ütle lehekülje number saalis',
    trio: 'Kolm järjest!  −1 kann',
  },
}[lang]
