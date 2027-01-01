// Sestaví index.html ze šablony: tabulka elektráren a otázky jsou přímo v HTML, aby je přečetly vyhledávače i čtečky.
// Použití (ve složce portálu): node nastroje/sestav.js
const fs = require('fs'); global.window = {};
for (const f of ['mista.js', 'mista-dalsi.js']) eval(fs.readFileSync(f, 'utf8'));
const M = window.JE_MISTA, P = Object.fromEntries(window.JE_PALIVA.map(p => [p.id, p.kratce || p.nazev]));
const ST = { provoz: 'v provozu', odstavka: 'v odstávce', ukonceno: 'ukončeno', stavba: 'staví se', priprava: 'v přípravě', nepostaveno: 'nepostaveno' };
const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stav = m => ['provoz', 'odstavka', 'ukonceno', 'stavba', 'priprava'].find(x => m.bloky.some(b => b.stav === x)) || 'nepostaveno';
const vyk = m => { const a = m.bloky.filter(b => /provoz|odstavka/.test(b.stav)); return (a.length ? a : m.bloky).reduce((s, b) => s + (b.instal || 0), 0); };
const cz = n => (Math.round(n * 10) / 10).toLocaleString('cs-CZ');
const rad = [...M].sort((a, b) => vyk(b) - vyk(a));
const jede = M.filter(m => stav(m) === 'provoz');
const FAQ = [
  ['Která elektrárna je v Česku největší?', 'Temelín se dvěma bloky po 1 125 MW. Druhé jsou Dukovany se čtyřmi bloky po 524 MW. Největší uhelná elektrárna jsou Počerady s 1 050 MW, největší vodní Dlouhé stráně s 640 MW podle licence.'],
  ['Kolik jaderných elektráren má Česko?', 'Dvě, Temelín a Dukovany, dohromady šest bloků. V Dukovanech se připravují dva další bloky a v Temelíně první malý modulární reaktor.'],
  ['Vyváží Česko elektřinu, nebo ji dováží?', 'Celkově vyváží. V roce 2025 to bylo o 7,4 TWh víc, než dovezlo, zhruba polovina toho, co v roce 2022. V prosinci 2026 vyváželo v 605 ze 720 hodin.'],
  ['Z čeho se v Česku vyrábí elektřina?', 'Hlavně z jádra a uhlí. V prosinci 2026 daly dohromady víc než čtyři pětiny výroby. Zbytek dodal plyn, voda, slunce, vítr a další zdroje.'],
  ['Kdy skončí uhelné elektrárny?', 'Termíny se posouvají. Dětmarovice skončily v roce 2025. Počerady a Chvaletice měly skončit na přelomu let 2026 a 2027, provozovatel ale v prosinci 2026 konec odložil o rok. ČEZ počítá s uhlím do roku 2030.'],
  ['Která elektrárna vypouští nejvíc CO₂?', 'Uhelné Počerady, v roce 2025 to bylo 4,24 milionu tun. Za nimi jsou Tušimice II s 3,34 a Prunéřov II s 3,28 milionu tun. Čísla jsou z evropského registru povolenek.'],
  ['Kolik CO₂ připadá na kilowatthodinu české elektřiny?', 'Zhruba 336 gramů v roce 2025, o tři roky dřív to bylo 406 gramů. Je to odhad pro celý životní cyklus zdrojů podle koeficientů IPCC. Uhlí dalo 35 % elektřiny a 84 % jejích emisí.'],
  ['Kde je největší větrný a solární park?', 'Větrný v Kryštofových Hamrech v Krušných horách, 21 turbín a 42 MW. Solární na Ralsku, 55,8 MW.'],
  ['Kolik stojí elektřina na burze?', 'V prosinci 2026 průměrně 216 eur za megawatthodinu na denním trhu. Mezi hodinami jsou ale obrovské rozdíly, od 16 do 884 eur.'],
  ['Proč nevidím okamžitý výkon jednotlivých elektráren?', 'Živě ukazujeme výrobu po druzích zdrojů z dat ČEPS. Výkon jednotlivých bloků sice zveřejňuje evropská platforma ENTSO-E, ale bez volné licence, takže ho tu nepřebíráme. Výjimkou jsou jaderné bloky, o nich denně informuje ČEZ.'],
  ['Kolik je v Česku elektráren?', 'Licencovaných výroben je podle ERÚ k 1. 12. 2026 přes 37 tisíc, z toho 34 tisíc slunečních. Malé střešní elektrárny do 50 kW v tom nejsou, licenci nepotřebují. Na mapě má vlastní model ' + M.length + ' největších a plánovaných míst.']
];
const ld = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Dozorna', inLanguage: 'cs', description: 'Mapa a data elektráren v Česku' },
  { '@context': 'https://schema.org', '@type': 'Dataset', name: 'Elektrárny v Česku, prosinec 2026', description: `${M.length} elektráren a záměrů v Česku s polohou, druhem, stavem a výkonem, hodinová výroba podle zdrojů, přeshraniční toky a ceny denního trhu.`, inLanguage: 'cs', temporalCoverage: '2026-12-01/2026-12-30', spatialCoverage: 'Česko', variableMeasured: ['instalovaný výkon', 'výroba elektřiny', 'přeshraniční toky', 'cena elektřiny'] },
  { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Největší elektrárny v Česku', itemListElement: rad.filter(m => stav(m) === 'provoz').slice(0, 20).map((m, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Place', name: 'Elektrárna ' + m.nazev, geo: { '@type': 'GeoCoordinates', latitude: m.lat, longitude: m.lon } } })) },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(q => ({ '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } })) }];
const tab = rad.map(m => `<tr data-id="${m.id}"><td><a href="#${m.id}">${e(m.nazev)}</a></td><td>${P[m.palivo]}</td><td>${ST[stav(m)]}</td><td class="c" data-n="${vyk(m)}">${vyk(m) ? cz(vyk(m)) : 'neznámý'}</td><td>${e(m.kde)}</td><td>${e(m.provozovatel)}</td></tr>`).join('\n');
let s = fs.readFileSync('nastroje/sablona.html', 'utf8');
// hranice výkonu, od které se zdroje zařazují; kontroluje se proti datům
global.window.D = null;
const KRESBY = (() => { const src = fs.readFileSync('spolecne.js', 'utf8'), a = src.indexOf('  function vez('), b = src.indexOf('  // Rozestoupí značky'); return new Function(src.slice(a, b) + '; return ikona;')(); })();
const rozsah = window.JE_PALIVA.map(p => {
  const nej = Math.min(...M.filter(m => m.palivo === p.id && stav(m) === 'provoz').map(vyk));
  if (typeof p.od === 'number' && nej < p.od) throw new Error(p.id + ': nejmenší zdroj má ' + nej + ' MW, hranice je ' + p.od);
  return `<li>${KRESBY(p.id)}<b>${P[p.id]}</b> <span>${typeof p.od === 'number' ? 'od ' + p.od + ' MW' : p.od}</span></li>`;
}).join('');
const V = { ROZSAH: rozsah, POCET: M.length, TABULKA: tab, FAQ: FAQ.map(q => `    <details><summary>${e(q[0])}</summary><p>${e(q[1])}</p></details>`).join('\n'), JSONLD: JSON.stringify(ld).replace(/</g, '\\u003c') };
for (const k in V) s = s.split('{{' + k + '}}').join(V[k]);
fs.writeFileSync('index.html', s);
const jad = 4346, vse = jede.reduce((a, m) => a + vyk(m), 0);
console.log(M.length, 'míst;', jede.length, 'v provozu;', Math.round(vse), 'MW; podíl jádra', (jad / vse * 100).toFixed(1) + ' %');
