import { portrait, replayMentor } from './olderman.js'
import { pageSeconds, verseSeconds } from './pagina.mjs'

const tips = [
  [
    'Pierwszy kufel',
    'Zapamiętaj wąsacza',
    'Strzałka na bilecie prowadzi do gościa. Przy kranie i przy podaniu przytrzymaj, a potem puść na zielonym polu.',
    'Raz obsłużyłem jednego Weletę trzy razy. Trzech innych miało takie same wąsy.',
  ],
  [
    'Dwa kufle',
    'Dwa pełne w lewej ręce',
    'W prawej zmieszczą się jeszcze cztery puste. Zbierz je po drodze. Przy podaniu fuks sam wybierze właściwy napój.',
    'Z końca stołu doślesz kufel aż na drugi koniec.',
  ],
  [
    'Aparat',
    'Aparat przy fortepianie',
    'Odłóż napoje i weź aparat. Przeciągnij, żeby ustawić kadr. Zdjęcia pobierzesz lub udostępnisz z Pocztówek w pauzie i w menu.',
    'Zrób zdjęcie, fuksie, póki wszyscy jeszcze siedzą prosto.',
  ],
  [
    'Cierpliwość',
    'Najpierw pomarańczowy bilet',
    'Pomarańczowy pasek oznacza, że sala traci cierpliwość. Gdy zrobi się czerwony, usłyszysz stukanie. Przegapione zamówienie kosztuje 42 punkty cierpliwości i do 90 punktów wyniku.',
    'Dwa takie zamówienia i już słyszę, jak ktoś woła „Eks!”.',
  ],
  [
    'Bieg',
    'Hamuj przed filistrem',
    'Na prostej biegnij śmiało. Przed zakrętem zwolnij. Nagłe hamowanie rozlewa piwo, a zderzenie z gościem może skończyć się eksem.',
    'Kamizelka wyschła w godzinę. Historię tej kamizelki znam już na pamięć.',
  ],
  [
    'Blat',
    'Cztery miejsca przy soku',
    'Stań przy blacie obok różowego kranu. Naciśnij E lub „Użyj” raz na kufel. Z pustymi rękami odbierzesz napoje. Chcesz konkretny kufel? Kliknij go.',
    'Gdy filister zaczyna od słów «za moich czasów», zdążysz nalać coś na zapas.',
  ],
  [
    'Receptury',
    'Malinowe i pół na pół',
    'Do jasnego, ciemnego albo mleka dolej soku przy różowym kranie. Przy pół na pół puść na pierwszym zielonym polu jasnego, potem dolej ciemnego.',
    'Raz przyniosłem sok osobno. Do dziś wołają za mną «Kompot»!',
  ],
  [
    'Przy barze',
    'Butelka i karton',
    'Naciśnij raz, żeby otworzyć zerówkę albo wstrząsnąć mlekiem. Po sygnale przytrzymaj, żeby nalać.',
    'Raz wstrząsnąłem zerówką. Sprzątania na pół nocy.',
  ],
  [
    'Powroty',
    'Łap w biegu',
    'Wbiegnij w błękitne koło lub zbliż się do sunącego kufla. Złapiesz go automatycznie. Jeśli się stłucze, przytrzymaj przy szkle, żeby odzyskać kufel.',
    'Gdy wołają «łap!», pędź na ten koniec stołu, który jest bliżej kuchni.',
  ],
  [
    'Zmywanie',
    'Osiem kufli na całą salę',
    'Przytrzymaj przy zlewie, żeby umyć do czterech kufli naraz. Drugi fuks chętnie zabierze puste. Jeśli ich nie masz, zaniesie gościowi gotowy napój.',
    'Umyj cztery, a jeszcze zdążysz wrócić, zanim filister skończy toast.',
  ],
  [
    'Bąbelki',
    'Tylko 0,0%',
    'Widzisz bąbelki nad deklem i małe 0,0 na bilecie? Podaj zerówkę. Po alkoholu gość rozleje piwo, stłucze kufel i zaśnie.',
    'Zaufaj oczom, fuksie. Jemu już się język plącze.',
  ],
  [
    'Pagina',
    'Która to strona?',
    `Masz ${pageSeconds} sekund. Śpiewnik leży w sali klubowej na stoliku albo u filistra. Wróć na salę komerszową i wpisz stronę. Trafisz? Masz ${verseSeconds} sekund na wybór dalszych słów pieśni (1–3).`,
    'Odpowiedź z pamięci liczy się podwójnie.',
  ],
  [
    'Eks',
    'Do dna pod rapierami',
    'Przytrzymaj, by przechylić kufel. Puść, by go opuścić. Celuj w zielone pole. Wypij w osiem sekund bez zakrztuszenia, a odzyskasz 10 punktów cierpliwości.',
    'Ci, co się najgłośniej śmieją, sami już zalali koszule.',
  ],
  [
    'Do rana',
    'Pewny krok',
    'Woda przy pustym zlewie na chwilę wyostrzy wzrok. Raz na noc drzemka na lewej kanapie w sali klubowej odejmie jeden eks. Trzy pieśni z rzędu bez pomyłki też zdejmują eks.',
    'Po piątym eksie już tylko sufit.',
  ],
  [
    'Piana',
    'Premia za pianę',
    'Traf w gwiazdkę przy nalewaniu, żeby dostać 25 punktów premii. Z idealnym podaniem dostaniesz 50. Do zwykłego zamówienia wystarczy zielone pole.',
    'Bez piany? Puść wcześniej. Z pianą? Poczekaj chwilę.',
  ],
  [
    'Seria podań',
    'Fuks nad fuksy!',
    'Na kolejne podanie masz dziewięć sekund. Drugie daje 75 punktów premii, trzecie 150, a od czwartego każde kolejne daje 300 punktów.',
    'Podaj dwa pod rząd, a usłyszysz brawa. Podaj cztery i usłyszą je na ulicy.',
  ],
  [
    'To samo',
    'Pamiętasz, co pił?',
    'Przy znaku zapytania podaj ostatni napój tego gościa. Trafisz z pamięci, dostaniesz 100 punktów premii. Z pustymi rękami możesz go zapytać. Na bilecie też pojawi się odpowiedź.',
    'Pamiętaj wąsy. Ja poznaję po wąsach.',
  ],
  [
    'Brawa',
    'Utrzymaj rytm',
    'Traf w złote pole przy nalaniu i podaniu tego samego kufla. Po dwóch takich kuflach klaszcze stół, po czterech dołącza następny.',
    'Raz cała sala klaskała. Potem wyszło, że to pożegnanie filistra.',
  ],
  [
    'Księga gości',
    'Podpisz się dwa razy',
    'Szukaj pióra przy regale w sali klubowej. Po eksie pióro ucieka w przeciwną stronę. Zachowaj oba podpisy na jednej pocztówce.',
    'Za moich czasów dało się to przeczytać.',
  ],
  [
    'Wyzwania',
    'Zagrajcie ten sam wieczór',
    'Otwórz pocztówkę i wybierz „Rzuć wyzwanie”. Link niesie wynik do pobicia. Sam kod odtwarza wieczór. W menu czeka też knajpa dnia.',
    'Zobaczymy, kto przed północą dostanie puchar.',
  ],
]

function controls(touch) {
  return touch
    ? [
        ['Lewy kciuk', 'Przeciągnij, by iść. Dalej, by biec.'],
        ['Użyj', 'Weź, odłóż lub przygotuj napój.'],
        ['Trzymaj i puść', 'Nalej lub podaj na zielonym polu.'],
        ['Eks', 'Trzymaj, by unieść kufel. Puść, by go opuścić.'],
        ['Tytuł pieśni', 'Wpisz stronę. Stuknij dalsze słowa pieśni.'],
        ['Aparat', 'Przy fortepianie stuknij „Użyj”.'],
      ]
    : [
        ['WASD', 'Ruch'],
        ['Shift / Spacja', 'Bieg / zryw'],
        ['E lub klik', 'Weź, odłóż lub przygotuj napój'],
        ['Trzymaj i puść', 'Nalej, podaj lub przechyl kufel przy eksie'],
        ['Prawy przycisk', 'Odłóż kufel. Przeciągnij, by obrócić widok.'],
        ['Kółko', 'Zbliż. Kliknij, by przywrócić widok.'],
        ['Cyfry i Enter', 'Podaj stronę. Klawiszami 1–3 wybierz dalsze słowa.'],
        ['E przy aparacie', 'Weź aparat przy fortepianie. Spacją zrób zdjęcie.'],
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
    function open(i) {
      current = (i + tips.length) % tips.length
      const [, title, how, tip] = tips[current]
      article.querySelector('section').innerHTML =
        `<h3>${title}</h3><p>${how}</p><div class="advice">${portrait}<span>„${tip}”</span></div>`
      const topics = article.querySelector('nav')
      for (const [j, el] of [...topics.children].entries()) el.setAttribute('aria-current', String(j === current))
      topics.children[current].scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    tips.forEach(([label], i) => button(label, () => open(i), article.querySelector('nav')))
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
