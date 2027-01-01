// Oddíl Emise: tok od komína po zásuvku, dílky podle elektráren a vývoj od roku 1990.
(function () {
  'use strict';
  var E = window.JE_EMISE, c = D.cislo, esc = D.esc, NS = 'http://www.w3.org/2000/svg';
  function svg(t, a, x) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; return e; }
  var NAZVY = { uhli: 'Uhlí', plyn: 'Plyn', biomasa: 'Biomasa a bioplyn', jadro: 'Jádro', voda: 'Voda', slunce: 'Slunce', vitr: 'Vítr', ostatni: 'Ostatní' }, DRUHY = Object.keys(NAZVY), CIM = { plyn: 'plynem', jadro: 'jádrem', slunce: 'sluncem', vitr: 'větrem' };

  // --- tok emise ← výroba → spotřeba ------------------------------------------
  var T = { rok: 2025, zam: 0, cim: 'vitr', drzi: null }, ukaz = null, prvky = null, beh = 0;
  function stav() {
    var t = E.tok[T.rok], v = {}, o = { vyroba: v, dovoz: t.dovoz, vyvoz: t.vyvoz, spotreba: Object.assign({}, t.spotreba) };
    DRUHY.forEach(function (d) { v[d] = t.vyroba[d]; });
    var kus = v.uhli * T.zam / 100; v.uhli -= kus; v[T.cim] += kus;
    return o;
  }
  function soucet(o) { return Object.keys(o).reduce(function (s, k) { return s + o[k]; }, 0); }
  function emise(v) { var o = {}; DRUHY.forEach(function (d) { o[d] = v[d] * E.koef[d] / 1e6; }); return o; }
  function pasmo(x1, a1, b1, x2, a2, b2) { var m = (x1 + x2) / 2; return 'M' + x1 + ' ' + a1.toFixed(1) + 'C' + m + ' ' + a1.toFixed(1) + ' ' + m + ' ' + a2.toFixed(1) + ' ' + x2 + ' ' + a2.toFixed(1) + 'V' + b2.toFixed(1) + 'C' + m + ' ' + b2.toFixed(1) + ' ' + m + ' ' + b1.toFixed(1) + ' ' + x1 + ' ' + b1.toFixed(1) + 'Z'; }
  function osaP(x1, y1, x2, y2) { var m = (x1 + x2) / 2; return 'M' + x1 + ' ' + y1.toFixed(1) + 'C' + m + ' ' + y1.toFixed(1) + ' ' + m + ' ' + y2.toFixed(1) + ' ' + x2 + ' ' + y2.toFixed(1); }

  function kresliTok(s) {
    var o = D.$('tok-graf'), W = Math.max(820, o.parentNode.clientWidth), H = 640, vy = soucet(s.vyroba), em = emise(s.vyroba), cem = soucet(em), sit = vy + s.dovoz, sp = soucet(s.spotreba), ztr = Math.max(0, sit - s.vyvoz - sp);
    o.setAttribute('viewBox', '0 0 ' + W + ' ' + H); o.setAttribute('width', W); o.setAttribute('height', H);
    var nahore = 58, k = (H - nahore - 9 * 14 - 30) / 101300, ke = 360 / 34.4, xE = 86, xZ = Math.round(W * 0.31), sZ = 158, xS = Math.round(W * 0.63), xC = W - 208;
    if (!prvky || prvky.W !== W) {
      o.textContent = ''; prvky = { W: W, m: {} };
      [['Emise', 0], ['Z čeho se vyrábí', xZ], ['V síti', xS - 12], ['Kam jde', xC]].forEach(function (n) { o.appendChild(svg('text', { x: n[1], y: 20, 'class': 'tok-h' }, n[0])); });
      prvky.souc = {}; [['em', 0], ['vy', xZ], ['si', xS - 12], ['sp', xC]].forEach(function (n) { o.appendChild(prvky.souc[n[0]] = svg('text', { x: n[1], y: 40, 'class': 'tok-s' })); });
    }
    function el(id, tag, trida, druh) { var x = prvky.m[id]; if (!x) { x = prvky.m[id] = svg(tag, { 'class': trida }); if (druh) { x.dataset.palivo = druh; x.dataset.klic = druh; } o.appendChild(x); } return x; }
    function nast(e, a, t) { for (var q in a) e.setAttribute(q, a[q]); if (t != null && e.textContent !== t) e.textContent = t; }
    prvky.souc.em.textContent = c(cem, 1) + ' mil. t CO₂'; prvky.souc.vy.textContent = c(vy / 1000, 1) + ' TWh'; prvky.souc.si.textContent = c(sit / 1000, 1) + ' TWh'; prvky.souc.sp.textContent = c((sp + ztr) / 1000, 1) + ' doma, ' + c(s.vyvoz / 1000, 1) + ' ven';

    var yE = nahore, yZ = nahore, yS = nahore + 40, sy = yS;
    DRUHY.forEach(function (d) {
      var h = Math.max(1, s.vyroba[d] * k), slot = Math.max(h, h < 9 ? 27 : 24), y0 = yZ + (slot - h) / 2, y1 = y0 + h, he = em[d] * ke;
      if (he > 0.3) {
        nast(el('le-' + d, 'path', 'tok-l emis', d), { d: pasmo(xE + 14, yE, yE + he, xZ, y0, y1) });
        nast(el('ke-' + d, 'path', 'tok-kour', d), { d: osaP(xZ, (y0 + y1) / 2, xE + 14, yE + he / 2), 'stroke-width': Math.max(1.5, Math.min(26, he * 0.4)).toFixed(1) });
        nast(el('be-' + d, 'rect', 'tok-b', d), { x: xE, y: yE.toFixed(1), width: 14, height: Math.max(1, he).toFixed(1) });
        var pr = em[d] / cem * 100; nast(el('te-' + d, 'text', 'tok-t konec', d), { x: xE - 8, y: (yE + he / 2 + 5).toFixed(1), opacity: he > 13 ? 1 : 0 }, (pr < 1 ? 'pod 1' : Math.round(pr)) + ' %');
      }
      yE += he + (he > 0.3 ? 5 : 0);
      nast(el('bz-' + d, 'rect', 'tok-z', d), { x: xZ, y: y0.toFixed(1), width: sZ, height: h.toFixed(1) });
      nast(el('tz-' + d, 'text', 'tok-n', d), { x: xZ + 9, y: (h < 9 ? y0 - 4 : yZ + slot / 2 + 5).toFixed(1) }, NAZVY[d] + ' ' + (s.vyroba[d] / vy * 100 < 1 ? 'pod 1' : Math.round(s.vyroba[d] / vy * 100)) + ' %');
      nast(el('lz-' + d, 'path', 'tok-l', d), { d: pasmo(xZ + sZ, y0, y1, xS, sy, sy + h) });
      nast(el('kz-' + d, 'path', 'tok-proud', d), { d: osaP(xZ + sZ, (y0 + y1) / 2, xS, sy + h / 2), 'stroke-width': Math.max(1.2, Math.min(20, h * 0.3)).toFixed(1) });
      sy += h; yZ += slot + 6;
    });
    var hd = s.dovoz * k, yd = yZ + 14;
    nast(el('bz-dovoz', 'rect', 'tok-z', 'dovoz'), { x: xZ, y: yd.toFixed(1), width: sZ, height: hd.toFixed(1) }); nast(el('tz-dovoz', 'text', 'tok-n', 'dovoz'), { x: xZ + 9, y: (yd + hd / 2 + 5).toFixed(1) }, 'Dovoz ' + c(s.dovoz / 1000, 1) + ' TWh');
    nast(el('lz-dovoz', 'path', 'tok-l', 'dovoz'), { d: pasmo(xZ + sZ, yd, yd + hd, xS, sy, sy + hd) }); nast(el('kz-dovoz', 'path', 'tok-proud', 'dovoz'), { d: osaP(xZ + sZ, yd + hd / 2, xS, sy + hd / 2), 'stroke-width': 18 });
    nast(el('sit', 'rect', 'tok-sit'), { x: xS, y: yS, width: 20, height: (sit * k).toFixed(1) });
    var cile = Object.keys(s.spotreba).map(function (n) { return [n, s.spotreba[n], 'doma']; }).concat([['Ztráty a vlastní spotřeba', ztr, 'ztraty'], ['Vývoz', s.vyvoz, 'vyvoz']]), yC = nahore, ys = yS;
    cile.forEach(function (q, i) {
      var h = Math.max(1, q[1] * k), slot = Math.max(h, 22), y0 = yC + (slot - h) / 2;
      nast(el('lc-' + i, 'path', 'tok-l', q[2]), { d: pasmo(xS + 20, ys, ys + h, xC, y0, y0 + h) }); nast(el('kc-' + i, 'path', 'tok-proud', q[2]), { d: osaP(xS + 20, ys + h / 2, xC, y0 + h / 2), 'stroke-width': Math.max(1.2, Math.min(18, h * 0.3)).toFixed(1) });
      nast(el('bc-' + i, 'rect', 'tok-b', q[2]), { x: xC, y: y0.toFixed(1), width: 14, height: h.toFixed(1) });
      nast(el('tc-' + i, 'text', 'tok-t', q[2]), { x: xC + 22, y: (yC + slot / 2 + 5).toFixed(1) }, q[0] + ' ' + c(q[1] / 1000, 1));
      ['lc-', 'kc-', 'bc-', 'tc-'].forEach(function (p) { prvky.m[p + i].dataset.klic = 'c' + i; });
      ys += h; yC += slot + (q[2] === 'doma' && cile[i + 1][2] !== 'doma' ? 14 : q[2] === 'ztraty' ? 12 : 5);
    });
    ukaz = { s: s, em: em, cem: cem, vy: vy, sit: sit, cile: cile };
    D.$('tok-mix').innerHTML = '<b>' + Math.round(cem * 1e6 / vy) + '</b> g CO₂ na kWh vyrobené v Česku';
    var z = T.zam && T.cim ? soucet(emise(E.tok[T.rok].vyroba)) - cem : 0;
    D.$('tok-uspora').textContent = T.zam ? 'Emise by klesly o ' + c(z, 1) + '\u00a0mil.\u00a0tun, tedy o\u00a0' + Math.round(z / (z + cem) * 100) + '\u00a0%.' : 'Posuňte jezdec a sledujte, co udělají emise.';
  }
  // plynulý přechod mezi stavy
  function prejdi() {
    var cil = stav(), z = ukaz && ukaz.s, muj = ++beh, t0 = performance.now();
    if (!z || D.klid) return kresliTok(cil);
    (function krok(t) {
      if (muj !== beh) return;
      var f = Math.max(0, Math.min(1, (t - t0) / 520)), e = 1 - Math.pow(1 - f, 3), m = function (a, b) { return a + (b - a) * e; }, o = { vyroba: {}, spotreba: {}, dovoz: m(z.dovoz, cil.dovoz), vyvoz: m(z.vyvoz, cil.vyvoz) };
      DRUHY.forEach(function (d) { o.vyroba[d] = m(z.vyroba[d], cil.vyroba[d]); }); Object.keys(cil.spotreba).forEach(function (n) { o.spotreba[n] = m(z.spotreba[n], cil.spotreba[n]); });
      kresliTok(o); if (f < 1) requestAnimationFrame(krok);
    })(t0);
  }
  function bubTok(kl) {
    var u = ukaz;
    if (kl[0] === 'c' && u.cile[+kl.slice(1)]) { var q = u.cile[+kl.slice(1)]; return '<strong>' + esc(q[0]) + '</strong><span>Elektřina<b>' + c(q[1] / 1000, 1) + ' TWh</b></span><span>Ze všeho v síti<b>' + Math.round(q[1] / u.sit * 100) + ' %</b></span>'; }
    if (kl === 'dovoz') return '<strong>Dovoz</strong><span>Elektřina<b>' + c(u.s.dovoz / 1000, 1) + ' TWh</b></span><span>Emise se počítají v zemi výroby</span>';
    if (u.s.vyroba[kl] == null) return '';
    return '<strong data-palivo="' + kl + '"><i></i>' + NAZVY[kl] + '</strong><span>Vyrobí<b>' + c(u.s.vyroba[kl] / 1000, 1) + ' TWh</b><em>' + Math.round(u.s.vyroba[kl] / u.vy * 100) + ' %</em></span><span>Vypustí<b>' + c(u.em[kl], u.em[kl] < 1 ? 2 : 1) + ' mil. t</b><em>' + (u.em[kl] / u.cem * 100 < 1 ? 'pod 1' : Math.round(u.em[kl] / u.cem * 100)) + ' %</em></span><span>Na jednu kWh<b>' + E.koef[kl] + ' g</b></span>';
  }
  function zvyrazni(kl) { var o = D.$('tok-graf'); o.classList.toggle('vyber', !!kl); Object.keys(prvky.m).forEach(function (i) { var e = prvky.m[i]; e.classList.toggle('sv', !!kl && e.dataset.klic === kl); }); }
  (function () {
    var o = D.$('tok-graf');
    o.addEventListener('pointermove', function (e) { var k = e.target.dataset && e.target.dataset.klic; if (!k) { D.skryjBub(); return zvyrazni(T.drzi); } zvyrazni(k); D.bublina(bubTok(k), e); });
    o.addEventListener('pointerleave', function () { D.skryjBub(); zvyrazni(T.drzi); });
    o.addEventListener('click', function (e) { var k = e.target.dataset && e.target.dataset.klic; T.drzi = k && T.drzi !== k ? k : null; zvyrazni(T.drzi || k); if (k) D.bublina(bubTok(k), e); });
    D.volba('tok-rok', function (r) { T.rok = +r; prejdi(); });
    D.volba('tok-cim', function (x) { T.cim = x; prejdi(); });
    D.$('tok-zam').addEventListener('input', function () { T.zam = +this.value; D.$('tok-zam-v').textContent = T.zam + ' %'; beh++; kresliTok(stav()); });
  })();

  // --- dílky podle elektráren ----------------------------------------------------
  var KUS = 1e5, R = { i: E.roky[1] - E.roky[0], prum: false, hraje: 0 }, SEZ = Object.keys(E.mista).filter(function (id) { return D.podle[id]; }).map(function (id) { var m = D.podle[id]; return { id: id, n: m.nazev, p: m.palivo, e: E.mista[id].e }; }).concat(E.prumysl.map(function (x) { return { n: x.n, p: 'prumysl', druh: x.druh, e: x.e }; })), kom = {};
  function komin() {
    var o = D.$('kominy'), l = SEZ.filter(function (x) { return (R.prum || x.p !== 'prumysl') && x.e[R.i] >= KUS / 2; }).sort(function (a, b) { return b.e[R.i] - a.e[R.i]; }), zbyle = {};
    l.forEach(function (x, por) {
      var kl = x.id || x.n, e = kom[kl], n = Math.max(1, Math.round(x.e[R.i] / KUS)); zbyle[kl] = 1;
      if (!e) { e = kom[kl] = document.createElement(x.id ? 'button' : 'div'); if (x.id) { e.type = 'button'; e.dataset.id = x.id; } e.className = 'komin'; e.dataset.palivo = x.p; e.innerHTML = '<span class="dilky" aria-hidden="true"></span><b>' + esc(x.n) + '</b><span class="t"></span>'; o.appendChild(e); }
      var d = e.firstChild; while (d.children.length < n) { var u = document.createElement('i'); u.style.setProperty('--i', d.children.length); d.appendChild(u); } while (d.children.length > n) d.lastChild.remove();
      e.style.order = por; e.style.setProperty('--sl', Math.max(4, Math.min(10, Math.ceil(Math.sqrt(n * 1.7))))); e.querySelector('.t').textContent = c(x.e[R.i] / 1e6, 2) + ' mil. t'; e.hidden = false;
    });
    Object.keys(kom).forEach(function (k) { if (!zbyle[k]) kom[k].hidden = true; });
    var rok = E.roky[0] + R.i, s = l.reduce(function (a, x) { return a + x.e[R.i]; }, 0);
    D.$('kominy-rok').value = rok; D.$('kominy-rok-v').textContent = rok;
    D.$('kominy-text').textContent = l.length + ' zdrojů nad 50 tisíc tun vypustilo v roce ' + rok + ' dohromady ' + c(s / 1e6, 1) + ' mil. tun CO₂. Všechna česká zařízení v systému povolenek ' + c(E.ets[R.i] / 1e6, 1) + ' mil. tun.';
  }
  D.$('kominy').addEventListener('click', function (e) { var b = e.target.closest('[data-id]'); if (b) { D.vyber(b.dataset.id, 'prehled'); D.$('mapa').scrollIntoView({ behavior: D.klid ? 'auto' : 'smooth' }); } });
  D.$('kominy-rok').addEventListener('input', function () { stopK(); R.i = this.value - E.roky[0]; komin(); });
  function stopK() { clearInterval(R.hraje); R.hraje = 0; D.$('kominy-hraj').setAttribute('aria-pressed', 'false'); D.$('kominy-hraj').textContent = 'Přehrát roky'; }
  D.$('kominy-hraj').addEventListener('click', function () {
    if (R.hraje) return stopK();
    if (R.i >= E.roky[1] - E.roky[0]) { R.i = 0; komin(); }
    this.setAttribute('aria-pressed', 'true'); this.textContent = 'Zastavit';
    R.hraje = setInterval(function () { if (R.i >= E.roky[1] - E.roky[0]) return stopK(); R.i++; komin(); }, 900);
  });
  D.volba('kominy-kdo', function (h) { R.prum = h === 'vse'; komin(); });

  // --- vývoj od roku 1990 ----------------------------------------------------------
  var Y = { typ: 'vrstvy' }, VY = E.vyvoj, NR = VY.do - VY.od + 1;
  function vyvoj() {
    var o = D.$('vyvoj-graf'), W = Math.max(320, o.parentNode.clientWidth), H = 380, uzky = W < 560, L = 44, P = uzky ? 14 : 176, nah = 14, dol = 28, rel = Y.typ === 'zmena';
    o.textContent = ''; o.setAttribute('viewBox', '0 0 ' + W + ' ' + H); o.setAttribute('height', H);
    var X = function (i) { return L + (W - L - P) * i / (NR - 1); }, max = rel ? 100 : 200, min = rel ? -100 : 0, yy = function (v) { return nah + (H - nah - dol) * (max - v) / (max - min); };
    for (var g = min; g <= max; g += 50) { o.appendChild(svg('line', { 'class': 'mriz' + (g === 0 ? ' nula' : ''), x1: L, x2: W - P, y1: yy(g), y2: yy(g) })); o.appendChild(svg('text', { 'class': 'osa-t', x: L - 7, y: yy(g) + 4, 'text-anchor': 'end' }, rel ? (g > 0 ? '+' : g < 0 ? '−' : '') + Math.abs(g) + ' %' : g)); }
    [1990, 2000, 2010, 2020, 2024].forEach(function (r) { if (uzky && r === 2024) return; o.appendChild(svg('text', { 'class': 'osa-t', x: X(r - VY.od), y: H - 8, 'text-anchor': r === 1990 ? 'start' : r === 2024 ? 'end' : 'middle' }, r)); });
    var sk = VY.sektory.filter(function (s) { return !rel || s.id !== 'jine'; }), dn = []; for (var i = 0; i < NR; i++) dn.push(0);
    var popis = [];
    sk.slice().reverse().forEach(function (s) {
      var b = s.v.map(function (v, q) { return rel ? (v / s.v[0] - 1) * 100 : v; }), d;
      if (rel) { d = b.map(function (v, q) { return (q ? 'L' : 'M') + X(q).toFixed(1) + ' ' + yy(v).toFixed(1); }).join(''); popis.push([yy(b[NR - 1]), s, (b[NR - 1] > 0 ? '+' : '−') + Math.abs(Math.round(b[NR - 1])) + ' %']); }
      else { var ho = b.map(function (v, q) { return dn[q] + v; }); d = ho.map(function (v, q) { return (q ? 'L' : 'M') + X(q).toFixed(1) + ' ' + yy(v).toFixed(1); }).join('') + dn.map(function (v, q) { return [X(q), yy(v)]; }).reverse().map(function (p) { return 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('') + 'Z'; popis.push([yy(dn[NR - 1] + b[NR - 1] / 2), s, c(b[NR - 1], 0) + ' mil. t']); dn = ho; }
      o.appendChild(svg('path', { d: d, 'class': rel ? 'vy-c' : 'vy-v', 'data-sektor': s.id }));
    });
    if (!uzky) { popis.sort(function (a, b) { return a[0] - b[0]; }); var posl = -99; popis.forEach(function (p) { if (p[1].id === 'jine') return; var y = Math.max(p[0], posl + 17); posl = y; var t = svg('text', { 'class': 'vy-t', x: W - P + 9, y: y + 5, 'data-sektor': p[1].id }); t.appendChild(svg('tspan', { 'class': 'vy-n' }, p[1].n)); t.appendChild(svg('tspan', { dx: 6 }, p[2])); o.appendChild(t); }); }
    var car = svg('line', { 'class': 'vy-osa', y1: nah, y2: H - dol, x1: -9, x2: -9 }); o.appendChild(car);
    o.onpointermove = function (e) {
      var r = o.getBoundingClientRect(), q = Math.max(0, Math.min(NR - 1, Math.round(((e.clientX - r.left) / r.width * W - L) / (W - L - P) * (NR - 1)))); car.setAttribute('x1', X(q)); car.setAttribute('x2', X(q));
      D.bublina('<strong>' + (VY.od + q) + '</strong>' + VY.sektory.map(function (s) { return '<span data-sektor="' + s.id + '"><i></i>' + s.n + '<b>' + c(s.v[q], 1) + '</b>' + (rel ? '<em>' + (s.v[q] >= s.v[0] ? '+' : '−') + Math.abs(Math.round((s.v[q] / s.v[0] - 1) * 100)) + ' %</em>' : '') + '</span>'; }).join('') + '<span>Celkem<b>' + c(VY.celkem[q], 1) + ' mil. t</b></span>', e);
    };
    o.onpointerleave = function () { D.skryjBub(); car.setAttribute('x1', -9); car.setAttribute('x2', -9); };
    D.$('vyvoj-leg').hidden = !uzky; D.$('vyvoj-leg').innerHTML = VY.sektory.map(function (s) { return '<span data-sektor="' + s.id + '"><i></i>' + s.n + '</span>'; }).join('');
  }
  D.volba('vyvoj-typ', function (h) { Y.typ = h; vyvoj(); });

  kresliTok(stav()); komin(); vyvoj();
  var w = innerWidth; addEventListener('resize', function () { if (innerWidth !== w) { w = innerWidth; kresliTok(stav()); vyvoj(); } });
})();
