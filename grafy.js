// Grafy výroby, výměny a cen. Všechny sdílejí hodinu na časové ose; kliknutí do grafu ji nastaví.
(function () {
  'use strict';
  var c = D.cislo, NS = 'http://www.w3.org/2000/svg', Z = D.ZDROJE, N = D.N, bub = D.$('bublina');
  function svg(t, a, x) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; return e; }
  function platno(id, h) { var s = D.$(id), w = Math.max(300, s.parentNode.clientWidth); s.textContent = ''; s.setAttribute('viewBox', '0 0 ' + w + ' ' + h); s.setAttribute('height', h); s.onpointermove = s.onpointerleave = s.onclick = null; return { s: s, w: w, h: h }; }
  function ukazBub(html, e) {
    bub.innerHTML = html; bub.hidden = false;
    var w = bub.offsetWidth, h = bub.offsetHeight, x = e.clientX + 16, y = e.clientY - h - 12;
    if (x + w > innerWidth - 8) x = e.clientX - w - 16;
    if (y < 8) y = e.clientY + 18;
    bub.style.transform = 'translate(' + Math.max(8, x) + 'px,' + y + 'px)';
  }
  function skryj() { bub.hidden = true; }
  D.bublina = ukazBub; D.skryjBub = skryj;
  function cesta(b) { return b.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(''); }
  function barvaSkaly(v, a, b) { return 'color-mix(in oklab, ' + b + ' ' + (Math.max(0, Math.min(1, v)) * 100).toFixed(0) + '%, ' + a + ')'; }

  // --- výroba ---------------------------------------------------------------
  var V = { typ: 'vrstvy', jed: 'mw', zap: {}, kal: 'celkem' }, KDY = {};
  Z.forEach(function (z) { V.zap[z.id] = true; });
  function akt() { return Z.filter(function (z) { return V.zap[z.id]; }); }
  function popisHod(i) {
    var a = akt(), s = D.soucet(a, function (z) { return z.v[i]; });
    return '<strong>' + D.datum(i).tyden + ' ' + D.cas(i) + '</strong>' + a.slice().reverse().map(function (z) { return '<span data-palivo="' + z.id + '"><i></i>' + z.nazev + '<b>' + c(z.v[i]) + ' MW</b><em>' + Math.round(z.v[i] / (s || 1) * 100) + ' %</em></span>'; }).join('') + '<span class="sou">Dohromady<b>' + c(s) + ' MW</b></span>';
  }
  var minule = null, beh = 0;
  function vyroba() {
    var leg = D.$('vyroba-leg'), kal = V.typ === 'kalendar';
    leg.classList.toggle('jedna', kal);
    leg.innerHTML = (kal ? [{ id: 'celkem', nazev: 'Všechno', v: D.CELKEM }].concat(Z) : Z).map(function (z) {
      return '<button type="button" data-id="' + z.id + '" data-palivo="' + z.id + '" aria-pressed="' + (kal ? V.kal === z.id : V.zap[z.id]) + '"><i></i>' + z.nazev + '</button>';
    }).join('');
    D.$('vyroba-jed').hidden = kal;
    D.$('vyroba-nap').textContent = { vrstvy: 'Vrstvy leží na sobě a dohromady dávají celé Česko. Kliknutím do grafu přesunete celý portál na tu hodinu.', cary: 'Každý zdroj zvlášť. Je vidět, kdo drží rovnou čáru a kdo reaguje na spotřebu.', dny: 'Každý sloupec je jeden den. O Vánocích výroba z uhlí spadla zhruba na polovinu.', kalendar: 'Řádky jsou dny, sloupce hodiny. Čím sytější políčko, tím víc zdroj vyráběl.', cifernik: 'Průměrný prosincový den jako ciferník: půlnoc nahoře, poledne dole. Vzdálenost od středu je výkon.' }[V.typ];
    beh++;
    ({ vrstvy: vrstvy, cary: vrstvy, dny: dny, kalendar: kalendar, cifernik: cifernik })[V.typ]();
  }
  function osaX(p, X, h) { for (var d = 1; d <= 30; d += p.w < 560 ? 7 : 3) p.s.appendChild(svg('text', { 'class': 'osa', x: X((d - 1) * 24), y: h, 'text-anchor': d === 1 ? 'start' : 'middle' }, d + (d === 1 ? '. 12.' : '.'))); }
  // vrstvy i čáry: přechod mezi podobami se plynule dopočítá
  function vrstvy() {
    var p = platno('vyroba-graf', p0()), L = 44, R = 8, T = 14, B = 28, a = akt(), car = V.typ === 'cary', pc = V.jed === 'pc', krok = p.w < 560 ? 3 : 1, idx = [];
    for (var i = 0; i < N; i += krok) idx.push(i);
    var sum = idx.map(function (i) { return D.soucet(a, function (z) { return z.v[i]; }) || 1; }), dno = idx.map(function () { return 0; }), cil = {}, max = 0;
    a.forEach(function (z) { cil[z.id] = idx.map(function (i, k) { var v = pc ? z.v[i] / sum[k] * 100 : z.v[i], d = car ? 0 : dno[k]; dno[k] += v; max = Math.max(max, car ? v : dno[k]); return [car ? v : d, d + v]; }); });
    max = pc ? (car ? Math.min(100, Math.ceil(max / 20) * 20) : 100) : Math.ceil(max / (max > 6000 ? 3000 : 1000)) * (max > 6000 ? 3000 : 1000);
    function X(i) { return L + i / (N - 1) * (p.w - L - R); } function Y(v) { return T + (1 - v / max) * (p.h - T - B); }
    for (var g = 0; g <= 4; g++) { var gv = max / 4 * g; p.s.appendChild(svg('line', { 'class': 'mr', x1: L, x2: p.w - R, y1: Y(gv), y2: Y(gv) })); p.s.appendChild(svg('text', { 'class': 'osa', x: L - 6, y: Y(gv) + 4, 'text-anchor': 'end' }, pc ? gv + ' %' : c(gv))); }
    osaX(p, X, p.h - 8);
    var od = minule || {}, el = a.map(function (z) { var e = svg('path', { 'class': car ? 'cara' : 'vrs', 'data-palivo': z.id }); p.s.appendChild(e); return e; }), muj = beh, t0 = performance.now(), max0 = od.max || max;
    function kresli(f) {
      a.forEach(function (z, k) {
        var q = cil[z.id], o = od[z.id] && od[z.id].length === q.length ? od[z.id] : null;
        var m = max0 + (max - max0) * f, YY = function (v) { return T + (1 - v / m) * (p.h - T - B); };
        var h = q.map(function (v, j) { return [X(idx[j]), YY(o ? o[j][1] + (v[1] - o[j][1]) * f : v[1] * f)]; });
        el[k].setAttribute('d', car ? cesta(h) : cesta(h) + cesta(q.map(function (v, j) { return [X(idx[j]), YY(o ? o[j][0] + (v[0] - o[j][0]) * f : v[0] * f)]; }).reverse()).replace('M', 'L') + 'Z');
      });
    }
    (function krokA(t) { if (beh !== muj) return; var f = D.klid ? 1 : Math.min(1, Math.max(0, (t - t0) / 620)); kresli(1 - Math.pow(1 - f, 3)); if (f < 1) requestAnimationFrame(krokA); })(t0);
    minule = cil; minule.max = max;
    if (!car && !pc && a.length === Z.length) window.JE_UDALOSTI.forEach(function (u) {
      var v = Z[0].v, i0 = Math.max(3, (new Date(u.od) - new Date('2026-12-01T00:00')) / 36e5), nej = i0, sk = 0;
      for (var q = i0; q < i0 + 36 && q < N; q++) { var d = (v[q] - v[q - 3]) * u.smer; if (d > sk) { sk = d; nej = q - 1; } }
      var ko = nej > N * 0.8, yy = Y(1500);
      p.s.appendChild(svg('line', { 'class': 'ud', x1: X(nej), x2: X(nej), y1: Y(v[nej]), y2: yy - 14 }));
      if (p.w > 560) p.s.appendChild(svg('text', { 'class': 'udt', x: X(nej) + (ko ? -4 : 0), y: yy, 'text-anchor': 'middle' }, u.text));
    });
    kurzor(p, 'v', X, T, p.h - B, L, R, popisHod);
  }
  function p0() { return Math.max(300, Math.min(460, innerHeight * 0.52)); }
  function kurzor(p, klic, X, y1, y2, L, R, popis) {
    var k = svg('line', { 'class': 'ruka', y1: y1, y2: y2 }), n = svg('line', { 'class': 'nahled', y1: y1, y2: y2, visibility: 'hidden' });
    p.s.appendChild(n); p.s.appendChild(k);
    function nast(h) { k.setAttribute('x1', X(h)); k.setAttribute('x2', X(h)); } nast(D.S.h); KDY[klic] = nast;
    function i(e) { var r = p.s.getBoundingClientRect(); return Math.max(0, Math.min(N - 1, Math.round(((e.clientX - r.left) / r.width * p.w - L) / (p.w - L - R) * (N - 1)))); }
    p.s.onpointermove = function (e) { var q = i(e); n.setAttribute('x1', X(q)); n.setAttribute('x2', X(q)); n.setAttribute('visibility', 'visible'); ukazBub(popis(q), e); };
    p.s.onpointerleave = function () { n.setAttribute('visibility', 'hidden'); skryj(); };
    p.s.onclick = function (e) { D.naProsinec(i(e)); };
  }
  function dny() {
    var p = platno('vyroba-graf', p0()), L = 44, R = 8, T = 14, B = 28, a = akt(), pc = V.jed === 'pc', D30 = [];
    for (var d = 0; d < 30; d++) D30.push(a.map(function (z) { return D.soucet(z.v.slice(d * 24, d * 24 + 24)) / 1000; }));
    var max = pc ? 100 : Math.ceil(Math.max.apply(null, D30.map(function (x) { return D.soucet(x); })) / 60) * 60, k = (p.w - L - R) / 30;
    function Y(v) { return T + (1 - v / max) * (p.h - T - B); }
    for (var g = 0; g <= 4; g++) { p.s.appendChild(svg('line', { 'class': 'mr', x1: L, x2: p.w - R, y1: Y(max / 4 * g), y2: Y(max / 4 * g) })); p.s.appendChild(svg('text', { 'class': 'osa', x: L - 6, y: Y(max / 4 * g) + 4, 'text-anchor': 'end' }, c(max / 4 * g) + (pc ? ' %' : ''))); }
    D30.forEach(function (x, d) {
      var s = D.soucet(x) || 1, dn = 0, gr = svg('g', { 'class': 'den-sl', style: '--i:' + d });
      x.forEach(function (v, q) { var w = pc ? v / s * 100 : v; gr.appendChild(svg('rect', { 'class': 'vrs', 'data-palivo': a[q].id, x: L + d * k + 1.5, width: k - 3, y: Y(dn + w), height: Math.max(0, Y(dn) - Y(dn + w)) })); dn += w; });
      gr.appendChild(svg('rect', { x: L + d * k, width: k, y: T, height: p.h - T - B, fill: 'transparent' }));
      gr.onpointermove = function (e) { ukazBub('<strong>' + D.datum(d * 24).tyden + ' ' + (d + 1) + '. 12.</strong>' + a.map(function (z, q) { return '<span data-palivo="' + z.id + '"><i></i>' + z.nazev + '<b>' + c(x[q], 0) + ' GWh</b><em>' + Math.round(x[q] / s * 100) + ' %</em></span>'; }).reverse().join('') + '<span class="sou">Dohromady<b>' + c(s, 0) + ' GWh</b></span>', e); };
      gr.onpointerleave = skryj; gr.onclick = function () { D.naProsinec(d * 24 + 12); };
      p.s.appendChild(gr);
      if (d % (p.w < 560 ? 5 : 2) === 0) p.s.appendChild(svg('text', { 'class': 'osa', x: L + d * k + k / 2, y: p.h - 8, 'text-anchor': 'middle' }, d + 1 + '.'));
    });
    if (!pc) p.s.appendChild(svg('text', { 'class': 'osa', x: L, y: 10 }, 'GWh za den'));
    KDY.v = null; minule = null;
  }
  function mrizka(id, v, barva, popis, klic, vyska) {
    var p = platno(id, vyska || p0()), L = 40, T = 20, k = (p.w - L - 4) / 24, r = (p.h - T - 4) / 30, max = Math.max.apply(null, v), min = Math.min.apply(null, v);
    for (var h = 0; h < 24; h += 3) p.s.appendChild(svg('text', { 'class': 'osa', x: L + h * k + k / 2, y: 13, 'text-anchor': 'middle' }, h + '.00'));
    for (var d = 0; d < 30; d += 3) p.s.appendChild(svg('text', { 'class': 'osa', x: L - 6, y: T + d * r + r * 0.8, 'text-anchor': 'end' }, d + 1 + '.'));
    v.forEach(function (x, i) {
      var q = svg('rect', { 'class': 'pol', x: (L + i % 24 * k + 0.7).toFixed(1), y: (T + Math.floor(i / 24) * r + 0.7).toFixed(1), width: (k - 1.4).toFixed(1), height: (r - 1.4).toFixed(1), style: 'fill:' + barvaSkaly(0.04 + (x - min) / (max - min || 1) * 0.96, 'var(--plech2)', barva) + ';--i:' + i % 24 });
      q.dataset.i = i; p.s.appendChild(q);
    });
    var k0 = svg('rect', { 'class': 'pol-ted', width: k, height: r }); p.s.appendChild(k0);
    function nast(h) { k0.setAttribute('x', L + h % 24 * k); k0.setAttribute('y', T + Math.floor(h / 24) * r); } nast(D.S.h); KDY[klic] = nast;
    p.s.onpointermove = function (e) { var i = e.target.dataset && e.target.dataset.i; if (i != null) ukazBub(popis(+i), e); else skryj(); };
    p.s.onpointerleave = skryj; p.s.onclick = function (e) { if (e.target.dataset.i != null) D.naProsinec(+e.target.dataset.i); };
  }
  function kalendar() { var z = Z.filter(function (x) { return x.id === V.kal; })[0], v = z ? z.v : D.CELKEM; mrizka('vyroba-graf', v, z ? 'var(--p-' + z.id + ')' : 'var(--ink)', function (i) { return '<strong>' + D.datum(i).tyden + ' ' + D.cas(i) + '</strong><span>' + (z ? z.nazev : 'Celé Česko') + '<b>' + c(v[i]) + ' MW</b></span>'; }, 'v'); minule = null; }
  function cifernik() {
    var p = platno('vyroba-graf', Math.max(340, p0())), a = akt(), pc = V.jed === 'pc', cx = p.w / 2, cy = p.h / 2, R = Math.min(p.w, p.h) / 2 - 24, r0 = R * 0.2, pr = a.map(function (z) { var o = []; for (var h = 0; h < 24; h++) { var s = 0, n = 0; for (var i = h; i < N; i += 24) { s += z.v[i]; n++; } o.push(s / n); } return o; });
    var sum = pr[0] ? pr[0].map(function (_, h) { return D.soucet(pr, function (x) { return x[h]; }); }) : [], max = pc ? 100 : Math.max.apply(null, sum.concat([1])), dn = sum.map(function () { return 0; });
    function P(h, v) { var u = h / 24 * Math.PI * 2 - Math.PI / 2, r = r0 + v / max * (R - r0); return [cx + Math.cos(u) * r, cy + Math.sin(u) * r]; }
    a.forEach(function (z, q) {
      var v = pr[q].map(function (x, h) { return pc ? x / sum[h] * 100 : x; }), ven = [], dov = [];
      for (var h = 0; h <= 24; h += 0.25) { var i = Math.floor(h) % 24, j = (i + 1) % 24, f = h % 1; dov.push(P(h, dn[i] + (dn[j] - dn[i]) * f)); ven.push(P(h, dn[i] + v[i] + (dn[j] + v[j] - dn[i] - v[i]) * f)); }
      p.s.appendChild(svg('path', { 'class': 'vrs cif', 'data-palivo': z.id, 'fill-rule': 'evenodd', style: 'transform-origin:' + cx + 'px ' + cy + 'px;--i:' + q, d: cesta(ven) + 'Z' + cesta(dov) + 'Z' })); v.forEach(function (x, h) { dn[h] += x; });
    });
    for (var h = 0; h < 24; h++) { var A = P(h, max), u = h / 24 * Math.PI * 2 - Math.PI / 2; p.s.appendChild(svg('line', { 'class': 'mr', x1: cx + Math.cos(u) * r0, y1: cy + Math.sin(u) * r0, x2: cx + Math.cos(u) * R, y2: cy + Math.sin(u) * R })); if (h % 3 === 0) p.s.appendChild(svg('text', { 'class': 'osa', x: cx + Math.cos(u) * (R + 14), y: cy + Math.sin(u) * (R + 14) + 4, 'text-anchor': 'middle' }, h + '.00')); }
    var ruka = svg('line', { 'class': 'ruka', x1: cx, y1: cy }); p.s.appendChild(ruka); p.s.appendChild(svg('circle', { 'class': 'stred', cx: cx, cy: cy, r: 5 }));
    function nast(x) { var u = x % 24 / 24 * Math.PI * 2 - Math.PI / 2; ruka.setAttribute('x2', cx + Math.cos(u) * (R + 4)); ruka.setAttribute('y2', cy + Math.sin(u) * (R + 4)); } nast(D.S.h); KDY.v = nast;
    p.s.onpointermove = function (e) { var r = p.s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * p.w - cx, y = (e.clientY - r.top) / r.height * p.h - cy; if (Math.hypot(x, y) > R + 10) return skryj(); var h = Math.round((Math.atan2(y, x) + Math.PI / 2) / Math.PI / 2 * 24 + 24) % 24; ukazBub('<strong>Průměr v ' + h + '.00</strong>' + a.map(function (z, q) { return '<span data-palivo="' + z.id + '"><i></i>' + z.nazev + '<b>' + c(pr[q][h], 0) + ' MW</b></span>'; }).reverse().join('') + '<span class="sou">Dohromady<b>' + c(sum[h], 0) + ' MW</b></span>', e); };
    p.s.onpointerleave = skryj; minule = null;
  }
  D.volba('vyroba-typ', function (h) { V.typ = h; vyroba(); });
  D.volba('vyroba-jed', function (h) { V.jed = h; vyroba(); });
  D.$('vyroba-leg').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (V.typ === 'kalendar') V.kal = b.dataset.id;
    else { V.zap[b.dataset.id] = !V.zap[b.dataset.id]; if (!akt().length) Z.forEach(function (z) { V.zap[z.id] = true; }); }
    vyroba();
  });

  // --- výměna přes hranice ----------------------------------------------------
  var Tk = D.CAS.toky, JM = { de: 'Německo', pl: 'Polsko', sk: 'Slovensko', at: 'Rakousko' }, H = { typ: 'saldo' };
  function schema() {
    var s = D.$('schema'); s.textContent = '';
    var m = { de: [90, 70, 'M168 70H300V150'], pl: [510, 70, 'M432 70H300V150'], sk: [510, 250, 'M432 250H300V170'], at: [90, 250, 'M168 250H300V170'] };
    Object.keys(m).forEach(function (k) {
      s.appendChild(svg('path', { 'class': 'vod', d: m[k][2] })); s.appendChild(svg('path', { 'class': 'vodp', id: 'vod-' + k, d: m[k][2] }));
      s.appendChild(svg('rect', { 'class': 'pole', x: m[k][0] - 78, y: m[k][1] - 34, width: 156, height: 68 }));
      s.appendChild(svg('text', { 'class': 'pole-n', x: m[k][0], y: m[k][1] - 10, 'text-anchor': 'middle' }, JM[k])); s.appendChild(svg('text', { 'class': 'pole-v', id: 'pol-' + k, x: m[k][0], y: m[k][1] + 19, 'text-anchor': 'middle' }));
    });
    s.appendChild(svg('rect', { 'class': 'pole cr', x: 200, y: 118, width: 200, height: 84 })); s.appendChild(svg('text', { 'class': 'pole-n', x: 300, y: 146, 'text-anchor': 'middle' }, 'Česko')); s.appendChild(svg('text', { 'class': 'pole-v', id: 'pol-cr', x: 300, y: 180, 'text-anchor': 'middle' })); schemaCas(D.S.h);
  }
  function schemaCas(h) {
    Object.keys(JM).forEach(function (k) {
      var v = D.sada().toky[k][h], e = D.$('vod-' + k), a = Math.abs(v) / 2700;
      e.style.strokeWidth = (3 + a * 13).toFixed(1); e.style.animationDuration = (2.6 - 2 * Math.min(1, a)).toFixed(2) + 's'; e.style.animationDirection = v >= 0 ? 'normal' : 'reverse'; e.dataset.smer = v >= 0 ? 'dovoz' : 'vyvoz';
      D.$('pol-' + k).textContent = (v >= 0 ? '→ ' : '← ') + c(Math.abs(v)) + ' MW';
    });
    var tt = D.ted(h); D.$('h-schema').textContent = 'Hranice ' + tt.den + '. ' + tt.mes + '. v ' + tt.hod + '.' + ('0' + tt.min).slice(-2);
    var s = D.sada().saldo[h]; D.$('pol-cr').textContent = (s >= 0 ? 'dováží ' : 'vyváží ') + c(Math.abs(s)) + ' MW';
  }
  function vymena() {
    var n = D.$('hranice-nap');
    if (H.typ === 'roky') {
      var r = window.JE_TRH.roky.saldoGWh.map(function (x) { return -x / 1000; }), p = platno('hranice-graf', 320), k = (p.w - 40) / r.length;
      r.forEach(function (v, i) { var h = v / 15 * 250, g = svg('g', { 'class': 'den-sl', style: '--i:' + i * 2 }); g.appendChild(svg('rect', { 'class': 'vyv', x: 36 + i * k + k * 0.12, width: k * 0.76, y: 285 - h, height: h })); g.appendChild(svg('text', { 'class': 'osa sil', x: 36 + i * k + k / 2, y: 278 - h, 'text-anchor': 'middle' }, c(v, 1))); p.s.appendChild(g); p.s.appendChild(svg('text', { 'class': 'osa', x: 36 + i * k + k / 2, y: 306, 'text-anchor': 'middle' }, p.w < 520 ? "'" + (16 + i) : 2016 + i)); });
      n.textContent = 'Čistý vývoz za rok v TWh podle ERÚ. Česko vyváží pořád, ale zhruba polovinu toho, co v roce 2018 nebo 2022.'; KDY.h = null; return;
    }
    if (H.typ === 'kalendar') { mrizka('hranice-graf', D.CAS.saldo.map(function (x) { return Math.max(0, -x); }), 'var(--d-vyvoz)', function (i) { var s = D.CAS.saldo[i]; return '<strong>' + D.cas(i) + '</strong><span>' + (s < 0 ? 'Vývoz' : 'Dovoz') + '<b>' + c(Math.abs(s)) + ' MW</b></span>'; }, 'h', 380); n.textContent = 'Čím sytější políčko, tím víc Česko v tu hodinu vyváželo. Prázdná políčka jsou hodiny dovozu.'; return; }
    var P = platno('hranice-graf', 320), L = 44, R = 8, po = H.typ === 'po', A = po ? 3000 : 3500, B = po ? 3000 : 1500;
    function X(i) { return L + i / (N - 1) * (P.w - L - R); } function Y(v) { return 14 + (A - v) / (A + B) * 278; }
    [A > 3000 ? 3000 : 2000, 1000, 0, -1000].concat(po ? [-2000] : []).forEach(function (v) { P.s.appendChild(svg('line', { 'class': v ? 'mr' : 'mr nula', x1: L, x2: P.w - R, y1: Y(v), y2: Y(v) })); P.s.appendChild(svg('text', { 'class': 'osa', x: L - 6, y: Y(v) + 4, 'text-anchor': 'end' }, c(Math.abs(v)))); });
    P.s.appendChild(svg('text', { 'class': 'osa sil', x: L + 6, y: 22 }, 'ven z Česka, MW')); P.s.appendChild(svg('text', { 'class': 'osa sil', x: L + 6, y: 288 }, 'k nám, MW'));
    if (po) Object.keys(JM).forEach(function (k, q) { var kl = 6, b = []; for (var i = 0; i < N; i += kl) b.push([X(i), Y(-D.soucet(Tk[k].slice(i, i + kl)) / Math.min(kl, N - i))]); P.s.appendChild(svg('path', { 'class': 'zeme z' + q, d: cesta(b) })); var e = b[b.length - 1]; P.s.appendChild(svg('text', { 'class': 'osa sil', x: P.w - R - 4, y: e[1] - 6, 'text-anchor': 'end' }, JM[k])); });
    else { var bo = D.CAS.saldo.map(function (v, i) { return [X(i), Y(-v)]; }); [['vyv', 0, Y(0)], ['dov', Y(0), 320 - Y(0)]].forEach(function (q, i) { var cl = svg('clipPath', { id: 'or' + i }); cl.appendChild(svg('rect', { x: 0, y: q[1], width: P.w, height: q[2] })); P.s.appendChild(cl); P.s.appendChild(svg('path', { 'class': q[0], 'clip-path': 'url(#or' + i + ')', d: cesta([[X(0), Y(0)]].concat(bo, [[X(N - 1), Y(0)]])) + 'Z' })); }); }
    osaX(P, X, 314);
    kurzor(P, 'h', X, 14, 292, L, R, function (i) { var s = D.CAS.saldo[i]; return '<strong>' + D.cas(i) + '</strong>' + Object.keys(JM).map(function (k) { return '<span>' + JM[k] + '<b>' + (Tk[k][i] >= 0 ? 'k nám ' : 'ven ') + c(Math.abs(Tk[k][i])) + ' MW</b></span>'; }).join('') + '<span class="sou">' + (s < 0 ? 'Čistý vývoz' : 'Čistý dovoz') + '<b>' + c(Math.abs(s)) + ' MW</b></span>'; });
    n.textContent = po ? 'Z Německa a Polska elektřina přitéká, na Slovensko a do Rakouska odtéká. Velká část jen projíždí. Šestihodinové průměry.' : 'Nad čárou Česko vyváží, pod ní dováží. Dovoz převážil ve 115 ze 720 hodin.';
  }
  D.volba('hranice-typ', function (h) { H.typ = h; vymena(); });

  // --- cena --------------------------------------------------------------------
  var C = { typ: 'rozpeti' };
  function cena() {
    var o = window.JE_TRH.ceny, n = D.$('cena-nap');
    if (C.typ === 'mapa') { mrizka('cena-graf', D.CAS.cena, 'var(--signal)', function (i) { return '<strong>' + D.datum(i).tyden + ' ' + D.cas(i) + '</strong><span>Cena<b>' + c(D.CAS.cena[i], 0) + ' EUR/MWh</b></span>'; }, 'c', 380); n.textContent = 'Nejdražší hodiny měsíce jsou podvečery 3. a 4. prosince. Kliknutím na políčko se tam portál přesune.'; return; }
    var p = platno('cena-graf', 320), L = 44, k = (p.w - L - 6) / 30, ob = C.typ === 'hodnota', max = ob ? 160 : 1000;
    function Y(v) { return 14 + (1 - v / max) * 272; }
    for (var g = 0; g <= 4; g++) { p.s.appendChild(svg('line', { 'class': 'mr', x1: L, x2: p.w - 6, y1: Y(max / 4 * g), y2: Y(max / 4 * g) })); p.s.appendChild(svg('text', { 'class': 'osa', x: L - 6, y: Y(max / 4 * g) + 4, 'text-anchor': 'end' }, c(max / 4 * g, 0))); }
    o.forEach(function (d, i) {
      var x = L + i * k + k / 2, gr = svg('g', { 'class': 'den-sl', style: '--i:' + i });
      if (ob) gr.appendChild(svg('rect', { 'class': 'vyv', x: x - k * 0.36, width: k * 0.72, y: Y(d.hodnota), height: Y(0) - Y(d.hodnota) }));
      else { gr.appendChild(svg('rect', { 'class': 'rozp', x: x - Math.min(5, k * 0.3), width: Math.min(10, k * 0.6), y: Y(d.max), height: Math.max(2, Y(d.min) - Y(d.max)) })); gr.appendChild(svg('line', { 'class': 'pru', x1: x - k * 0.42, x2: x + k * 0.42, y1: Y(d.cena), y2: Y(d.cena) })); }
      gr.appendChild(svg('rect', { x: x - k / 2, width: k, y: 0, height: 290, fill: 'transparent' }));
      gr.onpointermove = function (e) { ukazBub('<strong>' + d.den + '. 12.</strong><span>Průměr<b>' + c(d.cena, 0) + ' EUR/MWh</b></span><span>Nejlevněji<b>' + c(d.min, 0) + '</b></span><span>Nejdráž<b>' + c(d.max, 0) + '</b></span><span class="sou">Denní spotřeba by stála<b>' + c(d.hodnota, 0) + ' mil. EUR</b></span>', e); };
      gr.onpointerleave = skryj; gr.onclick = function () { D.naProsinec(i * 24 + 12); }; p.s.appendChild(gr);
      if (i % (p.w < 560 ? 5 : 3) === 0) p.s.appendChild(svg('text', { 'class': 'osa', x: x, y: 310, 'text-anchor': 'middle' }, i + 1 + '.'));
    });
    n.textContent = ob ? 'Miliony eur za den: spotřeba Česka v každé hodině krát cena denního trhu v téže hodině. Je to přepočet, velká část elektřiny se kupuje předem za jiné ceny.' : 'Sloupek je rozpětí čtvrthodinových cen během dne v EUR/MWh, vodorovná čárka průměr.'; KDY.c = null;
  }
  D.volba('cena-typ', function (h) { C.typ = h; cena(); });

  D.on('cas', function (h) { if (D.S.sada === 'prosinec') Object.keys(KDY).forEach(function (k) { if (KDY[k]) KDY[k](h); }); schemaCas(h); });
  var sirka = 0, cek;
  function vse() { minule = null; vyroba(); vymena(); cena(); }
  schema(); vse();
  addEventListener('resize', function () { if (innerWidth === sirka) return; sirka = innerWidth; clearTimeout(cek); cek = setTimeout(vse, 160); });
})();
