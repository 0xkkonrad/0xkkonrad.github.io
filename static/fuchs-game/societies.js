import { culture } from './culture.js'

// House-specific vocabulary, based on the examples in docs/fuchs-traditions.md.
// These labels never replace a simulation rank, model ID or song ID.
const women = {
  de: {
    novice: 'Fux', senior: 'Bundesschwester', mentor: 'Fuxmajora', elder: 'Hohe Dame', pianist: 'Pianistin',
    names: ['Johanna', 'Renate', 'Paula', 'Clara', 'Luise', 'Antonia', 'Mara', 'Ursula', 'Greta', 'Jana',
      'Lotte', 'Monika', 'Marie', 'Lena', 'Lea', 'Alina', 'Helga', 'Jule', 'Theresa', 'Frieda'],
  },
  pl: {
    novice: 'Adeptka', senior: 'Barwiarka', mentor: 'Przewodniczka', elder: 'Filistra', pianist: 'Pianistka',
    names: ['Julia', 'Teresa', 'Zosia', 'Kasia', 'Magda', 'Hania', 'Łucja', 'Basia', 'Dorota', 'Ola',
      'Marta', 'Ala', 'Kinga', 'Maja', 'Róża', 'Ania', 'Jadwiga', 'Ewa', 'Emilia', 'Zuzia'],
  },
  en: {
    novice: 'New member', senior: 'Sister', mentor: 'Mentor', elder: 'Alumna', pianist: 'Pianist',
    names: ['Audrey', 'Susan', 'Chloe', 'Grace', 'Abigail', 'Avery', 'Zoey', 'Helen', 'Maya', 'Ella',
      'Cora', 'Diane', 'Isla', 'Lucy', 'Olivia', 'Amelia', 'Carol', 'June', 'Jasmine', 'Nora'],
  },
  lv: {
    novice: 'Meitene', senior: 'Komiltone', mentor: 'Audzinātāja', elder: 'Filistre', pianist: 'Pianiste',
    names: ['Ieva', 'Inese', 'Elīna', 'Ilze', 'Dārta', 'Anete', 'Zane', 'Baiba', 'Lauma', 'Laura',
      'Paula', 'Velta', 'Dace', 'Rūta', 'Līga', 'Elza', 'Aija', 'Māra', 'Katrīna', 'Agnese'],
  },
  et: {
    novice: 'Rebane', senior: 'Värvikandja', mentor: 'Rebasevanem', elder: 'Vilistlane', pianist: 'Pianist',
    names: ['Kadri', 'Ene', 'Mari-Liis', 'Mari', 'Anneli', 'Tuuli', 'Eliise', 'Helgi', 'Kärt', 'Liisa',
      'Piret', 'Tiiu', 'Anu', 'Kadi', 'Liis', 'Kristi', 'Maie', 'Triin', 'Kaisa', 'Leelo'],
  },
}
const men = {
  de: ['Fuchsmajor', 'Alter Herr', 'Pianist'],
  pl: ['Olderman', 'Filister', 'Pianista'],
  en: ['Mentor', 'Alumnus', 'Pianist'],
  lv: ['Oldermanis', 'Filistrs', 'Pianists'],
  et: ['Vanamees', 'Vilistlane', 'Pianist'],
}
// The original name banks already have some women's names at even seats.
// Substitute only these two seats when alternating the guest models.
const mixedNames = { de: ['Gregor', 'Leon'], en: ['Miles', 'Leo'], lv: ['Lauris', 'Linards'], et: ['Kaarel', 'Lauri'] }

export function societyTerms(lang, society) {
  const base = culture[lang] || culture.en
  const alternate = women[lang] || women.en
  const term = key => {
    if (society === 'women') return alternate[key]
    if (society === 'mixed' && lang !== 'en' && base[key] !== alternate[key]) {
      return base[key] + ' / ' + alternate[key]
    }
    return base[key]
  }
  return { novice: term('novice'), senior: term('senior') }
}

export function womanGuest(society, model) {
  return society === 'women' || (society === 'mixed' && model % 2 === 1)
}

export function guestIdentity(lang, society, { model, role, rank }) {
  const female = womanGuest(society, model)
  const terms = female ? women[lang] : culture[lang]
  const [mentor, elder, pianist] = men[lang]
  const titles = female ? terms : { mentor, elder, pianist }
  const rankLabel = role === 'olderman' ? titles.mentor
    : role === 'pianist' ? titles.pianist
    : role === 'filister' || rank === 'filister' ? titles.elder : terms.senior
  const swap = society === 'mixed' && (model === 8 || model === 14)
  const name = (swap && mixedNames[lang]?.[model === 8 ? 0 : 1]) || terms.names[model]
  return { name, rankLabel }
}

// The first order is always for seat 2. A moustache is no longer a useful cue
// for the women's cast. These are entire captions in the five game languages.
const cues = {
  'Pierwsza knajpa, fuksie? Widzisz tego z wąsem?': {
    de: 'Erste Kneipe, Fux? Los geht’s mit einem Hellen!',
    pl: 'Pierwsza knajpa, adeptko? Na początek jasne!',
    en: 'First night, rookie? Someone’s waiting for a lager!',
    lv: 'Pirmais vakars, meitene? Redzi pirmo pasūtījumu?',
    et: 'Esimene õhtu, rebane? Näed esimest tellimust?',
  },
  'No, teraz do wąsacza.': {
    de: 'Jetzt zur ersten Bestellung.', pl: 'Teraz do pierwszej gościni.', en: 'Now find your first guest.',
    lv: 'Tagad pie pirmās viešņas.', et: 'Nüüd esimese külalise juurde.',
  },
  'Masz pięć minut od chwili, gdy podejdziesz do wąsacza.': {
    de: 'Deine fünf Minuten starten, sobald du beim ersten Gast bist.',
    pl: 'Masz pięć minut od chwili, gdy podejdziesz do pierwszej gościni.',
    en: 'Your five minutes start when you reach the first guest.',
    lv: 'Piecas minūtes sākas, kad pieej pie pirmās viešņas.',
    et: 'Kui jõuad esimese külaliseni, on sul viis minutit aega.',
  },
  '„Wąsacz? Jak zwykle jasne.”': {
    de: '„Die erste Bestellung? Wie immer ein Helles.“', pl: '„Na początek? Jak zwykle jasne.”',
    en: '“First order? Lager as usual.”', lv: '“Pirmais pasūtījums? Kā vienmēr gaišais.”',
    et: '„Esimene tellimus? Nagu ikka, hele.”',
  },
}

// Applied once to known dictionary rows only. Never run these replacements on
// live text, player names, song titles, verses or interpolated field values.
function polish(text) {
  return text
    .replace('Fuks, pagina!', 'Adeptko, pagina!').replace('Fuks nad fuksy', 'Adeptka nad adeptkami')
    .replace('Luby fuksie', 'Droga adeptko').replaceAll('Fuksie', 'Adeptko').replaceAll('fuksie', 'adeptko')
    .replace('Fuksy!', 'Adeptki!').replace('Wzorowy fuks', 'Wzorowa adeptka')
    .replace('anonimowy fuks', 'anonimowa adeptka').replace('drugiego fuksa', 'drugiej adeptki')
    .replace('Drugi fuks', 'Druga adeptka').replace('drugi fuks', 'druga adeptka')
    .replace('Słowo fuksa', 'Słowo adeptki').replace('fuks sam', 'adeptka sama')
    .replace('fuks znał', 'adeptka znała').replace('fuks pił', 'adeptka piła')
    .replace(/\bFuks\b/g, 'Adeptka')
    .replace('oldermana', 'przewodniczki').replace('z oldermanem', 'z przewodniczką')
    .replace('do Fuchsmajora', 'do tytułu przewodniczki')
    .replace('Oblany barwiarz', 'Oblana barwiarka').replace('Oblany filister', 'Oblana filistra')
    .replace('Trzeźwy jak filister', 'Trzeźwa jak filistra')
    .replace('Poproś filistra', 'Poproś filistrę').replace('U filistra', 'U filistry')
    .replace('u filistra', 'u filistry').replace('Filister przyjmie', 'Filistra przyjmie')
    .replace('Trzech śpiących', 'Trzy śpiące').replace('3 śpiących', '3 śpiące')
    .replace('śpiące filistrów', 'śpiące filistry').replace('opowieści filistrów', 'opowieści filister')
    .replace('Kolega', 'Koleżanka').replace('koledze', 'koleżance')
    .replace('Wołają go', 'Wołają ją').replace('jego kurs', 'jej kurs').replace('jego lepsza', 'jej lepsza')
    .replace('go nosi', 'ją nosi').replace('Na tego pośrodku', 'Na tę pośrodku')
    .replace('Za nas dwóch', 'Za nas dwie').replace('we dwóch', 'we dwie')
    .replace('Sam pójdę', 'Sama pójdę').replace('sam się dziwię', 'sama się dziwię')
    .replace('Ty następny', 'Ty następna').replace('Kto następny?', 'Kto teraz?')
    .replace('zaniósł już', 'zaniosła już').replace('śpiewali do rana', 'śpiewały do rana')
    .replace('Za gospodarzy!', 'Za gospodynie!').replace('piłbym', 'piłabym')
    .replace('Dostał kufel, zanim doszedł', 'Dostała kufel, zanim doszła')
    .replace('Złapiesz go w przejściu', 'Złapiesz ją w przejściu')
    .replace('Wyszedłem', 'Wyszłam').replace('doniosłem', 'doniosłam')
    .replaceAll('łem', 'łam').replaceAll('łeś', 'łaś').replaceAll('liśmy', 'łyśmy')
}

function german(text, source) {
  // The actual fox in the garden stays a Fuchs.
  if (source === 'Luby fuksie, piwo!') return 'Fux, ein Bier bitte!'
  if (/fuks/i.test(source)) text = text.replaceAll('Füchse', 'Füxe').replace(/([Ff])uchs/g, '$1ux')
  return text
    .replace('vom Fuchsmajor', 'von der Fuxmajora').replace('dem Fuchsmajor', 'der Fuxmajora')
    .replace('zum Fuchsmajor', 'zur Fuxmajora')
    .replace('ein Alter Herr', 'eine Hohe Dame').replace('Der Alte Herr', 'Die Hohe Dame')
    .replace('Alter Herr', 'Hohe Dame').replace('Alte Herren', 'Hohe Damen')
    .replace('Alten Herren', 'Hohen Damen').replace('Beim Alten Herrn', 'Bei der Hohen Dame')
    .replace('beim Alten Herrn', 'bei der Hohen Dame').replace('Alten Herrn fragen', 'Hohe Dame fragen')
    .replace('Bursche nass', 'Bundesschwester nass')
    .replace('Auf die Gastgeber!', 'Auf die Gastgeberinnen!')
    .replace('seine gute Weste', 'ihre gute Weste').replace('Den in der Mitte', 'Die in der Mitte')
    .replace('deinem Partner', 'deiner Partnerin').replace('Dein Partner', 'Deine Partnerin')
    .replace('Er liest', 'Sie liest').replace('Er bekam', 'Sie bekam').replace('ihn im Gang', 'sie im Gang')
    .replace('Er soll', 'Sie soll').replace('seinen Gang', 'ihren Gang')
    .replace('er singt', 'sie singt').replace('sein Ton', 'ihr Ton')
}

function latvian(text) {
  return text
    .replace('Oldermaņa', 'Audzinātājas').replace('oldermaņa', 'audzinātājas')
    .replace('ar oldermani', 'ar audzinātāju')
    .replace('Priekšzīmīgs fuksis', 'Priekšzīmīga meitene').replace('anonīms fuksis', 'anonīma meitene')
    .replace('Labākais fuksis', 'Labākā meitene').replace('otram fuksim', 'otrai meitenei')
    .replace('otra fukša', 'otras meitenes').replace('Fukša', 'Meitenes').replace('Fukši!', 'Meitenes!')
    .replace('Otrs fuksis', 'Otra meitene').replace('otrs fuksis', 'otra meitene')
    .replace('fuksis pats', 'meitene pati').replace('Mīļo fuksi', 'Mīļā meitene')
    .replace(/Fuksis?/g, 'Meitene').replace(/fuksis?/g, 'meitene')
    .replace('Apliets tautietis', 'Aplieta komiltone').replace('Apliets filistrs', 'Aplieta filistre')
    .replace('filistrs', 'filistre').replace('Filistram', 'Filistrei').replace('filistram', 'filistrei')
    .replace('pie filistra', 'pie filistres').replace('Pie filistra', 'Pie filistres')
    .replace('aizmiguši filistri', 'aizmigušas filistres').replace('guļošus filistrus', 'guļošas filistres')
    .replace('vēl neesmu beidzis', 'vēl neesmu beigusi').replace('Pats aiziešu', 'Pati aiziešu')
    .replace('jau aiznesis', 'jau aiznesusi').replace('mums abiem', 'mums abām')
    .replace('pāriniekam', 'pāriniecei').replace('Pārinieks', 'Pāriniece').replace('pārinieks', 'pāriniece')
    .replace('viņa labā veste', 'viņas labā veste').replace('viņa piegādi', 'viņas piegādi')
    .replace('katrs pa kausam', 'katra pa kausam').replaceAll('viņš', 'viņa')
    .replace('Esmu žigls', 'Esmu žigla').replace('pašam jāceļ', 'pašai jāceļ')
    .replace('Par saimniekiem', 'Par saimniecēm').replace('katram viesim', 'katrai viešņai')
    .replace('Pieej pie viesa', 'Pieej pie viešņas').replace('Apkalpo viesi', 'Apkalpo viešņu')
    .replace('Apkalpoju viesi', 'Apkalpoju viešņu').replace('Aplietie viesi', 'Aplietās viešņas')
    .replace('Viesis', 'Viešņa').replace('viesa deķeļa', 'viešņas deķeļa')
    .replace('Apliets viesis', 'Aplieta viešņa')
}

function english(text) {
  return text
    .replace('alumnus', 'alumna').replace('alumni', 'alumnae')
    .replace('Soaked a member', 'Soaked a sister')
    .replace('his best waistcoat', 'her best waistcoat').replace('his vest', 'her vest')
    .replace('He needs', 'She needs').replace('He got his mug before he', 'She got her mug before she')
    .replace('catch him in the aisle', 'catch her in the aisle')
    .replace('him regular beer and he', 'her regular beer and she')
    .replace('he sings, the more he', 'she sings, the more she')
    .replace('his beer? Finish his', 'her beer? Finish her')
}

export function societyLine(lang, society, source, text, partnerModel) {
  const partner = /drugi(ego)? fuks|◆ Fuks|koledze|kolega|wołają go na eks|im dłużej śpiewa/i.test(source)
  // Player 2 can override the model suggested by the house. Older links
  // without this field use the house default.
  if (partner && partnerModel === 'man') {
    if (society === 'women' && lang === 'pl') return text.replace('Podałem', 'Podałam')
    return text
  }
  if (society === 'mixed') {
    // A splash notice can refer to any guest.
    if (source === 'Oblany filister!' || source === 'Oblany barwiarz!') {
      return { pl: 'Piwo na ubraniu!', de: 'Bier auf der Kleidung!', en: 'Soaked a guest!',
        lv: 'Alus uz drēbēm!', et: 'Õlu riietel!' }[lang]
    }
    if (!partner) return text
    if (lang === 'pl' && source.includes('Podałem')) return text.replace('drugi fuks', 'druga adeptka')
  } else if (society !== 'women' && !(partner && partnerModel === 'woman')) return text
  const t = women[lang]
  if (source === 'Olderman' || source === 'Fuchsmajor' || source === 'Fuksmajor') return t.mentor
  if (source === 'Filister') return t.elder
  if (source === 'Pianista') return t.pianist
  if (source === 'Barwiarz') return t.senior
  if (cues[source]?.[lang]) return cues[source][lang]
  if (lang === 'pl') return polish(text)
  if (lang === 'de') return german(text, source)
  if (lang === 'lv') return latvian(text)
  if (lang === 'en') return english(text)
  return text.replace('Vanamehe', 'Rebasevanema').replace('vanamehega', 'rebasevanemaga')
}
