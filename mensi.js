// Všechny licencované výrobny z ERÚ: vrstva menších zdrojů do map, součty a hledání podle obce.
(function () {
  'use strict';
  var V = window.JE_VYROBNY, c = D.cislo, esc = D.esc;
  var JM = { slunce: 'Slunce', voda: 'Voda', vitr: 'Vítr', bioplyn: 'Bioplyn', plyn: 'Plyn a motory', biomasa: 'Biomasa', teplo: 'Ostatní parní', jadro: 'Jádro' }, BARVA = { bioplyn: 'biomasa', teplo: 'teplarna' };
  function vyk(mw) { return mw >= 1 ? c(mw, mw < 100 ? 1 : 0) + '\u00a0MW' : c(mw * 1000, 0) + '\u00a0kW'; }
  // součty: celek a z toho menší, které nemají na mapě vlastní model
  var poradi = V.druhy.slice().sort(function (a, b) { return V.celkem[b][0] - V.celkem[a][0]; }), pocet = D.soucet(poradi, function (d) { return V.celkem[d][0]; }), mw = D.soucet(poradi, function (d) { return V.celkem[d][1]; }), maxMw = Math.max.apply(null, poradi.map(function (d) { return V.celkem[d][1]; }));
  D.$('mensi-uvod').textContent = 'Energetický regulační úřad eviduje k ' + V.datum + ' celkem ' + c(pocet) + ' licencovaných výroben s výkonem ' + c(mw) + ' MW. Naprostou většinu tvoří malé sluneční elektrárny.';
  D.$('mensi-graf').innerHTML = poradi.map(function (d) {
    var a = V.celkem[d], m = V.male[d];
    return '<li data-palivo="' + (BARVA[d] || d) + '"><b>' + JM[d] + '</b><span class="poc">' + c(a[0]) + '</span><span class="tyc"><i style="width:' + (a[1] / maxMw * 100).toFixed(1) + '%"></i><i class="ml" style="width:' + (m[1] / maxMw * 100).toFixed(1) + '%"></i></span><span class="h">' + c(a[1], 0) + ' MW</span></li>';
  }).join('');

  // --- hledání obce -------------------------------------------------------------
  var q = D.$('obec-q'), sez = D.$('obec-sez'), vys = D.$('obec-vys'), O = null, ceka = false;
  function nacti(hotovo) {
    if (O) return hotovo(); if (ceka) return; ceka = true;
    var s = document.createElement('script'); s.src = (window.JE_WEB || '') + 'obce.js';
    s.onload = function () { O = window.JE_OBCE.obce.map(function (o) { return { n: o[0], okr: window.JE_OBCE.okresy[o[1]], lon: o[2], lat: o[3], k: D.bez(o[0]), v: o.slice(4) }; }); ceka = false; hotovo(); };
    s.onerror = function () { ceka = false; vys.textContent = 'Seznam obcí se nepodařilo načíst. Zkuste to prosím znovu.'; };
    document.head.appendChild(s);
  }
  function hledej() {
    var t = D.bez(q.value.trim()); if (t.length < 2 || !O) { sez.hidden = true; return; }
    var r = O.filter(function (o) { return o.k.indexOf(t) === 0; }).concat(O.filter(function (o) { return o.k.indexOf(t) > 0; })).slice(0, 8);
    sez.innerHTML = r.length ? r.map(function (o) { return '<li><button type="button" data-i="' + O.indexOf(o) + '"><b>' + esc(o.n) + '</b> <span>okres ' + esc(o.okr) + '</span></button></li>'; }).join('') : '<li class="nic">Takovou obec v seznamu nemáme.</li>'; sez.hidden = false;
  }
  function ukaz(o) {
    sez.hidden = true; q.value = o.n;
    var r = []; for (var i = 0; i < o.v.length; i += 3) r.push({ d: V.druhy[o.v[i]], n: o.v[i + 1], mw: o.v[i + 2] }); r.sort(function (a, b) { return b.mw - a.mw; });
    var s = D.soucet(r, function (x) { return x.mw; }), n = D.soucet(r, function (x) { return x.n; });
    vys.innerHTML = '<h4>' + esc(o.n) + '</h4>' + (r.length ? '<p>' + c(n) + (n === 1 ? ' výrobna' : n < 5 ? ' výrobny' : ' výroben') + ', dohromady ' + vyk(s) + '.</p><ul>' + r.map(function (x) { return '<li data-palivo="' + (BARVA[x.d] || x.d) + '"><i></i><b>' + JM[x.d] + '</b><span>' + c(x.n) + '×</span><em>' + vyk(x.mw) + '</em></li>'; }).join('') + '</ul>' : '<p>Žádná licencovaná výrobna tu není. Malé střechy do 50 kW licenci nepotřebují, takže v přehledu chybí.</p>') + '<button type="button" class="tl vedl" id="obec-mapa">Ukázat na mapě</button>';
    D.$('obec-mapa').addEventListener('click', function () { D.emit('kam', o); D.$('mapa').scrollIntoView({ behavior: D.klid ? 'auto' : 'smooth' }); });
  }
  q.addEventListener('focus', function () { nacti(hledej); }); q.addEventListener('input', function () { nacti(hledej); });
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var b = sez.querySelector('button'); if (b && !sez.hidden) { e.preventDefault(); ukaz(O[+b.dataset.i]); } } if (e.key === 'Escape') sez.hidden = true; });
  sez.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) ukaz(O[+b.dataset.i]); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.obec')) sez.hidden = true; });
})();
