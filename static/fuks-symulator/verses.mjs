import { shuffle } from './rules.mjs'

// Śpiewnik welecki (2010), only the songs in the recording deck.
// The prompt and following line are consecutive. Both other lines are
// from that same song so the language and rhythm stay plausible.
const lines = {
  'causa-bibendi': [
    'Wracałem raz już późno w noc',
    'Na Olimp, moją budę',
    'A w sercu czułem złudę',
    'I w skrypta wejść dla chleba',
  ],
  'filisterskie-gaudeamus': [
    'Gdy wieczorem marzę sam',
    'Wówczas w wyobraźni',
    'W głowie mej się cieśni',
    'Gdym jak wy był młody',
  ],
  'gdy-czlek-w-polski-taniec-stanie': [
    'Gdy człek w taniec polski stanie',
    'Wąs pokręci tupnie nogą',
    'Wąs do góry, kord przy boku',
    'Jak wrzeciono się nie kręci',
  ],
  'hejze-bracia': ['Hejże, bracia, po mozołach', 'Przykład wesołości dajmy', 'I wesoło zaśpiewajmy', 'Żyjmy, wierzmy i pracujmy'],
  'integer-vitae': [
    'Integer vitae scelerisque purus',
    'Non eget Mauris iaculis nec arcu',
    'Nec venenatis gravida sagittis',
    'Sive per Syrtes iter aestuosas',
  ],
  'kochajmy-sie': [
    'Kochajmy się bracia mili',
    'Zgoda jedność od tej chwili',
    'Z nim los, mienie, życie dzielić',
    'Każde miejsce będzie rajem',
  ],
  kurdesz: [
    'Każ przynieść wina, gospodarzu miły',
    'Bodaj się troski nigdy nam nie śniły',
    'Niech i Anulka tu zasiądzie z nami',
    'Znika natychmiast serca smutek wszelki',
  ],
  'krol-stefan-batory': [
    'Bóg stwarzając niebo, ziemię',
    'Polski taniec miał na oku',
    'I dlatego wszyscy święci',
    'Rżną mazura na obłoku',
  ],
  'nie-tak-to-illo-tempore-bywalo': [
    'Nie tak to illo tempore bywało',
    'Mości cześniku, zacny mój sąsiedzie',
    'Piło się własny miodek przy obiedzie',
    'Było dość złota, a wydatków mało',
  ],
  'o-jerum-jerum': [
    'Hej, minął już prastary czas',
    'Studenckiej rycerskości',
    'Pamiątek tych przeszłości',
    'Odwagi szlachetności',
  ],
  'piesn-filaretow': ['Hej użyjmy żywota', 'Wszak żyjem tylko raz', 'Polski pijemy miód', 'Chwytaj i do dna chyl'],
  'piesn-pozegnalna': [
    'Bracia, w obcej krainie',
    'Ostatni wznieśmy śpiew',
    'Niech pieśń ta nasza płynie',
    'Razemśmy się cieszyli',
  ],
  'piesn-wiezienna-filaretow': [
    'Precz, precz od nas smutek wszelki',
    'Zapal fajki, staw butelki',
    'Jeszcze słońce nam zaświeci',
    'Wiwat, bracia Filareci',
  ],
  'rozmowa-pijaka-z-ksiezycem': [
    'Jakiż istnienia twego cel?',
    'Tak mówił do księżyca',
    'Wracając do dom w ciemną noc',
    'Strąbiony pijanica',
  ],
}

export function openingLines(id) {
  return lines[id].slice(0, 2)
}

export function nextVerse(id, n = { seed: 0, asked: 0 }) {
  const [prompt, ...options] = lines[id]
  const choices = shuffle(options, n, 'verse', n.asked)
  return { prompt, choices, correct: choices.indexOf(options[0]), active: true }
}
