import { porcelainBonus } from './service.mjs'
import { portrait, replayMentor } from './olderman.js'
import { callPenalty, pageSeconds, verseSeconds } from './pagina.mjs'
import { napSeconds } from './sobriety.mjs'
import { eksLimit, perfectSeconds } from './eks.mjs'
import { heatSeconds, boilSeconds } from './tea.mjs'
import { noteSeconds } from './fiducit.mjs'
import { scoreGoal } from './rating.js'

const tips = [
  [
    'Pierwszy kufel',
    'Najpierw wypatrz kuchnię',
    'Masz pięć minut od chwili, gdy podejdziesz do wąsacza.',
    'Wąsacz? Jak zwykle jasne.',
  ],
  [
    'Trzy kufle',
    'Trzy pełne w lewej ręce',
    'Bierz po trzy. Przy stole fuks sam dobierze piwo do gościa.',
    'W prawej zmieszczą się jeszcze cztery puste.',
  ],
  [
    'Podanie',
    'Skrótem po blacie',
    'Zamiast obiegać stół, poślij kufel po blacie. Za dalekie podanie +50 pkt.',
    'Po dwóch piwach poślesz go jeszcze dalej.',
  ],
  [
    'Zryw',
    'Rozpędź się na prostej',
    'Nawet z pełnym kuflem nie uronisz kropli, dopóki w nic nie wpadniesz.',
    'Zryw w kałużę? Lądujesz na plecach.',
  ],
  [
    'Cierpliwość',
    'Stukają? Zostaw zmywanie',
    'Podanie w ostatnich dwóch sekundach daje 150 pkt premii. Spóźnienie przerywa serię.',
  ],
  [
    'Bąbelki',
    'Tylko 0,0%',
    'Gościowi z bąbelkami nad deklem podaj zerówkę, choćby zamówił ciemne.',
    'Po zwykłym stłucze kufel i zaśnie.',
  ],
  [
    'To samo',
    'Znak zapytania? Powtórka',
    'Za podanie z pamięci przed pierwszym ponagleniem +100 pkt.',
    'Nie pamiętasz? Podejdź z pustymi rękami i zapytaj.',
  ],
  [
    'Duet',
    'Dalszy stół zostaw koledze',
    'Podzielcie się kuflami. Jeśli podacie oba w odstępie do 5 s, dostaniecie 150 pkt premii.',
    'Wołają go na eks? Dokończ jego kurs za 100 pkt.',
  ],
  [
    'Łapanie',
    'Łap w biegu',
    'Wypatruj błękitnego koła od strony kuchni. Za złapanie masz 75 pkt, w biegu 125.',
    'Kolega też łapie. Punkty macie wspólne.',
  ],
  [
    'Zmywanie',
    'Puste zbieraj po drodze',
    'Stań między kuflami. Jednym zamachem zbierzesz do czterech i tyle samo umyjesz.',
    'W kredensie na lewo od soku schowałem dwa zapasowe.',
  ],
  [
    'Pomyłki',
    'Szkoda dobrego piwa',
    'W zlewie wylejesz tylko zbędne piwo. Zamówione zostanie w ręce.',
  ],
  [
    'Cieknący kran',
    'Najpierw kran, potem ścierka',
    'Masz 6 s, zanim pojawi się kałuża. Kran zakręcisz nawet z dwoma pełnymi kuflami.',
    'Dopóki cieknie, możesz wycierać do rana.',
  ],
  [
    'Porcelana',
    'Filister przyjmie też szkło',
    `Przy oznaczonym kranie dostaniesz biały kufel. Podaj w nim piwo za dodatkowe ${porcelainBonus} pkt.`,
  ],
  [
    'Receptury',
    'Najpierw piwo, potem sok',
    'Malinowe · jasne lub ciemne + sok z różowego kranu.\nPół na pół · jasne do pierwszego zielonego pola + ciemne.',
    'Raz podałem sok osobno. Do dziś wołają za mną «Kompot»!',
  ],
  [
    'Piana',
    'Gwiazdka jest dla chętnych',
    'Bez piany celuj wcześniej, z pianą później. Za gwiazdkę +25 pkt, z idealnym podaniem +50.',
    'Piana nie wyszła? Podawaj śmiało.',
  ],
  [
    'Herbata',
    'Wstaw wodę przed kursem',
    `Woda grzeje się ${heatSeconds} s. Po gwizdku masz ${boilSeconds} s, zanim wykipi.`,
    'Niesiesz piwo? Zgaś palnik. Po herbatę wróć z wolnymi rękami.',
  ],
  [
    'Toast',
    'Wypij przed dużym zamówieniem',
    'Toast podwaja mnożnik na 20 s. Przy ×5 grasz o ×10.',
    'Kiedy słyszysz «A Ty, fuksie?», warto mieć wolne ręce.',
  ],
  [
    'Mnożnik',
    'Trzy kreski do wyższego mnożnika',
    'Podanie, chwyt, idealne nalanie lub trafienie w punkt +1. Podanie z daleka, po trzech piwach lub chwyt w biegu +2. Ostatnie dwie sekundy lub cały stół +3.',
    'Trzy premie w jednym podaniu? Jeszcze 50 pkt przed pomnożeniem.',
  ],
  [
    'Seria podań',
    'Jak utrzymać serię?',
    'Po dwóch piwach masz 13 s na kolejne podanie zamiast zwykłych 9 s.',
    'Od czwartego podania każdy kufel w serii to dodatkowe 300 pkt.',
  ],
  [
    'Brawa',
    'W punkt przy kranie i przy stole',
    'Po dwóch takich kuflach z rzędu klaszcze stół. Po ośmiu cała sala.',
    'Kolega może roznosić piwo. Twojej serii nie zepsuje.',
  ],
  [
    'Pagina',
    'Podejdź po tytuł',
    `Gość z nutką czeka. Jeśli zrezygnuje, sala straci ${callPenalty} punktów cierpliwości.\nNumer strony · ${pageSeconds} s + czas dojścia\nKolejny wers · ${verseSeconds} s`,
    'Śpiewnik jest w sali klubowej albo u filistra. Z pamięci płacę podwójnie.',
  ],
  [
    'Fiducit!',
    'Złap głos drugiego fuksa',
    `Śpiewajcie razem przez 3 z ${noteSeconds} sekund za 100 pkt. Przerwy się nie liczą.`,
    'Im dłużej śpiewa, tym bardziej go nosi.',
  ],
  [
    'Eks',
    'Celuj w środek zielonego pola',
    `Tam pijesz najszybciej. Na cały kufel masz ${eksLimit} s.`,
    `Do dna w ${perfectSeconds} s bez kaszlu? Sala odzyska 10 punktów cierpliwości.`,
  ],
  [
    'Trzeźwienie',
    'Po trzecim poproś o wodę',
    'Drugi fuks raz na wieczór poczęstuje cię wodą. Jeden kufel mniej.',
    `Drzemka na kanapie też pomaga. Wystarczy ${napSeconds} s.`,
  ],
  [
    'Ogród',
    'Zielony dywanik przy kuchni',
    'Za tymi drzwiami czas stoi. Nawet zamówienia poczekają.',
    'Cztery sekundy na ławce pod lipą i masz o kufel mniej.',
  ],
  [
    'Lis',
    'Za domem wypatruj rudej kity',
    'Lis po paru sekundach gonitwy zwalnia. Łatwiej go złapać, gdy ścinasz zakręty.',
    'Za oddanie kity też jest odznaka.',
  ],
  [
    'Aparat',
    'Trzech śpiących filistrów',
    'Aparat leży przy fortepianie. Za zdjęcia trzech różnych śpiochów zdobędziesz odznakę „Fotoreporter”.',
    'Zrób nam zdjęcie, póki jeszcze wyglądamy.',
  ],
  [
    'Księga Gości',
    'Ta sama ręka, dwa podpisy',
    'Wpisz się na tę samą stronę przed piwem i po nim. Oba podpisy trafią na jedną pocztówkę.',
    'Po piwie pióro chodzi na odwrót. To wina pióra.',
  ],
  [
    'Wyzwania',
    'Rzuć wyzwanie',
    'Z pocztówką wyślesz wynik do pobicia. Sam kod wystarczy, żeby rozegrać ten sam wieczór.',
  ],
]

function controls(touch, leftHanded) {
  return touch
    ? [
        [leftHanded ? 'Prawy kciuk' : 'Lewy kciuk', 'Ruch'],
        ['Zryw', 'Przytrzymaj, żeby powtarzać zryw'],
        ['Stuknij cel', 'Gość, kran lub podłoga po ' + (leftHanded ? 'lewej' : 'prawej')],
        [leftHanded ? 'Przesuń po lewej' : 'Przesuń po prawej', 'Obrót widoku'],
        ['Przycisk akcji', 'Weź, nalej lub podaj'],
        ['Trzymaj i puść', 'Nalewanie i podanie'],
        ['Eks', 'Trzymaj ↑ Puść ↓'],
        ['Fiducit!', 'Przytrzymaj i przesuń palec ↑ ↓'],
        ['Aparat', leftHanded ? 'Prawy kciuk porusza, lewy kadruje' : 'Lewy kciuk porusza, prawy kadruje'],
      ]
    : [
        ['WASD / ↑ ← ↓ →', 'Ruch'],
        ['Spacja', 'Zryw · przytrzymaj, żeby powtarzać'],
        ['Kliknij cel', 'Podejście do gościa, kranu lub miejsca'],
        ['E lub klik', 'Użyj lub podnieś kufel'],
        ['Trzymaj i puść', 'Nalewanie i podanie'],
        ['Eks', 'Trzymaj ↑ Puść ↓'],
        ['Prawy przycisk', 'Klik odkłada kufel, ruch obraca widok'],
        ['Kółko', 'Zoom, klik przywraca widok'],
        ['Pagina', 'Numer strony i Enter, potem 1–3'],
        ['Fiducit!', 'Trzymaj spację, dostrajaj ↑ ↓'],
        ['Aparat', 'E bierze aparat, spacja robi zdjęcie'],
        ['Esc', 'Pauza lub powrót'],
      ]
}

export function showGuide(dialog, view, ctx) {
  const { resume, play, menu, night, touch, album } = ctx
  dialog.dataset.panel = view
  const heading = { pause: 'Pauza', controls: 'Sterowanie', tips: 'Rady oldermana' }[view]
  dialog.innerHTML =
    '<header class="guideHead"><img src="./assets/dekiel.svg" alt=""><h2 id="modalHeading">' +
    heading +
    '</h2></header><article></article><footer></footer>'
  const article = dialog.querySelector('article'),
    footer = dialog.querySelector('footer')
  const button = (label, action, parent = footer) => {
    const el = document.createElement('button')
    el.textContent = label
    el.onclick = action
    parent.append(el)
    return el
  }
  const back = () => (night ? showGuide(dialog, 'pause', ctx) : resume())
  dialog.onkeydown = null
  dialog.oncancel = (e) => {
    e.preventDefault()
    view === 'pause' ? resume() : back()
  }
  if (view === 'pause') {
    const header = dialog.querySelector('header')
    for (const id of ['audio', 'screen']) {
      const source = document.getElementById(id)
      if (source.hidden) continue
      const control = button('', async () => {
        await source.onclick()
        sync()
      }, header)
      control.id = id + 'InPause'
      function sync() {
        control.hidden = source.hidden
        control.innerHTML = source.innerHTML
        const label = id === 'screen' && document.fullscreenElement ? 'Opuść pełny ekran' : source.getAttribute('aria-label')
        control.setAttribute('aria-label', label)
        control.title = label
      }
      sync()
    }
    if (night.afterparty) {
      dialog.querySelector('h2').textContent = 'Po północy'
      article.hidden = true
    } else if (night.lesson) dialog.querySelector('h2').textContent = 'Samouczek'
    else article.innerHTML = `<span>Godzina<b>${night.clock}</b></span><span>Podano<b>${night.served}</b></span><span>Punkty<b>${night.score}</b></span>${scoreGoal(night)}`
    button('Wznów', resume)
    button('Poradnik', () => showGuide(dialog, 'tips', ctx))
    button('Sterowanie', () => showGuide(dialog, 'controls', ctx))
    if (album) button('Pocztówki', () => album()).className = 'pauseAlbum'
    button('Od nowa', () => play(night.preset || night.challenge))
    button('Menu', menu)
  } else if (view === 'controls') {
    const legend = () => {
      article.innerHTML = controls(touch, ctx.handedness && ctx.handedness.enabled())
        .map(([k, a]) => '<p><b>' + k + '</b><span>' + a + '</span></p>')
        .join('')
    }
    legend()
    for (const [label, setting] of [['Tryb leworęczny', ctx.handedness], ['Wibracje', ctx.haptics], ['Święta', ctx.winter]]) {
      if (!setting) continue
      const toggle = button(label, () => {
        setting.toggle()
        sync()
        if (setting === ctx.handedness) legend()
      })
      toggle.setAttribute('aria-label', label)
      const sync = () => {
        toggle.setAttribute('aria-pressed', String(setting.enabled()))
        toggle.textContent = label + (setting.enabled() ? '\u00a0✓' : '\u00a0○')
      }
      sync()
    }
    button('Wróć', back)
  } else {
    article.innerHTML = '<nav aria-label="Tematy"></nav><section aria-live="polite"></section>'
    let current = 0
    const topics = article.querySelector('nav')
    // A turned phone lays the topics out again, so bring the current one back into view.
    const reveal = () => {
      if (!dialog.open || !topics.isConnected) return removeEventListener('resize', reveal)
      topics.children[current].scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    addEventListener('resize', reveal)
    function open(i) {
      current = (i + tips.length) % tips.length
      const [, title, tip, aside] = tips[current]
      const section = article.querySelector('section')
      section.innerHTML =
        `<h3>${title}</h3><p>${tip}</p>` + (aside ? `<div class="advice">${portrait}<span>„${aside}”</span></div>` : '')
      section.scrollTop = 0
      for (const [j, el] of [...topics.children].entries()) el.setAttribute('aria-current', String(j === current))
      topics.children[current].scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    tips.forEach(([label], i) => button(label, () => open(i), topics))
    open(0)
    button('Wróć', back)
    for (const [label, direction] of [
      ['Poprzednia rada', -1],
      ['Następna rada', 1],
    ]) {
      const turn = button('', () => open(current + direction))
      turn.innerHTML = '<svg aria-hidden="true"><use href="#nextIcon"/></svg>'
      turn.className = 'turn'
      turn.setAttribute('aria-label', label)
    }
    if (!night) {
      const replay = button('Graj z oldermanem', () => {
        replayMentor()
        play(undefined, 'coach')
      })
      replay.id = 'replayMentor'
      replay.disabled = document.getElementById('play').disabled
    }
    dialog.onkeydown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        open(current + (e.key === 'ArrowLeft' ? -1 : 1))
      }
    }
  }
  if (!dialog.open) dialog.showModal()
  footer.firstChild.focus()
  dialog.scrollTop = 0
}
