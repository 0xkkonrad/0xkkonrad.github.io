const rows = [
  'Fuchs!|Fuchs!|Fuchs!|Fuchs!|Fuchs!',
  '1–2|1–2|1–2|1–2|1–2',
  'Solo|Allein|Solo|Vienatnē|Üksi',
  'Split screen|Geteilter Bildschirm|Podzielony ekran|Dalīts ekrāns|Jagatud ekraan',
  'Online|Online|Przez sieć|Tiešsaistē|Võrgus',
  'Songbook|Liederbuch|Śpiewnik|Dziesmu grāmata|Laulik',
  'Settings|Einstellungen|Ustawienia|Iestatījumi|Seaded',
  'Mod market|Mod-Markt|Giełda modów|Modu tirgus|Moditurg',
  'Wall|Wand|Ściana|Siena|Sein',
  'Colours|Farben|Barwy|Krāsas|Värvid',
  'Shield|Wappen|Herb|Ģerbonis|Vapp',
  'Preview freely. Support development for €4.99/month to save and share your design. Recurring subscription.|Kostenlose Vorschau. Unterstütze die Entwicklung für 4,99 €/Monat, um dein Haus zu speichern und zu teilen. Monatliches Abo.|Podgląd gratis. Wspieraj rozwój gry za 4,99 €/mies., by zapisać i udostępnić projekt. Subskrypcja odnawiana co miesiąc.|Priekšskatījums bez maksas. Atbalsti izstrādi par 4,99 €/mēn., lai saglabātu un kopīgotu dizainu. Ikmēneša abonements.|Eelvaade on tasuta. Toeta arendust 4,99 €/kuus, et kujundust salvestada ja jagada. Kuutellimus.',
  'Support|Unterstützen|Wesprzyj|Atbalstīt|Toeta',
  'Payments unavailable|Zahlungen nicht verfügbar|Płatności niedostępne|Maksājumi nav pieejami|Maksed pole saadaval',
  'Save & export|Speichern & exportieren|Zapisz i eksportuj|Saglabāt un eksportēt|Salvesta ja ekspordi',
  'House code|Hauscode|Kod domu|Mājas kods|Majakood',
  'Load|Laden|Wczytaj|Ielādēt|Laadi',
  'Create room|Raum erstellen|Utwórz pokój|Izveidot istabu|Loo tuba',
  'Join|Beitreten|Dołącz|Pievienoties|Liitu',
  'Waiting for partner|Warte auf Mitspieler|Czekam na drugiego gracza|Gaida otru spēlētāju|Ootan kaaslast',
  'Connection lost|Verbindung unterbrochen|Utracono połączenie|Savienojums pārtraukts|Ühendus katkes',
  'Music|Musik|Muzyka|Mūzika|Muusika',
  'Character|Figur|Postać|Tēls|Tegelane',
  'Classic|Klassisch|Klasyka|Klasika|Klassika',
  'Long evening|Langer Abend|Długi wieczór|Garais vakars|Pikk õhtu',
  'Rush hour|Stoßzeit|Godzina szczytu|Sastrēgumstunda|Tipptund',
  'Fast feet|Flinke Füße|Szybkie nogi|Ātrās kājas|Kiired jalad',
  'Play again|Noch mal|Jeszcze raz|Vēlreiz|Uuesti',
  'Points|Punkte|Punkty|Punkti|Punktid',
  'Errors|Fehler|Błędy|Kļūdas|Vead',
  'Space|Leertaste|Spacja|Atstarpe|Tühik',
  'Subscription|Abo|Subskrypcja|Abonements|Tellimus',
  'Failed|Fehlgeschlagen|Błąd|Kļūda|Viga',
  'Free|Gratis|Za darmo|Bez maksas|Tasuta',
  'Courtyard|Innenhof|Dziedziniec|Pagalms|Siseõu',
  'Your peer can see your IP address.|Dein Mitspieler kann deine IP-Adresse sehen.|Drugi gracz może zobaczyć Twój adres IP.|Otrs spēlētājs var redzēt tavu IP adresi.|Kaaslane võib näha sinu IP-aadressi.',
  'Name|Name|Imię|Vārds|Nimi',
  'Jacket|Jacke|Marynarka|Žakete|Pintsak',
  'Share|Teilen|Udostępnij|Kopīgot|Jaga',
  'Room code|Raumcode|Kod pokoju|Istabas kods|Toa kood',
]
export const words = (lang) => rows.map((r) => r.split('|')[['en', 'de', 'pl', 'lv', 'et'].indexOf(lang)])

const extra = {
  pairs:
    'Two servers, one score|Zwei Füchse, ein Ergebnis|Dwa fuksy, jeden wynik|Divi fukši, viens rezultāts|Kaks rebast, üks tulemus',
  pairCopy:
    'Play free on one keyboard or send a private room code. One pours while the other serves.|Spielt kostenlos an einer Tastatur oder teilt einen Raumcode. Einer zapft, der andere serviert.|Zagrajcie za darmo na jednej klawiaturze lub wyślijcie sobie kod pokoju. Jeden nalewa, drugi podaje.|Spēlējiet bez maksas ar vienu tastatūru vai dalieties ar istabas kodu. Viens lej, otrs pasniedz.|Mängige tasuta ühel klaviatuuril või jagage toakoodi. Üks valab, teine serveerib.',
  verse:
    'Who knows the next line?|Wer kennt die nächste Zeile?|Kto zna kolejny wers?|Kurš zina nākamo rindu?|Kes teab järgmist rida?',
  songCopy:
    'Five original songs for each of five cities. Listen before the round and earn points for the right line.|Fünf Städte, je fünf neue Lieder. Hör vor der Runde rein und hol Punkte für die richtige Zeile.|Pięć miast, w każdym pięć nowych piosenek. Posłuchaj przed rundą i zdobywaj punkty za trafny wers.|Piecās pilsētās pa piecām jaunām dziesmām. Noklausies tās pirms spēles un pelni punktus par īsto rindu.|Viis linna, igas viis uut laulu. Kuula enne mängu ja kogu õige rea eest punkte.',
  souvenir:
    'Sign the guestbook|Ins Gästebuch eintragen|Wpis do księgi gości|Ieraksts viesu grāmatā|Kirjuta külalisteraamatusse',
  souvenirCopy:
    'Sign a postcard with your score and medals. Your last eight rounds stay on this device.|Unterschreibe deine Postkarte mit Punkten und Abzeichen. Die letzten acht Runden bleiben auf diesem Gerät.|Podpisz pocztówkę z wynikiem i odznakami. Osiem ostatnich rund zostaje na tym urządzeniu.|Paraksti pastkarti ar rezultātu un medaļām. Pēdējie astoņi raundi glabājas šajā ierīcē.|Allkirjasta postkaart oma tulemuse ja medalitega. Viimased kaheksa vooru jäävad sellesse seadmesse.',
  unsupported:
    'This game requires WebGL 2.|Dieses Spiel benötigt WebGL 2.|Gra wymaga WebGL 2.|Spēlei vajadzīgs WebGL 2.|Mäng vajab WebGL 2 tuge.',
  builtIn:
    'Share the active house|Aktives Haus teilen|Udostępnij aktywną kwaterę|Kopīgot aktīvo māju|Jaga valitud maja',

  toss: 'Pass|Zuspiel|Przekaż|Padod|Ulata',
  sent: 'Passed!|Zugespielt!|Podano!|Padots!|Antud!',
  passRule:
    'Pass a drink to a teammate within reach.|Gib deinem Mitspieler in der Nähe einen Krug weiter.|Podaj kufel drugiej osobie w pobliżu.|Padod kausu tuvumā esošajam komandas biedram.|Ulata kann lähedal olevale kaaslasele.',

  album: 'Postcards|Postkarten|Pocztówki|Pastkartes|Postkaardid',
  cap: 'Cap|Mütze|Dekiel|Deķelis|Tekkel',
  slow: 'Missed!|Daneben!|Pudło!|Garām!|Mööda!',
  boil: 'Brewing|Zieht noch|Parzenie|Ievelkas|Tõmbab',
  base: 'Lager first|Erst Helles|Najpierw jasne|Vispirms gaišais|Esmalt hele',
  syrup: 'Syrup|Sirup|Syrop|Sīrups|Siirup',
  brew: 'Tea brews in 4 s. Collect it before it boils over. For raspberry, add syrup to a lager.|Tee zieht 4 s. Hol ihn, bevor er überkocht. Für Himbeerbier kommt Sirup ins Helle.|Herbata parzy się 4 s. Odbierz ją, zanim wykipi. Do malinowego dodaj syrop do jasnego.|Tēja ievelkas 4 s. Paņem to, pirms tā pārvārās. Aveņu alum pievieno sīrupu gaišajam alum.|Tee tõmbab 4 s. Võta see enne ülekeemist. Vaarikaõlle jaoks lisa heledale õllele siirupit.',

  headline:
    'One hall, eighteen thirsty guests.|Ein Saal, achtzehn durstige Gäste.|Jedna sala, osiemnastu spragnionych gości.|Viena zāle, astoņpadsmit izslāpušu viesu.|Üks saal, kaheksateist janust külalist.',
  pitch:
    'Pour the drinks, dodge the spills and lead the next song. Play alone or share the shift with a friend.|Zapf die Getränke, weich den Pfützen aus und stimm das nächste Lied an. Allein oder zu zweit.|Nalewaj, omijaj kałuże i zaśpiewaj kolejną zwrotkę. W pojedynkę lub we dwoje.|Pildi kausus, izvairies no peļķēm un uzsāc nākamo dziesmu. Spēlē viens vai divatā.|Täida kannud, väldi lompe ja võta järgmine laul üles. Mängi üksi või kahekesi.',
  hall: 'Great hall|Festsaal|Sala komerszowa|Lielā zāle|Suur saal',
  club: 'Club room|Clubzimmer|Sala klubowa|Kluba telpa|Klubituba',
  bar: 'Bar|Theke|Bar|Bārs|Baar',
  play: 'Play solo|Allein spielen|Graj solo|Spēlēt vienatnē|Mängi üksi',
  house:
    'Make it your house|Euer Haus, eure Farben|Wasza kwatera, wasze barwy|Jūsu māja, jūsu krāsas|Teie maja, teie värvid',
  design: 'Design your house|Haus gestalten|Zaprojektuj kwaterę|Veido savu māju|Kujunda maja',
  preview: 'Preview|Vorschau|Podgląd|Priekšskatījums|Eelvaade',
  choose: 'Choose|Auswählen|Wybierz|Izvēlēties|Vali',
  house1: 'Timber gable|Fachwerkgiebel|Dom szachulcowy|Pildrežģu nams|Vahvärkmaja',
  house2: 'Gothic tower|Gotischer Turm|Gotycka wieża|Gotiskais tornis|Gooti torn',
  house3: 'Mansard villa|Mansardvilla|Willa z mansardą|Mansarda villa|Mansardvilla',
  house4: 'Baltic hall|Baltisches Haus|Dom bałtycki|Baltijas nams|Balti seltsimaja',
  copy: 'Copy|Kopieren|Kopiuj|Kopēt|Kopeeri',
  link: 'Copy link|Link kopieren|Kopiuj link|Kopēt saiti|Kopeeri link',
  renew:
    'Renews monthly until cancelled in Settings.|Verlängert sich monatlich. Kündigung unter Einstellungen.|Odnawia się co miesiąc do anulowania w ustawieniach.|Atjaunojas katru mēnesi līdz atcelšanai iestatījumos.|Uueneb kord kuus kuni tühistamiseni seadetes.',
  voice: 'Sound effects|Geräusche|Efekty dźwiękowe|Skaņas efekti|Heliefektid',
  quality: 'High resolution|Hohe Auflösung|Wysoka rozdzielczość|Augsta izšķirtspēja|Kõrge eraldusvõime',
  animate: 'Motion|Animationen|Animacje|Animācija|Animatsioon',
  speed: 'Speed|Tempo|Prędkość|Ātrums|Kiirus',
  duration: 'Round|Runde|Runda|Raunds|Voor',
  patience: 'Patience|Geduld|Cierpliwość|Pacietība|Kannatlikkus',
  spills: 'Slippery floor|Rutschiger Boden|Śliska podłoga|Slidena grīda|Libe põrand',
  create: 'Create a mod|Mod erstellen|Stwórz mod|Izveidot modu|Loo mod',
  save: 'Save|Speichern|Zapisz|Saglabāt|Salvesta',
  load: 'Import|Importieren|Importuj|Importēt|Impordi',
  remove: 'Remove|Entfernen|Usuń|Noņemt|Eemalda',
  light: 'Lager|Helles|Jasne|Gaišais|Hele',
  dark: 'Dark|Dunkles|Ciemne|Tumšais|Tume',
  zero: '0.0%|0,0 %|0,0%|0,0 %|0,0%',
  tea: 'Tea|Tee|Herbata|Tēja|Tee',
  berry: 'Raspberry|Himbeere|Malinowe|Aveņu|Vaarika',
  sink: 'Wash up|Spülen|Zmywaj|Mazgāt|Pese',
  range: 'Closer!|Näher ran!|Bliżej!|Tuvāk!|Lähemale!',
  full: 'Hands full|Hände voll|Pełne ręce|Rokas pilnas|Käed täis',
  match: 'Wrong drink|Falsches Getränk|Inny napój|Cits dzēriens|Vale jook',
  ready: 'Ready!|Fertig!|Gotowe!|Gatavs!|Valmis!',
  wash: 'To the sink!|Zur Spüle!|Do zlewu!|Pie izlietnes!|Kraanikaussi!',
  clean: 'Clean|Sauber|Czyste|Tīrs|Puhas',
  slip: 'Slipped!|Ausgerutscht!|Poślizg!|Paslīdēji!|Libisesid!',
  late: 'Too late|Zu spät|Za późno|Par vēlu|Liiga hilja',
  action: 'Use|Aktion|Użyj|Darbība|Kasuta',
  dash: 'Dash|Sprint|Zryw|Izrāviens|Spurt',
  serve: 'Serve|Servieren|Podaj|Pasniegt|Serveeri',
  pour: 'Pour|Zapfen|Nalej|Ieliet|Vala',
  next: 'The next line?|Wie geht’s weiter?|Następny wers?|Nākamā rinda?|Järgmine rida?',
  streak: 'Best streak|Beste Serie|Najlepsza seria|Labākā sērija|Parim seeria',
  guests: 'Served|Bedient|Obsłużono|Apkalpoti|Teenindatud',
  best: 'Record|Rekord|Rekord|Rekords|Rekord',
  continue: 'Resume|Weiter|Wznów|Turpināt|Jätka',
  leave: 'Leave|Verlassen|Wyjdź|Iziet|Välju',
  photo: 'Postcard|Postkarte|Pocztówka|Pastkarte|Postkaart',
  how: 'How to play|Spielregeln|Jak grać|Kā spēlēt|Kuidas mängida',
  guide1:
    'Pick a drink at the bottom, then the matching guest above. Your character runs there.|Wähle unten ein Getränk und dann oben den passenden Gast. Dein Fuchs läuft los.|Wybierz napój na dole, a potem gościa u góry. Fuks sam dobiegnie.|Izvēlies dzērienu apakšā un tad viesi augšā. Fuksis aizskries pats.|Vali alt jook ja siis ülalt sobiv külaline. Rebane jookseb ise.',
  guide2:
    'Three full mugs, four empties. Wash at the sink to restock the bar.|Drei volle Krüge, vier leere. Spül sie ab, damit der Vorrat reicht.|Trzy pełne kufle, cztery puste. Umyj je w zlewie, żeby uzupełnić zapas.|Trīs pilni kausi, četri tukši. Nomazgā tos izlietnē, lai pietiktu visiem.|Kolm täis kannu, neli tühja. Pese need kraanikausis puhtaks.',
  guide3:
    'Stop the needle in green for bonus points. Every guest has a deadline.|Für Extrapunkte zählt der grüne Bereich. Jeder Gast hat nur begrenzt Geduld.|Zatrzymaj wskaźnik na zielonym polu, by zdobyć premię. Goście tracą cierpliwość.|Apturi rādītāju zaļajā zonā, lai iegūtu papildu punktus. Viesu pacietībai ir robeža.|Peata osuti lisapunktide jaoks rohelises alas. Külaliste kannatus on piiratud.',
  help: 'Choose a drink below, then a guest above.|Unten Getränk wählen, oben Gast bedienen.|Na dole wybierz napój, u góry gościa.|Apakšā izvēlies dzērienu, augšā viesi.|Vali alt jook, ülalt külaline.',
  lost: 'Room closed or unreachable. Try a new code.|Raum geschlossen oder nicht erreichbar. Probiere einen neuen Code.|Pokój zamknięty lub niedostępny. Spróbuj nowego kodu.|Istaba slēgta vai nav pieejama. Izmēģini citu kodu.|Tuba on suletud või pole kättesaadav. Proovi uut koodi.',
  cancel: 'Cancel|Abbrechen|Anuluj|Atcelt|Loobu',
  invite: 'Invite a friend|Freund einladen|Zaproś znajomego|Uzaicini draugu|Kutsu sõber',
  storage:
    'Browser storage unavailable|Browserspeicher nicht verfügbar|Pamięć przeglądarki niedostępna|Pārlūka krātuve nav pieejama|Brauseri salvestusruum pole saadaval',
}
export function local(lang) {
  const t = words(lang)
  for (const [key, value] of Object.entries(extra))
    t[key] = value.split('|')[['en', 'de', 'pl', 'lv', 'et'].indexOf(lang)]
  return t
}
