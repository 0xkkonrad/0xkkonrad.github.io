import { portrait, replayMentor } from './olderman.js'
import { callPenalty, pageSeconds, verseSeconds } from './pagina.mjs'
import { napSeconds, soberSeconds } from './sobriety.mjs'
import { coughLimit, eksLimit, perfectSeconds } from './eks.mjs'

// A page gets one piece of advice. Only show the portrait when the
// olderman has something to add to the instructions.
const tips = [
  [
    'Pierwszy kufel',
    'Szukaj wąsacza',
    'Strzałka przy portrecie wskazuje gościa. Nalewasz albo podajesz? Puść na zielonym. Przegapiłeś? Trzymaj dalej, kreska wróci. Za trafienie w sam środek jest premia.',
    'Kiedyś podałem trzy piwa temu samemu. Nie protestował.',
  ],
  [
    'Dwa kufle',
    'Dwa pełne w lewej ręce',
    'W prawej zmieszczą się cztery puste. Przy podaniu fuks sam wybierze właściwy kufel.',
    'Nie musisz obiegać stołu. Puść kufel po blacie.',
  ],
  [
    'Aparat',
    'Przy fortepianie',
    'Odłóż pełne kufle i weź aparat. Przeciągnij, żeby ustawić kadr. Zdjęcia znajdziesz w Pocztówkach.',
    'Zrób nam zdjęcie, póki jeszcze wyglądamy.',
  ],
  [
    'Cierpliwość',
    'Kto czeka najdłużej?',
    'Pomarańczowy pasek oznacza, że sala traci cierpliwość. Czerwony to ostatni dzwonek. Spóźnisz się z kuflem? Sala traci 42 punkty cierpliwości, Ty do 90 punktów z wyniku.',
    'Jak już stukają w stół, zostaw zmywanie.',
  ],
  [
    'Bieg',
    'Zwolnij przed zakrętem',
    'Na prostej możesz biec: trzymaj Shift albo przycisk „Bieg”. Przed skrętem puść i wyhamuj łagodnie, bo rozlejesz piwo. Za oblanie gościa czeka Cię eks. Możesz też kliknąć albo stuknąć cel: fuks pobiegnie sam i sam zwolni przed zakrętem.',
    'Kamizelka wyschła w godzinę. Historię tej kamizelki znam już na pamięć.',
  ],
  [
    'Blat',
    'Cztery miejsca przy soku',
    'Podejdź do wybranego miejsca. Naciśnij E lub przycisk akcji, żeby odłożyć albo zabrać kufel. Chcesz dwa? Naciśnij dwa razy bez ruszania się.',
    'Gdy filister zaczyna od «za moich czasów», zdążysz nalać coś na zapas.',
  ],
  [
    'Receptury',
    'Malinowe i pół na pół',
    'Malinowe — do jasnego, ciemnego albo mleka dolej soku z różowego kranu.\nPół na pół — nalej jasnego do pierwszego zielonego pola, potem dolej ciemnego.',
    'Raz przyniosłem sok osobno. Do dziś wołają za mną «Kompot»!',
  ],
  [
    'Przy barze',
    'Zerówka i mleko',
    'Naciśnij raz, żeby otworzyć butelkę albo wstrząsnąć kartonem. Po sygnale przytrzymaj, żeby nalać.',
    'Raz wstrząsnąłem zerówką. Sprzątania na pół nocy.',
  ],
  [
    'Łapanie',
    'Stań od strony kuchni',
    'Wbiegnij w błękitne koło lub podejdź do sunącego kufla. Złapiesz go bez naciskania przycisku. Jeśli się rozbije, zamieć szkło, żeby odzyskać kufel.',
  ],
  [
    'Zmywanie',
    'Osiem kufli na całą salę',
    'Przy zlewie przytrzymaj E lub przycisk akcji. Umyjesz do czterech kufli naraz. Wystarczy też kliknąć albo stuknąć zlew. Możesz też oddać puste drugiemu fuksowi.',
    'Jak nie masz pustych, weźmie pełny i sam go zaniesie.',
  ],
  [
    'Bąbelki',
    'Tylko 0,0%',
    'Bąbelki nad deklem? Podaj zerówkę, nawet jeśli prosi o zwykłe piwo. Po alkoholu stłucze kufel i zaśnie.',
    'Zaufaj oczom, fuksie. Jemu już się język plącze.',
  ],
  [
    'Pagina',
    'Która to strona?',
    `Ktoś woła, że chce zaśpiewać? Podejdź, zanim się rozmyśli, bo sala straci ${callPenalty} punktów cierpliwości. Poda pieśń i wyśle Cię po paginę: masz ${pageSeconds} s, a po dłuższym spacerze kilka więcej. Śpiewnika szukaj w sali klubowej na stoliku albo u filistra. Numer wpisz w sali komerszowej. Potem masz ${verseSeconds} s na wybór dalszych słów pieśni.`,
    'Znasz stronę? Odpowiedz z pamięci. Punkty liczą się podwójnie.',
  ],
  [
    'Toast',
    'Po jednym czy po dwóch?',
    'Po zaproszeniu odłóż pełne kufle i przytrzymaj E lub przycisk akcji. Po jednym szybciej biegasz i łatwiej trafiasz w sam środek. Po dwóch dalej posyłasz kufle po stole.',
    'Po trzecim trudniej wyhamować. Po czwartym trudniej trafić do kuchni.',
  ],
  [
    'Eks',
    'Pod ścianę!',
    `Trzymaj, żeby unieść kufel. Puść, żeby go opuścić. Utrzymaj kreskę na zielonym. Jeśli zakrztusisz się ${coughLimit} razy albo przekroczysz ${eksLimit} s, pijesz drugi raz.`,
    `Zmieść się w ${perfectSeconds} s bez kaszlu, a sala odzyska 10 punktów cierpliwości.`,
  ],
  [
    'Trzeźwienie',
    'Czas na drzemkę?',
    `Raz na noc możesz się zdrzemnąć na kanapie. Po ${napSeconds} s masz o kufel mniej. Ten sam efekt dają trzy udane pieśni z rzędu albo ${soberSeconds} s obsługi. Woda przy zlewie działa tylko przez 21 s.`,
    'Po piątym kuflu już tylko sufit.',
  ],
  [
    'Piana',
    'Traf w gwiazdkę',
    'Za pianę na życzenie dostaniesz 25 pkt, a z idealnym podaniem 50. Jeśli nie trafisz w gwiazdkę, nadal możesz podać piwo.',
    'Bez piany? Puść wcześniej. Z pianą? Poczekaj chwilę.',
  ],
  [
    'Seria podań',
    '9 sekund na kolejny kufel',
    'Jeśli wypiłeś dwa kufle, masz 13 s zamiast 9. Drugie szybkie podanie daje 75 pkt, trzecie 150, a od czwartego każde kolejne daje 300.',
  ],
  [
    'To samo',
    'Pamiętasz, co pił?',
    'Znak zapytania oznacza powtórkę zamówienia. Za podanie z pamięci dostaniesz 100 pkt. Jeśli nie pamiętasz, podejdź bez piwa i zapytaj.',
    'Ja ich poznaję po wąsach.',
  ],
  [
    'Brawa',
    'Dwa razy w punkt',
    'Traf w sam środek przy nalewaniu i podaniu tego samego kufla. Po dwóch takich kuflach z rzędu klaszcze stół, po czterech dołącza drugi, po ośmiu cała sala.',
  ],
  [
    'Księga gości',
    'Podpisz się dwa razy',
    'Pióro znajdziesz przy regale w sali klubowej. Podpisz się na trzeźwo i po piwie. Oba podpisy trafią na jedną pocztówkę.',
    'Za moich czasów dało się to przeczytać.',
  ],
  [
    'Wyzwania',
    'Rzuć wyzwanie',
    'Wybierz pocztówkę i naciśnij „Rzuć wyzwanie”. Wyślij link z wynikiem do pobicia albo sam kod wieczoru.',
  ],
]

function controls(touch) {
  return touch
    ? [
        ['Lewy kciuk', 'Przeciągnij, żeby iść. Im dalej, tym szybszy krok.'],
        ['Bieg', 'Trzymaj, żeby biec. Puść, żeby zwolnić.'],
        ['Stuknij cel', 'Po prawej: gość, kran albo podłoga. Fuks sam tam pobiegnie.'],
        ['Przycisk akcji', 'Mówi, co teraz zrobisz: „Nalej”, „Podaj”, „Weź”. Przygasa, gdy nic nie ma w zasięgu.'],
        ['Trzymaj i puść', 'Nalewanie i podanie. Puść na zielonym.'],
        ['Eks', 'Trzymaj, żeby unieść kufel. Puść, żeby go opuścić.'],
        ['Pagina', 'Podejdź do wołającego. Stuknij tytuł, wpisz stronę i wybierz dalsze słowa.'],
        ['Aparat', 'Przy fortepianie stuknij „Weź”.'],
      ]
    : [
        ['WASD / Shift / Spacja', 'Ruch / bieg / zryw'],
        ['Kliknij cel', 'Gość, kran, podłoga. Fuks pobiegnie sam.'],
        ['E lub klik w cel', 'Weź lub odłóż kufel.'],
        ['Trzymaj i puść', 'Nalewanie i podanie. Puść na zielonym.'],
        ['Eks', 'Trzymaj, żeby unieść kufel. Puść, żeby go opuścić.'],
        ['Prawy przycisk', 'Kliknij, żeby odłożyć kufel. Przeciągnij, żeby rozejrzeć się po sali.'],
        ['Kółko', 'Zbliżenie. Kliknij, żeby przywrócić widok.'],
        ['Pagina', 'Podejdź do wołającego. Numer strony i Enter, potem 1–3.'],
        ['Aparat', 'E przy fortepianie. Spacją zrób zdjęcie.'],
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
    article.innerHTML = `<span>Godzina<b>${night.clock}</b></span><span>Podano<b>${night.served}</b></span><span>Punkty<b>${night.score}</b></span>`
    button('Wznów', resume)
    button('Poradnik', () => showGuide(dialog, 'tips', ctx))
    button('Sterowanie', () => showGuide(dialog, 'controls', ctx))
    if (album) button('Pocztówki', () => album()).className = 'pauseAlbum'
    button('Od nowa', play)
    button('Menu', menu)
  } else if (view === 'controls') {
    article.innerHTML = controls(touch)
      .map(([k, a]) => '<p><b>' + k + '</b><span>' + a + '</span></p>')
      .join('')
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
      const [, title, how, tip] = tips[current]
      const section = article.querySelector('section')
      section.innerHTML =
        `<h3>${title}</h3><p>${how}</p>` + (tip ? `<div class="advice">${portrait}<span>„${tip}”</span></div>` : '')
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
        play()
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
