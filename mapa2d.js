// Plochá mapa: Česko vyskládané z dlaždic jako mozaikový panel v dozorně, animované siluety elektráren, zoom a posun.
window.MAPA2D = (function () {
  'use strict';
  var W = 1000, OKR = 30, LON0 = 12.092, LON1 = 18.859, LAT0 = 48.552, LAT1 = 51.056, COS = Math.cos(49.8 * Math.PI / 180);
  var K = (W - 2 * OKR) / ((LON1 - LON0) * COS), H = Math.round((LAT1 - LAT0) * K + 2 * OKR);
  var vrstvaMale, s, pohled = { x: 0, y: 0, w: W }, body = {}, znacky = [], anim = 0;
  function px(lon, lat) { return [OKR + (lon - LON0) * COS * K, OKR + (LAT1 - lat) * K]; }
  function svg(t, a, x) { var e = document.createElementNS('http://www.w3.org/2000/svg', t); for (var k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; return e; }

  function uvnitr(p, poly) {
    var c = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > p[1]) !== (poly[j][1] > p[1]) && p[0] < (poly[j][0] - poly[i][0]) * (p[1] - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c;
    return c;
  }

  function start(el) {
    if (s) return;
    s = el;
    var kr = window.JE_GEO.kraje.map(function (k) { return k.map(function (b) { return px(b[0], b[1]); }); }), DL = 14, tvary = ['', '', ''];
    for (var x = 0; x < W; x += DL) for (var y = 0; y < H; y += DL) if (kr.some(function (k) { return uvnitr([x + DL / 2, y + DL / 2], k); })) tvary[(x / DL * 7 + y / DL * 5) % 11 < 1 ? 2 : (x + y) / DL % 3 ? 0 : 1] += 'M' + (x + 0.6) + ' ' + (y + 0.6) + 'h' + (DL - 1.2) + 'v' + (DL - 1.2) + 'h-' + (DL - 1.2) + 'z';
    var g = svg('g', { 'class': 'dlazky', 'aria-hidden': 'true' });
    tvary.forEach(function (t, i) { g.appendChild(svg('path', { 'class': 'dl' + i, d: t })); });
    g.appendChild(svg('path', { 'class': 'kraje', d: kr.map(function (k) { return 'M' + k.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z'; }).join('') }));
    s.appendChild(g);
    if (window.JE_REKY) {
      var gr = svg('g', { 'class': 'reky', 'aria-hidden': 'true' }), cesta = function (b) { return 'M' + b.map(function (q) { var p = px(q[0], q[1]); return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L'); };
      [2, 1].forEach(function (rad) { var d = window.JE_REKY.reky.filter(function (r) { return r.r === rad; }).map(function (r) { return cesta(r.b); }).join(''); gr.appendChild(svg('path', { 'class': 'reka r' + rad, d: d })); gr.appendChild(svg('path', { 'class': 'proud r' + rad, d: d })); });
      window.JE_REKY.nadrze.forEach(function (n) {
        // obrys nádrže: levý a pravý břeh podle šířky v jednotlivých bodech
        var b = n.map(function (q) { var p = px(q[0], q[1]); return [p[0], p[1], q[2] * K / 111.2 / 2]; }), L = [], P = [];
        b.forEach(function (q, i) { var a = b[Math.max(0, i - 1)], c = b[Math.min(b.length - 1, i + 1)], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1; L.push([q[0] - dy / l * q[2], q[1] + dx / l * q[2]]); P.unshift([q[0] + dy / l * q[2], q[1] - dx / l * q[2]]); });
        gr.appendChild(svg('path', { 'class': 'nadrz', d: 'M' + L.concat(P).map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') + 'Z' }));
      });
      window.JE_REKY.reky.forEach(function (r) {
        if (!r.p) return;
        // jméno sedí na kousku toku kolem zvoleného místa, vždy čitelné zleva doprava
        var b = r.b.map(function (q) { return px(q[0], q[1]); }), i = Math.round(r.p * (b.length - 1)), a = i, z = i; while (a > 0 && Math.hypot(b[a][0] - b[i][0], b[a][1] - b[i][1]) < 32) a--; while (z < b.length - 1 && Math.hypot(b[z][0] - b[i][0], b[z][1] - b[i][1]) < 32) z++;
        var A = b[a], Z = b[z], S1 = b[i]; if (A[0] > Z[0]) { var q = A; A = Z; Z = q; }
        gr.appendChild(svg('path', { id: 'reka-' + r.id, 'class': 'osa', d: 'M' + A[0].toFixed(1) + ' ' + (A[1]).toFixed(1) + 'Q' + (2 * S1[0] - (A[0] + Z[0]) / 2).toFixed(1) + ' ' + (2 * S1[1] - (A[1] + Z[1]) / 2).toFixed(1) + ' ' + Z[0].toFixed(1) + ' ' + Z[1].toFixed(1) }));
        var tx = svg('text', { 'class': 'reka-jm2', dy: -4 }), tp = svg('textPath', { href: '#reka-' + r.id, startOffset: '50%', 'text-anchor': 'middle' }, r.n); tx.appendChild(tp); gr.appendChild(tx);
      });
      s.appendChild(gr);
    }
    vrstvaMale = svg('g', { 'class': 'male', 'aria-hidden': 'true' }); s.appendChild(vrstvaMale);
    if (window.JE_SIT) {
      var gs = svg('g', { 'class': 'sit', 'aria-hidden': 'true' }), cs = function (l) { return l.map(function (b) { return 'M' + b.map(function (q) { return px(q[0], q[1]).map(function (v) { return v.toFixed(1); }).join(' '); }).join('L'); }).join(''); };
      [['v220', 's2'], ['v400', 's4']].forEach(function (q) { var d = cs(window.JE_SIT[q[0]]); gs.appendChild(svg('path', { 'class': q[1] + ' pod', d: d })); gs.appendChild(svg('path', { 'class': q[1], d: d })); });
      window.JE_SIT.rozvodny.forEach(function (r) { var p = px(r[1], r[2]), g1 = svg('g', { transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')' }), z = svg('g', { 'class': 'mira' }), a = r[3] === 400 ? 5 : 3.8; z.appendChild(svg('rect', { x: -a, y: -a, width: 2 * a, height: 2 * a, 'class': r[3] === 400 ? 'r4' : 'r2v' })); if (r[0]) z.appendChild(svg('text', { y: a + 9, 'text-anchor': 'middle' }, r[0])); g1.appendChild(z); gs.appendChild(g1); });
      s.appendChild(gs);
    }
    window.JE_MESTA.forEach(function (m) { var p = px(m.lon, m.lat), q = svg('g', { 'class': 'mesto', 'aria-hidden': 'true', transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')' }); var v = svg('g', { 'class': 'mira' }); v.appendChild(svg('rect', { x: -2.5, y: -2.5, width: 5, height: 5 })); v.appendChild(svg('text', { x: 6, y: 4 }, m.n)); q.appendChild(v); s.appendChild(q); });

    var raz = D.MISTA.slice().sort(function (a, b) { return D.vykon(b) - D.vykon(a); });
    raz.forEach(function (m) { var p = px(m.lon, m.lat); body[m.id] = { x: p[0], y: p[1], x0: p[0], y0: p[1], r: 9.5 + Math.sqrt(D.vykon(m)) * 0.34 }; });
    window.JE_ROZESTUP(raz.map(function (m) { return body[m.id]; }), 1);
    raz.forEach(function (m) {
      var b = body[m.id], st = D.stavMista(m), q = svg('g', { 'class': 'zn', role: 'button', tabindex: 0, 'data-id': m.id, 'data-palivo': m.palivo, 'data-stav': st, transform: 'translate(' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + ')', 'aria-label': m.nazev + ', ' + m.typ + ', ' + D.STAVY[st].toLowerCase() });
      if (Math.hypot(b.x - b.x0, b.y - b.y0) > 5) q.appendChild(svg('line', { 'class': 'vodic', x2: (b.x0 - b.x).toFixed(1), y2: (b.y0 - b.y).toFixed(1) }));
      var z = svg('g', { 'class': 'mira' });
      z.appendChild(svg('circle', { 'class': 'terc', r: b.r }));
      var i = svg('g', { 'class': 'ik', 'data-palivo': m.palivo, 'data-stav': st, transform: 'scale(' + (b.r / 13).toFixed(3) + ')' });
      i.innerHTML = D.kresba(m.palivo); z.appendChild(i);
      z.appendChild(svg('text', { 'class': 'jm', y: (b.r + 10).toFixed(1), 'text-anchor': 'middle' }, m.naMape || m.nazev));
      q.appendChild(z);
      var et = D.emise(m);
      if (et >= 5e4) {
        // vrstva CO₂: čtverečky po 100 tisících tun
        var ge = svg('g', { 'class': 'emi mira', 'data-palivo': m.palivo }), nk = Math.max(1, Math.round(et / 1e5)), sl = Math.max(1, Math.min(6, Math.ceil(Math.sqrt(nk)))), a = 4.6, d2 = '';
        for (var ke = 0; ke < nk; ke++) d2 += 'M' + ((ke % sl) * a - sl * a / 2).toFixed(1) + ' ' + (-(Math.floor(ke / sl) + 1) * a).toFixed(1) + 'h' + (a - 0.8) + 'v' + (a - 0.8) + 'h-' + (a - 0.8) + 'z';
        ge.appendChild(svg('path', { d: d2 })); ge.appendChild(svg('text', { 'class': 'jm', y: 11, 'text-anchor': 'middle' }, (m.naMape || m.nazev) + ' ' + D.cislo(et / 1e6, 1))); q.appendChild(ge); q.classList.add('ma-emise');
      }
      q.addEventListener('click', function () { if (!tah.posun) D.vyber(m.id, 'mapa'); });
      q.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); D.vyber(m.id, 'mapa'); } });
      q.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') D.emit('najeti', { id: m.id, x: e.clientX, y: e.clientY }); });
      q.addEventListener('pointerleave', function () { D.emit('najeti', null); });
      s.appendChild(q); znacky.push({ m: m, g: q, b: b, z: z });
    });

    // ovládání: tažení, dva prsty, Ctrl + kolečko, dvojklik
    var prsty = {}, tah = { posun: false };
    s.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) { D.emit('kolecko'); return; } e.preventDefault(); zoom(Math.exp(e.deltaY * 0.004), e, true); }, { passive: false });
    s.addEventListener('dblclick', function (e) { zoom(0.5, e); });
    s.addEventListener('pointerdown', function (e) { prsty[e.pointerId] = e; tah.x = e.clientX; tah.y = e.clientY; tah.posun = false; anim = 0; });
    window.addEventListener('pointermove', function (e) {
      if (!prsty[e.pointerId]) return;
      var id = Object.keys(prsty), m = pohled.w / s.clientWidth;
      if (id.length === 2) {
        var a = prsty[id[0]], b = prsty[id[1]], d0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        prsty[e.pointerId] = e; a = prsty[id[0]]; b = prsty[id[1]];
        zoom(d0 / Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }, true); tah.posun = true; return;
      }
      var dx = e.clientX - prsty[e.pointerId].clientX, dy = e.clientY - prsty[e.pointerId].clientY;
      if (Math.hypot(e.clientX - tah.x, e.clientY - tah.y) > 5) tah.posun = true;
      prsty[e.pointerId] = e;
      if (tah.posun) { pohled.x -= dx * m; pohled.y -= dy * m; kresli(); }
    });
    ['pointerup', 'pointercancel'].forEach(function (t) { window.addEventListener(t, function (e) { delete prsty[e.pointerId]; }); });
    D.on('filtr', filtr); D.on('vyber', function (e) { znacky.forEach(function (z) { z.g.setAttribute('aria-pressed', e.m && z.m === e.m ? 'true' : 'false'); if (e.m && z.m === e.m) s.appendChild(z.g); }); if (e.m && !s.parentNode.hidden) doleti(e.m.id); });
    D.on('vrstvy', vrstvy); vrstvy();
    D.on('kam', function (o) { if (s.parentNode.hidden) return; var p = px(o.lon, o.lat), w = 240, pom = s.clientHeight / s.clientWidth, v = s.querySelector('.vlajka') || s.appendChild(svg('path', { 'class': 'vlajka', d: 'M0 0V-22H14L10-17L14-12H1.6V0Z' })); v.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') scale(.7)'); na({ w: w, x: p[0] - w / 2, y: p[1] - w * pom / 2 }, 900); });
    D.on('cas', cas); cas(D.S.h);
    new ResizeObserver(kresli).observe(s);
    filtr();
  }
  // vrstvy: CO₂, síť a menší zdroje (sytost dlaždice podle výkonu)
  function vrstvy() {
    var S1 = D.S, V = window.JE_VYROBNY; s.classList.toggle('emise', !!S1.emise); s.classList.toggle('se-siti', !!S1.sit); s.classList.toggle('s-malymi', !!S1.male); vrstvaMale.textContent = '';
    if (!S1.male) return;
    var d = S1.maleDruh, jm = V.druhy[d], st = ['', '', '', '', ''], nej = Math.max.apply(null, V.dlazdice.map(function (x) { return x[2 + d]; }));
    V.dlazdice.forEach(function (x) { var v = x[2 + d]; if (v > 0) st[Math.min(4, Math.floor(Math.sqrt(v / nej) * 5))] += 'M' + (x[0] * 14 + 0.6) + ' ' + (x[1] * 14 + 0.6) + 'h12.8v12.8h-12.8z'; });
    st.forEach(function (t, i) { vrstvaMale.appendChild(svg('path', { d: t, 'data-palivo': jm === 'bioplyn' ? 'biomasa' : jm, opacity: [0.28, 0.48, 0.66, 0.84, 1][i] })); });
  }
  // rychlost vrtulí, páry a vody podle vytížení druhu v dané hodině
  function cas(h) { D.PALIVA.forEach(function (p) { s.style.setProperty('--z-' + p.id, (0.25 + 0.75 * D.vytizeni(p.id, h)).toFixed(2)); }); }
  function filtr() { znacky.forEach(function (z) { z.g.classList.toggle('mimo', !D.vidi(z.m)); }); kresli(); }

  function kresli() {
    if (!s.clientWidth) return;
    var pom = s.clientHeight / s.clientWidth, h = pohled.w * pom;
    s.setAttribute('viewBox', pohled.x.toFixed(2) + ' ' + pohled.y.toFixed(2) + ' ' + pohled.w.toFixed(2) + ' ' + h.toFixed(2));
    var z = W / pohled.w, mira = Math.pow(z, -0.62), jedn = pohled.w / s.clientWidth;   // značky rostou pomaleji než mapa, takže se při přiblížení rozestoupí
    s.style.setProperty('--mira', mira.toFixed(3));
    s.style.setProperty('--pismo', Math.max(7, 11.5 * jedn / mira).toFixed(2) + 'px');
    var obs = znacky.filter(function (q) { return D.vidi(q.m); }).map(function (q) { return [q.b.x - q.b.r * mira * 0.8, q.b.y - q.b.r * mira * 0.8, q.b.x + q.b.r * mira * 0.8, q.b.y + q.b.r * mira * 0.8]; });
    var pis = Math.max(7 * mira, 11.5 * jedn);
    znacky.forEach(function (q) {
      var t = (q.m.naMape || q.m.nazev).length * pis * 0.46 / 2 + 1, y = q.b.y + (q.b.r + 3) * mira, r = [q.b.x - t, y, q.b.x + t, y + pis * 1.05];
      var ok = D.vidi(q.m) && !obs.some(function (o) { return r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]; });
      if (ok) obs.push(r);
      q.g.classList.toggle('bez', !ok);
    });
  }
  function omez() { pohled.w = Math.max(90, Math.min(W * 1.6, pohled.w)); }
  function na(c, trva) {
    if (D.klid) { pohled = c; kresli(); return; }
    var a = { x: pohled.x, y: pohled.y, w: pohled.w }, od = performance.now(), muj = ++anim || (anim = 1);
    (function krok(t) { if (anim !== muj) return; var e = Math.min(1, (t - od) / trva), z = 1 - Math.pow(1 - e, 3); pohled = { x: a.x + (c.x - a.x) * z, y: a.y + (c.y - a.y) * z, w: a.w + (c.w - a.w) * z }; kresli(); if (e < 1) requestAnimationFrame(krok); })(od);
  }
  function zoom(f, e, hned) {
    var r = s.getBoundingClientRect(), u = e ? (e.clientX - r.left) / r.width : 0.5, v = e ? (e.clientY - r.top) / r.height : 0.5, pom = r.height / r.width;
    var w = Math.max(90, Math.min(W * 1.6, pohled.w * f)), c = { w: w, x: pohled.x + (pohled.w - w) * u, y: pohled.y + (pohled.w - w) * pom * v };
    if (hned) { pohled = c; kresli(); } else na(c, 320);
  }
  function zaklad() { var pom = s.clientHeight / s.clientWidth, sir = s.clientWidth > 1000, w = Math.max(W, H / pom) * (sir ? 1.1 : 1); return { w: w, x: (W - w) / 2 - (sir ? w * 0.075 : 0), y: (H - w * pom) / 2 + (sir ? H * 0.045 : 0) }; }
  function doleti(id) { var b = body[id], w = 300, pom = s.clientHeight / s.clientWidth; na({ w: w, x: b.x - w * (s.clientWidth > 900 ? 0.36 : 0.5), y: b.y - w * pom * 0.45 }, 900); }
  return { start: start, otoc: function () {}, zoom: function (f) { zoom(f); }, cela: function (hned) { if (hned) { pohled = zaklad(); kresli(); } else na(zaklad(), 700); }, doleti: doleti };
})();
