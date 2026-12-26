import { porcelainBonus } from './service.mjs'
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
    'Strzałka prowadzi do gościa. Puść na zielonym. Za środek jest premia. Po pudle poprawka zajmie od 1,5 do 3,5 s.',
    'Kiedyś podałem trzy piwa temu samemu. Nie protestował.',
  ],
  [
    'Dwa kufle',
    'Dwa pełne w lewej ręce',
    'W prawej zmieszczą się cztery puste. Fuks sam wybiera właściwe piwo dla gościa.',
    'Nie musisz obiegać stołu. Puść kufel po blacie.',
  ],
  [
    'Ogród',
    'Zielony dywanik przy kuchni',
    'W ogrodzie zegar i zamówienia stoją. Obejdź dom. Za nim znajdziesz fontanny i altanę. Na ławce pod lipą odpocznij 4 s, żeby wytrzeźwieć o jeden kufel.',
    'Widziałem, jak wiewiórka wrzuciła grosz do fontanny. Potem już nikt mi nie wierzył.',
  ],
  [
    'Dom',
    'Okno, kredens i lustro',
    'Przy uchylonym oknie szybciej trzeźwiejesz. W kredensie na lewo od soku czekają dwa zapasowe kufle. Lustro w sali klubowej pokaże plamy na fraku.',
  ],
  [
    'Aparat',
    'Przy fortepianie i w ogrodzie',
    'W sali odłóż kufle i weź aparat przy fortepianie. Drugi stoi przy prawej ścieżce w ogrodzie. Skieruj go na flagę nad oknami Domu Weleckiego.',
    'Zrób nam zdjęcie, póki jeszcze wyglądamy.',
  ],
  [
    'Pocztówki',
    'Pierwszy kufel w kadrze',
    'Gra sama fotografuje najlepsze chwile. Pierwsze podanie zobaczysz z wysokości stołu, kolejne z góry albo z bliska. W albumie możesz podmienić zdjęcie na własne.',
  ],
  [
    'Cierpliwość',
    'Kto czeka najdłużej?',
    '<i class="waitBar"></i> Gość się niecierpliwi.\n<i class="waitBar late"></i> Ostatni dzwonek!\nZa spóźnienie sala traci 42 punkty cierpliwości, a Ty do 90 pkt.',
    'Jak już stukają w stół, zostaw zmywanie.',
  ],
  [
    'Zryw',
    'Wolna droga?',
    'Zryw nie kosztuje ani kropli, dopóki w nic nie wpadniesz. Pierwszy oblany gość to ostrzeżenie. Za kolejnego czeka Cię eks.',
    'Kamizelka wyschła w godzinę. Historię tej kamizelki znam już na pamięć.',
  ],
  [
    'Cieknący kran',
    'Sześć sekund do kałuży',
    'Kufel jest gotowy. Zakręć kran od razu albo wróć po podaniu. Kałużę możesz wytrzeć lub obejść drugą stroną.',
  ],
  [
    'Kufle',
    'Pomyłka przy kranie?',
    'Dolej do niepełnego kufla przy tym samym kranie. Przy zlewie wylejesz zbędne napoje. Te na zamówienie zostaną w ręce.',
    `Filister przyjmie też zwykłe szkło. Za porcelanowy kufel z oznaczonego kranu dorzuci ${porcelainBonus} punktów.`,
  ],
  [
    'Receptury',
    'Malinowe i pół na pół',
    'Malinowe = jasne lub ciemne + sok z różowego kranu.\nPół na pół = jasne do pierwszego zielonego pola + ciemne.',
    'Raz przyniosłem sok osobno. Do dziś wołają za mną «Kompot»!',
  ],
  [
    'Przy barze',
    'Herbata',
    'Postaw czajnik i obsłuż inny stół. Po gwizdku masz 9 sekund, żeby zdjąć go z ognia. Zajęte ręce? Wyłącz palnik i odbierz herbatę później. Niesiesz ją osobno.',
  ],
  [
    'Łapanie',
    'Stań od strony kuchni',
    'W błękitnym kole złapiesz pusty kufel. Rozbity wraca do obiegu po zamieceniu szkła.',
  ],
  [
    'Zmywanie',
    'Osiem kufli na całą salę',
    'Każda błękitna kreska to pusty kufel w ręce. Zlew mieści cztery naraz. Możesz je też oddać drugiemu fuksowi.',
  ],
  [
    'Duet',
    'Po jednym na głowę',
    'Nalej dwa zamówione napoje. Portret fuksa pokaże, który chce zanieść. Wybierz „Przekaż”. Dwa podania w odstępie do 5 s dają +150 pkt.',
    'Wołają go na eks? Przejmij kufel i zanieś go za +100 pkt. Gdy chwieje mu się taca, zdejmij z niej jeden pusty kufel.',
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
    `♪ Podejdź po tytuł, zanim sala straci ${callPenalty} punktów cierpliwości. Śpiewnik jest w sali klubowej albo u filistra.\nNumer strony · ${pageSeconds} s\nKolejny wers · ${verseSeconds} s`,
    'Z pamięci za podwójne punkty. Po pieśni zawołaj „Fiducit!” z drugim fuksem. Przytrzymaj i prowadź głos w górę lub w dół.',
  ],
  [
    'Toast',
    'Po jednym czy po dwóch?',
    'Stuknij 🍻 Toast. Fuks podejdzie do gościa i wypije kufel. Przez 20 sekund zarabiasz podwójne punkty. Ruch przerywa podejście.',
    'Po trzecim trudniej wyhamować. Po czwartym trudniej trafić do kuchni.',
  ],
  [
    'Eks',
    'Pod ścianę!',
    `<span class="chances" role="img" aria-label="${coughLimit} szanse">${'♥'.repeat(coughLimit)}</span> Do dna w ${eksLimit} s.\nPijesz na zielonym. Każde zakrztuszenie kosztuje serce. Skończą się serca albo czas? Drugi kufel!`,
    `Do dna w ${perfectSeconds} s bez kaszlu, a sala odzyska 10 punktów cierpliwości.`,
  ],
  [
    'Trzeźwienie',
    'Czas na drzemkę?',
    `O jeden kufel mniej po drzemce (${napSeconds} s, raz na noc), trzech udanych pieśniach z rzędu lub ${soberSeconds} s obsługi. Woda przy zlewie pomaga na 21 s.`,
    'Po piątym kuflu już tylko sufit.',
  ],
  [
    'Piana',
    'Traf w gwiazdkę',
    '★ Piana na życzenie +25 pkt\n★ Z idealnym podaniem +50 pkt\nBez gwiazdki też możesz podać piwo.',
    'Bez piany? Puść wcześniej. Z pianą? Poczekaj chwilę.',
  ],
  [
    'Seria podań',
    '9 sekund na kolejny kufel',
    'Po dwóch piwach masz 13 s.\nDrugie podanie +75 pkt\nTrzecie +150 pkt\nKażde kolejne +300 pkt',
  ],
  [
    'To samo',
    'Pamiętasz, co pił?',
    'Gość ze znakiem zapytania chce to samo. Z pamięci +100 pkt. W razie wątpliwości podejdź bez piwa i zapytaj.',
    'Ja ich poznaję po wąsach.',
  ],
  [
    'Brawa',
    'Dwa razy w punkt',
    'Traf w środek przy nalewaniu i podaniu każdego kufla z rzędu.\n2 kufle → klaszcze stół\n4 kufle → dwa stoły\n8 kufli → cała sala',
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

function controls(touch, leftHanded) {
  return touch
    ? [
        [leftHanded ? 'Prawy kciuk' : 'Lewy kciuk', 'Ruch'],
        ['Zryw', 'Przytrzymaj, żeby powtarzać zryw'],
        ['Stuknij cel', 'Gość, kran lub podłoga po ' + (leftHanded ? 'lewej' : 'prawej')],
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
    if (night.afterparty) {
      dialog.querySelector('h2').textContent = 'Po północy'
      article.hidden = true
    } else if (night.lesson) dialog.querySelector('h2').textContent = 'Samouczek'
    else article.innerHTML = `<span>Godzina<b>${night.clock}</b></span><span>Podano<b>${night.served}</b></span><span>Punkty<b>${night.score}</b></span>`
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
