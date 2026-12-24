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
    'Strzałka przy portrecie wskazuje gościa. Zielone pole to pełny kufel i celne podanie, sam środek daje premię. Kreska zawsze wraca.',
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
    'Aparat bierzesz z pustymi rękami. Zdjęcia trafiają do Pocztówek.',
    'Zrób nam zdjęcie, póki jeszcze wyglądamy.',
  ],
  [
    'Cierpliwość',
    'Kto czeka najdłużej?',
    'Pomarańczowy pasek: gość się niecierpliwi. Czerwony: ostatni dzwonek. Spóźniony kufel kosztuje salę 42 punkty cierpliwości, a Ciebie do 90 punktów.',
    'Jak już stukają w stół, zostaw zmywanie.',
  ],
  [
    'Bieg',
    'Zwolnij przed zakrętem',
    'Bieg na zakręcie rozlewa piwo. Za pierwszego oblanego gościa dostaniesz ostrzeżenie, za następnego eks. Do wskazanego celu fuks biegnie sam i sam zwalnia przed zakrętem.',
    'Kamizelka wyschła w godzinę. Historię tej kamizelki znam już na pamięć.',
  ],
  [
    'Blat',
    'Cztery miejsca przy soku',
    'Na blacie czekają do czterech pełnych kufli. Nalej na zapas, zanim sala się rozkręci.',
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
    'Butelkę trzeba najpierw otworzyć, a karton wstrząsnąć. Dopiero potem leje się do kufla.',
    'Raz wstrząsnąłem zerówką. Sprzątania na pół nocy.',
  ],
  [
    'Łapanie',
    'Stań od strony kuchni',
    'Błękitne koło pokazuje, dokąd dojedzie pusty kufel. Stań w nim, a złapiesz go sam. Rozbity wraca do obiegu po zamieceniu.',
  ],
  [
    'Zmywanie',
    'Osiem kufli na całą salę',
    'Zlew myje do czterech kufli naraz. Puste możesz też oddać drugiemu fuksowi.',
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
    `Ktoś chce zaśpiewać? Podejdź, zanim się rozmyśli, bo sala straci ${callPenalty} punktów cierpliwości. Poda pieśń i wyśle Cię po numer strony: masz ${pageSeconds} s. Śpiewnik leży w sali klubowej albo ma go filister. Na dalsze słowa pieśni masz ${verseSeconds} s.`,
    'Znasz stronę? Odpowiedz z pamięci. Punkty liczą się podwójnie.',
  ],
  [
    'Toast',
    'Po jednym czy po dwóch?',
    'Toast wznosisz z pustymi rękami. Po jednym szybciej biegasz i łatwiej trafiasz w sam środek. Po dwóch dalej posyłasz kufle po stole.',
    'Po trzecim trudniej wyhamować. Po czwartym trudniej trafić do kuchni.',
  ],
  [
    'Eks',
    'Pod ścianę!',
    `Kufel pod ścianą pijesz do dna. Piwo płynie, gdy kreska jest na zielonym. ${coughLimit} zakrztuszenia albo ${eksLimit} s i pijesz drugi.`,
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
    'Każda pocztówka może być wyzwaniem. Wyślij link z wynikiem do pobicia albo sam kod wieczoru.',
  ],
]

function controls(touch) {
  return touch
    ? [
        ['Lewy kciuk', 'Ruch. Im dalej, tym szybszy krok.'],
        ['Bieg', 'Biegnie, póki trzymasz.'],
        ['Stuknij cel', 'Po prawej: gość, kran albo podłoga. Fuks sam tam pobiegnie.'],
        ['Przycisk akcji', 'Mówi, co teraz zrobisz: „Nalej”, „Podaj”, „Weź”. Przygasa, gdy nic nie ma w zasięgu.'],
        ['Trzymaj i puść', 'Nalewanie i podanie.'],
        ['Eks', 'Trzymasz: kufel w górę. Puszczasz: w dół.'],
        ['Pagina', 'Tytuł, numer strony, dalsze słowa.'],
        ['Aparat', 'Przy fortepianie.'],
      ]
    : [
        ['WASD / Shift / Spacja', 'Ruch / bieg / zryw'],
        ['Kliknij cel', 'Gość, kran, podłoga. Fuks pobiegnie sam.'],
        ['E lub klik w cel', 'Weź lub odłóż kufel.'],
        ['Trzymaj i puść', 'Nalewanie i podanie.'],
        ['Eks', 'Trzymasz: kufel w górę. Puszczasz: w dół.'],
        ['Prawy przycisk', 'Klik odkłada kufel. Przeciągnięcie obraca widok.'],
        ['Kółko', 'Zbliżenie. Klik przywraca widok.'],
        ['Pagina', 'Numer strony i Enter, potem 1–3.'],
        ['Aparat', 'E przy fortepianie. Spacja robi zdjęcie.'],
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
