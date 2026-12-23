import { stampDare } from './challenge.mjs'

// The score on an earned card belongs to that moment. Only the closing
// cards use the final score, which can go down during the evening.
const numerals = new Intl.NumberFormat('pl-PL', { useGrouping: 'always' })
export const points = (n) => numerals.format(n) + ' pkt'
export const decimal = (n, places = 1) => n.toFixed(places).replace('.', ',')
const plural = (n, one, few, many) =>
  n + ' ' + (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many)
const mugs = (n) => plural(n, 'kufel', 'kufle', 'kufli')
const passes = (n) => plural(n, 'podanie', 'podania', 'podań')
const medals = {
  Mleczarz: ['Mleczarz', 'Pięć kufli mleka. Ani jednej krowy na sali.', 'Kto zamówi szóste?'],
  Abstynent: ['Abstynent', 'Północ. Ani toastu, ani eksa.', 'Dotrwasz tak do pierwszej?'],
  'Złoty środek': ['Złoty środek', 'Trzy minuty z dwoma kuflami na liczniku.', 'Wytrzymasz cztery?'],
  'Jeszcze jeden i idę': ['Jeszcze jeden i idę', 'Czwarty kufel z własnej woli.', 'Trafisz jeszcze do kuchni?'],
  'Trzeźwy jak filister': ['Trzeźwy jak filister', 'Do północy zdążyło Ci przejść.', 'Gdzie tu się śpi?'],
  'Nie po mnie widać': ['Nie po mnie widać', 'Pięć idealnych podań po czterech kuflach.', 'Który z Was to złapał?'],
  'Klin klinem': [
    'Klin klinem',
    'Po co najmniej trzech kuflach eks bez jednego kaszlnięcia.',
    'Też dasz radę w osiem sekund?',
  ],
  'Ja prowadzę': ['Ja prowadzę', 'Do północy na trzeźwo i o krok przed drugim fuksem.', 'Ile kufli mu zostawisz?'],
  Fotoreporter: ['Fotoreporter', 'Trzech filistrów przysnęło. Każdy ma zdjęcie.', 'Kto zaśnie czwarty?'],
  'Za moich czasów': ['Za moich czasów', 'Wszystkie opowieści filistrów, do ostatniego słowa.', 'Która była najlepsza?'],
  'Lis w kadrze': ['Lis w kadrze', 'Przecież przed chwilą do mnie mrugnął.', 'Złap go z otwartym okiem.'],
  'Ostatni do zdjęcia': [
    'Ostatni do zdjęcia',
    'W kadrze miał być tylko lis. Kto wpuścił fuksa?',
    'Złap obu na jednym zdjęciu.',
  ],
  'Podwójny podpis': ['Podwójny podpis', 'Ta sama ręka. Dwa zupełnie różne podpisy.', 'Spróbuj po eksie.'],
  'Jak zwykle': ['Jak zwykle', '„To samo, fuksie!” I już wiedziałeś, co przynieść.', 'Ile twarzy zapamiętasz?'],
  'Podwójnie w punkt': [
    'Podwójnie w punkt',
    'Idealne nalanie i podanie tego samego kufla.',
    'Trafisz w złote pole dwa razy?',
  ],
  'Piana na życzenie': ['Piana na życzenie', 'Dokładnie tyle piany, ile chciał gość.', 'Trafisz w gwiazdkę?'],
  'Do rana': ['Już północ!', 'Na sali wciąż wołają o piwo.', 'Wytrzymasz do pierwszej?'],
  'Cały stół!': ['Cały stół!', 'Trzy kufle przed ostatnim dzwonkiem.', 'Obsłuż dwa stoły w jeden wieczór.'],
  'Suum cuique': ['Suum cuique', 'Osiem podań bez pomyłki.', 'Dasz radę podać dziesięć z rzędu?'],
  'Zgrany duet': ['Zgrany duet', 'Drugi fuks doniósł pięć kufli.', 'Ile zaniesiecie we dwóch?'],
  'Magister paucandi': ['Magister paucandi', '„Fuksie… odłóż to.”', 'Znajdziesz rapier przed północą?'],
  'Fuks nad fuksy': ['Fuks nad fuksy', 'Cztery szybkie podania z rzędu.', 'Spróbuj dołożyć piąte.'],
  Cantus: ['Cantus', 'Trzy pieśni z rzędu. Ani jednej pomyłki.', 'Znasz je bez śpiewnika?'],
}

function result(n) {
  if (n.sung >= 2 && n.sung === n.asked)
    return ['Żywy śpiewnik', plural(n.sung, 'pieśń', 'pieśni', 'pieśni') + ' bez pomyłki w stronie ani w tekście.']
  if (n.rounds > 0)
    return [
      'Kolejka dla wszystkich',
      'Na czas obsłużono ' + plural(n.rounds, 'cały stół', 'całe stoły', 'całych stołów') + '.',
    ]
  if (n.saves >= 2) return ['W ostatniej chwili', passes(n.saves) + ' w ostatnich dwóch sekundach.']
  if (n.longSlide > 0) return ['Po całym stole', 'Najdłuższe podanie na ' + decimal(n.longSlide) + ' m.']
  if (n.catches > 1) return ['Pewny chwyt', 'W biegu złapano ' + mugs(n.catches) + '.']
  if (n.broken >= 3) return ['Na koszt firmy', 'Do wymiany ' + mugs(n.broken) + '.']
  if (n.served > 0) return ['Jeszcze po jednym?', 'Do stołu podano ' + mugs(n.served) + '.']
  return ['Krótka zmiana', 'Ani jeden kufel nie dotarł do stołu.']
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

export function takePhoto(roll, n, image) {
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
    ['Z knajpy', 'Zdjęcie nr ' + number, 'Wpadniesz na następną knajpę?'],
    frame,
    'Zdjęcie',
  )
  roll.cards.push(shot)
  return shot
}

// Each subject has one sheet per evening. A later signature replaces it,
// leaving both attempts in the same picture. Never stamp image data in links.
export function signPage(roll, n, entry) {
  const { prompt, title, line, dare, double, image } = entry
  const key = 'guestbook-' + prompt
  let page = roll.cards.find((c) => c.key === key)
  if (!page) {
    page = { key, category: 'Księga gości', prompt, frame: expose(roll, image) }
    roll.cards.push(page)
  } else roll.frames[page.frame] = image
  if (double) n.medals.add('Podwójny podpis')
  return stampDare(n, Object.assign(page, { title, line, dare, score: n.score, clock: n.clock }))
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
    if (n.served)
      add('first', ['Pierwszy kufel', 'Wreszcie można wznieść toast.', 'Zdążysz z drugim w dziewięć sekund?'], 'Podanie')
    if (n.saves)
      add('save', ['O włos', 'Kufel na stole mniej niż dwie sekundy przed czasem.', 'Zdążysz przed ostatnim dzwonkiem?'])
    if (n.finishMargin != null)
      add('finish', [
        'Na styk!',
        'Zostało ' + decimal(n.finishMargin, 3) + ' s. Jeszcze krok i byłoby po piwie.',
        'Zdążysz bliżej dzwonka?',
      ])
    for (const count of [2, 4, 8]) {
      if (n.bestPerfect >= count)
        add(
          'gold-' + count,
          [
            count === 2 ? 'Biją brawo!' : count === 4 ? 'Drugi stół dołącza!' : 'Cała sala klaszcze!',
            'Idealne nalanie i podanie. ' + count + ' razy z rzędu.',
            'Ile razy trafisz w złote pole?',
          ],
          'Seria',
        )
    }
    if (n.longSlide)
      add(
        'slide',
        ['Z końca stołu', 'Kufel przejechał ' + decimal(n.longSlide) + ' m.', 'Dasz radę posłać go dalej?'],
        'Podanie',
      )
    if (n.catches) add('catch', ['Mam go!', 'Pierwszy pusty kufel złapany w biegu.', 'Złap trzy w jeden wieczór.'], 'Chwyt')
    if (n.eks?.perfect) add('eks', ['Do dna!', 'Eks bez zakrztuszenia.', 'Wypijesz do dna w osiem sekund?'], 'Eks')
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
          'Bez wpadki. Seria rośnie do ' + (chain - 1) * 3 + '.',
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
        [
          'Nowy rekord!',
          best ? 'Poprzedni wynik pobity o ' + points(n.score - best) + '.' : 'Pierwszy wynik do pobicia.',
          dare,
        ],
        cover,
        'Rekord',
      ),
    )
  }
  highlights.push(
    card(n, 'end', ['Piąty kufel', 'O ' + n.clock + ' zabrakło sił.', 'Ustoisz dłużej?'], last < 0 ? cover : last, 'Finał'),
  )
  roll.cards.unshift(...highlights)
  roll.finished = true
}
