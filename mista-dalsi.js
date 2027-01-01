// Menší a novější zdroje: slunce, vítr, baterie, teplárny, spalovny a zbytek vodních. Doplňuje JE_MISTA z mista.js.
// Hranice je zhruba 20 MW, u větru 10 MW, u tepláren a biomasy 4 MW; spalovny komunálního odpadu jsou všechny čtyři.
// instal: null = výkon není zveřejněný. Pole "stavba" je jen pro typový 3D model.
(function () {
  'use strict';
  var W = 'https://cs.wikipedia.org/wiki/';
  var ERU = { t: 'ERÚ: vyhledávač licencí', u: 'https://licence.eru.cz/' };
  var Z = {
    osm: { t: 'OpenStreetMap', u: 'https://www.openstreetmap.org/' },
    vitr: { t: 'Wikipedie: Seznam větrných elektráren v Česku', u: W + 'Seznam_v%C4%9Btrn%C3%BDch_elektr%C3%A1ren_v_%C4%8Cesku' },
    tepel: { t: 'Wikipedie: Seznam tepelných elektráren v Česku', u: W + 'Seznam_tepeln%C3%BDch_elektr%C3%A1ren_v_%C4%8Cesku' },
    spal: { t: 'Wikipedie: Spalovna', u: W + 'Spalovna' },
    sax: { t: 'Ekonomický deník: Na Mostecku vyrostl solární park (26. 7. 2026)', u: 'https://ekonomickydenik.cz/saxonie-fotovoltaika-mostecko-kgal/' },
    bat: { t: 'Ekonomický deník: Největší baterie v Česku (16. 11. 2026)', u: 'https://ekonomickydenik.cz/nejvetsi-baterie-v-cesku-vykon-90-mw/' },
    lic: { t: 'Ekonomický deník: Fotovoltaiky a baterie (27. 12. 2026)', u: 'https://ekonomickydenik.cz/fotovoltaiky-baterie-vystavba-elektraren-v-cesku/' },
    plan: { t: 'oEnergetice: Přehled plánovaných úložišť (11. 1. 2026)', u: 'https://oenergetice.cz/akumulace-energie/investice-za-miliardy-prehled-nejvetsich-planovanych-bateriovych-ulozist-v-cr' },
    tus: { t: 'oEnergetice: Úložiště v Tušimicích', u: 'https://oenergetice.cz/akumulace-energie/v-tusimicich-ma-vyrust-jedno-z-nejvetsich-bateriovych-ulozist-v-cr' },
    pve: { t: 'Seznam Zprávy: Šest míst pro přečerpávací elektrárny', u: 'https://www.seznamzpravy.cz/clanek/ekonomika-byznys-trendy-analyzy-kde-vydelat-na-vode-stat-vytipoval-sest-mist-pro-precerpavaci-elektrarny-255093' }
  };
  function w(t, s) { return { t: 'Wikipedie: ' + t, u: W + encodeURIComponent(s || t.replace(/ /g, '_')) }; }
  function b(instal, stav, nazev, pozn, c) { return { c: c || 1, stav: stav || 'provoz', instal: instal, nazev: nazev, pozn: pozn }; }
  var M = window.JE_MISTA;
  // poloha: [šířka, délka, přesná?]
  function pridej(palivo, model, id, nazev, poloha, kde, typ, provozovatel, shrnuti, bloky, fakta, zdroje, stavba) {
    M.push({ id: id, nazev: nazev, zkratka: '', palivo: palivo, model: model, lat: poloha[0], lon: poloha[1], presnaPoloha: poloha[2] !== false,
      kde: kde, typ: typ, provozovatel: provozovatel, shrnuti: shrnuti, bloky: bloky, fakta: fakta, zdroje: zdroje, stavba: stavba || {}, jednotka: 'Část' });
  }

  // --- slunce ----------------------------------------------------------------
  function slunce(id, nazev, poloha, kde, prov, mw, stav, shrnuti, fakta, zdroje) {
    pridej('slunce', 'solar', id, nazev, poloha, kde, 'fotovoltaický park', prov, shrnuti, [b(mw, stav, 'Solární park')], fakta, zdroje);
  }
  slunce('fve-ralsko', 'Ralsko', [50.6425, 14.7288], 'Liberecký kraj, bývalý vojenský prostor', 'ČEZ', 55.8, 'provoz',
    'Největší solární elektrárna v Česku, rozložená na několika místech bývalého vojenského prostoru.', [['V provozu od', '2010'], ['Instalovaný výkon', '55,8 MW']], [Z.sax, Z.osm]);
  slunce('fve-saxonie', 'Saxonie', [50.5209, 13.5793, false], 'Ústecký kraj, Třebušice u Mostu', 'KGAL a Micronix', 49.99, 'provoz',
    'Druhý největší solární park v Česku a největší postavený za posledních patnáct let.', [['Dokončena', 'v polovině roku 2026'], ['Instalovaný výkon', 'téměř 50 MW']], [Z.sax]);
  slunce('fve-stella', 'Dynín', [49.1359, 14.6415], 'Jihočeský kraj, u Českých Budějovic', 'Enery', 36.7, 'provoz',
    'Nový velký park na jihu Čech.', [['V provozu od', '2026'], ['Instalovaný výkon', '36,7 MW']], [Z.sax]);
  slunce('fve-veprek', 'Vepřek', [50.3173, 14.3214], 'Středočeský kraj, u Mělníka', 'FVE CZECH NOVUM', 35.1, 'provoz',
    'Jeden z největších parků ze solárního boomu let 2009 a 2010.', [['V provozu od', 'září 2010'], ['Instalovaný výkon', '35,1 MW']], [Z.osm]);
  slunce('fve-sevetin', 'Ševětín', [49.1176, 14.5878], 'Jihočeský kraj, u Českých Budějovic', 'ČEZ Obnovitelné zdroje', 29.9, 'provoz',
    'Velký park severně od Českých Budějovic.', [['Instalovaný výkon', '29,9 MW']], [Z.osm]);
  slunce('fve-nove-sedlo', 'Nové Sedlo', [50.2195, 12.7297], 'Karlovarský kraj, u Sokolova', 'PRE', 22, 'provoz',
    'Solární park skupiny PRE na Sokolovsku.', [['Instalovaný výkon', '22 MW']], [Z.osm]);
  slunce('fve-turany', 'Brno-Tuřany', [49.1473, 16.6917], 'Jihomoravský kraj, u brněnského letiště', 'JUFA', 21.2, 'provoz',
    'Největší solární park na jižní Moravě, který je v OpenStreetMap uvedený s výkonem.', [['Instalovaný výkon', '21,2 MW']], [Z.osm]);
  slunce('fve-udlice', 'Údlice', [50.4406, 13.4574, false], 'Ústecký kraj, u Chomutova', 'KGAL', 42, 'priprava',
    'Chystaný park, který převzal německý fond KGAL, vlastník Saxonie.', [['Plánovaný výkon', '42 MW']], [Z.sax]);

  // --- vítr --------------------------------------------------------------------
  function vitr(id, nazev, poloha, kde, turbin, mw, rok, shrnuti, stav, zdroje, prov) {
    pridej('vitr', 'vitr', id, nazev, poloha, kde, turbin ? turbin + ' větrných turbín' : 'větrný park', prov || 'soukromý provozovatel', shrnuti, [b(mw, stav || 'provoz', 'Větrný park')],
      [[stav ? 'Plánované spuštění' : 'V provozu od', rok], [stav ? 'Plánovaný výkon' : 'Instalovaný výkon', String(mw).replace('.', ',') + ' MW']], zdroje || [Z.vitr], { turbin: turbin || 9 });
  }
  vitr('vte-hamry', 'Kryštofovy Hamry', [50.4457, 13.1509], 'Ústecký kraj, hřeben Krušných hor', 21, 42, '2007', 'Největší větrný park v Česku. Hned vedle stojí ještě tři turbíny Rusová se 7,5 MW.', null, null, 'Ecoenerg Windkraft');
  vitr('vte-vaclavice', 'Václavice', [50.8624, 14.9434], 'Liberecký kraj, u Hrádku nad Nisou', 13, 26.1, '2017', 'Druhý největší větrný park. Provozovatel chce přidat dalších šest turbín.', null, null, 'JRD Group');
  vitr('vte-jindrichovice', 'Jindřichovice', [50.2662, 12.6133], 'Karlovarský kraj, u Sokolova', 11, 25, '2010, rozšíření 2019', 'Dva sousední parky Stará a Jindřichovice II.');
  vitr('vte-lodenice', 'Horní Loděnice', [49.7571, 17.3672], 'Olomoucký kraj, Nízký Jeseník', 9, 18, '2009', 'Park Horní Loděnice – Lipina na náhorní plošině Nízkého Jeseníku.');
  vitr('vte-andelka', 'Andělka', [50.9929, 14.9852], 'Liberecký kraj, Frýdlantský výběžek', 7, 14.35, '2012', 'Nejseverněji položený větší park v Česku, leží u polské hranice.');
  vitr('vte-cerveny-kopec', 'Červený kopec', [49.7960, 17.5214], 'Moravskoslezský kraj, Nízký Jeseník', 6, 13.8, '2012', 'Větrný park u Moravského Berouna.', null, null, 'ADI VTE');
  vitr('vte-moravice', 'Moravice a Melč', [49.8594, 17.7490], 'Moravskoslezský kraj, u Opavy', 6, 13.4, '2018, rozšíření 2023', 'Dva sousední parky na Opavsku.');
  vitr('vte-jivova', 'Jívová', [49.7209, 17.3904], 'Olomoucký kraj, Nízký Jeseník', 5, 11.3, '2024', 'Jeden z mála parků postavených v posledních letech.');
  vitr('vte-paseky', 'Horní Paseky', [50.2266, 12.2677], 'Karlovarský kraj, u Aše', 5, 10, '2012', 'Větrný park na Ašsku.');
  vitr('vte-krasna', 'Krásná', [50.2553, 12.1087], 'Karlovarský kraj, u Aše', 5, 10, '2009', 'Větrný park na Ašsku, pět turbín po 2 MW.');
  vitr('vte-ralsko', 'Ralsko (vítr)', [50.60, 14.86, false], 'Liberecký kraj, bývalý vojenský prostor', 16, 115, 'termín neuvedený', 'ČEZ tu připravuje 16 turbín po 5,56 až 7,2 MW. Byl by to největší větrný park v zemi.', 'priprava',
    [{ t: 'oEnergetice: ČEZ plánuje větrný park v oblasti Ralska', u: 'https://oenergetice.cz/vetrne-elektrarny/hn-cez-planuje-v-oblasti-ralska-vystavbu-vetrneho-parku-s-vykonem-az-115-mw' }], 'ČEZ');
  vitr('vte-rasnice', 'Řasnice', [50.9457, 15.1687, false], 'Liberecký kraj, Frýdlantský výběžek', 0, 54, '2029', 'Chystaný park společnosti WEB Větrná energie.', 'priprava', null, 'WEB Větrná energie');

  // --- baterie -------------------------------------------------------------------
  function baterie(id, nazev, poloha, kde, prov, bloky, shrnuti, fakta, zdroje) {
    pridej('baterie', 'baterie', id, nazev, poloha, kde, 'bateriové úložiště', prov, shrnuti, bloky, fakta, zdroje);
  }
  baterie('bess-stonava', 'Stonava', [49.8021, 18.5020, false], 'Moravskoslezský kraj, bývalý Důl 9. květen', 'Second Foundation a partneři', [b(92, 'provoz', 'Bateriové úložiště')],
    'Největší baterie v Česku, spuštěná v prosinci 2026 v areálu bývalého dolu.', [['Výkon', '92 MW podle licence ERÚ, investor uvádí 87 MW, tisk i 100 MW'], ['Kapacita', '180 až 200 MWh podle zdroje']],
    [Z.bat, { t: 'oEnergetice: Největší úložiště v bývalém dole (3. 12. 2026)', u: 'https://oenergetice.cz/akumulace-energie/v-byvalem-dole-na-karvinsku-spustili-nejvetsi-bateriove-uloziste-v-cesku' }]);
  baterie('bess-lipnice', 'Lipnice', [50.2312, 12.6708, false], 'Karlovarský kraj, u Vintířova', 'SUAS Group a EIF', [b(57, 'provoz', 'Bateriové úložiště', 'Investor hlásil spuštění v srpnu 2026, licenci ale ERÚ ke konci prosince ještě projednával.')],
    'Velká baterie na místě zaniklé obce Lipnice v sokolovské pánvi.', [['Výkon', '57 MW'], ['Kapacita', '120 MWh']],
    [Z.lic, { t: 'oEnergetice: SUAS Group spustila úložiště (18. 8. 2026)', u: 'https://oenergetice.cz/akumulace-energie/suas-group-spustila-na-sokolovsku-nejvetsi-bateriove-uloziste-v-cesku' }]);
  baterie('bess-modlany', 'Modlany', [50.6511, 13.8972, false], 'Ústecký kraj, u Teplic', 'Katemo', [b(38, 'provoz', 'Bateriové úložiště', 'První etapa se 42 MWh, později má mít až 130 MWh.')],
    'Baterie spojená se solární elektrárnou o výkonu 42,7 MW v průmyslové zóně.', [['Výkon', '38 MW'], ['Kapacita', '42 MWh']], [{ t: 'Ekonomický deník: Katemo má hotové úložiště (5. 3. 2026)', u: 'https://ekonomickydenik.cz/katemo-hotove-nejvetsi-bateriove-uloziste/' }]);
  baterie('bess-vranany', 'Vraňany', [50.3172, 14.3620, false], 'Středočeský kraj, u Mělníka', 'Decci a Second Foundation', [b(20.5, 'provoz', 'Bateriové úložiště')],
    'Druhá největší baterie s platnou licencí ERÚ (stav z listopadu 2026).', [['Výkon', '20,5 MW']], [Z.bat]);
  baterie('bess-tusimice', 'Tušimice (baterie)', [50.3800, 13.3500, false], 'Ústecký kraj, u elektrárny Tušimice', 'Second Foundation', [b(100, 'stavba', 'Sever alfa', 'Ke konci prosince 2026 čekala na licenci ERÚ.'), b(100, 'stavba', 'Sever beta', null, 2)],
    'Dvě sousední úložiště, dohromady víc než dvakrát silnější než dnes největší Stonava.', [['Výkon', '2 × zhruba 100 MW'], ['Kapacita', '2 × 200 MWh']], [Z.tus, Z.lic]);
  baterie('bess-kladno', 'Kladno (baterie)', [50.1500, 14.1330, false], 'Středočeský kraj, areál teplárny Kladno', 'Sev.en Česká energie', [b(45, 'stavba', 'Bateriové úložiště')],
    'Baterie v areálu kladenské teplárny.', [['Výkon', '45 MW'], ['Kapacita', '90 MWh']], [Z.plan]);
  baterie('bess-chvaletice', 'Chvaletice (baterie)', [50.0300, 15.4450, false], 'Pardubický kraj, areál elektrárny Chvaletice', 'Sev.en Česká energie', [b(115, 'priprava', 'Bateriové úložiště')],
    'Záměr v areálu uhelné elektrárny, kde už je silné připojení do sítě.', [['Výkon', '115 MW'], ['Kapacita', '230 MWh']], [Z.plan]);
  baterie('bess-brod', 'Havlíčkův Brod', [49.5798, 15.6192, false], 'Kraj Vysočina, Mírovka', 'C-Energy a Jipocar', [b(120, 'priprava', 'Bateriové úložiště')],
    'Záměr úložiště u Havlíčkova Brodu.', [['Výkon', '80 až 120 MW'], ['Kapacita', 'asi 240 MWh']], [Z.plan]);
  baterie('bess-cez', 'Kadaň–Chomutov', [50.4150, 13.3400, false], 'Ústecký kraj, mezi Kadaní a Chomutovem', 'ČEZ', [b(270, 'priprava', 'Tři bateriová úložiště')],
    'Největší připravovaný projekt: tři baterie vedle solárního parku o výkonu téměř 300 MW.', [['Výkon', '270 MW'], ['Kapacita', 'až 970 MWh']], [Z.plan]);

  // --- teplárny a závodní elektrárny ------------------------------------------------
  function teplarna(id, nazev, poloha, kde, typ, prov, mw, stav, shrnuti, fakta, zdroje, stavba, palivo, model) {
    pridej(palivo || 'uhli', model || 'uhli', id, nazev, poloha, kde, typ, prov, shrnuti, [b(mw, stav, stav === 'stavba' ? 'Nový paroplyn' : 'Teplárna')], fakta, zdroje, stavba || { veze: 0, kominy: [150] });
  }
  teplarna('vresova-tep', 'Vřesová teplárna', [50.2566, 12.6956], 'Karlovarský kraj, průmyslový komplex Vřesová', 'hnědé uhlí a plyn, teplárna', 'Sokolovská uhelná', 239, 'provoz',
    'Uhelná teplárna ve stejném areálu jako paroplynová elektrárna.', [['Elektrický výkon', '239 MW'], ['V provozu od', '1967–1969']], [Z.tepel]);
  teplarna('steti', 'Štětí', [50.4634, 14.3764], 'Ústecký kraj, papírna u Labe', 'závodní elektrárna papírny', 'Mondi Štětí', 164, 'provoz',
    'Závodní zdroj papírny u Labe.', [['Elektrický výkon', '164 MW'], ['Postavena', '1984–2008']], [Z.tepel]);
  teplarna('plzen', 'Plzeň', [49.754, 13.404, false], 'Plzeňský kraj', 'hnědé uhlí, plyn a biomasa, teplárna', 'Plzeňská teplárenská', 150.5, 'provoz',
    'Hlavní zdroj tepla pro Plzeň. Do roku 2029 ji mají doplnit dva nové paroplynové zdroje.', [['Elektrický výkon', '150,5 MW podle licence ERÚ']],
    [Z.tepel, { t: 'ČTK: Plzeňská teplárenská postaví paroplynové zdroje', u: 'https://www.ceskenoviny.cz/zpravy/plzenska-teplarenska-postavi-do-roku-2029-paroplynove-zdroje-asi-za-7-mld-kc/2645267' }]);
  teplarna('litvinov', 'Litvínov', [50.5667, 13.6214], 'Ústecký kraj, chemička v Záluží', 'hnědé uhlí, závodní teplárna T700', 'Orlen Unipetrol', 106, 'provoz',
    'Teplárna litvínovské chemičky. Uhlí má nahradit plyn.', [['Elektrický výkon', '106 MW'], ['Postavena', '1963–1995']], [Z.tepel]);
  teplarna('trmice', 'Trmice', [50.6444, 13.9859], 'Ústecký kraj, Ústí nad Labem', 'hnědé uhlí, teplárna', 'ČEZ', 69, 'provoz',
    'Teplo pro Ústí nad Labem. Plánuje se náhrada paroplynem až 162 MW.', [['Elektrický výkon', '69 MW podle licence ERÚ'], ['Tepelný výkon', '469 MW']], [w('Teplárna Trmice')]);
  teplarna('budejovice', 'České Budějovice', [48.9679, 14.4856], 'Jihočeský kraj', 'uhlí a plyn, teplárna Novohradská', 'Teplárna České Budějovice', 44.1, 'provoz',
    'Městská teplárna, část tepla dnes dodává dálkově Temelín.', [['Elektrický výkon', '44,1 MW podle licence ERÚ']], [w('Teplárna')]);
  teplarna('malesice', 'Malešice', [50.0849, 14.5241], 'Praha', 'černé uhlí, teplárna', 'Pražská teplárenská', 122, 'ukonceno',
    'Bývalá pražská uhelná teplárna, Wikipedie ji vede mezi odstavenými zdroji.', [['Elektrický výkon', '122 MW, OpenStreetMap uvádí 110 MW']], [Z.tepel]);
  teplarna('kuncice', 'Ostrava-Kunčice', [49.7938, 18.3128], 'Moravskoslezský kraj, areál huti', 'uhlí a hutní plyny, závodní elektrárna', 'TAMEH Czech', 254, 'ukonceno',
    'Elektrárna ostravské huti Liberty. V prosinci 2023 přestala dodávat kvůli dluhům huti a v roce 2024 skončila.', [['Elektrický výkon', '254 MW']],
    [Z.tepel, { t: 'Forbes: Zkrachovalý Tameh má nového majitele', u: 'https://forbes.cz/zkrachovaly-tameh-ma-noveho-majitele-firmu-kupuje-miliardar-hubacek/' }]);
  teplarna('cerveny-mlyn', 'Červený mlýn', [49.2163, 16.6064], 'Jihomoravský kraj, Brno', 'zemní plyn, paroplynová teplárna', 'Teplárny Brno', 94, 'provoz',
    'Paroplynová teplárna v Brně.', [['Elektrický výkon', '94 MW podle licence ERÚ']], [ERU], { plynove: 1 }, 'plyn', 'paroplyn');
  teplarna('prostejov', 'Prostějov', [49.4626, 17.1452], 'Olomoucký kraj', 'zemní plyn, špičkový zdroj', 'Elektrárna Prostějov (Creditas)', 108, 'provoz',
    'Špičková elektrárna, spouští se jen na chvíle, kdy síť potřebuje rychle výkon.', [['Instalovaný výkon', '108 MW, dva stroje']], [Z.tepel], { plynove: 2 }, 'plyn', 'paroplyn');
  pridej('uhli', 'uhli', 'trinec', 'Třinec', [49.6846, 18.6465], 'Moravskoslezský kraj, Třinecké železárny', 'uhlí a hutní plyny, závodní teplárny', 'Energetika Třinec',
    'Zásobuje železárny a město. Nový paroplyn má nahradit dva uhelné kotle.', [b(39.5, 'provoz', 'Teplárna E2', null, 'E2'), b(61.9, 'provoz', 'Teplárna E3', null, 'E3'), b(62, 'stavba', 'Nový paroplyn', null, 'P')],
    [['Elektrický výkon', '101,4 MW podle licence ERÚ'], ['Nový paroplyn', '62 MW']], [ERU, { t: 'ČEZ: Místo uhlí plyn (16. 6. 2026)', u: 'https://www.cez.cz/cs/pro-media/tiskove-zpravy/misto-uhli-plyn.-v-trinci-se-stavi-novy-paroplynovy-zdroj-s-vykonem-pres-60-mw-235454' }], { veze: 0, kominy: [120, 120] });
  // Zdroje nad 20 MW z licencí ERÚ (stav 31. 12. 2026): id, název, poloha, kraj, popis, provozovatel, MW, věta, palivo, plynové turbíny
  [
    ['olomouc', 'Olomouc', [49.5871, 17.2686], 'Olomoucký kraj', 'uhelná teplárna', 'Veolia Energie ČR', 49.6, 'Městská teplárna, která má postupně přejít z uhlí na biomasu a odpad.'],
    ['karvina', 'Karviná', [49.8240, 18.4785], 'Moravskoslezský kraj', 'uhelná teplárna', 'Veolia Energie ČR', 54.9, 'Teplo pro Karvinou a Havířov. Uhlí má nahradit plyn a multipalivový kotel.'],
    ['csa', 'Karviná-Doly', [49.85, 18.48, false], 'Moravskoslezský kraj', 'teplárna Československé armády', 'Veolia Energie ČR', 24, 'Více než stoletá teplárna u bývalého dolu ČSA.'],
    ['otrokovice', 'Otrokovice', [49.2057, 17.5194], 'Zlínský kraj', 'teplárna', 'Teplárna Otrokovice', 50, 'Teplo pro Otrokovice a Napajedla.'],
    ['zlin', 'Zlín', [49.2254, 17.6542], 'Zlínský kraj', 'teplárna', 'Teplárna Zlín', 64, 'Teplárna v bývalém baťovském areálu.'],
    ['boleslav', 'Mladá Boleslav', [50.4158, 14.9345], 'Středočeský kraj', 'závodní teplárna', 'ŠKO-ENERGO', 88, 'Zásobuje automobilku i město. Přestavuje se z uhlí na biomasu.'],
    ['strakonice', 'Strakonice', [49.2555, 13.9051], 'Jihočeský kraj', 'teplárna', 'Teplárna Strakonice', 30, 'Městská teplárna na Strakonicku.'],
    ['synthesia', 'Semtín', [50.0652, 15.7215], 'Pardubický kraj, areál Synthesie', 'závodní teplárna', 'Synthesia', 75.6, 'Zdroj chemičky v pardubickém Semtíně.'],
    ['paskov', 'Paskov', [49.7139, 18.2926], 'Moravskoslezský kraj', 'závodní zdroj celulózky', 'Lenzing Biocel Paskov', 58.2, 'Elektřina a pára pro výrobu buničiny.'],
    ['energetika-plzen', 'Plzeň Energetika', [49.7392, 13.3440], 'Plzeňský kraj, areál Škody', 'teplárna', 'Plzeňská teplárenská', 93.5, 'Druhý plzeňský zdroj v areálu bývalých Škodových závodů.'],
    ['pribram', 'Příbram', [49.7064, 13.9915], 'Středočeský kraj', 'teplárna', 'Energo Příbram', 44.2, 'Teplo pro Příbram.'],
    ['chomutov', 'Chomutov', [50.4625, 13.4286], 'Ústecký kraj', 'teplárna', 'ACTHERM', 26, 'Městská teplárna Na Moráni.'],
    ['lovosice', 'Lovosice', [50.51, 14.06, false], 'Ústecký kraj', 'závodní zdroj Lovochemie', 'Lovochemie', 25.2, 'Zdroj výrobce hnojiv na Labi.'],
    ['kralupy', 'Kralupy', [50.2558, 14.3219], 'Středočeský kraj, chemický areál', 'závodní teplárna', 'TAMERO INVEST', 98.7, 'Teplárna kralupského chemického areálu.', 'plyn', 1],
    ['plana', 'Planá nad Lužnicí', [49.3676, 14.7034], 'Jihočeský kraj', 'plynové motory a parní turbíny', 'C-Energy', 85.6, 'Pružný zdroj, který rychle najíždí podle potřeby sítě.', 'plyn', 2],
    ['spitalka', 'Brno-Špitálka', [49.1959, 16.6212], 'Jihomoravský kraj, Brno', 'plynová teplárna', 'Teplárny Brno', 65, 'Teplárna uprostřed města.', 'plyn', 1],
    ['vranany-plyn', 'Vraňany', [50.32, 14.37, false], 'Středočeský kraj, u Mělníka', 'plynový zdroj Energy nest', 'E.nest Energy', 32.4, 'Pružný plynový zdroj vedle velké baterie.', 'plyn', 1],
    ['kyjov', 'Kyjov', [49.0046, 17.1271], 'Jihomoravský kraj', 'paroplynová teplárna', 'Teplárna Kyjov', 23.5, 'Paroplynový zdroj v areálu skláren.', 'plyn', 1],
    ['svr-ostrava', 'Ostrava-Kunčičky', [49.81, 18.29, false], 'Moravskoslezský kraj', 'plynové motory', 'PPSOV', 23.4, 'Zdroj pro vyrovnávání sítě.', 'plyn', 1],
    // menší teplárny a zdroje na biomasu, 4 až 20 MW, stejné licence; kde licence palivo neuvádí, je to napsané ve větě
    ['kolin', 'Kolín', [50.0301, 15.2092], 'Středočeský kraj', 'teplárna na biomasu a plyn', 'Veolia Energie Kolín', 19.8, 'Teplárna bez uhlí. Většinu energie bere z dřevní štěpky, zbytek ze zemního plynu.'],
    ['kutna-hora', 'Kutná Hora', [49.9286, 15.2871, false], 'Středočeský kraj, Perštejnec', 'elektrárna na biomasu', 'UCED Bio', 7.5, 'Malá elektrárna na okraji města, v licenci vedená jako BIOM.'],
    ['frydek', 'Frýdek-Místek', [49.6976, 18.3246], 'Moravskoslezský kraj, Sviadnov', 'teplárna na biomasu a plyn', 'Veolia Energie ČR', 5.8, 'Nový biomasový kotel stojí od roku 2024 a kryje asi 60 % potřeby, zbytek plyn.'],
    ['jindrichuv-hradec', 'Jindřichův Hradec', [49.1444, 15.0353], 'Jihočeský kraj, Otín', 'elektrárna na slámu a seno', 'Energetické centrum (ČEZ)', 5.6, 'Spaluje jen biomasu, hlavně slámu a seno z okolních polí.'],
    ['prisecna', 'Přísečná', [48.8351, 14.3369, false], 'Jihočeský kraj, u Českého Krumlova', 'zdroj na biomasu a uhlí', 'CARTHAMUS', 9.8, 'Licence uvádí jako palivo biomasu a hnědé uhlí.'],
    ['loucovice', 'Loučovice', [48.6215, 14.2590, false], 'Jihočeský kraj, u Lipna', 'teplárna na biomasu', 'Teplárna Loučovice', 7.5, 'Zdroj v areálu bývalé papírny pod lipenskou přehradou.'],
    ['chanovice', 'Chanovice', [49.4066, 13.7170, false], 'Plzeňský kraj, areál pily', 'zdroj pily na biomasu a plyn', 'Pfeifer Holz', 7.2, 'Zdroj velké pily, spaluje hlavně dřevo.'],
    ['bioenergo', 'Kolín Bioenergo', [50.0251, 15.2141, false], 'Středočeský kraj, Kolín', 'zdroj na biomasu', 'BIOENERGO - KOMPLEX', 6.3, 'Druhý kolínský zdroj na biomasu.'],
    ['zdirec', 'Ždírec nad Doubravou', [49.7001, 15.8044, false], 'Kraj Vysočina, areál pily', 'zdroj pily na biomasu', 'Stora Enso Wood Products', 6, 'Zdroj jedné z největších českých pil.'],
    ['caslav', 'Čáslav', [49.9118, 15.4040, false], 'Středočeský kraj', 'kogenerace na biomasu', 'LESS & ENERGY', 5.6, 'Elektřina a teplo z biomasy u dřevozpracujícího závodu.'],
    ['mostek', 'Mostek', [50.4861, 15.6962, false], 'Královéhradecký kraj, Podkrkonoší', 'zdroj na biomasu', 'MOSTEK energo', 4.9, 'Menší zdroj na biomasu na Trutnovsku.'],
    ['krnov', 'Krnov', [50.0882, 17.6916], 'Moravskoslezský kraj', 'teplárna na dřevní štěpku', 'Veolia Energie ČR', 5, 'Od roku 2009 topí štěpkou, která dává asi čtyři pětiny tepla. Uhelný kotel zůstal jako záloha.'],
    ['privoz', 'Ostrava-Přívoz', [49.8611, 18.2750], 'Moravskoslezský kraj', 'teplárna na zemní a koksárenský plyn', 'Veolia Energie ČR', 16.4, 'Ostravská teplárna, která od roku 2022 jede bez uhlí.'],
    ['energy-usti', 'Ústí-Střekov', [50.6543, 14.0527], 'Ústecký kraj', 'závodní teplárna na hnědé uhlí', 'ENERGY Ústí nad Labem', 16.2, 'Zdroj průmyslového areálu na pravém břehu Labe.'],
    ['dobrovice', 'Dobrovice', [50.3668, 14.9637], 'Středočeský kraj', 'závodní teplárna cukrovaru na zemní plyn a bioplyn', 'Tereos TTD', 15.2, 'Vyrábí páru a elektřinu pro největší český cukrovar.'],
    ['deza', 'Valašské Meziříčí', [49.4918, 17.9601], 'Zlínský kraj', 'závodní teplárna, dva provozy', 'DEZA', 16.5, 'Dva zdroje chemičky, 12,4 a 4,1 MW, na zemní plyn, topné oleje a vedlejší produkty výroby.'],
    ['brno-sever', 'Brno-sever', [49.2275, 16.6497, false], 'Jihomoravský kraj, Brno-Obřany', 'teplárna na biomasu', 'Teplárny Brno', 10.5, 'Třetí zdroj brněnské soustavy, která uhlí nepoužívá od roku 1996. Elektřinu tu vyrábí z biomasy.'],
    ['prerov', 'Přerov', [49.4442, 17.4298], 'Olomoucký kraj', 'teplárna na odpad a biomasu', 'Veolia Energie ČR', 9.3, 'Uhlí opustila v roce 2022, topí tuhým alternativním palivem a biomasou.'],
    ['sokolov', 'Sokolov', [50.1814, 12.6677], 'Karlovarský kraj', 'závodní teplárna na hnědé uhlí', 'Synthomer', 8.6, 'Zdroj sokolovské chemičky.'],
    ['pisek', 'Písek', [49.2896, 14.1513, false], 'Jihočeský kraj', 'teplárna na uhlí a biomasu', 'Teplárna Písek', 7.8, 'Městská teplárna, jeden kotel je na uhlí a jeden na biomasu.'],
    ['zdas', 'Žďár nad Sázavou', [49.5552, 15.9314], 'Kraj Vysočina', 'závodní teplárna na hnědé uhlí', 'ŽĎAS', 6.5, 'Zdroj strojíren a oceláren Žďas.'],
    ['csm', 'Stonava', [49.8158, 18.5517], 'Moravskoslezský kraj, důl ČSM', 'závodní teplárna', 'Veolia Průmyslové služby ČR', 5, 'Teplárna v areálu dolu ČSM. Palivo licence neuvádí.'],
    ['ceske-mezirici', 'České Meziříčí', [50.2854, 16.0515], 'Královéhradecký kraj', 'závodní teplárna cukrovaru na zemní plyn a bioplyn', 'Tereos TTD', 4.4, 'Druhý cukrovar skupiny Tereos TTD.'],
    ['mchz', 'Ostrava-Mariánské Hory', [49.8333, 18.2299], 'Moravskoslezský kraj, chemička', 'turbína na odpadní teplo', 'BorsodChem MCHZ', 4.4, 'Vyrábí elektřinu z odpadního tepla chemické výroby.'],
    ['koprivnice', 'Kopřivnice', [49.6015, 18.1676], 'Moravskoslezský kraj, areál Tatry', 'závodní teplárna na uhlí a zemní plyn', 'KOMTERM Technology', 4, 'Teplárna v areálu automobilky Tatra.']
  ].forEach(function (x) {
    pridej(x[8] || 'uhli', x[8] ? 'paroplyn' : 'uhli', x[0], x[1], x[2], x[3], x[4], x[5], x[7], [b(x[6], 'provoz', x[8] ? 'Zdroj' : 'Teplárna')],
      [['Elektrický výkon', String(x[6]).replace('.', ',') + ' MW podle licence ERÚ']], [ERU], x[8] ? { plynove: x[9] } : { veze: 0, kominy: [x[6] < 20 ? 70 : 120] });
  });
  pridej('teplarna', 'uhli', 'detmarovice-tep', 'Dětmarovice teplárna', [49.905, 18.462, false], 'Moravskoslezský kraj, vedle odstavené elektrárny', 'teplárna na biomasu a plyn', 'ČEZ Teplárenská',
    'Nová teplárna, která od topné sezony 2026/2027 vytápí Orlovou a Bohumín místo odstavené uhelné elektrárny.', [b(22, 'provoz', 'Plynová kogenerace', 'Dvě jednotky po 11 MW, k tomu biomasový kotel s tepelným výkonem 8 MW.')],
    [['Elektrický výkon', '2 × 11 MW'], ['Kotel na biomasu', '8 MW tepla']], [{ t: 'Echo24: Dětmarovice skončily s uhlím (19. 11. 2026)', u: 'https://m.echo24.cz/a/HySHF/zpravy-ekonomika-detmarovice-skoncily-s-uhlim-orlovou-a-bohumin-vytapi-teplarna-na-biomasu-a-plyn' }], { veze: 0, kominy: [60] });

  // --- zařazení: teplárny a biomasa zvlášť -------------------------------------------
  // Mezi uhelnými elektrárnami zůstávají velké zdroje, které vyrábějí hlavně elektřinu, i když část tepla dodávají městům.
  // Biomasa je hlavní palivo podle studie Fakta o klimatu (prosinec 2026), ČEZ nebo provozovatele.
  var FAKTA = { t: 'Fakta o klimatu: Odchod velkých tepláren od uhlí (17. 12. 2026)', u: 'https://faktaoklimatu.cz/studie/2026-odchod-teplaren-od-uhli' };
  var TEPL = 'komorany trebovice vresova-tep steti plzen litvinov trmice budejovice malesice kuncice trinec olomouc karvina csa otrokovice zlin boleslav synthesia paskov energetika-plzen pribram chomutov lovosice cerveny-mlyn kralupy spitalka kyjov privoz energy-usti dobrovice deza prerov sokolov pisek zdas csm ceske-mezirici koprivnice mchz detmarovice-tep'.split(' ');
  var BIO = 'hodonin strakonice kolin kutna-hora frydek jindrichuv-hradec krnov brno-sever prisecna loucovice chanovice bioenergo zdirec caslav mostek'.split(' ');
  var OPRAVY = {
    hodonin: { typ: 'biomasa a lignit, 50 + 57 MW' }, strakonice: { typ: 'teplárna na biomasu', shrnuti: 'Městská teplárna. Podíl biomasy vyrostl z 56 % v roce 2020 na 99,6 % v roce 2025, uhlí skoro zmizelo.', zdroj: { t: 'Teplárna Strakonice: Transformace 2021–2025', u: 'https://www.tst.cz/o-nas/aktuality/vyhodnocen-transformace-20212025-a-vhled-do-roku-2030' } },
    olomouc: { typ: 'teplárna na plyn, biomasu a uhlí', shrnuti: 'Městská teplárna, která od uhlí postupně odchází, druhý uhelný kotel je od roku 2024 jen záloha.' }, csa: { typ: 'plynová teplárna', shrnuti: 'Více než stoletá teplárna u bývalého dolu ČSA, dnes na zemní plyn.' },
    karvina: { typ: 'teplárna na plyn a černé uhlí' }, boleslav: { typ: 'uhlí a biomasa, závodní teplárna', shrnuti: 'Zásobuje automobilku i město. Licence ERÚ už jako palivo uvádí biomasu, podle emisí ale v roce 2025 ještě pálila hodně uhlí.' }, pribram: { typ: 'teplárna na zemní plyn a biomasu' }, chomutov: { typ: 'hnědé uhlí, teplárna' }, 'energetika-plzen': { typ: 'hnědé uhlí, teplárna' }, lovosice: { typ: 'hnědé uhlí a zemní plyn, závodní teplárna' }, synthesia: { typ: 'uhlí, plyn a biomasa, závodní teplárna' }, otrokovice: { typ: 'uhlí a biomasa, teplárna' }, paskov: { typ: 'biomasa a uhlí, závodní teplárna celulózky' }, zlin: { typ: 'teplárna na uhlí a plyn' }, budejovice: { typ: 'teplárna na uhlí, biomasu a plyn' }, steti: { typ: 'uhlí a biomasa, závodní teplárna papírny' },
    krnov: { zdroj: { t: 'Ekonomický deník: Teplárna Krnov (25. 11. 2026)', u: 'https://ekonomickydenik.cz/teplarna-krnov-veolia-biomasa-bateriove-uloziste/' } }, 'jindrichuv-hradec': { zdroj: { t: 'ČEZ: Elektrárny spalující biomasu', u: 'https://www.cez.cz/cs/o-cez/vyrobni-zdroje/obnovitelne-zdroje/biomasa/elektrarny-cez-spalujici-biomasu' } }
  };
  var SFAKTY = 'hodonin olomouc csa karvina boleslav zlin budejovice steti kolin frydek privoz prerov pisek'.split(' ');
  M.forEach(function (m) {
    if (TEPL.indexOf(m.id) >= 0) m.palivo = 'teplarna';
    if (BIO.indexOf(m.id) >= 0) { m.palivo = 'biomasa'; (m.stavba = m.stavba || {}).hromada = 'stepka'; }
    var o = OPRAVY[m.id] || {}; if (o.typ) m.typ = o.typ; if (o.shrnuti) m.shrnuti = o.shrnuti; if (o.zdroj) m.zdroje = m.zdroje.concat(o.zdroj);
    if (SFAKTY.indexOf(m.id) >= 0) m.zdroje = m.zdroje.concat(FAKTA);
    if (m.palivo === 'teplarna' && m.model === 'uhli' && !/uhl/.test(m.typ)) (m.stavba = m.stavba || {}).hromada = /biomas/.test(m.typ) ? 'stepka' : 'zadna';
  });

  // --- odpad -------------------------------------------------------------------------
  function odpad(id, nazev, poloha, kde, prov, mw, kapacita, shrnuti) {
    pridej('odpad', 'odpad', id, nazev, poloha, kde, 'energetické využití odpadu', prov, shrnuti, [b(mw, 'provoz', 'Spalovna')],
      [['Elektrický výkon', String(mw).replace('.', ',') + ' MW'], ['Kapacita', kapacita + ' tisíc tun odpadu ročně']],
      [Z.spal, { t: 'oEnergetice: Waste-to-energy in Czechia', u: 'https://oenergetice.cz/en/energetika-v-cr/waste-to-energy-in-czechia-record-incineration-new-capacity-and-future-challenges' }]);
  }
  odpad('sako', 'SAKO Brno', [49.1905, 16.6661], 'Jihomoravský kraj, Brno-Židenice', 'SAKO Brno', 22.7, 248, 'Nejstarší z dnešních spaloven, má nejsilnější turbínu.');
  odpad('zevo-malesice', 'ZEVO Malešice', [50.0797, 14.5406], 'Praha', 'Pražské služby', 17.5, 480, 'Největší spalovna v Česku podle množství odpadu.');
  odpad('chotikov', 'ZEVO Chotíkov', [49.7929, 13.3177, false], 'Plzeňský kraj, u Plzně', 'Plzeňská teplárenská', 10.5, 120, 'Nejnovější spalovna, vytápí Plzeň.');
  odpad('termizo', 'Termizo', [50.7573, 15.0571], 'Liberecký kraj, Liberec', 'Termizo', 3.5, 96, 'Nejmenší ze čtyř spaloven, hlavně vytápí Liberec.');

  // --- voda ----------------------------------------------------------------------------
  function voda(id, nazev, poloha, kde, typ, bloky, shrnuti, fakta, zdroje, stavba, model, prov) {
    pridej('voda', model || 'prehrada', id, nazev, poloha, kde, typ, prov || 'ČEZ', shrnuti, bloky, fakta, zdroje, stavba);
  }
  function stroje(n, mw) { var r = []; for (var i = 1; i <= n; i++) r.push(b(mw, 'provoz', 'Soustrojí ' + i, null, i)); return r; }
  voda('stechovice', 'Štěchovice', [49.8460, 14.4209], 'Středočeský kraj, na Vltavě', 'průtočná a přečerpávací', [b(22.5, 'provoz', 'Štěchovice I', 'Dvě Kaplanovy turbíny v hrázi.', 'I'), b(45, 'provoz', 'Štěchovice II', 'Přečerpávací, jedna reverzní turbína z přestavby v letech 1992–1996.', 'II')],
    'Dvě elektrárny u jedné přehrady: průtočná v hrázi a nejmenší ze tří českých přečerpávacích.', [['Instalovaný výkon', '22,5 + 45 MW'], ['V provozu od', '1944, přečerpávací 1947']],
    [w('Vodní elektrárna Štěchovice'), { t: 'ČEZ: Přečerpávací elektrárna ve Štěchovicích slaví 30 let', u: 'https://www.cez.cz/cs/pro-media/tiskove-zpravy/precerpavaci-elektrarna-ve-stechovicich-slavi-30-let.-do-site-dodala-vice-nez-12-miliardy-kwh-elektriny-243197' }], { hraz: 22, delka: 180 });
  voda('kamyk', 'Kamýk', [49.6342, 14.2469], 'Středočeský kraj, na Vltavě', 'průtočná, 4 × 10 MW', stroje(4, 10), 'Vyrovnává odtok z Orlíku. Z její nádrže se bude čerpat voda zpátky, až bude Orlík přestavěný.', [['Instalovaný výkon', '4 × 10 MW'], ['Turbíny', 'Kaplanovy']], [w('Vodní elektrárna Kamýk')], { hraz: 17, delka: 160 });
  voda('vranov', 'Vranov', [48.9061, 15.8189], 'Jihomoravský kraj, na Dyji', 'akumulační, 3 × 6,3 MW', stroje(3, 6.3).concat([b(1.1, 'provoz', 'Malá turbína', 'Zpracovává stálý odtok z nádrže.', 4)]), 'Největší vodní elektrárna na Dyji. Od roku 2024 má i záložní baterii 2,5 MW.', [['Instalovaný výkon', '20 MW']], [w('Vodní elektrárna Vranov')], { hraz: 47, delka: 290 }, null, 'E.ON');
  voda('strekov', 'Střekov', [50.6369, 14.0469], 'Ústecký kraj, na Labi', 'průtočná, 3 turbíny', [b(19.5, 'provoz', 'Vodní elektrárna', 'Tři Kaplanovy turbíny.')], 'Elektrárna je součást zdymadla pod Střekovem.', [['Instalovaný výkon', '19,5 MW'], ['V provozu od', '1936']], [w('Vodní elektrárna Střekov')], { hraz: 14, delka: 170 });
  voda('vrane', 'Vrané', [49.9381, 14.3750], 'Středočeský kraj, na Vltavě', 'průtočná, 2 turbíny', stroje(2, 6.9), 'Nejstarší a nejníže položený stupeň vltavské kaskády.', [['Instalovaný výkon', '13,9 MW'], ['V provozu od', '1935']], [w('Vodní elektrárna Vrané')], { hraz: 14, delka: 150 });
  function pve(id, nazev, poloha, kde, shrnuti) {
    voda(id, nazev, poloha, kde, 'vytipované místo pro přečerpávací elektrárnu', [b(null, 'nepostaveno', 'Přečerpávací elektrárna', 'Výkon jednotlivých míst zpráva neuvádí.')], shrnuti, [['Stav', 'jen vytipovaná lokalita, bez projektu'], ['Všech šest míst dohromady', '1 222 MW']], [Z.pve], {}, 'pve', 'nepostaveno');
  }
  var PLAN = [{ t: 'Nazeleno: Výstavba nových vodních elektráren v ČR', u: 'https://www.nazeleno.cz/vystavba-novych-vodnich-elektraren-v-cr-jake-jsou-plany/' }];
  // starší projekty z let kolem 2011; polohy jsou přibližné
  [
    ['pve-slavic', 'Slavíč', [49.5683, 18.5884, false], 'Moravskoslezský kraj, Beskydy u Morávky', 1124, 'Plánovala se už před Dlouhými stráněmi. Výkonem by je téměř dvakrát překonala.'],
    ['pve-sumny-dul', 'Šumný důl', [50.6371, 13.5717, false], 'Ústecký kraj, Krušné hory u Litvínova', 880, 'Projekt soukromých investorů, spuštění se kdysi čekalo v roce 2020.'],
    ['pve-spalena', 'Spálená', [50.14, 17.10, false], 'Olomoucký kraj, Jeseníky', 880, 'Horní nádrž měla stát na Spáleném vrchu ve výšce 1 313 metrů.'],
    ['pve-cervena-jama', 'Červená jáma', [50.563, 13.4674, false], 'Ústecký kraj, Krušné hory', 674, 'Záměr s náklady kolem 23,5 miliardy korun.'],
    ['pve-smedava', 'Smědavský vrch', [50.84, 15.25, false], 'Liberecký kraj, Jizerské hory', 620, 'Záměr s náklady kolem 21 miliard korun.'],
    ['pve-morava', 'Velká Morava', [50.1565, 16.8292, false], 'Pardubický kraj, Králický Sněžník', 536, 'Druhé vytipované místo v oblasti Jeseníků a Sněžníku.']
  ].forEach(function (x) {
    voda(x[0], x[1], x[2], x[3], 'nepostavená přečerpávací elektrárna', [b(x[4], 'nepostaveno', 'Přečerpávací elektrárna')], x[5], [['Plánovaný výkon', x[4].toLocaleString('cs-CZ') + ' MW'], ['Poloha na mapě', 'přibližná']], PLAN, {}, 'pve', 'nepostaveno');
  });
  pve('pve-harta', 'Slezská Harta', [49.9216, 17.5014, false], 'Moravskoslezský kraj, na Moravici', 'Jedno ze šesti míst, která stát vytipoval u existujících přehrad.');
  pve('pve-pastviny', 'Pastviny', [50.09, 16.56, false], 'Pardubický kraj, na Divoké Orlici', 'Jedno ze šesti míst, která stát vytipoval. Elektrárna tu od roku 1938 byla přečerpávací, později ji přestavěli na průtočnou.');
})();
