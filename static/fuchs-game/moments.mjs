import { edition } from './edition.js'
import { culture } from './culture.js'
import { stampDare } from './challenge.mjs'

// The score on an earned card belongs to that moment. Only the closing
// cards use the final score, which can go down during the evening.
const numerals = new Intl.NumberFormat(edition.lang, { useGrouping: 'always' })
export const points = (n) => numerals.format(n) + ' pkt'
export const decimal = (n, places = 1) => n.toFixed(places).replace('.', ',')
const plural = (n, one, few, many) =>
  n + ' ' + (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many)
const mugs = (n) => plural(n, 'kufel', 'kufle', 'kufli')
// The keys also identify saved challenges. A displayed title can change
// without changing the award that triggered it.
const medals = {
  'Na dwa gwizdki': ['Na dwa gwizdki', 'Oba czajniki gwiżdżą!', 'Zdążysz zdjąć oba?'],
  'Lisia kita': ['Lisia kita', 'Pożyczona od lisa.', 'Gdzie jest lis?'],
  'Słowo fuksa': ['Słowo fuksa', 'Kita wróciła do właściciela.', 'Dotrzymasz słowa?'],
  'Suchą stopą': ['Suchą stopą', 'Zakręciłem kran, zanim pierwsza kropla spadła na podłogę.', 'Zdążysz w sześć sekund?'],
  'W pół drogi': ['W pół drogi', 'Dostał kufel, zanim doszedł do kuchni.', 'Złapiesz go w przejściu?'],
  'Rzutem na taśmę': ['Rzutem na taśmę', 'Cały stół obsłużony w ostatnich pięciu sekundach.', 'Zdążysz przed północą?'],
  'W samą porę': ['W samą porę', 'Obsłużyłem gościa, kiedy grzała się woda na herbatę.', 'Zdążysz przed gwizdkiem?'],
  Mleczarz: ['Mleczarz', 'Pięć kufli mleka. Dziwna knajpa.', 'Kto zamówi szóste?'],
  Abstynent: ['Abstynent', 'Północ. Ani toastu, ani eksa.', 'Spróbujesz na trzeźwo?'],
  'Złoty środek': ['Złoty środek', 'Trzy minuty na dwóch kuflach.', 'Wytrzymasz cztery minuty?'],
  'Jeszcze jeden i idę': ['Jeszcze jeden i idę', 'Czwarty kufel. Nikt mnie nie zmuszał.', 'Którędy do kuchni?'],
  'Trzeźwy jak filister': ['Trzeźwy jak filister', 'O północy znów trzeźwy.', 'Zdążysz przed północą?'],
  'Nie po mnie widać': ['Po mnie nie widać', 'Po czterech kuflach pięć idealnych podań.', 'A jak u Ciebie z celnością?'],
  'Klin klinem': ['Klin klinem', 'Ledwo stoję, a eks poszedł gładko.', 'Też dasz radę w dziesięć sekund?'],
  'Ja prowadzę': ['Ja prowadzę', 'Do północy na trzeźwo. Podałem więcej niż drugi fuks.', 'Dasz się wyprzedzić?'],
  Fotoreporter: ['Fotoreporter', 'Trzech śpiących filistrów. Mam dowody.', 'Kto zaśnie czwarty?'],
  'Za moich czasów': ['Za moich czasów', 'Wysłuchałem wszystkich opowieści filistrów.', 'Którą pamiętasz?'],
  'Lis w kadrze': ['Lis w kadrze', 'Przecież przed chwilą do mnie mrugnął.', 'Złap go z otwartym okiem.'],
  'Ostatni do zdjęcia': ['Ostatni do zdjęcia', 'Miał być sam lis.', 'U Ciebie też się wprosił?'],
  'Podwójny podpis': ['Podwójny podpis', 'Ta sama ręka. Dwa różne podpisy.', 'Poznasz, który był pierwszy?'],
  'Jak zwykle': ['Jak zwykle', '„To samo, fuksie!” Pamiętałem.', 'Ile twarzy zapamiętasz?'],
  'Podwójnie w punkt': ['Podwójnie w punkt', 'W sam środek przy kranie i przy stole.', 'Trafisz dwa razy?'],
  'Piana na życzenie': ['Piana na życzenie', 'Co do milimetra.', 'Trafisz w gwiazdkę?'],
  'Do rana': ['Już północ!', edition.classic ? 'Ostatni dzwonek w Domu Weleckim.' : 'Ostatni dzwonek na kwaterze.', 'Ile kufli zdążysz podać?'],
  'Cały stół!': ['Cały stół!', 'Trzy kufle na czas.', 'Zdążysz przy dwóch stołach?'],
  'Suum cuique': ['Suum cuique', 'Osiem podań bez pomyłki.', 'Dasz radę podać dziesięć z rzędu?'],
  'Zgrany duet': ['Zgrany duet', 'Drugi fuks zaniósł już pięć kufli.', 'Ile zaniesiecie we dwóch?'],
  'Magister paucandi': ['Magister paucandi', '„Fuksie… odłóż to.”', 'Znajdziesz rapier przed północą?'],
  'Fuks nad fuksy': ['Fuks nad fuksy', 'Cztery szybkie podania z rzędu.', 'Dołożysz piąte?'],
  Cantus: ['Cantus', 'Trzy pieśni z rzędu. Ani jednej pomyłki.', 'Znasz je bez śpiewnika?'],
}

function result(n) {
  if (n.sung >= 2 && n.sung === n.asked)
    return ['Żywy śpiewnik', plural(n.sung, 'pieśń', 'pieśni', 'pieśni') + '. Ani jednej pomyłki.']
  if (n.rounds > 0)
    return [
      'Kolejka dla wszystkich',
      (n.delegated ? 'Obsłużyliśmy ' : 'Obsłużyłem ') +
        (n.rounds === 1 ? 'cały stół' : plural(n.rounds, 'cały stół', 'całe stoły', 'całych stołów')) +
        ' na czas.',
    ]
  if (n.saves >= 2) return ['W ostatniej chwili', n.saves + ' razy zdążyłem w ostatnich dwóch sekundach.']
  if (n.longSlide > 0) return ['Z końca stołu', 'Posłałem kufel na ' + decimal(n.longSlide) + ' m.']
  if (n.catches > 1) return ['Pewny chwyt', 'Złapałem ' + mugs(n.catches) + ' w biegu.']
  if (n.broken >= 3) return ['Straty w szkle', 'Do wymiany ' + mugs(n.broken) + '.']
  if (n.served > 0) return ['Jeszcze po jednym?', (n.delegated ? 'Podaliśmy ' : 'Podałem ') + mugs(n.served) + '.']
  return ['Krótki wieczór', 'Nawet jednego kufla nie doniosłem.']
}

export function newNight() {
  return { id: Date.now(), cards: [], frames: [], finished: false, best: false }
}

function card(n, key, copy, frame, category) {
  const [title, line, dare] = copy
  return stampDare(n, { key, title, line, dare, category, frame, score: n.score, clock: n.clock })
}
function expose(roll, image) {
  if (!image) return -1
  return roll.frames.push(image) - 1
}

const garden = edition.classic ? 'Ogród Welecji' : culture[edition.lang].house

// Albums span houses and languages. Re-label saved garden photos on display
// without changing the saved photo or the identity of the selected card.
export function displayCard(card) {
  if (edition.classic) return card
  if (card.category === 'Zdjęcie' && card.title !== 'Z knajpy') return { ...card, title: garden }
  if (card.key === 'medal-Do rana') return { ...card, line: medals['Do rana'][1] }
  return card
}

export function takePhoto(roll, n, image, outside = false) {
  const photos = roll.cards.filter((c) => c.category === 'Zdjęcie')
  const number = Number(photos.at(-1)?.key.split('-')[1] || 0) + 1
  // Keep the twelve most recent manual exposures. Never recycle a medal.
  let frame
  if (photos.length >= 12) {
    frame = photos[0].frame
    roll.cards.splice(roll.cards.indexOf(photos[0]), 1)
    for (const c of roll.cards) if (c.choice === frame) delete c.choice
    roll.frames[frame] = image
  } else frame = expose(roll, image)
  const shot = card(
    n,
    'photo-' + number,
    outside ? [garden, 'Zdjęcie nr ' + number, 'Spotkamy się pod lipą?']
      : ['Z knajpy', 'Zdjęcie nr ' + number, 'Wpadniesz na następną knajpę?'],
    frame,
    'Zdjęcie',
  )
  roll.cards.push(shot)
  return shot
}

// Keep the lectern pair and the separate end-of-night page as plain postcards.
export function signPage(roll, n, entry) {
  const key = entry.final ? 'guestbook-end' : 'guestbook'
  let page = roll.cards.find((c) => c.key === key)
  if (!page) {
    page = { key, category: 'Księga gości', title: 'Księga Gości', frame: expose(roll, entry.image) }
    roll.cards.push(page)
  } else roll.frames[page.frame] = entry.image
  if (entry.double) n.medals.add('Podwójny podpis')
  return Object.assign(page, { score: n.score, clock: n.clock })
}

export function recordSubjects(n, subjects) {
  if (!subjects) return
  if (subjects.fox) n.medals.add('Lis w kadrze')
  if (subjects.fox && subjects.photobomb) n.medals.add('Ostatni do zdjęcia')
  for (const id of subjects.sleepingFilistrzy || []) n.photographed.add(id)
  if (n.photographed.size >= 3) n.medals.add('Fotoreporter')
}

export function track(roll, snapshot, save) {
  let lastCount = 0,
    chain = 1,
    speed = 1,
    medalCount = 0
  const seen = new Set()
  return (n, exposure) => {
    if (roll.finished) return
    // Avoid allocating captions or formatting scores on ordinary animation frames.
    const count = n.served + n.saves + n.longSlide + n.catches + n.sung + n.bestRun + n.bestChain + n.medals.size
    if (count === lastCount && (!n.eks?.perfect || seen.has('eks'))) return
    lastCount = count
    let frame, newest
    function add(key, copy, category = 'Wyścig z czasem') {
      if (seen.has(key)) return
      seen.add(key)
      // Several achievements can land on the same pass.
      if (frame === undefined) frame = expose(roll, exposure || snapshot())
      newest = card(n, key, copy, frame, category)
      roll.cards.push(newest)
    }
    if (n.served) add('first', ['Pierwszy kufel', 'Pierwszy już na stole.', 'Ile jeszcze doniesiesz?'], 'Podanie')
    if (n.saves) add('save', ['O włos', 'Zostały najwyżej dwie sekundy.', 'Zdążysz przed ostatnim dzwonkiem?'])
    if (n.finishMargin != null)
      add('finish', ['Na styk!', 'Zostało ' + decimal(n.finishMargin, 3) + ' s.', 'A Tobie ile zostało?'])
    for (const count of [2, 4, 8]) {
      if (n.bestPerfect >= count)
        add(
          'gold-' + count,
          [
            count === 2 ? 'Biją brawo!' : count === 4 ? 'Drugi stół dołącza!' : 'Cała sala klaszcze!',
            'W sam środek przy kranie i przy stole. ' + count + ' razy z rzędu.',
            'Ile razy trafisz w sam środek?',
          ],
          'Seria',
        )
    }
    if (n.longSlide)
      add(
        'slide',
        ['Z końca stołu', 'Posłałem kufel ' + decimal(n.longSlide) + ' m po stole.', 'Dasz radę posłać go dalej?'],
        'Podanie',
      )
    if (n.catches) add('catch', ['Mam go!', 'Złapałem pierwszy pusty kufel.', 'Złap trzy w jeden wieczór.'], 'Chwyt')
    if (n.eks?.perfect) add('eks', ['Do dna!', 'Ani razu się nie zakrztusiłem.', 'Wypijesz do dna w dziesięć sekund?'], 'Eks')
    if (n.sung)
      add(
        'song',
        [
          'Fuks, pagina!',
          n.cantus?.answer === n.cantus?.page && n.cantus
            ? '„' + n.cantus.title + '”, str. ' + n.cantus.page + '.'
            : 'Pierwsza pieśń bez pomyłki.',
          'Pamiętasz następny wers?',
        ],
        'Śpiewnik',
      )
    while (speed < Math.min(n.bestRun, 3)) {
      speed++
      add('speed-' + speed, [
        speed === 2 ? 'Raz za razem' : 'Raz, dwa, trzy!',
        speed === 2
          ? n.impairment === 2
            ? 'Drugi kufel w trzynaście sekund.'
            : 'Drugi kufel w dziewięć sekund.'
          : 'Trzy szybkie podania z rzędu.',
        'Podasz o jeden więcej?',
      ])
    }
    while (chain < Math.min(5, 1 + Math.floor(n.bestChain / 3))) {
      chain++
      add(
        'chain-' + chain,
        [
          'Mnożnik ×' + chain,
          'Seria · ' + (chain - 1) * 3,
          chain === 5 ? 'Jak długo utrzymasz ×5?' : 'Dojdziesz do ×' + (chain + 1) + '?',
        ],
        'Seria',
      )
    }
    if (medalCount !== n.medals.size) {
      medalCount = n.medals.size
      for (const name of n.medals) if (medals[name]) add('medal-' + name, medals[name], 'Odznaka')
    }
    if (newest) save(roll)
    return newest
  }
}

export function closeNight(roll, n, best, snapshot) {
  if (roll.finished) return
  if (n.preset) roll.preset = n.preset.id
  const dare = n.score ? 'Pobijesz ' + points(n.score) + '?' : 'Ile kufli doniesiesz do stołu?'
  const latest =
    roll.cards.findLast((c) => c.category === 'Odznaka' && c.frame >= 0) ||
    roll.cards.findLast((c) => c.category !== 'Zdjęcie' && c.frame >= 0)
  const last = expose(roll, snapshot())
  const cover = latest?.frame ?? roll.cards.at(-1)?.frame ?? last
  const highlights = [card(n, 'evening', [...result(n), dare], cover, 'Wieczór')]
  if (n.score > best) {
    roll.best = true
    highlights.push(
      card(
        n,
        'record',
        ['Nowy rekord!', best ? 'O ' + points(n.score - best) + ' ponad poprzedni rekord.' : 'Mój pierwszy wynik.', dare],
        cover,
        'Rekord',
      ),
    )
  }
  highlights.push(
    card(
      n,
      'end',
      n.midnight ? ['Północ', 'Ostatnie zamówienia za nami.', 'Pobijesz mój wynik?'] : ['Piąty kufel', 'O ' + n.clock + ' urwał mi się film.', 'Ustoisz dłużej?'],
      last < 0 ? cover : last,
      'Finał',
    ),
  )
  roll.cards.unshift(...highlights)
  roll.finished = true
}
