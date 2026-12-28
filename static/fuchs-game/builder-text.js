const beardNames = [
  'None|Ohne|Brak|Nav|Puudub',
  'Pencil|Bleistiftbart|Cienki wąs|Plānas ūsas|Peened vuntsid',
  'Curled|Gezwirbelt|Zakręcone wąsy|Uzliektas ūsas|Keerdvuntsid',
  'Handlebar|Kaiserbart|Wąsy cesarskie|Ķeizara ūsas|Keisrivuntsid',
  'Walrus|Walrossbart|Sumiaste wąsy|Valzirga ūsas|Morsavuntsid',
  'Horseshoe|Hufeisenbart|Podkowa|Pakava ūsas|Hobuserauavuntsid',
  'Sideburns|Koteletten|Baki|Vaigubārda|Põskhabe',
  'Goatee|Ziegenbart|Kozia bródka|Kazbārdiņa|Kitsehabe',
  'Full beard|Vollbart|Pełna broda|Pilnbārda|Täishabe',
  'Forked|Gabelbart|Rozwidlona broda|Dalīta bārda|Kahvelhabe',
  'Square|Kastenbart|Kwadratowa broda|Taisna bārda|Kandiline habe',
]
const frameNames = [
  beardNames[0],
  'Round|Rund|Okrągłe|Apaļas|Ümmargused',
  'Square|Eckig|Kwadratowe|Stūrainas|Kandilised',
  'Gold|Gold|Złote|Zelta|Kuldsed',
  'Monocle|Monokel|Monokl|Monoklis|Monokkel',
  'Pince-nez|Zwicker|Binokle|Knaibles|Näpitsprillid',
  'Cat eye|Katzenaugen|Kocie oczy|Kaķacis|Kassisilmaprillid',
]

// Terms follow the house the player chooses. Changing the menu language
// does not replace a cap, band, or the rest of the team.
const labels = {
  identity:'Fuchs|Fuchs|Fuks|Fuksis|Rebane',
  body:'Body & suit|Körper & Anzug|Sylwetka i strój|Augums un tērps|Keha ja riietus',
  face:'Face|Gesicht|Twarz|Seja|Nägu',
  hairdo:'Hair & glasses|Haare & Brille|Włosy i okulary|Mati un brilles|Juuksed ja prillid',
  hat:'Cap|Mütze|Dekiel|Galvassega|Tekkel',
  regalia:'Insignia|Couleur|Insygnia|Regālijas|Märgid',
  society:'Society|Verbindung|Korporacja|Korporācija|Liikmeskond',
  origin:'Tradition|Tradition|Tradycja|Tradīcija|Traditsioon',
  model:'Model|Figur|Postać|Tēls|Tegelane',
  name:'Nickname|Couleurname|Pseudonim|Iesauka|Hüüdnimi',
  build:'Build|Statur|Budowa|Miesasbūve|Kehaehitus',
  stature:'Height|Größe|Wzrost|Augums|Pikkus',
  skin:'Skin tone|Hautton|Karnacja|Ādas tonis|Nahatoon',
  jaw:'Face shape|Gesichtsform|Kształt twarzy|Sejas forma|Näokuju',
  gaze:'Eyes|Blick|Spojrzenie|Skatiens|Pilk',
  nose:'Nose|Nase|Nos|Deguns|Nina',
  smile:'Mouth|Mund|Usta|Mute|Suu',
  scar:'Schmiss|Schmiss|Szrama|Rēta|Armi asukoht',
  hairstyle:'Hairstyle|Frisur|Fryzura|Frizūra|Soeng',
  hair:'Hair colour|Haarfarbe|Kolor włosów|Matu krāsa|Juuksevärv',
  glasses:'Eyewear|Brille|Okulary|Brilles|Prillid',
  beard:'Facial hair|Bart|Zarost|Bārda|Habe',
  jacket:'Jacket|Jackett|Marynarka|Žakete|Pintsak',
  neck:'Neckwear|Kragen|Pod szyją|Kaklasaite|Kaelaside',
  tie:'Tie colour|Farbe|Kolor|Krāsa|Värv',
  cap:'Shape|Form|Krój|Forma|Kuju',
  crown:'Crown|Tuchfarbe|Denko|Virsma|Põhi',
  braid:'Braid|Besatz|Obszycie|Apdare|Kaunistus',
  emblem:'Embroidery|Stickerei|Haft|Izšuvums|Tikand',
  tilt:'Tilt|Neigung|Przechył|Slīpums|Kalle',
  band:'Ribbon|Band|Banda|Lente|Lint',
  metal:'Metal|Metall|Metal|Metāls|Metall',
  bandSide:'Side|Seite|Strona|Puse|Külg',
  zipfel:'Zipfel|Zipfel|Cypel|Piekariņš|Ripats',
  undo:'Undo|Rückgängig|Cofnij|Atsaukt|Võta tagasi',
  redo:'Redo|Wiederholen|Ponów|Atcelt atsaukšanu|Tee uuesti',
  zoom:'Change view|Ansicht wechseln|Zmień widok|Mainīt skatu|Muuda vaadet',
  rotate:'Rotate|Drehen|Obróć|Pagriezt|Pööra',
  left:'Left|Links|W lewo|Pa kreisi|Vasakule',
  right:'Right|Rechts|W prawo|Pa labi|Paremale',
  custom:'Mix a colour|Farbe mischen|Własny kolor|Sava krāsa|Sega värv',
  auto:'Default|Standard|Domyślny|Noklusējums|Vaikevärv',
  previous:'Previous|Zurück|Wstecz|Iepriekšējais|Eelmine',
  next:'Next|Weiter|Dalej|Nākamais|Järgmine',
  hue:'Hue|Farbton|Odcień|Tonis|Värvitoon',
  saturation:'Saturation|Sättigung|Nasycenie|Piesātinājums|Küllastus',
  lightness:'Lightness|Helligkeit|Jasność|Gaišums|Heledus',
  scarNote:'A Schmiss is a scar from a Mensur. Only some societies practise academic fencing.|Ein Schmiss ist eine Narbe von einer Mensur. Nur ein Teil der Verbindungen ficht Mensuren.|Szrama może być śladem po menzurze. Tylko część korporacji uprawia szermierkę akademicką.|Šādu rētu var atstāt menzūra. Tikai daļā korporāciju nodarbojas ar akadēmisko paukošanu.|Schmiss on mensuurist jäänud arm. Akadeemilist vehklemist harrastab vaid osa ühendusi.',
  bandNote:'A Zipfel is a small ribbon ornament. Some mentors give one to their Fuchs.|Ein Zipfel ist ein kleiner Anhänger aus Band. Manche Leibburschen schenken ihn ihrem Fuchs.|Cypel to ozdoba ze wstążki. Bywa prezentem od opiekuna fuksa.|Zipfel ir lentes piekariņš. Dažās biedrībās to fuksim dāvā mentors.|Zipfel on väike lindist ripats. Mõnes ühenduses kingib vanem liige selle rebasele.',
  capNote:'A fox tail traditionally marks the Fuchsmajor, who teaches the new members.|Der Fuchsschwanz kennzeichnet oft den Fuchsmajor. Er leitet die Fuchsenstunden.|Lisi ogon bywa oznaką fuksmajora, który prowadzi zajęcia dla fuksów.|Lapsas aste mēdz būt fukšu audzinātāja amata zīme.|Rebasesaba võib tähistada rebasevanemat, kes juhendab uusi liikmeid.',
}
const none = beardNames[0]
const gold = frameNames[3]
const silver = 'Silver|Silber|Srebro|Sudrabs|Hõbe'
const black = 'Black cap|Schwarze Mütze|Czarny dekiel|Melns deķelis|Must tekkel'
const house = 'House style|Hausstil|Korporacyjny|Korporācijas stils|Maja stiil'
const side = ['Right|Rechts|Prawa|Labā|Parem','Left|Links|Lewa|Kreisā|Vasak']
const values = {
  society:[
    'Fraternity|Männerbund|Męska|Studentu|Meeskorporatsioon',
    'Sorority|Damenverbindung|Żeńska|Studenšu|Naiskorporatsioon',
    'Mixed society|Gemischter Bund|Mieszana|Jaukta|Segakorporatsioon',
  ],
  model:['Male|Männlich|Mężczyzna|Vīrietis|Mees','Female|Weiblich|Kobieta|Sieviete|Naine'],
  build:['Slim|Schlank|Szczupła|Slaida|Sale','Regular|Mittel|Średnia|Vidēja|Keskmine','Broad|Breit|Szeroka|Plata|Lai','Stocky|Kräftig|Krępa|Spēcīga|Tüse'],
  stature:['Short|Klein|Niski|Īss|Lühike','Medium|Mittel|Średni|Vidējs|Keskmine','Tall|Groß|Wysoki|Garš|Pikk'],
  jaw:['Round|Rund|Okrągła|Apaļa|Ümar','Square|Eckig|Kwadratowa|Kantaina|Kandiline','Long|Lang|Podłużna|Garena|Pikk','Pointed|Spitz|Spiczasta|Smaila|Terav'],
  nose:['Button|Stupsnase|Zadarty|Uzrauts|Nöbinina','Straight|Gerade|Prosty|Taisns|Sirge','Aquiline|Adlernase|Orli|Ērgļa|Kotkanina','Rosy|Rot|Rumiany|Sārts|Roosakas'],
  gaze:['Cheerful|Fröhlich|Wesołe|Priecīgs|Rõõmus','Steady|Ernst|Poważne|Nopietns|Tõsine','Worried|Besorgt|Zmartwione|Norūpējies|Murelik','Bold|Frech|Zadziorne|Drosmīgs|Julge','Surprised|Überrascht|Zaskoczone|Pārsteigts|Üllatunud','Raised brow|Hochgezogene Braue|Uniesiona brew|Pacelta uzacs|Tõstetud kulm','Sleepy|Müde|Senne|Miegains|Unine'],
  smile:['Grin|Grinsen|Uśmiech|Smaids|Naeratus','Laugh|Lachen|Śmiech|Smiekli|Naer','Smirk|Schmunzeln|Półuśmiech|Smīns|Muie','Tooth gap|Zahnlücke|Diastema|Zobu šķirba|Hambavahe','Whistle|Pfeifen|Gwizd|Svilpiens|Vile','Frown|Schmollen|Grymas|Drūms|Morn'],
  scar:[none,'Left cheek|Linke Wange|Lewy policzek|Kreisais vaigs|Vasak põsk','Right cheek|Rechte Wange|Prawy policzek|Labais vaigs|Parem põsk','Temple|Schläfe|Skroń|Deniņi|Meelekoht','Two lines|Zwei Narben|Dwie blizny|Divas rētas|Kaks armi'],
  hairstyle:['Short|Kurz|Krótkie|Īsi|Lühike','Side part|Seitenscheitel|Przedziałek|Celiņš sānos|Külglahk','Curls|Locken|Loki|Cirtas|Lokid','Bob|Bob|Bob|Karē|Bob','Braid|Zopf|Warkocz|Bize|Pats','Bun|Dutt|Kok|Cope|Krunn'],
  beard:beardNames,
  glasses:frameNames,
  neck:['Bow tie|Fliege|Muszka|Tauriņš|Kikilips','Tie|Krawatte|Krawat|Kaklasaite|Lips','Ribbon|Schleife|Kokarda|Lente|Lehv'],
  cap:[house,'Tellermütze','Embroidered cap|Stickmütze|Haftowany dekiel|Izšūts deķelis|Tikitud tekkel','Tönnchen','Stürmer','Biedermeier','Baltic cap|Baltische Mütze|Dekiel bałtycki|Baltijas deķelis|Balti tekkel',black,'Velvet beret|Samtbarett|Toczek|Samta berete|Sametbarett',none],
  emblem:['Original|Original|Oryginalny|Oriģināls|Algne',none,'Star|Stern|Gwiazda|Zvaigzne|Täht','Rosette|Rosette|Rozeta|Rozete|Rosett','Zirkel|Zirkel|Cyrkiel|Cirķelis|Sirkel'],
  tilt:['−15°','−7°','0°','+7°','+15°'],
  braid:[house,gold,silver,'Plain|Schlicht|Gładkie|Vienkārša|Lihtne'],
  band:['Fuchs band|Fuchsenband|Banda fuksa|Divkrāsu lente|Kahevärviline','One colour|Einfarbig|Jednobarwna|Vienkrāsaina|Ühevärviline','Two colours · ABA|Zweifarbig · ABA|Dwie barwy · ABA|Divkrāsu · ABA|Kaks värvi · ABA','Tricolour|Dreifarbig|Trójbarwna|Trīskrāsaina|Kolmevärviline','Crossed ribbon|Flache Schleife|Wstążka|Krustota lente|Ristlint','Ribbon bow|Bandschleife|Kokarda|Bante|Lehv','Lapel pin|Anstecker|Przypinka|Piespraude|Rinnamärk','Armband|Armbinde|Opaska|Rokas lente|Käeside',none],
  metal:[gold,silver],
  bandSide:side,
  zipfel:[none,'One|Einer|Jeden|Viens|Üks','Pair|Zwei|Dwa|Divi|Kaks'],
}
const origins = {
  fuchs:['Fuchs','A Fuchs learns house customs in Fuchsenstunden. A two-colour band is common.|In der Fuchsenstunde lernt der Fuchs die Bräuche des Bundes. Oft trägt er ein zweifarbiges Band.|Na spotkaniach fuks poznaje zwyczaje korporacji. Często nosi dwubarwną bandę.|Fukšu nodarbībās apgūst korporācijas tradīcijas. Bieži valkā divkrāsu lenti.|Rebasetunnis õpitakse organisatsiooni kombeid. Sageli kantakse kahevärvilist linti.'],
  fux:['Fux','At some women’s societies a Fux learns to lead a Kneipe before receiving her third colour.|In manchen Damenverbindungen lernt ein Fux vor der dritten Farbe, eine Kneipe zu leiten.|W niektórych korporacjach żeńskich członkini uczy się prowadzić knajpę, zanim otrzyma trzecią barwę.|Dažās studenšu korporācijās pirms trešās krāsas saņemšanas mācās vadīt vakaru.|Mõnes naisühenduses õpib rebane enne kolmanda värvi saamist koosviibimist juhtima.'],
  fuks:['Fuks','A Polish fuks may wear a plain dark dekiel and a banda in a single house colour.|Ein polnischer Fuks kann einen dunklen Dekiel und eine einfarbige Banda tragen.|Fuks może nosić ciemny dekiel i bandę w jednej z barw korporacji.|Poļu fuksis var valkāt tumšu deķeli un vienkrāsainu lenti.|Poola rebane võib kanda tumedat teklit ja ühevärvilist linti.'],
  adeptka:['Adeptka','A Polish mentor may give an adeptka an opaska. A monogram pin sits over the heart.|Eine polnische Mentorin kann der Adeptka eine Opaska schenken. Der Zirkel sitzt über dem Herzen.|Adeptka może otrzymać opaskę od matki korporacyjnej. Cyrkiel przypina się nad sercem.|Polijā mentore var dāvināt aproci. Cirķeli piesprauž virs sirds.|Poola juhendaja võib kinkida käesideme. Sirklimärk kinnitatakse südame kohale.'],
  fuksis:['Fuksis','Some Latvian societies reserve their colours for full members. Newcomers learn songs together.|Manche lettischen Bünde verleihen ihre Farben erst zur Vollmitgliedschaft. Neue lernen gemeinsam Lieder.|Część łotewskich korporacji nadaje barwy po okresie próbnym. Nowi członkowie wspólnie uczą się pieśni.|Dažās Latvijas korporācijās krāsas saņem pēc pārbaudes laika. Jaunie biedri kopā mācās dziesmas.|Mõnes Läti korporatsioonis saadakse värvid pärast katseaega. Uued liikmed õpivad koos laule.'],
  meitene:['Meitene','One Latvian tradition gives a meitene a black velvet beret with a silver monogram.|Eine lettische Meitene trägt in manchen Bünden ein schwarzes Samtbarett mit silbernem Zirkel.|W jednej z tradycji łotewskich meitene nosi czarny aksamitny beret ze srebrnym cyrklem.|Dažās Latvijas studenšu korporācijās meitene nēsā melnu samta bereti ar sudraba cirķeli.|Ühe Läti kombe järgi kannab meitene hõbedase sirkliga musta sametbaretti.'],
  rebane:['Rebane · Au','Some Estonian rebased wear a gold monogram at the left seam of a black tekkel.|Manche estnischen Neumitglieder tragen am schwarzen Tekkel links einen goldenen Zirkel.|Niektórzy estońscy nowicjusze noszą złoty cyrkiel przy lewym szwie czarnej czapki.|Daži Igaunijas jaunie biedri pie melna deķeļa kreisās vīles liek zelta cirķeli.|Mõnes korporatsioonis kannab rebane musta tekli vasakul õmblusel kuldsirklit.'],
  naisrebane:['Rebane · Ag','A black tekkel with a silver insignia is one Estonian women’s tradition.|Ein schwarzer Tekkel mit silbernem Abzeichen ist eine Tradition estnischer Studentinnen.|Czarny tekkel ze srebrną odznaką to jedna z tradycji estońskich studentek.|Melns deķelis ar sudraba zīmi ir viena no Igaunijas studenšu tradīcijām.|Ühe Eesti naiskorporatsiooni rebased kannavad hõbemärgiga musta teklit.'],
}
export function builderWords(tr) {
  const local = s => s.includes('|') ? tr(s) : s
  const w = Object.fromEntries(Object.entries(labels).map(([k,s])=>[k, local(s)]))
  w.options = Object.fromEntries(Object.entries(values).map(([k,v])=>[k, v.map(local)]))
  w.options.origin = Object.values(origins).map(([s])=>s.replace('Au',local(gold)).replace('Ag',local(silver)))
  w.notes = Object.fromEntries(Object.entries(origins).map(([k,[,s]])=>[k,local(s)]))
  return w
}
