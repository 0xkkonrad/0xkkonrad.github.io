import { builderWords } from './builder-text.js'
import { houseIds } from './config.js'

const labels={
  exterior:'Exterior|Fassade|Elewacja|Fasāde|Fassaad',
  hall:'Hall|Saal|Sala|Zāle|Saal',
  colours:'Colours|Farben|Barwy|Krāsas|Värvid',
  crest:'Crest|Wappen|Herb|Ģerbonis|Vapp',
  presets:'Presets|Vorlagen|Wzory|Paraugi|Valikud',
  plaster:'Façade|Außenwand|Ściany|Ārsienas|Välissein',
  roof:'Roof|Dach|Dach|Jumts|Katus',
  trim:'Trim|Gesimse|Gzymsy|Karnīzes|Karniisid',
  floor:'Floorboards|Dielen|Podłoga|Grīda|Põrand',
  wood:'Woodwork|Täfelung|Boazeria|Koka apdare|Puitpaneelid',
  cloth:'Tablecloth|Tischdecke|Obrus|Galdauts|Laudlina',
  first:'First colour|Erste Farbe|Pierwsza|Pirmā krāsa|Esimene värv',
  second:'Second colour|Zweite Farbe|Druga|Otrā krāsa|Teine värv',
  third:'Third colour|Dritte Farbe|Trzecia|Trešā krāsa|Kolmas värv',
  reverse:'Reverse|Umkehren|Odwróć|Apgriezt|Pööra ümber',
  cycle:'Rotate colours|Farben drehen|Przesuń|Pārbīdīt|Nihuta värve',
  flag:'Flag|Fahne|Flaga|Karogs|Lipp',
  banners:'Banners|Banner|Proporce|Vimpeļi|Vimplid',
  shield:'Shape|Schildform|Tarcza|Vairogs|Kilbi kuju',
  division:'Pattern|Teilung|Układ|Dalījums|Jaotus',
  rim:'Border|Rand|Obramowanie|Apmale|Ääris',
  export:'Export|Export|Eksport|Eksports|Ekspordi',
  art:'Save image|Bild speichern|Zapisz obraz|Saglabāt attēlu|Salvesta pilt',
  return:'Leave preview|Vorschau beenden|Zamknij podgląd|Aizvērt priekšskatījumu|Sulge eelvaade',
  try:'Try this design in the game with Preview. Saving a custom house code for €4.99/month is currently unavailable.|Mit der Vorschau kannst du den Entwurf im Spiel testen. Eigene Hauscodes für 4,99 €/Monat sind derzeit nicht verfügbar.|Wybierz podgląd, aby zagrać w tej kwaterze. Zapis własnego kodu za 4,99 € miesięcznie jest obecnie niedostępny.|Izmanto priekšskatījumu, lai izmēģinātu namu spēlē. Sava nama koda saglabāšana par 4,99 € mēnesī pašlaik nav pieejama.|Katseta oma maja eelvaates. Oma majakoodi salvestamine hinnaga 4,99 € kuus pole praegu saadaval.',
  presetNote:'Sets the whole house. Both characters keep their own outfits.|Ändert das ganze Haus. Beide Figuren behalten ihre eigene Kleidung.|Zmienia całą kwaterę. Obie postacie zachowują swoje stroje.|Maina visu namu. Abiem tēliem paliek savi tērpi.|Muudab kogu maja. Mõlemale tegelasele jäävad nende riided.',
  capNote:'Guests and players wearing the house cap use this design.|Gäste und Figuren mit Hausmütze tragen dieses Modell.|Goście i gracze z deklem korporacyjnym noszą ten wzór.|Šo modeli valkā viesi un tēli ar nama galvassegu.|Seda mudelit kannavad külalised ja maja tekliga tegelased.',
  badCode:'Check the house code.|Prüfe den Hauscode.|Sprawdź kod kwatery.|Pārbaudi nama kodu.|Kontrolli majakoodi.',
}
const options={
  flag:['Rectangular|Rechteckig|Prostokątna|Taisnstūra|Ristkülik','Swallowtail|Schwalbenschwanz|Jaskółczy ogon|Bezdelīgaste|Pääsusaba','None|Keine|Brak|Nav|Puudub'],
  banners:['Pennants|Wimpel|Wąskie|Vimpeļi|Vimplid','Wide|Breit|Szerokie|Plati|Laiad','None|Keine|Brak|Nav|Puudub'],
  shield:['Rounded|Abgerundet|Zaokrąglona|Noapaļots|Ümar','Pointed|Spitz|Spiczasta|Smails|Terav','Curved|Geschwungen|Wygięta|Izliekts|Kumer'],
  division:['Vertical|Senkrecht|Pionowo|Vertikāli|Püstine','Horizontal|Waagerecht|Poziomo|Horizontāli|Rõhtne','Diagonal|Schräg|Ukośnie|Slīpi|Diagonaal','Chevron|Sparren|Krokiew|Ševrons|Sarikad'],
  rim:['Gold|Gold|Złoto|Zelts|Kuld','Silver|Silber|Srebro|Sudrabs|Hõbe','Black|Schwarz|Czerń|Melns|Must'],
}
export function houseWords(t,tr) {
  const w=builderWords(tr)
  for(const [k,s] of Object.entries(labels))w[k]=tr(s)
  for(const [k,rows] of Object.entries(options))w.options[k]=rows.map(tr)
  w.house=t.facade
  w.options.house=houseIds.map(i=>t['house'+i])
  w.wall=t[8]
  w.options.hat=w.options.cap.slice(1,5)
  w.options.braid[0]=w.auto
  w.options.emblem[0]=w.auto
  return w
}
