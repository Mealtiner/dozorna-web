// Velké elektrárny v Česku (instalovaný výkon od 100 MWe) a jejich bloky.
// Stav jaderných bloků je snímek ze zpráv ČEZ z 30. 12. 2026. U ostatních elektráren výkon po blocích
// veřejně denně nevychází, proto mají jen stav (v provozu, ukončeno, staví se) a instalovaný výkon.
// Při aktualizaci stačí přepsat JE_SNIMEK a pole "bloky"; mapa i 3D model se řídí těmito daty.

window.JE_SNIMEK = {
  datum: '30. 12. 2026',
  casBloku: '7.00',
  instalovanoMWe: 2 * 1125 + 4 * 524
};

// Paliva: pořadí je pevné a určuje i pořadí vrstev v grafu výroby.
window.JE_PALIVA = [
  { id: 'jadro', nazev: 'Jádro', od: 'všechno', ceps: 'jaderné elektrárny' },
  { id: 'uhli', nazev: 'Uhelné elektrárny', kratce: 'Uhlí', od: 100, ceps: 'uhelné a ostatní parní' },
  // teplárny a biomasa jsou v datech ČEPS součástí uhelných a ostatních parních, proto pole "jako"
  { id: 'teplarna', nazev: 'Teplárny', od: 4, jako: 'uhli' },
  { id: 'biomasa', nazev: 'Biomasa', od: 4, jako: 'uhli' },
  { id: 'plyn', nazev: 'Plyn', od: 20, ceps: 'paroplynové' },
  { id: 'voda', nazev: 'Voda', od: 13, ceps: 'vodní a přečerpávací' },
  { id: 'slunce', nazev: 'Slunce', od: 20, ceps: 'fotovoltaické' },
  { id: 'vitr', nazev: 'Vítr', od: 10, ceps: 'větrné' },
  // bez pole "ceps": ČEPS je ve výrobě samostatně neuvádí, proto nejsou v dlaždicích ani v grafu
  { id: 'baterie', nazev: 'Baterie', od: 20 },
  { id: 'odpad', nazev: 'Odpad', od: 'všechny spalovny' }
];

window.JE_MESTA = [
  { n: 'Praha', lat: 50.088, lon: 14.421, hlavni: true },
  { n: 'Brno', lat: 49.195, lon: 16.608, strana: 'l' }
];

var WIKI = 'https://cs.wikipedia.org/wiki/';
var CEZ_UHLI = 'https://www.cez.cz/cs/o-cez/vyrobni-zdroje/uhelne-elektrarny-a-teplarny/uhelne-elektrarny-a-teplarny-cez-v-cr/';
var SEVEN = { t: 'Sev.en Česká energie: prodloužení provozu elektráren (1. 12. 2026)', u: 'https://zpravy.kurzy.cz/883989-skupina-sev-en-ceska-energie-prodluzuje-provoz-svych-elektraren/' };

function stejne(od, pocet, instal, stav) {
  var b = [];
  for (var i = 0; i < pocet; i++) b.push({ c: od + i, stav: stav || 'provoz', instal: instal });
  return b;
}

window.JE_MISTA = [
  // ---------------------------------------------------------------- jádro
  {
    id: 'temelin', nazev: 'Temelín', zkratka: 'ETE', palivo: 'jadro',
    lat: 49.1800, lon: 14.3761, presnaPoloha: true,
    kde: 'Jihočeský kraj, 24 km od Českých Budějovic',
    typ: '2 × VVER-1000 / V-320', provozovatel: 'ČEZ', model: 'vver1000',
    shrnuti: 'Oba bloky jsou v provozu. První blok po odstávce ještě dojíždí na plný výkon.',
    bloky: [
      { c: 1, stav: 'provoz', instal: 1125, reaktor: 98, veze: [0, 1], vyrobaRok: 7763022,
        pozn: 'Od 18. 12. 2026 zpět v síti po dvouměsíční odstávce s výměnou paliva.' },
      { c: 2, stav: 'provoz', instal: 1125, reaktor: 100, veze: [2, 3], vyrobaRok: 7876102 },
      { c: 3, stav: 'nepostaveno', instal: 1000, pozn: 'Stavba zastavena v roce 1990.' },
      { c: 4, stav: 'nepostaveno', instal: 1000, pozn: 'Stavba zastavena v roce 1990.' },
      { c: 'SMR', nazev: 'Malý modulární reaktor', stav: 'priprava', instal: 470,
        pozn: 'Rolls-Royce SMR, první v Česku. ČEZ v říjnu 2026 odevzdal dokumentaci EIA, spuštění odhaduje na druhou polovinu 30. let.' }
    ],
    fakta: [
      ['První elektřina', '21. 12. 2000'],
      ['Instalovaný výkon', '2 × 1 125 MWe'],
      ['Chladicí věže', '4, výška 155 m'],
      ['Výroba v roce 2026', '15 639 124 MWh']
    ],
    zdroje: [
      { t: 'ČEZ: Informace z JE Temelín 247/2026', u: 'https://www.cez.cz/nextcez/cs/pro-media/aktuality-z-jadernych-elektraren/informace-z-je-temelin-247-2026-244809' },
      { t: 'ČEZ: Jaderná elektrárna Temelín', u: 'https://www.cez.cz/cs/o-cez/vyrobni-zdroje/jaderna-energetika/jaderna-energetika-v-ceske-republice/ete' },
      { t: 'ČEZ: Malý modulární reaktor v Temelíně postupuje do další fáze', u: 'https://www.cez.cz/cs/pro-media/tiskove-zpravy/projekt-maleho-modularniho-reaktoru-v-temeline-postupuje-do-dalsi-faze.-cez-odevzdal-klicovou-dokumentaci-eia-240242' }
    ]
  },
  {
    id: 'dukovany', nazev: 'Dukovany', zkratka: 'EDU', palivo: 'jadro',
    lat: 49.0850, lon: 16.1489, presnaPoloha: true,
    kde: 'Kraj Vysočina, 30 km od Třebíče',
    typ: '4 × VVER-440 / V-213', provozovatel: 'ČEZ', model: 'vver440',
    shrnuti: 'Tři bloky jedou naplno, druhý blok je v plánované odstávce. Vedle se připravují dva nové bloky.',
    bloky: [
      { c: 1, stav: 'provoz', instal: 524, reaktor: 100, mwe: 515, veze: [0, 1] },
      { c: 2, stav: 'odstavka', instal: 524, reaktor: 0, mwe: 0, veze: [2, 3],
        pozn: 'Plánovaná odstávka od noci na 26. 12. 2026, výměna paliva. Návrat zhruba začátkem března 2027.' },
      { c: 3, stav: 'provoz', instal: 524, reaktor: 100, mwe: 514, veze: [4, 5] },
      { c: 4, stav: 'provoz', instal: 524, reaktor: 100, mwe: 518, veze: [6, 7] },
      { c: 5, stav: 'priprava', instal: 1050, pozn: 'APR1000 od KHNP, smlouva ze 4. 6. 2025. Stavba má začít v roce 2029.' },
      { c: 6, stav: 'priprava', instal: 1050, pozn: 'APR1000 od KHNP. První z nových bloků má běžet kolem roku 2036.' }
    ],
    fakta: [
      ['V provozu od', 'května 1985'],
      ['Instalovaný výkon', '4 × 524 MW podle licence ERÚ'],
      ['Chladicí věže', '8, výška 125 m'],
      ['Výroba v roce 2026', '14 935 795 MWh'],
      ['Výroba od roku 1985', '550 412 381 MWh']
    ],
    zdroje: [
      { t: 'ČEZ: Informace z JE Dukovany 30/12/2026', u: 'https://www.cez.cz/nextcez/cs/pro-media/aktuality-z-jadernych-elektraren/informace-z-je-dukovany-28-12-2026-244805' },
      { t: 'ČEZ: Druhý blok čeká plánovaná odstávka', u: 'https://www.cez.cz/cs/pro-media/tiskove-zpravy/vanoce-v-dukovanech-druhy-blok-ceka-planovana-odstavka-244650' },
      { t: 'ČEZ: Rok od podpisu smlouvy na nové bloky', u: 'https://www.cez.cz/cs/nove-jaderne-zdroje/multimedia/rok-od-podpisu-smlouvy-na-nove-bloky-v-dukovanech-priprava-vystavby-bezi-naplno-a-podle-planu-235478' }
    ]
  },
  {
    id: 'tetov', nazev: 'Tetov', zkratka: '', palivo: 'jadro',
    lat: 50.084, lon: 15.455, presnaPoloha: false,
    kde: 'Pardubický kraj, u Chlumce nad Cidlinou',
    typ: 'záměr 2 × VVER-1000', provozovatel: 'nepostaveno', model: 'vver1000',
    shrnuti: 'Záměr z 80. let, na starých mapách vedený jako Chlumec. Stavba nikdy nezačala.',
    bloky: stejne(1, 2, 1000, 'nepostaveno'),
    fakta: [
      ['Záměr', '2 až 4 bloky VVER-1000'],
      ['Účel', 'elektřina a teplo pro Hradec Králové, Pardubice a Prahu'],
      ['Poloha na mapě', 'střed obce, staveniště nebylo vytyčeno']
    ],
    zdroje: [{ t: 'Wikipedie: Nuclear power in the Czech Republic', u: 'https://en.wikipedia.org/wiki/Nuclear_power_in_the_Czech_Republic' }]
  },
  {
    id: 'blahutovice', nazev: 'Blahutovice', zkratka: 'JEBL', palivo: 'jadro',
    lat: 49.585, lon: 17.865, presnaPoloha: false,
    kde: 'Moravskoslezský kraj, u Jeseníku nad Odrou',
    typ: 'záměr 2 × VVER-1000', provozovatel: 'nepostaveno', model: 'vver1000',
    shrnuti: 'Lokalita vybraná v roce 1986. Počítalo se i s novou přehradou u Hustopečí nad Bečvou.',
    bloky: stejne(1, 2, 1000, 'nepostaveno'),
    fakta: [
      ['Záměr', '2 bloky VVER-1000'],
      ['Lokalita vybrána', '1986'],
      ['Poloha na mapě', 'střed obce, staveniště nebylo vytyčeno']
    ],
    zdroje: [{ t: 'Wikipedie: Nuclear power in the Czech Republic', u: 'https://en.wikipedia.org/wiki/Nuclear_power_in_the_Czech_Republic' }]
  },

  // ---------------------------------------------------------------- uhlí
  {
    id: 'pocerady', nazev: 'Počerady', zkratka: 'EPC', palivo: 'uhli',
    lat: 50.4275, lon: 13.6752, presnaPoloha: true,
    kde: 'Ústecký kraj, mezi Mostem a Louny',
    typ: 'hnědé uhlí, 5 × 210 MW', provozovatel: 'Sev.en Česká energie', model: 'uhli',
    stavba: { veze: 5, vezeH: 100, kominy: [200, 200] },
    shrnuti: 'Největší uhelná elektrárna v Česku. Sev.en ji chtěl zavřít na přelomu let 2026 a 2027, 1. 12. 2026 ale konec odložil o rok.',
    bloky: [{ c: 1, stav: 'ukonceno', instal: 200, pozn: 'Odstaven v roce 1994.' }].concat(stejne(2, 5, 210)),
    fakta: [
      ['V provozu od', '1970, šestý blok 1977'],
      ['Instalovaný výkon', '1 050 MW podle licence ERÚ'],
      ['Palivo', 'hnědé uhlí z lomu Vršany'],
      ['Roční výroba', 'asi 6 000 GWh']
    ],
    zdroje: [SEVEN, { t: 'Wikipedie: Elektrárna Počerady', u: WIKI + 'Elektr%C3%A1rna_Po%C4%8Derady' }]
  },
  {
    id: 'chvaletice', nazev: 'Chvaletice', zkratka: 'ECHV', palivo: 'uhli',
    lat: 50.0276, lon: 15.4527, presnaPoloha: true,
    kde: 'Pardubický kraj, na Labi 20 km od Pardubic',
    typ: 'hnědé uhlí, 4 × 210 MW', provozovatel: 'Sev.en Česká energie', model: 'uhli',
    stavba: { veze: 4, vezeH: 100, kominy: [300] },
    shrnuti: 'ČEPS chtěl v lednu 2026 udržet dva bloky kvůli stabilitě sítě, na podzim to přehodnotil. Sev.en 1. 12. 2026 oznámil, že elektrárnu nechá běžet o rok déle.',
    bloky: stejne(1, 4, 210),
    fakta: [
      ['Postavena', '1973–1979'],
      ['Instalovaný výkon', '840 MW podle licence ERÚ'],
      ['Komín', '300 m'],
      ['Chladicí věže', 'výška kolem 100 m'],
      ['Palivo', 'severočeské hnědé uhlí']
    ],
    zdroje: [SEVEN,
      { t: 'TZB-info: Chvaletice nemusí pokračovat v provozu (23. 10. 2026)', u: 'https://energetika.tzb-info.cz/elektroenergetika/30508-elektrarna-chvaletice-nemusi-pokracovat-v-provozu-eru-ocekava-miliardovou-usporu' },
      { t: 'Wikipedie: Elektrárna Chvaletice', u: WIKI + 'Elektr%C3%A1rna_Chvaletice' }]
  },
  {
    id: 'tusimice', nazev: 'Tušimice II', zkratka: 'ETU', palivo: 'uhli',
    lat: 50.3853, lon: 13.3395, presnaPoloha: true,
    kde: 'Ústecký kraj, u Kadaně',
    typ: 'hnědé uhlí, 4 × 200 MW', provozovatel: 'ČEZ', model: 'uhli',
    stavba: { veze: 4, vezeH: 100, kominy: [300] },
    shrnuti: 'Stojí přímo u lomu, uhlí sem jede po pásech. ČEZ počítá s provozem svých uhelných zdrojů do roku 2030.',
    bloky: stejne(1, 4, 200).concat([{ c: 'SMR', nazev: 'Malý modulární reaktor', stav: 'priprava', instal: 470,
      pozn: 'Jedna ze dvou dalších lokalit, které ČEZ se státem a Rolls-Royce SMR posuzuje. Termín není.' }]),
    fakta: [
      ['V provozu od', '1974–1975'],
      ['Instalovaný výkon', '4 × 200 MW'],
      ['Roční dodávka elektřiny', 'asi 4 000 GWh'],
      ['Tušimice I (6 × 110 MW)', 'odstaveny v 90. letech']
    ],
    zdroje: [{ t: 'ČEZ: Elektrárny Tušimice', u: CEZ_UHLI + 'elektrarny-tusimice-58175' },
      { t: 'oEnergetice: ČEZ počítá s uhelnými zdroji do roku 2030', u: 'https://oenergetice.cz/uhli/cez-nyni-pocita-s-provozem-uhelnych-zdroju-do-roku-2030-upravi-jejich-provoz' },
      { t: 'oEnergetice: Temelín, Dětmarovice, Tušimice – tři malé jaderné bloky', u: 'https://oenergetice.cz/jaderne-elektrarny/temelin-detmarovice-tusimice-cr-chysta-tri-male-jaderne-bloky' }]
  },
  {
    id: 'prunerov', nazev: 'Prunéřov II', zkratka: 'EPR', palivo: 'uhli',
    lat: 50.4167, lon: 13.2602, presnaPoloha: true,
    kde: 'Ústecký kraj, u Kadaně',
    typ: 'hnědé uhlí, 3 × 250 MW', provozovatel: 'ČEZ', model: 'uhli',
    stavba: { veze: 3, vezeH: 100, kominy: [300] },
    shrnuti: 'Po obnově z let 2012 až 2016 zůstaly tři modernizované bloky. Sousední Prunéřov I je odstavený a zbouraný.',
    bloky: stejne(1, 3, 250),
    fakta: [
      ['V provozu od', '1981–1982'],
      ['Instalovaný výkon', '3 × 250 MW'],
      ['Komplexní obnova', '2012–2016'],
      ['Prunéřov I (440 MW)', 'odstaven v roce 2020, komín odstřelen 2023']
    ],
    zdroje: [{ t: 'ČEZ: Elektrárny Prunéřov', u: CEZ_UHLI + 'elektrarny-prunerov-58176' },
      { t: 'Wikipedie: Elektrárny Prunéřov', u: WIKI + 'Elektr%C3%A1rny_Prun%C3%A9%C5%99ov' }]
  },
  {
    id: 'ledvice', nazev: 'Ledvice', zkratka: 'ELE', palivo: 'uhli',
    lat: 50.5750, lon: 13.7791, presnaPoloha: true,
    kde: 'Ústecký kraj, u Bíliny',
    typ: 'hnědé uhlí, 660 + 110 MW', provozovatel: 'ČEZ', model: 'uhli',
    stavba: { veze: 2, vezeH: 145, kominy: [140], kotelna: { 6: 145 } },
    shrnuti: 'Nejmladší uhelný blok v Česku: nadkritický blok 6 jede od roku 2017. Jeho kotelna je nejvyšší průmyslová budova v zemi.',
    bloky: [
      { c: 4, stav: 'provoz', instal: 110, pozn: 'Fluidní kotel, hlavně pro teplo.' },
      { c: 6, stav: 'provoz', instal: 660, pozn: 'Nový zdroj s nadkritickými parametry páry, v provozu od roku 2017.' }
    ],
    fakta: [
      ['Instalovaný výkon', '660 + 110 MW'],
      ['Kotelna bloku 6', '145 m, s vyhlídkou ve 144 m'],
      ['Původní elektrárna', '5 bloků z let 1966–1969, bloky 1, 2, 3 a 5 odstaveny'],
      ['Palivo', 'hnědé uhlí z dolu Bílina']
    ],
    zdroje: [{ t: 'ČEZ: Elektrárna Ledvice', u: CEZ_UHLI + 'elektrarna-ledvice-58177' },
      { t: 'Wikipedie: Elektrárna Ledvice', u: WIKI + 'Elektr%C3%A1rna_Ledvice' }]
  },
  {
    id: 'kladno', nazev: 'Kladno', zkratka: '', palivo: 'uhli',
    lat: 50.1542, lon: 14.1285, presnaPoloha: true,
    kde: 'Středočeský kraj, Kladno-Dubí',
    typ: 'uhlí a plyn, elektrárna s teplárnou', provozovatel: 'Sev.en Česká energie', model: 'uhli',
    stavba: { veze: 2, vezeH: 70, kominy: [150] },
    shrnuti: 'Elektrárna s teplárnou pro Kladno. Po dohodě s městem zůstává v provozu, dokud ji nenahradí nová plynová teplárna.',
    bloky: [{ c: 1, nazev: 'Elektrárna Kladno', stav: 'provoz', instal: 473, pozn: 'Z toho 67 MW plynové turbíny.' }, { c: 2, nazev: 'Kladno II', stav: 'provoz', instal: 50.8, pozn: 'Plynová turbína ve vedlejším areálu.' }],
    fakta: [
      ['Instalovaný výkon', '473 + 51 MW podle licencí ERÚ'],
      ['Tepelný výkon', '966 MW'],
      ['Uhelná část', 'podle ČEPS ji lze odstavit bez rizika pro soustavu']
    ],
    zdroje: [{ t: 'ČT24: Sev.en ukončí provoz tří uhelných elektráren', u: 'https://ct24.ceskatelevize.cz/clanek/ekonomika/tykacova-skupina-seven-ukonci-provoz-tri-uhelnych-elektraren-v-prosinci-2026-367593' },
      { t: 'e15: Počerady a Kladno může Tykač zavřít, hlásí ČEPS', u: 'https://www.e15.cz/byznys/prumysl-a-energetika/chvaletice-pojedou-dal-pocerady-a-kladno-muze-tykac-zavrit-hlasi-ceps-1430432' }]
  },
  {
    id: 'melnik', nazev: 'Mělník', zkratka: 'EME', palivo: 'uhli',
    lat: 50.4129, lon: 14.4123, presnaPoloha: true,
    kde: 'Středočeský kraj, Horní Počaply na Labi',
    typ: 'hnědé uhlí, 4 × 60 + 2 × 110 MW', provozovatel: 'ČEZ (Energotrans)', model: 'uhli',
    stavba: { veze: 3, vezeH: 90, kominy: [200, 270] },
    shrnuti: 'Hlavní zdroj tepla pro Prahu. Největší blok Mělník III skončil v roce 2021 a bourá se, na jeho místě roste paroplynová teplárna.',
    bloky: [
      { c: 'I', nazev: 'Mělník I', stav: 'provoz', instal: 240, pozn: '4 × 60 MW, v provozu od roku 1960.' },
      { c: 'II', nazev: 'Mělník II', stav: 'provoz', instal: 220, pozn: '2 × 110 MW, v provozu od roku 1971.' },
      { c: 'III', nazev: 'Mělník III', stav: 'ukonceno', instal: 500, pozn: 'Odstaven v roce 2021 po 40 letech, probíhá demolice.' },
      { c: 'P', nazev: 'Nový paroplyn', stav: 'stavba', instal: 266, pozn: 'Staví Metrostav DIZ a Siemens Energy, vyrábět má začít v roce 2029.' }
    ],
    fakta: [
      ['Instalovaný výkon', '460 MW'],
      ['Nový paroplynový zdroj', '266 MW elektrických a 183 MW tepelných'],
      ['Teplo pro Prahu', 'dálkovým napaječem od roku 1995']
    ],
    zdroje: [{ t: 'ČEZ: Elektrárna Mělník', u: CEZ_UHLI + 'elektrarna-melnik-58183' },
      { t: 'ČEZ: Stavba paroplynového zdroje v Mělníku pokračuje', u: 'https://www.cez.cz/cs/pro-media/tiskove-zpravy/stavba-noveho-paroplynoveho-zdroje-v-melniku-pokracuje.-turbiny-uz-vznikaji-ve-svedsku-a-nemecku-240588' }]
  },
  {
    id: 'opatovice', nazev: 'Opatovice', zkratka: 'EOP', palivo: 'uhli',
    lat: 50.1255, lon: 15.7915, presnaPoloha: true,
    kde: 'Pardubický kraj, mezi Hradcem Králové a Pardubicemi',
    typ: 'hnědé uhlí, elektrárna s teplárnou', provozovatel: 'Elektrárny Opatovice (EPH)', model: 'uhli',
    stavba: { veze: 3, vezeH: 90, kominy: [160] },
    shrnuti: 'Teplo pro Hradec Králové a Pardubice. Uhelné kotle mají postupně nahradit tři paroplynové bloky, první chce elektrárna převzít koncem roku 2027.',
    bloky: [{ c: 1, nazev: 'Elektrárna a teplárna', stav: 'provoz', instal: 378, pozn: 'Čtyři kotle a šest turbín.' }],
    fakta: [
      ['Elektrický výkon', '378 MW podle licence ERÚ'],
      ['Tepelný výkon', '698 MW'],
      ['Konec uhlí', 'plánovaný do roku 2030']
    ],
    zdroje: [{ t: 'oEnergetice: Opatovice chtějí převzít první paroplynový blok', u: 'https://oenergetice.cz/elektrarny-cr/elektrarna-opatovice-chce-na-konci-pristiho-roku-prevzit-prvni-paroplynovy-blok' },
      { t: 'Wikipedie: Elektrárna Opatovice nad Labem', u: WIKI + 'Elektr%C3%A1rna_Opatovice_nad_Labem' }]
  },
  {
    id: 'tisova', nazev: 'Tisová', zkratka: 'ETI', palivo: 'uhli',
    lat: 50.1501, lon: 12.6115, presnaPoloha: true,
    kde: 'Karlovarský kraj, u Sokolova',
    typ: 'hnědé uhlí, elektrárna s teplárnou', provozovatel: 'Sokolovská uhelná', model: 'uhli',
    stavba: { veze: 3, vezeH: 80, kominy: [160] },
    shrnuti: 'Elektrárna s teplárnou v sokolovské pánvi. Od ČEZ ji převzala Sokolovská uhelná.',
    bloky: [{ c: 'I', nazev: 'Tisová I', stav: 'provoz', instal: 183.8 }, { c: 'II', nazev: 'Tisová II', stav: 'provoz', instal: 105 }],
    fakta: [
      ['Elektrický výkon', '183,8 + 105 MW podle licence ERÚ'],
      ['Tepelný výkon', '324 MW']
    ],
    zdroje: [{ t: 'Wikipedie: Elektrárna Tisová', u: WIKI + 'Elektr%C3%A1rna_Tisov%C3%A1' }]
  },
  {
    id: 'komorany', nazev: 'Komořany', zkratka: '', palivo: 'uhli',
    lat: 50.5183, lon: 13.5747, presnaPoloha: true,
    kde: 'Ústecký kraj, u Mostu',
    typ: 'hnědé uhlí, teplárna', provozovatel: 'United Energy (EPH)', model: 'uhli',
    stavba: { veze: 2, vezeH: 70, kominy: [180] },
    shrnuti: 'Teplárna pro Most a Litvínov. Vedle uhelných kotlů se staví plynový zdroj.',
    bloky: [{ c: 1, nazev: 'Teplárna', stav: 'provoz', instal: 243.5 }],
    fakta: [
      ['Elektrický výkon', '243,5 MW podle licence ERÚ'],
      ['První turbína', '1951'],
      ['Komín', '180 m']
    ],
    zdroje: [{ t: 'Wikipedie: Elektrárna Komořany', u: WIKI + 'Elektr%C3%A1rna_Komo%C5%99any' }]
  },
  {
    id: 'porici', nazev: 'Poříčí', zkratka: 'EPO', palivo: 'uhli',
    lat: 50.5702, lon: 15.9643, presnaPoloha: true,
    kde: 'Královéhradecký kraj, Trutnov',
    typ: 'uhlí a biomasa, 2 × 55 MW', provozovatel: 'ČEZ', model: 'uhli',
    stavba: { veze: 2, vezeH: 70, kominy: [150] },
    shrnuti: 'Teplárenský zdroj pro Trutnovsko se dvěma fluidními kotli.',
    bloky: stejne(1, 2, 55).concat([{ c: 3, stav: 'ukonceno', instal: 55, pozn: 'Odstaven k 1. 1. 1999.' }]),
    fakta: [
      ['V provozu od', '1957–1958'],
      ['Instalovaný výkon', '2 × 55 MW'],
      ['Tepelný výkon', '294 MW']
    ],
    zdroje: [{ t: 'ČEZ: Elektrárny Poříčí', u: CEZ_UHLI + 'elektrarny-porici-58181' }]
  },
  {
    id: 'trebovice', nazev: 'Třebovice', zkratka: 'ETB', palivo: 'uhli',
    lat: 49.8315, lon: 18.2098, presnaPoloha: true,
    kde: 'Moravskoslezský kraj, Ostrava',
    typ: 'černé uhlí, teplárna', provozovatel: 'Veolia Energie ČR', model: 'uhli',
    stavba: { veze: 2, vezeH: 60, kominy: [160] },
    shrnuti: 'Největší ostravská teplárna. Od dubna 2026 část její výroby nahrazuje plynová kogenerace v Ostravě-Jihu.',
    bloky: [{ c: 1, nazev: 'Teplárna', stav: 'provoz', instal: 187.3, pozn: 'Parní turbíny 180 MW a plynové motory 7 MW.' }],
    fakta: [
      ['Elektrický výkon', '187,3 MW podle licence ERÚ'],
      ['Tepelný výkon', '612 MW'],
      ['Chladicí věže', '2, třetí zbourána v roce 2023']
    ],
    zdroje: [{ t: 'Wikipedie: Elektrárna Třebovice', u: WIKI + 'Elektr%C3%A1rna_T%C5%99ebovice' }]
  },
  {
    id: 'hodonin', nazev: 'Hodonín', zkratka: 'EHO', palivo: 'uhli',
    lat: 48.8474, lon: 17.1190, presnaPoloha: true,
    kde: 'Jihomoravský kraj, na řece Moravě',
    typ: 'lignit a biomasa, 50 + 57 MW', provozovatel: 'ČEZ', model: 'uhli',
    stavba: { veze: 0, kominy: [150] },
    shrnuti: 'V roce 1958 největší elektrárna v Československu, dnes teplárenský zdroj na lignit a biomasu.',
    bloky: [{ c: 1, stav: 'provoz', instal: 50 }, { c: 2, stav: 'provoz', instal: 57 }],
    fakta: [
      ['V provozu od', '1954'],
      ['Instalovaný výkon', '50 + 57 MW'],
      ['Biomasa', 'až 30 MW, 1 250 tun denně']
    ],
    zdroje: [{ t: 'ČEZ: Elektrárna Hodonín', u: CEZ_UHLI + 'elektrarna-hodonin-58184' }]
  },
  {
    id: 'detmarovice', nazev: 'Dětmarovice', zkratka: 'EDĚ', palivo: 'uhli',
    lat: 49.9061, lon: 18.4682, presnaPoloha: true,
    kde: 'Moravskoslezský kraj, u Karviné',
    typ: 'černé uhlí, 3 × 200 MW', provozovatel: 'ČEZ', model: 'uhli',
    stavba: { veze: 3, vezeH: 100, kominy: [269] },
    shrnuti: 'Poslední velká černouhelná elektrárna v Česku. Výroba skončila v roce 2025, licence zanikla 27. 2. 2026.',
    bloky: stejne(1, 3, 200, 'ukonceno').concat([{ c: 'SMR', nazev: 'Malý modulární reaktor', stav: 'priprava', instal: 470,
      pozn: 'Jedna ze dvou dalších lokalit, které ČEZ se státem a Rolls-Royce SMR posuzuje. Termín není.' }]),
    fakta: [
      ['V provozu', '1975–2025'],
      ['Instalovaný výkon', '3 × 200 MW, do roku 2019 čtyři bloky'],
      ['Co zůstává', 'nový plynový zdroj 23,5 MW a teplárna']
    ],
    zdroje: [{ t: 'ČEZ: Elektrárna Dětmarovice', u: CEZ_UHLI + 'elektrarna-detmarovice-58185' },
      { t: 'Wikipedie: Elektrárna Dětmarovice', u: WIKI + 'Elektr%C3%A1rna_D%C4%9Btmarovice' },
      { t: 'oEnergetice: Temelín, Dětmarovice, Tušimice – tři malé jaderné bloky', u: 'https://oenergetice.cz/jaderne-elektrarny/temelin-detmarovice-tusimice-cr-chysta-tri-male-jaderne-bloky' }]
  },

  // ---------------------------------------------------------------- plyn
  {
    id: 'pocerady-plyn', nazev: 'Počerady paroplyn', naMape: 'Počerady plyn', zkratka: 'PPC', palivo: 'plyn',
    lat: 50.4275, lon: 13.6752, presnaPoloha: true,
    kde: 'Ústecký kraj, v areálu uhelné elektrárny Počerady',
    typ: 'zemní plyn, paroplynový cyklus', provozovatel: 'ČEZ', model: 'paroplyn',
    stavba: { plynove: 2, vez: 128 },
    shrnuti: 'Největší plynová elektrárna v Česku. Dvě plynové turbíny a jedna parní, která využívá teplo jejich spalin.',
    bloky: [
      { c: 1, nazev: 'Paroplynový blok', stav: 'provoz', instal: 845, pozn: 'Dvě plynové turbíny a jedna parní.' },
      { c: 2, nazev: 'Nový blok 250 MW', stav: 'priprava', instal: 250, pozn: 'Stavba má začít v lednu 2028, provoz v polovině roku 2031.' },
      { c: 3, nazev: 'Nový blok 750 MW', stav: 'priprava', instal: 750, pozn: 'Stavba má začít na jaře 2029, provoz na podzim 2032.' }
    ],
    fakta: [
      ['Instalovaný výkon', '844,9 MW'],
      ['Chladicí věž', '128 m'],
      ['Stavba zahájena', '25. 3. 2011']
    ],
    zdroje: [{ t: 'Wikipedie: Elektrárna Počerady', u: WIKI + 'Elektr%C3%A1rna_Po%C4%8Derady' }]
  },
  {
    id: 'vresova', nazev: 'Vřesová', zkratka: 'PPC', palivo: 'plyn',
    lat: 50.2566, lon: 12.6991, presnaPoloha: true,
    kde: 'Karlovarský kraj, mezi Sokolovem a Karlovými Vary',
    typ: 'zemní plyn, 2 paroplynové bloky', provozovatel: 'Sokolovská uhelná', model: 'paroplyn',
    stavba: { plynove: 2 },
    shrnuti: 'Dva paroplynové bloky v areálu zpracování uhlí. Sokolovská uhelná chystá druhou plynovou elektrárnu a velké baterie.',
    bloky: stejne(1, 2, 200),
    fakta: [
      ['Instalovaný výkon', '2 × 200 MW'],
      ['Poloha', 'průmyslový komplex Vřesová']
    ],
    zdroje: [{ t: 'Global Energy Monitor: Vřesová power station', u: 'https://gem.wiki/V%C5%99esov%C3%A1_power_station' },
      { t: 'Ekonomický deník: SUAS Group se chystá na dobu pouhelnou', u: 'https://ekonomickydenik.cz/suas-group-se-chysta-na-dobu-pouhelnou-pripravuje-stavbu-druhe-plynove-elektrarny-a-dalsi-baterie/' }]
  },

  {
    id: 'mochov', nazev: 'Mochov', zkratka: '', palivo: 'plyn',
    lat: 50.14, lon: 14.80, presnaPoloha: false,
    kde: 'Středočeský kraj, východně od Prahy',
    typ: 'záměr paroplynové elektrárny', provozovatel: 'nepostaveno (RWE Transgas)', model: 'paroplyn',
    stavba: { plynove: 2 },
    shrnuti: 'Záměr velké paroplynové elektrárny u rozvodny Čechy Střed. Obec i sousedé byli proti, RWE přípravu v září 2011 zastavilo.',
    bloky: [{ c: 1, nazev: 'Paroplynový blok', stav: 'nepostaveno', instal: 1000 }],
    fakta: [
      ['Záměr', 'čistý výkon 850 až 1 000 MW'],
      ['Příprava', '2008–2011'],
      ['Poloha na mapě', 'střed obce']
    ],
    zdroje: [{ t: 'Deník: RWE chce stavět elektrárnu i přes protesty', u: 'https://www.denik.cz/z_domova/rwe-chce-elektrarnu-20100210.html' },
      { t: 'Publics.bg: RWE suspends Mochov gas power plant project', u: 'https://www.publics.bg/en/news/5906/RWE_Suspends_Mochov_Gas_Power_Plant_Project_.html' }]
  },
  {
    id: 'uzin', nazev: 'Úžín', zkratka: '', palivo: 'plyn',
    lat: 50.68, lon: 13.97, presnaPoloha: false,
    kde: 'Ústecký kraj, Ústí nad Labem',
    typ: 'záměr paroplynové elektrárny', provozovatel: 'nepostaveno (ČEZ, PPC Úžín)', model: 'paroplyn',
    stavba: { plynove: 1 },
    shrnuti: 'Paroplynová elektrárna na místě bývalé plynárny. ČEZ projekt koupil i se stavebním povolením z roku 1996, v letech 2008 a 2009 proti němu protestovali obyvatelé. Elektrárna nestojí.',
    bloky: [{ c: 1, nazev: 'Paroplynový blok', stav: 'nepostaveno', instal: 220 }],
    fakta: [
      ['Záměr', '220 MW, náklady kolem 5 miliard korun'],
      ['Stavební povolení', '1996'],
      ['Poloha na mapě', 'přibližně, městská část Úžín']
    ],
    zdroje: [{ t: 'Deník: Elektrárna Úžín (2008)', u: 'https://www.denik.cz/ekonomika/elektrarnauzin20080321/' },
      { t: 'Global Energy Monitor: Uzin power station', u: 'https://gem.wiki/Uzin_power_station' }]
  },

  // ---------------------------------------------------------------- voda
  {
    id: 'dlouhe-strane', nazev: 'Dlouhé stráně', zkratka: 'EDS', palivo: 'voda',
    lat: 50.0836, lon: 17.1771, presnaPoloha: true,
    kde: 'Olomoucký kraj, Hrubý Jeseník',
    typ: 'přečerpávací, 2 soustrojí', provozovatel: 'ČEZ', model: 'pve', jednotka: 'Soustrojí',
    shrnuti: 'Nejvýkonnější vodní elektrárna v Česku. Voda padá z nádrže na vrcholu hory o 510 metrů níž do kaverny s turbínami.',
    bloky: stejne(1, 2, 320),
    fakta: [
      ['Instalovaný výkon', '640 MW podle licence ERÚ, ČEZ uvádí 2 × 325 MW'],
      ['Spád', '510,7 m'],
      ['Horní nádrž', '1 350 m n. m.'],
      ['Uložená energie', '3,9 GWh na jeden cyklus dlouhý 5,7 hodiny']
    ],
    zdroje: [{ t: 'Wikipedie: Přečerpávací vodní elektrárna Dlouhé stráně', u: WIKI + 'P%C5%99e%C4%8Derp%C3%A1vac%C3%AD_vodn%C3%AD_elektr%C3%A1rna_Dlouh%C3%A9_str%C3%A1n%C4%9B' }]
  },
  {
    id: 'dalesice', nazev: 'Dalešice', zkratka: 'EDA', palivo: 'voda',
    lat: 49.1241, lon: 16.1256, presnaPoloha: true,
    kde: 'Kraj Vysočina, na řece Jihlavě',
    typ: 'přečerpávací, 4 soustrojí', provozovatel: 'ČEZ', model: 'prehrada', jednotka: 'Soustrojí',
    stavba: { hraz: 100, delka: 330, sypana: true },
    shrnuti: 'Stojí u paty hráze nádrže Dalešice, dolní nádrž tvoří Mohelno. Většinou jede jedno nebo dvě soustrojí, všechna čtyři jen zřídka.',
    bloky: stejne(1, 4, 118.75),
    fakta: [
      ['Instalovaný výkon', '475 MW podle licence ERÚ, ČEZ uvádí 480 MW'],
      ['Turbíny', 'reverzní Francisovy'],
      ['Průtok turbínou', '150 m³/s']
    ],
    zdroje: [{ t: 'Wikipedie: Přečerpávací vodní elektrárna Dalešice', u: WIKI + 'P%C5%99e%C4%8Derp%C3%A1vac%C3%AD_vodn%C3%AD_elektr%C3%A1rna_Dale%C5%A1ice' }]
  },
  {
    id: 'orlik', nazev: 'Orlík', zkratka: '', palivo: 'voda',
    lat: 49.6071, lon: 14.1810, presnaPoloha: true,
    kde: 'Středočeský kraj, na Vltavě',
    typ: 'akumulační, 4 × 91 MW', provozovatel: 'ČEZ', model: 'prehrada', jednotka: 'Soustrojí',
    stavba: { hraz: 90, delka: 450 },
    shrnuti: 'Největší elektrárna vltavské kaskády, kryje hlavně špičky odběru. ČEZ ji do roku 2033 přestaví na čtvrtou velkou přečerpávací elektrárnu v Česku, stát tu navíc vytipoval místo pro novou s horní nádrží na vrchu Pteč.',
    bloky: stejne(1, 4, 91),
    fakta: [
      ['Instalovaný výkon', '4 × 91 MW'],
      ['Turbíny', 'Kaplanovy'],
      ['Přivaděče', 'čtyři potrubí o průměru 6,25 m zabetonovaná v hrázi'],
      ['Přestavba', 'dvě ze čtyř soustrojí budou umět i čerpat, uloží se až 750 MWh']
    ],
    zdroje: [{ t: 'Wikipedie: Vodní elektrárna Orlík', u: WIKI + 'Vodn%C3%AD_elektr%C3%A1rna_Orl%C3%ADk' },
      { t: 'ČEZ postaví čtvrtou velkou českou přečerpávací elektrárnu', u: 'https://www.cez.cz/cs/pro-media/tiskove-zpravy/cez-postavi-ctvrtou-velkou-ceskou-precerpavaci-elektrarnu-235304' }]
  },
  {
    id: 'slapy', nazev: 'Slapy', zkratka: '', palivo: 'voda',
    lat: 49.8235, lon: 14.4346, presnaPoloha: true,
    kde: 'Středočeský kraj, na Vltavě',
    typ: 'akumulační, 3 soustrojí', provozovatel: 'ČEZ', model: 'prehrada', jednotka: 'Soustrojí',
    stavba: { hraz: 65, delka: 260 },
    shrnuti: 'Elektrárna je vestavěná přímo do gravitační hráze pod přelivy. Stát tu vytipoval i místo pro přečerpávací elektrárnu.',
    bloky: stejne(1, 3, 52.8),
    fakta: [
      ['Instalovaný výkon', '158,4 MW podle licence ERÚ, obvykle se uvádí 144 MW'],
      ['Turbíny', 'Kaplanovy, spád 56 m'],
      ['Přelivy', 'čtyři pole s uzávěry 15 × 8 m']
    ],
    zdroje: [{ t: 'Wikipedie: Vodní elektrárna Slapy', u: WIKI + 'Vodn%C3%AD_elektr%C3%A1rna_Slapy' }]
  },
  {
    id: 'lipno', nazev: 'Lipno I', zkratka: '', palivo: 'voda',
    lat: 48.6332, lon: 14.2615, presnaPoloha: true,
    kde: 'Jihočeský kraj, na Vltavě',
    typ: 'akumulační, 2 soustrojí', provozovatel: 'ČEZ', model: 'prehrada', jednotka: 'Soustrojí',
    stavba: { hraz: 25, delka: 300, sypana: true, podzemni: true },
    shrnuti: 'Elektrárna je v podzemní kaverně 160 metrů pod povrchem, voda odtéká tunelem dlouhým 3,6 km.',
    bloky: stejne(1, 2, 69.5),
    fakta: [
      ['Instalovaný výkon', '139 MW podle licence ERÚ, obvykle se uvádí 120 MW'],
      ['V provozu od', '1959'],
      ['Turbíny', 'Francisovy, nové z let 2012–2014']
    ],
    zdroje: [{ t: 'Wikipedie: Vodní elektrárna Lipno I', u: WIKI + 'Vodn%C3%AD_elektr%C3%A1rna_Lipno_I' }]
  }
];

// Události, které jsou vidět ve vrstvě jádra v grafu výroby. "smer" říká, jaký skok se v okně hledá.
window.JE_UDALOSTI = [
  { od: '2026-12-18T00:00', do: '2026-12-19T00:00', smer: 1, text: 'Temelín 1 zpět v síti' },
  { od: '2026-12-25T00:00', do: '2026-12-26T12:00', smer: -1, text: 'Dukovany 2 odstaveny' }
];
