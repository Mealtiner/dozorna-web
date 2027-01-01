// Řízení portálu: časová osa a přístroje, přepínání map, filtr, hledání, průvodce, kamery, směna.
(function () {
  'use strict';
  var c = D.cislo, $ = D.$, esc = D.esc, S = D.S, N = D.N;

  // --- ručkové přístroje -----------------------------------------------------
  var PR = [
    { id: 'vyroba', nazev: 'Výroba', jed: 'GW', od: 0, do: 12, v: function (h) { return D.sada().celkem[h] / 1000; } },
    { id: 'spotreba', nazev: 'Spotřeba', jed: 'GW', od: 0, do: 12, v: function (h) { return D.sada().spotreba[h] / 1000; } },
    { id: 'vymena', nazev: 'Vývoz', jed: 'GW', od: -1.5, do: 3.5, v: function (h) { return -D.sada().saldo[h] / 1000; } },
    { id: 'cena', nazev: 'Cena', jed: 'EUR/MWh', od: 0, do: 900, des: 0, v: function (h) { return D.sada().cena[h]; } }
  ];
  function ciferniky() { PR[3].do = S.sada === 'zive' ? 300 : 900; $('pristroje').innerHTML = PR.map(function (p) {
    var r = 70, s = '';
    for (var i = 0; i <= 20; i++) { var u = Math.PI + i / 20 * Math.PI / 2, d = i % 5 ? 5 : 10; s += '<path d="M' + (88 + Math.cos(u) * r).toFixed(1) + ' ' + (88 + Math.sin(u) * r).toFixed(1) + 'L' + (88 + Math.cos(u) * (r - d)).toFixed(1) + ' ' + (88 + Math.sin(u) * (r - d)).toFixed(1) + '"/>'; }
    var pop = [0, 10, 20].map(function (i) { var u = Math.PI + i / 20 * Math.PI / 2, v = p.od + (p.do - p.od) * i / 20; return '<text x="' + (88 + Math.cos(u) * 50 + (i ? 0 : 2)).toFixed(1) + '" y="' + (88 + Math.sin(u) * 50 + 3).toFixed(1) + '">' + c(v) + '</text>'; }).join('');
    return '<div class="pristroj" id="pr-' + p.id + '"><svg viewBox="0 0 100 100" aria-hidden="true"><rect class="sklo" x="2" y="2" width="96" height="96"/><path class="obl" d="M18 88A70 70 0 0 1 88 18"/><g class="rysky">' + s + '</g>' + pop + '<g class="ruc"><path d="M88 88L22 87.2V88.8Z"/></g><circle class="os" cx="88" cy="88" r="7"/></svg><p><span>' + p.nazev + '</span><strong></strong><em>' + p.jed + '</em></p></div>';
  }).join(''); }
  ciferniky();
  function pristroje(h) {
    PR.forEach(function (p) {
      var v = p.v(h), e = $('pr-' + p.id); if (v == null) { e.querySelector('strong').textContent = '–'; return; } var f = Math.max(-0.03, Math.min(1.03, (v - p.od) / (p.do - p.od)));
      e.querySelector('.ruc').style.transform = 'rotate(' + (f * 90).toFixed(1) + 'deg)';
      if (p.id === 'vymena') e.querySelector('span').textContent = v >= 0 ? 'Vývoz' : 'Dovoz';
      e.querySelector('strong').textContent = c(Math.abs(v), p.des != null ? p.des : 1);
    });
  }
  // sloupce kontrolek podle zdrojů
  var MAXZ = 6000, DILKU = 24;
  $('kontrolky').innerHTML = D.ZDROJE.map(function (z) { return '<li data-palivo="' + z.id + '"><span>' + z.nazev + '</span><i>' + new Array(DILKU + 1).join('<u></u>') + '</i><b></b></li>'; }).join('');
  var KR = Array.from($('kontrolky').children);
  function kontrolky(h) { D.ZDROJE.forEach(function (z, i) { var v = D.sada().rady[z.id][h], n = v > 20 ? Math.max(1, Math.round(v / MAXZ * DILKU)) : 0; if (KR[i].n !== n) { KR[i].n = n; Array.from(KR[i].querySelectorAll('u')).forEach(function (u, k) { u.className = k < n ? 'sv' : ''; }); } KR[i].querySelector('b').textContent = c(v); }); }

  // --- časová osa --------------------------------------------------------------
  // Dvě sady: prosinec 2026 po hodinách a živá data po čtvrthodinách. Osa, přístroje, mapa i hranice jedou podle té zvolené.
  var os = $('osa'), max = 12000, NAD = { zive: 'Přehrát dva dny', prosinec: 'Přehrát prosinec' };
  function dve(x) { return ('0' + x).slice(-2); }
  function kresliOsu() {
    var z = D.sada(), n = z.n, a = 'M0 60', b = '', noc = '', od = null, i, kr = S.sada === 'prosinec' ? 2 : 1, dny = '';
    for (i = 0; i < n; i += kr) { a += 'L' + i + ' ' + (60 - z.celkem[i] / max * 56).toFixed(1); b += (i ? 'L' : 'M') + i + ' ' + (60 - z.spotreba[i] / max * 56).toFixed(1); }
    for (i = 0; i <= n; i++) { var t = i < n ? D.ted(i) : null, tma = t && (t.hod < 8 || t.hod >= 16); if (tma && od == null) od = i; if (!tma && od != null) { noc += 'M' + od + ' 0H' + i + 'V60H' + od + 'Z'; od = null; } }
    $('osa-graf').setAttribute('viewBox', '0 0 ' + (n - 1) + ' 60');
    $('osa-graf').innerHTML = '<path class="noc" d="' + noc + '"/><path class="pl" d="' + a + 'L' + (n - 1) + ' 60Z"/><path class="sp" d="' + b + '"/>';
    if (S.sada === 'prosinec') dny = [1, 6, 11, 16, 21, 26, 30].map(function (d) { return [(d - 1) * 24, d + '. 12.']; });
    else { dny = []; for (i = 0; i < n; i++) { var q = D.ted(i); if (q.min === 0 && q.hod % 6 === 0 && (i < n - 8 || i === n - 1)) dny.push([i, q.hod === 0 ? q.den + '. ' + q.mes + '.' : q.hod + '.00']); } var p = D.ted(n - 1); dny.push([n - 1, p.hod + '.' + dve(p.min)]); }
    $('osa-dny').innerHTML = dny.map(function (d) { return '<span style="left:' + (d[0] / (n - 1) * 100).toFixed(2) + '%">' + d[1] + '</span>'; }).join('');
    os.max = n - 1;
  }
  function cerstve() { var z = D.sady.zive; return z ? Date.now() / 1000 - (z.od + (z.n - 1) * z.krok) : Infinity; }
  function cas(h) {
    var d = D.ted(h), n = D.sada().n;
    $('hodiny').innerHTML = '<b>' + dve(d.hod) + '.' + dve(d.min) + '</b><span>' + d.tyden + ' ' + d.den + '. ' + d.mes + '. ' + d.rok + '</span>';
    os.value = h; os.setAttribute('aria-valuetext', d.den + '. ' + d.mes + '. ' + d.hod + '.' + dve(d.min)); os.parentNode.style.setProperty('--p', (h / (n - 1) * 100).toFixed(2) + '%');
    pristroje(h); kontrolky(h); veta(h);
    document.documentElement.style.setProperty('--noc', (1 - window.JE3D.den(D.hodina(h))).toFixed(2));
  }
  function veta(h) {
    var sd = D.sada(), z = D.ZDROJE.slice().sort(function (a, b) { return sd.rady[b.id][h] - sd.rady[a.id][h]; }), s = sd.saldo[h], v = sd.celkem[h], nom = { jadro: 'jádro', uhli: 'uhlí', plyn: 'plyn', voda: 'voda', slunce: 'slunce', vitr: 'vítr', ostatni: 'ostatní zdroje' }, d = D.ted(h), nyni = S.sada === 'zive' && h === sd.n - 1 && cerstve() < 7200;
    function pod(x) { return nom[x.id] + ' (' + Math.round(sd.rady[x.id][h] / v * 100) + '\u00a0%)'; }
    $('veta').textContent = (nyni ? 'Právě teď dává nejvíc ' : d.den + '. ' + d.mes + '. v ' + d.hod + '.' + dve(d.min) + ' dávalo nejvíc ') + pod(z[0]) + ' a ' + pod(z[1]) + '. Česko ' + (s < 0 ? (nyni ? 'vyváží ' : 'vyváželo ') : (nyni ? 'dováží ' : 'dováželo ')) + c(Math.abs(s)) + '\u00a0MW.';
  }
  os.addEventListener('input', function () { stop(); D.nastavCas(+os.value); });
  var tik = null, rych = 1;
  function stop() { $('hraj').querySelector('span').textContent = NAD[S.sada]; if (!tik) return; clearInterval(tik); tik = null; S.hraje = false; $('hraj').setAttribute('aria-pressed', 'false'); }
  function hraj() { if (S.h >= D.sada().n - 1) D.nastavCas(0); S.hraje = true; $('hraj').setAttribute('aria-pressed', 'true'); $('hraj').querySelector('span').textContent = 'Zastavit'; clearInterval(tik); tik = setInterval(function () { if (S.h >= D.sada().n - 1) return stop(); D.nastavCas(S.h + 1); }, 260 / rych); }
  $('hraj').addEventListener('click', function () { if (tik) stop(); else hraj(); });
  $('rychlost').addEventListener('click', function () { rych = rych === 1 ? 3 : rych === 3 ? 8 : 1; this.textContent = rych + '×'; if (tik) hraj(); });
  document.querySelectorAll('[data-skok]').forEach(function (b) { b.addEventListener('click', function () { stop(); var x = b.dataset.skok; D.naProsinec(x === 'max' ? D.CELKEM.indexOf(Math.max.apply(null, D.CELKEM)) : x === 'cena' ? D.CAS.cena.indexOf(Math.max.apply(null, D.CAS.cena)) : x === 'dovoz' ? D.CAS.saldo.indexOf(Math.max.apply(null, D.CAS.saldo)) : N - 1); }); });
  D.on('cas', cas);
  D.on('sada', function (id) {
    stop(); sahl = true; $('hraj').querySelector('span').textContent = NAD[id]; $('skoky').hidden = id !== 'prosinec';
    $('sada').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.h === id); });
    ciferniky(); kresliOsu(); stavDat();
  });
  $('sada').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && !b.disabled && b.dataset.h !== S.sada) D.prepni(b.dataset.h); });

  // --- živá data: soubor zive.json vedle stránky, jinak snímek zabalený ve stránce ---
  var sahl = false;
  function stavDat() {
    var z = D.sady.zive, b = $('sada').firstElementChild, s = cerstve(), zivo = s < 7200, t;
    b.disabled = !z; b.classList.toggle('zivo', zivo); b.querySelector('span').textContent = zivo || !z ? 'Živě' : 'Poslední data';
    if (S.sada !== 'zive' || !z) { $('stav-dat').textContent = z && !zivo ? '' : ''; return; }
    t = D.ted(z.n - 1); s = Math.round(s / 60);
    $('stav-dat').textContent = zivo ? 'Poslední měření před ' + Math.max(1, s) + ' min, obnovuje se samo.' : 'Snímek z ' + t.den + '. ' + t.mes + '. ' + t.rok + ' v ' + t.hod + '.' + dve(t.min) + ', sám se neobnovuje.';
  }
  function prijmi(z, prvni) {
    var naKonci = S.sada === 'zive' && S.h === D.sada().n - 1, stara = S.h; D.nactiZive(z);
    if (S.sada === 'zive') { kresliOsu(); D.prepni('zive', naKonci ? z.n - 1 : Math.min(stara, z.n - 1)); } else if (prvni && !sahl && !S.hraje && !location.hash && cerstve() < 7200) D.prepni('zive');
    stavDat();
  }
  function stahni(prvni) { return fetch((window.JE_WEB || '') + 'zive.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (z) { prijmi(z, prvni); return true; }).catch(function () { if (prvni && window.JE_ZIVE) prijmi(window.JE_ZIVE, false); return false; }); }
  stahni(true).then(function (jde) { if (jde) setInterval(function () { if (!document.hidden) stahni(false); }, 3e5); setInterval(stavDat, 6e4); });

  // --- mapy ----------------------------------------------------------------------
  var druh = '3d';
  function mapa(d) {
    druh = d; $('m3d').hidden = d !== '3d'; $('m2d').hidden = d !== '2d';
    document.querySelectorAll('.jen3d').forEach(function (b) { b.hidden = d !== '3d'; }); document.querySelectorAll('#mapa-druh button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.h === d); });
    if (d === '3d') { try { window.MAPA3D.start($('m3d')); } catch (e) { $('m3d-chyba').hidden = false; return mapa('2d'); } }
    else { window.MAPA2D.start($('m2d-svg')); if (S.vybrane) window.MAPA2D.doleti(S.vybrane); else window.MAPA2D.cela(true); }
    try { localStorage.setItem('je-mapa', d); } catch (e) {}
  }
  D.volba('mapa-druh', mapa);
  // vrstvy: CO₂ a menší zdroje se střídají, síť jde zapnout ke všemu
  S.emise = S.male = S.sit = false; S.maleDruh = 0;
  var DM = ['slunce', 'voda', 'vitr', 'bioplyn', 'plyn'], DN = ['slunečních elektráren', 'malých vodních elektráren', 'menších větrných parků', 'bioplynových stanic', 'plynových motorů a kogenerací'];
  function vrstvy() {
    $('mapa-emise').setAttribute('aria-pressed', S.emise); $('v-male').setAttribute('aria-pressed', S.male); $('v-sit').setAttribute('aria-pressed', S.sit);
    $('mapa-emise-klic').hidden = !S.emise; $('klic-male').hidden = !S.male; $('klic-sit').hidden = !S.sit;
    var m = window.JE_VYROBNY.male[DM[S.maleDruh]]; $('male-text').textContent = c(m[0]) + ' ' + DN[S.maleDruh] + ', dohromady ' + c(m[1], 0) + ' MW. Jedno políčko je zhruba 7 × 7 km.'; $('klic-male').dataset.palivo = DM[S.maleDruh] === 'bioplyn' ? 'biomasa' : DM[S.maleDruh];
    document.body.classList.toggle('s-vrstvou', S.emise || S.male || S.sit); D.emit('vrstvy');
  }
  $('mapa-emise').addEventListener('click', function () { S.emise = !S.emise; S.male = false; if (S.emise && S.vybrane) D.vyber(null); vrstvy(); });
  $('v-male').addEventListener('click', function () { S.male = !S.male; S.emise = false; if (S.male && S.vybrane) D.vyber(null); vrstvy(); });
  $('v-sit').addEventListener('click', function () { S.sit = !S.sit; vrstvy(); });
  D.volba('male-druh', function (h) { S.maleDruh = +h; vrstvy(); });
  $('z-vlevo').addEventListener('click', function () { M().otoc(0.4); }); $('z-vpravo').addEventListener('click', function () { M().otoc(-0.4); });
  D.on('vyber', function (e) { if (!e.m) M().cela(); });      // po zavření karty zpět na celé Česko
  function M() { return druh === '3d' ? window.MAPA3D : window.MAPA2D; }
  $('z-plus').addEventListener('click', function () { M().zoom(0.62); }); $('z-minus').addEventListener('click', function () { M().zoom(1.6); });
  $('z-cela').addEventListener('click', function () { if (S.vybrane) D.vyber(null); M().cela(); });
  $('cela-obr').addEventListener('click', function () { var s = $('scena'); if (document.fullscreenElement) document.exitFullscreen(); else if (s.requestFullscreen) s.requestFullscreen().catch(function () {}); });
  if (!document.fullscreenEnabled) $('cela-obr').hidden = true;
  var kol; D.on('kolecko', function (co) { var n = $('napoveda-kolo'); n.textContent = co === 'prst' ? 'Mapu posunete a přiblížíte dvěma prsty' : 'Mapu přiblížíte s klávesou Ctrl nebo ⌘, tažením ji posunete'; n.classList.add('ven'); clearTimeout(kol); kol = setTimeout(function () { n.classList.remove('ven'); }, 1300); });

  // --- filtr druhů -----------------------------------------------------------------
  $('filtr').innerHTML = D.PALIVA.map(function (p) { return '<button type="button" data-palivo="' + p.id + '" aria-pressed="true" title="Klik ukáže jen tento druh, další klik vrátí všechny">' + D.ikona(p.id) + '<span>' + (p.kratce || p.nazev) + '</span><em>' + D.MISTA.filter(function (m) { return m.palivo === p.id; }).length + '</em></button>'; }).join('');
  $('filtr').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var id = b.dataset.palivo, vse = D.PALIVA.every(function (p) { return S.druhy[p.id]; }), sam = S.druhy[id] && D.PALIVA.filter(function (p) { return S.druhy[p.id]; }).length === 1;
    D.PALIVA.forEach(function (p) { if (vse) S.druhy[p.id] = p.id === id; else if (sam) S.druhy[p.id] = true; });
    if (!vse && !sam) S.druhy[id] = !S.druhy[id];
    this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', S.druhy[x.dataset.palivo]); });
    if (S.vybrane && !D.vidi(D.podle[S.vybrane])) D.vyber(null);
    D.emit('filtr');
  });

  // --- bublina při najetí na elektrárnu ----------------------------------------------
  D.on('najeti', function (e) {
    if (!e) return D.skryjBub();
    var m = D.podle[e.id], n = D.mereni(m), st = D.stavMista(m), f = (window.JE_FOTO || {})[m.id], v = D.vykon(m);
    D.bublina((f ? '<img src="' + esc(f[0].src) + '" alt="">' : '') + '<strong data-palivo="' + m.palivo + '"><i></i>' + esc(m.nazev) + '</strong><span>' + D.STAVY[st] + '<b>' + (v ? c(v) + ' MW' : '') + '</b></span>' + (n ? '<span>' + '30. 12. jelo na<b>' + Math.round(n.v / n.z * 100) + ' %</b></span>' : '') + (D.emise(m) != null ? '<span>CO₂ za rok 2025<b>' + D.tuny(D.emise(m)) + '</b></span>' : ''), { clientX: e.x, clientY: e.y });
  });

  // --- hledání ---------------------------------------------------------------------
  var q = $('hledej'), vy = $('hledej-vys'), akt = -1;
  function hledej() {
    var t = D.bez(q.value.trim()); akt = -1; q.setAttribute('aria-expanded', !!t);
    if (!t) { vy.hidden = true; return; }
    var r = D.MISTA.map(function (m) { var n = D.bez(m.nazev), i = n.indexOf(t); return { m: m, s: i === 0 ? 0 : i > 0 ? 1 : D.bez(m.kde + ' ' + m.provozovatel + ' ' + m.typ).indexOf(t) >= 0 ? 2 : 9 }; }).filter(function (x) { return x.s < 9; }).sort(function (a, b) { return a.s - b.s || D.vykon(b.m) - D.vykon(a.m); }).slice(0, 8);
    vy.innerHTML = r.length ? r.map(function (x, i) { return '<li role="option" id="hl-' + i + '" data-id="' + x.m.id + '" data-palivo="' + x.m.palivo + '">' + D.ikona(x.m.palivo, D.stavMista(x.m)) + '<b>' + esc(x.m.nazev) + '</b><span>' + c(D.vykon(x.m)) + ' MW</span></li>'; }).join('') : '<li class="nic">Nic jsme nenašli</li>'; vy.hidden = false;
  }
  function jdi(id) { q.value = ''; vy.hidden = true; q.blur(); $('mapa').scrollIntoView({ behavior: D.klid ? 'auto' : 'smooth' }); D.vyber(id, 'hledani'); }
  q.addEventListener('input', hledej);
  q.addEventListener('keydown', function (e) { var l = vy.querySelectorAll('[data-id]'); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); akt = (akt + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % (l.length || 1); l.forEach(function (x, i) { x.setAttribute('aria-selected', i === akt); }); q.setAttribute('aria-activedescendant', 'hl-' + akt); } else if (e.key === 'Enter' && l.length) jdi(l[Math.max(0, akt)].dataset.id); else if (e.key === 'Escape') { q.value = ''; hledej(); q.blur(); } });
  vy.addEventListener('pointerdown', function (e) { var l = e.target.closest('[data-id]'); if (l) { e.preventDefault(); jdi(l.dataset.id); } }); q.addEventListener('blur', function () { vy.hidden = true; });
  addEventListener('keydown', function (e) {
    if (/INPUT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement !== os) return;
    if (e.key === '/') { e.preventDefault(); q.focus(); } else if (e.key === 'Escape' && S.vybrane) { konec(); D.vyber(null); } else if (e.key === ' ' && document.activeElement === document.body) { e.preventDefault(); $('hraj').click(); }
  });

  // --- průvodce -------------------------------------------------------------------------
  var TRASA = [['temelin', 708, 'Největší elektrárna v zemi. Dva bloky dají za rok přes 15 TWh, zhruba pětinu české výroby. Pára z věží je vidět desítky kilometrů daleko.'], ['ledvice', 420, 'Nejmladší uhelný blok. Kotelna je vysoká 145 metrů a nahoře má vyhlídku.'], ['dlouhe-strane', 592, 'Obří baterie z vody. V noci čerpá nahoru, ve špičce pustí vodu dolů o 510 metrů níž.'], ['vte-hamry', 350, 'Jedenadvacet turbín na hřebeni Krušných hor je pořád největší větrný park v Česku.'], ['bess-stonava', 700, 'V areálu bývalého dolu stojí od prosince největší česká baterie.'], ['pve-slavic', 684, 'A tohle nikdy nevzniklo. Slavíč v Beskydech měl být skoro dvakrát silnější než Dlouhé stráně.']], krok = -1;
  function pruvodce(i) {
    krok = i; var p = $('pruvodce'), t = TRASA[i]; stop(); p.hidden = false; document.body.classList.add('s-pruvodcem');
    $('pruv-text').innerHTML = '<b>' + esc(D.podle[t[0]].nazev) + '</b> ' + esc(t[2]); $('pruv-kde').textContent = (i + 1) + ' ze ' + TRASA.length; $('pruv-dal').textContent = i === TRASA.length - 1 ? 'Dokončit' : 'Dál'; $('pruv-zpet').disabled = !i;
    D.PALIVA.forEach(function (x) { S.druhy[x.id] = true; }); $('filtr').querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'true'); }); D.emit('filtr'); D.naProsinec(t[1]); D.vyber(t[0], 'pruvodce');
  }
  function konec() { krok = -1; $('pruvodce').hidden = true; document.body.classList.remove('s-pruvodcem'); }
  $('proved').addEventListener('click', function () { pruvodce(0); }); $('pruv-dal').addEventListener('click', function () { if (krok < TRASA.length - 1) pruvodce(krok + 1); else { konec(); D.vyber(null); M().cela(); } }); $('pruv-zpet').addEventListener('click', function () { if (krok) pruvodce(krok - 1); }); $('pruv-konec').addEventListener('click', function () { konec(); D.vyber(null); M().cela(); });

  // --- kamery ------------------------------------------------------------------------------
  $('kamery-seznam').innerHTML = window.JE_KAMERY.map(D.kamera).join(''); D.oziv($('kamery-seznam'));

  // --- denní a noční směna ---------------------------------------------------------------------
  var kor = document.documentElement;
  function tma() { return kor.dataset.theme ? kor.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
  function smena() { $('smena').textContent = tma() ? 'Noční směna' : 'Denní směna'; }
  $('smena').addEventListener('click', function () { kor.dataset.theme = tma() ? 'light' : 'dark'; try { localStorage.setItem('je-smena', kor.dataset.theme); } catch (e) {} });
  function prebarvi() { smena(); window.MAPA3D.prebarvi(); D.prebarviKartu(); }
  new MutationObserver(prebarvi).observe(kor, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', prebarvi); smena();

  // --- odbočky z přípojnice sepnou, když je oddíl vidět; aktivní položka v nabídce ------------------
  var nav = {}; document.querySelectorAll('.lista nav a').forEach(function (a) { nav[a.hash.slice(1)] = a; });
  var poz = new IntersectionObserver(function (z) { z.forEach(function (e) { e.target.classList.toggle('sepnuto', e.isIntersecting || e.boundingClientRect.top < 0); if (nav[e.target.id] && e.isIntersecting) { Object.keys(nav).forEach(function (k) { nav[k].removeAttribute('aria-current'); }); nav[e.target.id].setAttribute('aria-current', 'true'); } }); }, { rootMargin: '-35% 0px -55% 0px' });
  document.querySelectorAll('main > section[id]').forEach(function (s) { poz.observe(s); });

  // --- adresa #elektrarna ---------------------------------------------------------------------------
  D.on('vyber', function (e) { if (e.m && e.zdroj !== 'pruvodce') konec(); try { history.replaceState(null, '', e.m ? '#' + e.m.id : location.pathname + location.search); } catch (x) {} });
  addEventListener('hashchange', function () { var id = location.hash.slice(1); if (D.podle[id] && id !== S.vybrane) D.vyber(id); });

  // --- start: 30. prosince v poledne, kdy je co vidět ---------------------------------------------------
  kresliOsu(); S.h = 708; cas(708);
  var min = null; try { min = localStorage.getItem('je-mapa'); } catch (e) {}
  mapa(min === '2d' ? '2d' : '3d'); D.emit('cas', 708);
  var id = location.hash.slice(1); if (D.podle[id]) setTimeout(function () { D.vyber(id); }, 500);
})();
