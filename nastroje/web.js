// Sestaví verzi pro vlastní web do složky web/: portál, stránku pro každou elektrárnu a druh, sitemap, hlavičky.
// Použití (ve složce portálu): node nastroje/sestav.js && node nastroje/web.js
// Nastavení je v nastroje/web.json. Bez adresy nebo s "indexovat": false vyhledávače web nesmějí indexovat.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
global.window = {};
for (const f of ['mista.js', 'mista-dalsi.js', 'emise.js', 'foto.js', 'geo-ceps.js', 'reky.js']) eval(fs.readFileSync(f, 'utf8'));
const NAST = JSON.parse(fs.readFileSync('nastroje/web.json', 'utf8')), PROV = NAST.provozovatel || {};
const ADR = (NAST.adresa || '').replace(/\/+$/, ''), OSTRY = /^https:\/\//.test(ADR), Z = OSTRY ? new URL(ADR + '/').pathname : '/', abs = u => ADR + '/' + u;
const M = window.JE_MISTA, PAL = window.JE_PALIVA, E = window.JE_EMISE, FOTO = window.JE_FOTO, OUT = 'web';
const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cz = (n, d = 1) => Number(n).toLocaleString('cs-CZ', { maximumFractionDigits: d }).replace(/\s/g, '\u00a0');
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10), json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const ikona = (() => { const s = fs.readFileSync('spolecne.js', 'utf8'); return new Function(s.slice(s.indexOf('  function vez('), s.indexOf('  // Rozestoupí značky')) + '; return ikona;')(); })();
const zapis = (f, s) => { f = path.join(OUT, f); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };

// --- výpočty nad daty -------------------------------------------------------
const ST = { provoz: 'v provozu', odstavka: 'v odstávce', ukonceno: 'ukončeno', stavba: 'staví se', priprava: 'v přípravě', nepostaveno: 'nepostaveno' };
const jede = b => b.stav === 'provoz' || b.stav === 'odstavka', stav = m => ['provoz', 'odstavka', 'ukonceno', 'stavba', 'priprava'].find(x => m.bloky.some(b => b.stav === x)) || 'nepostaveno';
const vyk = m => { const a = m.bloky.filter(jede); return (a.length ? a : m.bloky).reduce((s, b) => s + (b.instal || 0), 0); };
const tuny = t => t >= 1e6 ? cz(t / 1e6, 2) + '\u00a0mil.\u00a0t' : t >= 1000 ? cz(t / 1000, 0) + '\u00a0tis.\u00a0t' : cz(t, 0) + '\u00a0t';
const km = (a, b) => Math.hypot((a.lon - b.lon) * 71.8, (a.lat - b.lat) * 111.2);
const DRUH = {
  jadro: ['jaderne-elektrarny', 'Jaderné elektrárny', 'jaderná elektrárna', 'Dvě stojící elektrárny se šesti bloky dávají zhruba dvě pětiny české elektřiny. Ostatní místa v seznamu jsou záměry, které se nikdy nepostavily.'],
  uhli: ['uhelne-elektrarny', 'Uhelné elektrárny', 'uhelná elektrárna', 'Velké zdroje, které vyrábějí hlavně elektřinu, i když některé vytápějí i města. V roce 2025 dalo uhlí třetinu české elektřiny a přes čtyři pětiny jejích emisí.'],
  teplarna: ['teplarny', 'Teplárny', 'teplárna', 'Zdroje, které vyrábějí hlavně teplo a páru pro města a průmysl a elektřinu k tomu. Spalují uhlí, plyn, odpad i směsi paliv.'],
  biomasa: ['elektrarny-na-biomasu', 'Elektrárny a teplárny na biomasu', 'zdroj na biomasu', 'Zdroje, pro které je dřevní štěpka, sláma nebo jiná biomasa hlavním palivem.'],
  plyn: ['plynove-elektrarny', 'Plynové elektrárny', 'plynová elektrárna', 'Paroplynové bloky a rychlé plynové motory. Najíždějí hlavně ve chvílích, kdy chybí slunce a vítr nebo je elektřina drahá.'],
  voda: ['vodni-elektrarny', 'Vodní elektrárny', 'vodní elektrárna', 'Přehrady, zdymadla a přečerpávací elektrárny. Většina velkých leží na Vltavě. V seznamu jsou i přečerpávací elektrárny, které se jen plánovaly.'],
  slunce: ['solarni-elektrarny', 'Solární elektrárny', 'solární elektrárna', 'Největší solární parky v zemi. Většina sluneční elektřiny ale pochází z desítek tisíc menších střešních a pozemních elektráren, které tu nejsou.'],
  vitr: ['vetrne-elektrarny', 'Větrné elektrárny', 'větrný park', 'Největší větrné parky v zemi, hlavně v Krušných horách, Jeseníkách a na Liberecku.'],
  baterie: ['bateriova-uloziste', 'Bateriová úložiště', 'bateriové úložiště', 'Velké baterie elektřinu nevyrábějí, jen ji přesouvají v čase a pomáhají držet stabilní síť.'],
  odpad: ['spalovny', 'Spalovny odpadu', 'spalovna odpadu', 'Všechny čtyři spalovny komunálního odpadu, které z něj vyrábějí teplo a elektřinu.']
};
const GEN = { jadro: 'jaderných elektráren', uhli: 'uhelných elektráren', teplarna: 'tepláren', biomasa: 'zdrojů na biomasu', plyn: 'plynových elektráren', voda: 'vodních elektráren', slunce: 'solárních elektráren', vitr: 'větrných parků', baterie: 'bateriových úložišť', odpad: 'spaloven' };
const poradi = {}; PAL.forEach(p => M.filter(m => m.palivo === p.id && stav(m) === 'provoz').sort((a, b) => vyk(b) - vyk(a)).forEach((m, i, a) => { poradi[m.id] = [i + 1, a.length]; }));

// --- mapka: obrys krajů a hlavní řeky -----------------------------------------
const LON0 = 12.092, LON1 = 18.859, LAT0 = 48.552, LAT1 = 51.056, COS = Math.cos(49.8 * Math.PI / 180), W = 1000, K = W / ((LON1 - LON0) * COS), H = Math.round((LAT1 - LAT0) * K);
const bod = (lo, la) => [(lo - LON0) * COS * K, (LAT1 - la) * K], cara = (b, z) => 'M' + b.map(q => bod(q[0], q[1]).map(v => v.toFixed(0)).join(' ')).join('L') + z;
const mapka = l => `<div class="mapka" style="aspect-ratio:${W}/${H}"><img src="${Z}cr.svg" alt="" width="${W}" height="${H}">${l.map(m => { const p = bod(m.lon, m.lat); return `<${l.length > 1 ? `a href="${Z}elektrarny/${m.id}/" title="${e(m.nazev)}"` : 'i'} data-palivo="${m.palivo}" data-stav="${stav(m)}" style="left:${(p[0] / W * 100).toFixed(2)}%;top:${(p[1] / H * 100).toFixed(2)}%">${l.length > 1 ? `<span class="sr">${e(m.nazev)}</span></a>` : '</i>'}`; }).join('')}</div>`;
function rozmery(f) { const b = fs.readFileSync(f); let i = 2; while (i < b.length) { if (b[i] !== 0xff) { i++; continue; } const k = b[i + 1], d = b.readUInt16BE(i + 2); if (k >= 0xc0 && k <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + d; } return [4, 3]; }

// --- společné soubory ----------------------------------------------------------
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
fs.cpSync('media', OUT + '/media', { recursive: true }); fs.cpSync('nastroje/web-zdroje/pisma', OUT + '/pisma', { recursive: true });
let html = fs.readFileSync('index.html', 'utf8');
const vlastni = [...html.matchAll(/<script src="([^":]+\.js)"><\/script>/g)].map(x => x[1]);
const app = `window.JE_WEB=${json(Z)};\n` + vlastni.map(f => `/* ${f} */\n` + fs.readFileSync(f, 'utf8')).join('\n;\n');
const tri = fs.readFileSync('nastroje/web-zdroje/three.min.js', 'utf8') + '\n;/* OrbitControls, three.js r128, licence MIT */\n' + fs.readFileSync('nastroje/web-zdroje/OrbitControls.js', 'utf8');
const css = fs.readFileSync('nastroje/web-zdroje/pisma.css', 'utf8') + fs.readFileSync('styl.css', 'utf8');
const strJs = `(function(){var b=document.getElementById('smena'),d=document.documentElement;function t(){return d.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}function p(){b.textContent=t()==='dark'?'Noční směna':'Denní směna'}p();b.addEventListener('click',function(){d.dataset.theme=t()==='dark'?'light':'dark';try{localStorage.setItem('je-smena',d.dataset.theme)}catch(e){}p()})})();`;
const F = { app: `app.${hash(app)}.js`, tri: `three.${hash(tri)}.js`, css: `styl.${hash(css)}.css`, str: `stranka.${hash(strJs)}.js` };
fs.copyFileSync('obce.js', OUT + '/obce.js'); if (fs.existsSync('zive.json')) fs.copyFileSync('zive.json', OUT + '/zive.json');
zapis(F.app, app); zapis(F.tri, tri); zapis(F.css, css); zapis(F.str, strJs);
zapis('cr.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 ${W + 12} ${H + 12}"><path d="${window.JE_GEO.kraje.map(k => cara(k.filter((_, i) => i % 2 === 0), 'Z')).join('')}" fill="#8f9b84" fill-opacity=".28" stroke="#7a8671" stroke-width="2"/><path d="${window.JE_REKY.reky.filter(r => r.r === 1).map(r => cara(r.b.filter((_, i) => i % 2 === 0), '')).join('')}" fill="none" stroke="#4f93c4" stroke-width="4" stroke-linejoin="round"/></svg>`);
zapis('favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#1a1f18" d="M0 0h32v32H0z"/><path d="M4 16h7M21 16h7" stroke="#c9d1be" stroke-width="4"/><path d="M11 16L21 8" stroke="#e8432f" stroke-width="4"/></svg>');
zapis('manifest.webmanifest', json({ name: 'Dozorna: elektrárny v Česku', short_name: 'Dozorna', lang: 'cs', start_url: Z, display: 'standalone', background_color: '#c9d1be', theme_color: '#1a1f18', icons: [{ src: Z + 'ikona-180.png', sizes: '180x180', type: 'image/png' }, { src: Z + 'favicon.svg', sizes: 'any', type: 'image/svg+xml' }] }));
for (const f of ['og.jpg', 'ikona-180.png']) if (fs.existsSync('nastroje/web-zdroje/' + f)) fs.copyFileSync('nastroje/web-zdroje/' + f, OUT + '/' + f);
const tema = html.match(/<script>(try\{var t=localStorage[\s\S]*?)<\/script>/)[1], predpismo = fs.readdirSync(OUT + '/pisma').filter(f => /^SofiaSans(ExtraCondensed)?-latin-[0-9a-f]+\.woff2$/.test(f));
const INDEX = OSTRY && NAST.indexovat !== false;
const ROBOTS = INDEX ? 'index, follow, max-image-preview:large' : 'noindex, nofollow';
const csp = `default-src 'none'; script-src 'self' 'sha256-${crypto.createHash('sha256').update(tema).digest('base64')}'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://produkty.chmi.cz; media-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'`;
const hlava = (o) => `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(o.titul)}</title><meta name="description" content="${e(o.popis)}"><meta name="robots" content="${o.robots || ROBOTS}">
${OSTRY && !o.robots ? `<link rel="canonical" href="${abs(o.cesta)}"><meta property="og:url" content="${abs(o.cesta)}">` : ''}<meta property="og:type" content="website"><meta property="og:locale" content="cs_CZ"><meta property="og:site_name" content="Dozorna"><meta property="og:title" content="${e(o.titul)}"><meta property="og:description" content="${e(o.popis)}"><meta property="og:image" content="${OSTRY ? abs(o.obr || 'og.jpg') : Z + (o.obr || 'og.jpg')}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1a1f18"><link rel="icon" href="${Z}favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${Z}ikona-180.png"><link rel="manifest" href="${Z}manifest.webmanifest">
${predpismo.map(f => `<link rel="preload" href="${Z}pisma/${f}" as="font" type="font/woff2" crossorigin>`).join('')}<link rel="stylesheet" href="${Z}${F.css}">
<script>${tema}</script>${o.ld ? `\n<script type="application/ld+json">${json(o.ld)}</script>` : ''}`;
const ZNAK = '<svg viewBox="0 0 34 24" aria-hidden="true"><path d="M0 12H9M25 12H34" stroke="currentColor" stroke-width="5"/><path class="noz" d="M9 12H25" stroke="var(--signal)" stroke-width="5"/></svg>';
const PATA_ODK = `<nav class="pata-odk" aria-label="Seznamy elektráren"><b>Elektrárny podle druhu</b><ul>${PAL.map(p => `<li><a href="${Z}${DRUH[p.id][0]}/">${DRUH[p.id][1]}</a></li>`).join('')}<li><a href="${Z}elektrarny/">Všechny elektrárny</a></li><li><a href="${Z}o-webu/">O webu, zdroje a soukromí</a></li></ul></nav>`;
const stranka = o => `<!DOCTYPE html>
<html lang="cs">
<head>
${hlava(o)}
</head>
<body class="stranka">
<a class="preskoc" href="#obsah">Přeskočit na obsah</a>
<header class="lista"><a class="znak" href="${Z}" aria-label="Dozorna, úvodní stránka">${ZNAK}Dozorna</a><nav aria-label="Oddíly"><a href="${Z}">Mapa</a><a href="${Z}#vyroba">Výroba</a><a href="${Z}elektrarny/"${o.cast === 'el' ? ' aria-current="true"' : ''}>Elektrárny</a><a href="${Z}#emise">Emise</a><a href="${Z}#hranice">Hranice a cena</a><a href="${Z}#data">Otázky a data</a></nav><button type="button" id="smena" title="Přepnout světlý a tmavý vzhled">Denní směna</button></header>
<main id="obsah"${o.palivo ? ` data-palivo="${o.palivo}"` : ''}>
${o.drobky ? `<nav class="drobky" aria-label="Drobečková navigace"><ol>${o.drobky.map((d, i) => `<li>${d[1] != null ? `<a href="${Z}${d[1]}">${e(d[0])}</a>` : `<span aria-current="page">${e(d[0])}</span>`}</li>`).join('')}</ol></nav>` : ''}
${o.obsah}
</main>
<footer class="pata"><p class="znak">${ZNAK}Dozorna</p><div><p>Živá výroba na mapě se obnovuje sama, výkony a emise jsou z úředních přehledů. Zdroje jsou u každé elektrárny a na stránce <a href="${Z}o-webu/">O webu</a>.</p>${PATA_ODK}</div></footer>
<script defer src="${Z}${F.str}"></script>
</body>
</html>
`;
const drobLd = d => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: d.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], ...(x[1] != null && OSTRY ? { item: abs(x[1]) } : {}) })) });

// --- portál --------------------------------------------------------------------
html = html.replace(/<head>[\s\S]*?<\/head>/, () => {
  const t = html.match(/<title>(.*?)<\/title>/)[1], p = html.match(/<meta name="description" content="(.*?)">/)[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  if (OSTRY) { ld[0].url = ADR + '/'; ld[1].url = ADR + '/#data'; }
  ld[2].itemListElement.forEach(x => { const m = M.find(y => 'Elektrárna ' + y.nazev === x.item.name); if (m && OSTRY) x.item.url = abs('elektrarny/' + m.id + '/'); });
  if (PROV.nazev) ld[1].creator = { '@type': 'Organization', name: PROV.nazev };
  return '<head>\n' + hlava({ titul: t, popis: p, cesta: '', ld }) + '\n</head>';
});
html = html.replace(/<script src="https:\/\/cdnjs[^>]*><\/script>\s*<script src="https:\/\/cdn\.jsdelivr[^>]*><\/script>/, `<script defer src="${Z}${F.tri}"></script>`).replace(/<script src="[^":]+\.js"><\/script>\s*/g, '').replace('</body>', `<script defer src="${Z}${F.app}"></script>\n</body>`);
html = html.replace(/<td><a href="#([\w-]+)">/g, (_, id) => `<td><a href="${Z}elektrarny/${id}/">`).replace(/(<footer class="pata">[\s\S]*?)(<\/div>\s*<\/footer>)/, (_, a, b) => a + PATA_ODK + b);
zapis('index.html', html);

// --- stránky elektráren ----------------------------------------------------------
const cesty = [['', null]];
const radek = m => `<tr><td><a href="${Z}elektrarny/${m.id}/">${e(m.nazev)}</a></td><td>${ST[stav(m)]}</td><td class="c">${vyk(m) ? cz(vyk(m)) : 'neznámý'}</td><td>${e(m.kde)}</td><td>${e(m.provozovatel)}</td></tr>`;
const tabulka = l => `<div class="posuv"><table><thead><tr><th scope="col">Název</th><th scope="col">Stav</th><th scope="col" class="c">Výkon v MW</th><th scope="col">Kde</th><th scope="col">Provozovatel</th></tr></thead><tbody>${[...l].sort((a, b) => (stav(b) === 'provoz') - (stav(a) === 'provoz') || vyk(b) - vyk(a)).map(radek).join('')}</tbody></table></div>`;
function blok(m, b) {
  const p = [];
  if (b.vyrobaRok) p.push('V roce 2026 vyrobil ' + cz(b.vyrobaRok / 1000, 0) + ' GWh.');
  if (b.pozn) p.push(b.pozn);
  return `<li data-stav="${b.stav}"><span class="kontrolka" aria-hidden="true"></span><div><p class="r"><strong>${e(b.nazev || (m.jednotka || 'Blok') + ' ' + b.c)}</strong><span class="st">${ST[b.stav]}</span><span class="hod">${b.instal == null ? 'výkon neznámý' : cz(b.instal) + ' MW'}</span></p>${p.length ? `<p class="pozn">${e(p.join(' '))}</p>` : ''}</div></li>`;
}
function emise(m) {
  const x = E.mista[m.id]; if (!x) return '';
  let i = x.e.length - 1; while (i > 0 && x.e[i] == null) i--;
  const max = Math.max(...x.e.map(v => v || 0)), R = E.roky[0], zm = x.e[0] && i ? ` Proti roku ${R} je to o ${cz(Math.abs(1 - x.e[i] / x.e[0]) * 100, 0)} % ${x.e[i] < x.e[0] ? 'méně' : 'více'}.` : '';
  return `<section><h2>Emise CO₂</h2><div class="k-emise"><p><b>${tuny(x.e[i])}</b> CO₂ v roce ${R + i}.${zm}</p><div class="roky" role="img" aria-label="Emise v letech ${R} až ${E.roky[1]}">${x.e.map((v, k) => `<i style="--v:${(v / max || 0).toFixed(3)}" title="${R + k}: ${v == null ? 'bez údaje' : tuny(v)}"></i>`).join('')}</div><p class="roky-p"><span>${R}</span><span>${E.roky[1]}</span></p><p class="pozn">${x.pozn ? e(x.pozn) + ' ' : ''}Ověřené emise z <a href="https://climate.ec.europa.eu/eu-action/eu-emissions-trading-system-eu-ets/union-registry_en" rel="noopener">evropského registru povolenek</a>, včetně výroby tepla.</p></div></section>`;
}
for (const m of M) {
  const d = DRUH[m.palivo], s = stav(m), v = vyk(m), f = FOTO[m.id] || [], po = poradi[m.id], cesta = 'elektrarny/' + m.id + '/';
  const drob = [['Mapa', ''], [d[1], d[0] + '/'], [m.nazev, null]], blizko = M.filter(x => x !== m).map(x => [km(m, x), x]).sort((a, b) => a[0] - b[0]).slice(0, 5);
  const vt = s === 'provoz' || s === 'odstavka' ? 'instalovaný výkon' : s === 'ukonceno' ? 'původní výkon, elektrárna už neběží' : 'plánovaný výkon';
  const popis = (m.nazev + ': ' + m.typ + (v ? ', ' + cz(v) + ' MW' : '') + ', ' + ST[s] + '. ' + m.shrnuti).replace(/\u00a0/g, ' ');
  const ld = [drobLd(drob), { '@context': 'https://schema.org', '@type': 'Place', name: m.nazev, description: m.shrnuti, geo: { '@type': 'GeoCoordinates', latitude: m.lat, longitude: m.lon }, address: { '@type': 'PostalAddress', addressCountry: 'CZ', addressRegion: m.kde.split(',')[0] }, ...(OSTRY ? { url: abs(cesta) } : {}), ...(f.length ? { photo: f.map(x => ({ '@type': 'ImageObject', contentUrl: (OSTRY ? ADR + '/' : Z) + x.src, creditText: x.autor + ', Wikimedia Commons', creator: { '@type': 'Person', name: x.autor }, copyrightNotice: x.autor + ', ' + x.lic, acquireLicensePage: x.str })) } : {}) }];
  zapis(cesta + 'index.html', stranka({
    titul: `${m.nazev}: ${d[2]}${v ? ', ' + cz(v).replace(/\u00a0/g, ' ') + ' MW' : ''} | Dozorna`, popis: popis.length > 158 ? popis.slice(0, 155).replace(/\s\S*$/, '') + '…' : popis, cesta, ld, drobky: drob, palivo: m.palivo, cast: 'el', obr: f.length ? f[0].src : null,
    obsah: `<div class="hero-m"><div><div class="hl">${ikona(m.palivo, s)}<div><h1>${e(m.nazev)}</h1><p>${e(m.typ)}, ${ST[s]}</p></div></div>
<p class="velke"><strong>${v ? cz(v) : '?'}</strong><span>${v ? 'MW, ' + vt : 'výkon tohoto místa není zveřejněný'}</span></p>
<p class="uvodni">${e(m.shrnuti)}${po && po[1] > 1 ? ` Výkonem je ${po[0] === 1 ? 'na prvním' : 'na ' + po[0] + '.'} místě ${[2, 3, 4, 6, 7].includes(po[1]) ? 'ze' : 'z'} ${po[1]} sledovaných ${GEN[m.palivo]} v provozu.` : ''}</p>
<p class="tlac"><a class="tl" href="${Z}#${m.id}">Ukázat 3D model na mapě</a></p></div>
${f.length ? (() => { const r = rozmery(f[0].src); return `<figure class="hlavni"><img src="${Z}${f[0].src}" alt="${e(m.nazev + ': ' + f[0].popis)}" width="${r[0]}" height="${r[1]}" fetchpriority="high"><figcaption>${e(f[0].popis)}. Foto <a href="${e(f[0].str)}" rel="noopener">${e(f[0].autor)}</a>, ${e(f[0].lic)}</figcaption></figure>`; })() : mapka([m])}</div>
<div class="sloupce"><div>
<section><h2>${m.bloky.length > 1 ? 'Jednotlivé části' : 'Výkon a provoz'}</h2><ol class="bloky">${m.bloky.map(b => blok(m, b)).join('')}</ol></section>
${emise(m)}
${f.length > 1 ? `<section><h2>Další fotografie</h2><div class="galerie">${f.slice(1).map(x => { const r = rozmery(x.src); return `<figure><img src="${Z}${x.src}" alt="${e(m.nazev + ': ' + x.popis)}" width="${r[0]}" height="${r[1]}" loading="lazy"><figcaption>${e(x.popis)}. Foto <a href="${e(x.str)}" rel="noopener">${e(x.autor)}</a>, ${e(x.lic)}</figcaption></figure>`; }).join('')}</div></section>` : ''}
</div><div>
<section><h2>Základní údaje</h2><dl>${[['Kde', m.kde], ['Provozovatel', m.provozovatel], ['Souřadnice', cz(m.lat, m.presnaPoloha ? 4 : 2) + ' N, ' + cz(m.lon, m.presnaPoloha ? 4 : 2) + ' E' + (m.presnaPoloha ? '' : ' (přibližně)')], ...m.fakta].map(x => `<dt>${e(x[0])}</dt><dd>${e(x[1])}</dd>`).join('')}</dl></section>
${f.length ? `<section><h2>Poloha</h2>${mapka([m])}</section>` : ''}
<section><h2>Nejblíž odsud</h2><ul class="blizko">${blizko.map(([q, x]) => `<li>${ikona(x.palivo, stav(x))}<a href="${Z}elektrarny/${x.id}/">${e(x.nazev)}</a><span>${DRUH[x.palivo][2]}</span><b>${cz(q, 0)} km</b></li>`).join('')}</ul></section>
<section><h2>Zdroje</h2><ul class="zdroje">${m.zdroje.map(z => `<li><a href="${e(z.u)}" rel="noopener">${e(z.t)}</a></li>`).join('')}</ul></section>
</div></div>` }));
  cesty.push([cesta, f]);
}

// --- druhy, seznam, o webu, 404 -----------------------------------------------------
for (const p of PAL) {
  const d = DRUH[p.id], l = M.filter(m => m.palivo === p.id), j = l.filter(m => stav(m) === 'provoz'), nej = [...j].sort((a, b) => vyk(b) - vyk(a))[0], em = j.reduce((s, m) => s + ((E.mista[m.id] || { e: [0] }).e.slice(-1)[0] || 0), 0), drob = [['Mapa', ''], [d[1], null]];
  const veta = `V provozu ${j.length === 1 ? 'je 1 místo' : j.length < 5 ? 'jsou ' + j.length + ' místa' : 'je ' + j.length + ' míst'}, dohromady ${cz(j.reduce((s, m) => s + vyk(m), 0), 0)} MW. Největší je ${nej.nazev} s ${cz(vyk(nej))} MW.${em > 1e5 ? ` V roce 2025 vypustila tato místa ${tuny(em)} CO₂.` : ''}`;
  zapis(d[0] + '/index.html', stranka({ titul: `${d[1]} v Česku: mapa a seznam | Dozorna`, popis: `${d[1]} v Česku na mapě a v tabulce. ${veta}`.replace(/\u00a0/g, ' ').slice(0, 158), cesta: d[0] + '/', drobky: drob, palivo: p.id, cast: 'el', ld: [drobLd(drob), { '@context': 'https://schema.org', '@type': 'ItemList', name: d[1] + ' v Česku', numberOfItems: l.length, itemListElement: [...l].sort((a, b) => vyk(b) - vyk(a)).map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: m.nazev, ...(OSTRY ? { url: abs('elektrarny/' + m.id + '/') } : {}) })) }],
    obsah: `<div class="hero-m"><div><div class="hl">${ikona(p.id)}<div><h1>${d[1]} v Česku</h1></div></div><p class="uvodni">${e(d[3])}</p><p>${e(veta)}${typeof p.od === 'number' ? ` Zařazujeme zdroje od ${p.od} MW.` : ''}</p></div>${mapka(l)}</div><section><h2>Seznam míst</h2>${tabulka(l)}</section>` }));
  cesty.push([d[0] + '/', null]);
}
const drobE = [['Mapa', ''], ['Všechny elektrárny', null]];
zapis('elektrarny/index.html', stranka({ titul: 'Seznam elektráren v Česku podle druhu a výkonu | Dozorna', popis: `Všech ${M.length} sledovaných míst: jaderné, uhelné, plynové, vodní, solární a větrné elektrárny, teplárny, biomasa, baterie a spalovny s výkonem a stavem.`, cesta: 'elektrarny/', drobky: drobE, cast: 'el', ld: [drobLd(drobE)],
  obsah: `<div class="hero-m"><div><h1>Elektrárny v Česku</h1><p class="uvodni">${M.length} míst, která vyrábějí elektřinu, chystají se, skončila, nebo nikdy nevznikla.</p></div>${mapka(M)}</div>${PAL.map(p => `<section><h2><a href="${Z}${DRUH[p.id][0]}/">${DRUH[p.id][1]}</a></h2>${tabulka(M.filter(m => m.palivo === p.id))}</section>`).join('')}` }));
const zdr = fs.readFileSync('index.html', 'utf8').match(/<div class="zdroje-t">[\s\S]*?<\/table><\/div>/)[0].replace(/<h3[^>]*>.*?<\/h3>/, ''), drobO = [['Mapa', ''], ['O webu', null]];
zapis('o-webu/index.html', stranka({ titul: 'O webu, zdroje dat a soukromí | Dozorna', popis: 'Odkud jsou data o českých elektrárnách, jak jsou přesná, kdo web provozuje a co web ví o návštěvnících.', cesta: 'o-webu/', drobky: drobO, ld: [drobLd(drobO)],
  obsah: `<h1>O webu</h1><p class="uvodni">Dozorna ukazuje české elektrárny na mapě, jejich výkon, výrobu a emise. Výroba, spotřeba, toky a cena se obnovují několikrát za hodinu, grafy ukazují celý prosinec 2026.</p>
${PROV.nazev ? `<section><h2>Provozovatel</h2><p>${[PROV.nazev, PROV.ico && 'IČO ' + PROV.ico, PROV.sidlo].filter(Boolean).map(e).join(', ')}${PROV.email ? `. Napište na <a href="mailto:${e(PROV.email)}">${e(PROV.email)}</a>` : ''}.</p></section>` : ''}
<section><h2>Zdroje dat</h2>${zdr}</div></section>
<section><h2>Jak přesná jsou čísla</h2><p>Instalované výkony vycházejí z licencí ERÚ a místy se liší od čísel provozovatelů. 3D modely Temelína, Dukovan a vodních elektráren sledují skutečné stavby, ostatní jsou typové. Rychlost vrtulí a množství páry na mapě ukazují vytížení celého druhu zdroje, ne jednotlivé elektrárny.</p></section>
<section><h2>Soukromí</h2><p>Web nepoužívá cookies, měření návštěvnosti ani reklamu. V prohlížeči si pamatuje jen zvolený vzhled a druh mapy, tyto údaje nikam neodesílá. Písma i skripty jsou uložené přímo tady. Když u kamery zapnete živý obraz, načte se snímek ze serveru Českého hydrometeorologického ústavu, který tak uvidí vaši IP adresu.</p></section>
<section><h2>Fotografie</h2><p>Fotografie jsou z Wikimedia Commons, některé jsou zmenšené. Každá zůstává pod licencí svého autora.</p><ul class="zdroje">${Object.keys(FOTO).map(id => FOTO[id].map(x => `<li>${e(M.find(m => m.id === id).nazev)}, ${e(x.popis.charAt(0).toLowerCase() + x.popis.slice(1))}: <a href="${e(x.str)}" rel="noopener">${e(x.autor)}</a>, ${e(x.lic)}</li>`).join('')).join('')}</ul></section>
<section><h2>Použitý software</h2><p>3D zobrazení: <a href="https://threejs.org/" rel="noopener">three.js</a>, licence MIT. Písmo: <a href="https://github.com/lettersoup/Sofia-Sans" rel="noopener">Sofia Sans</a>, licence SIL OFL 1.1.</p></section>` }));
cesty.push(['elektrarny/', null], ['o-webu/', null]);
zapis('404.html', stranka({ titul: 'Stránka nenalezena | Dozorna', popis: 'Tahle stránka tu není.', cesta: '404.html', robots: 'noindex', obsah: `<h1>Tady je vypnuto</h1><p class="uvodni">Stránka, kterou hledáte, tu není. Možná se přejmenovala nebo je v odkazu překlep.</p><p class="tlac"><a class="tl" href="${Z}">Zpět na mapu</a> <a class="tl vedl" href="${Z}elektrarny/">Seznam elektráren</a></p>` }));

// --- pro vyhledávače a server ---------------------------------------------------------
if (OSTRY) zapis('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${cesty.map(([c, f]) => `<url><loc>${abs(c)}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>${(f || []).map(x => `<image:image><image:loc>${abs(x.src)}</image:loc></image:image>`).join('')}</url>`).join('\n')}\n</urlset>\n`);
zapis('robots.txt', INDEX ? `User-agent: *\nAllow: /\n\nSitemap: ${abs('sitemap.xml')}\n` : 'User-agent: *\nDisallow: /\n');
const HL = [['Content-Security-Policy', csp + "; frame-ancestors 'self'"], ['X-Content-Type-Options', 'nosniff'], ['Referrer-Policy', 'strict-origin-when-cross-origin'], ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'], ...(INDEX ? [] : [['X-Robots-Tag', 'noindex, nofollow']])];
zapis('.htaccess', `# Apache (Webglobe a podobně)\nOptions -Indexes\nErrorDocument 404 ${Z}404.html\nAddType font/woff2 .woff2\nAddType application/manifest+json .webmanifest\n<IfModule mod_headers.c>\n${HL.map(h => `  Header always set ${h[0]} "${h[1]}"`).join('\n')}\n  <FilesMatch "\\.[0-9a-f]{10}\\.(js|css)$|\\.woff2$">\n    Header set Cache-Control "public, max-age=31536000, immutable"\n  </FilesMatch>\n  <FilesMatch "\\.(jpg|png|svg|mp4)$">\n    Header set Cache-Control "public, max-age=2592000"\n  </FilesMatch>\n  <FilesMatch "^zive\\.json$">\n    Header set Cache-Control "no-cache"\n  </FilesMatch>\n  <FilesMatch "\\.(html|xml|txt)$">\n    Header set Cache-Control "public, max-age=600"\n  </FilesMatch>\n</IfModule>\n<IfModule mod_deflate.c>\n  AddOutputFilterByType DEFLATE text/html text/css application/javascript text/javascript image/svg+xml application/xml application/manifest+json\n</IfModule>\n`);
zapis('_headers', `# Cloudflare Pages, Netlify\n/*\n${HL.map(h => `  ${h[0]}: ${h[1]}`).join('\n')}\n${[F.app, F.tri, F.css, F.str, 'pisma/*'].map(f => `/${f}\n  Cache-Control: public, max-age=31536000, immutable`).join('\n')}\n`);
console.log(cesty.length + 1, 'stránek;', OSTRY ? 'adresa ' + ADR + (INDEX ? '' : ' (noindex)') : 'ZKUŠEBNÍ verze bez adresy (noindex), doplňte "adresa" v nastroje/web.json');
if (!PROV.nazev) console.log('Chybí provozovatel v nastroje/web.json, na stránce O webu se neukáže.');
