// Přehled elektráren: mozaika podle výkonu, žebříček, galerie a tabulka; hledání a filtr stavu.
(function () {
  'use strict';
  var c = D.cislo, esc = D.esc, FOTO = window.JE_FOTO || {}, S = { typ: 'mozaika', mira: 'instal', stav: 'jede', q: '' }, o = D.$('prehled-plocha'), tab = D.$('prehled-tab'), dl = {};
  function hodnota(m) { if (S.mira === 'instal') return D.vykon(m); return D.emise(m); }
  function txt(m) { var v = hodnota(m); return v == null ? 'neměří se' : S.mira === 'emise' ? D.tuny(v) : S.mira === 'vyuziti' ? Math.round(v) + ' %' : v ? c(v) + ' MW' : S.mira === 'instal' ? 'neznámý' : '0 MW'; }
  function seznam(vse) {
    var q = D.bez(S.q);
    return D.MISTA.filter(function (m) {
      var st = D.stavMista(m);
      return (vse || D.vidi(m)) && (S.stav === 'vse' || (S.stav === 'jede' ? st === 'provoz' : S.stav === 'plan' ? /priprava|stavba/.test(st) : st === S.stav)) && (!q || D.bez([m.nazev, m.kde, m.provozovatel, m.typ].join(' ')).indexOf(q) >= 0) && (S.mira === 'instal' || hodnota(m) != null);
    }).sort(function (a, b) { return hodnota(b) - hodnota(a); });
  }
  // rozložení mozaiky (squarified treemap)
  function rozloz(p, x, y, w, h) {
    var out = [], sum = D.soucet(p, function (q) { return q.v; }), i = 0;
    while (i < p.length && w > 0 && h > 0) {
      var kr = Math.min(w, h), pl = w * h, rad = [], s = 0, nej = Infinity;
      while (i + rad.length < p.length) {
        var n = p[i + rad.length], s2 = s + n.v, t = s2 / sum * pl / kr, hor = Math.max.apply(null, rad.concat(n).map(function (q) { var a = q.v / sum * pl / t; return Math.max(a / t, t / a); }));
        if (hor > nej) break; nej = hor; rad.push(n); s = s2;
      }
      var tl = s / sum * pl / kr, ps = 0;
      rad.forEach(function (q) { var a = q.v / s * kr; out.push({ m: q.m, x: w >= h ? x : x + ps, y: w >= h ? y + ps : y, w: w >= h ? tl : a, h: w >= h ? a : tl }); ps += a; });
      if (w >= h) { x += tl; w -= tl; } else { y += tl; h -= tl; }
      sum -= s; i += rad.length;
    }
    return out;
  }
  // Legenda pod přehledem: barva, druh, počet míst a jejich podíl. Zároveň filtruje, stejně jako tlačítka u mapy.
  function legenda() {
    var o2 = D.$('prehled-legenda'), vse = seznam(true), mir = function (m) { return S.mira === 'instal' ? D.vykon(m) : S.mira === 'emise' ? D.emise(m) : D.mereni(m).v; }, celk = D.soucet(vse, mir) || 1;
    o2.innerHTML = D.PALIVA.map(function (p) {
      var l = vse.filter(function (m) { return m.palivo === p.id; }); if (!l.length) return '';
      var v = D.soucet(l, mir), pod = S.mira === 'vyuziti' ? v / D.soucet(l, function (m) { return D.mereni(m).z; }) : v / celk, pr = pod * 100;
      return '<button type="button" data-druh="' + p.id + '" data-palivo="' + p.id + '" aria-pressed="' + !!D.S.druhy[p.id] + '"><i></i>' + D.ikona(p.id) + '<b>' + esc(p.kratce || p.nazev) + '</b><span>' + l.length + (l.length === 1 ? ' místo' : l.length < 5 ? ' místa' : ' míst') + '</span><span class="mw">' + (S.mira === 'emise' ? D.tuny(v) : c(v, 0) + ' MW') + '</span><em>' + (pr < 1 ? 'pod 1' : Math.round(pr)) + ' %</em></button>';
    }).join('');
    D.$('prehled-leg-text').textContent = (S.mira === 'vyuziti' ? 'Procenta říkají, jak moc zdroje daného druhu v měřený den jely.' : S.mira === 'emise' ? 'Ověřené emise za rok 2025, jen místa v systému povolenek. Procenta jsou podíl na součtu.' : 'Procenta jsou podíl na součtu.') + (S.typ === 'mozaika' ? ' Velikost dílku odpovídá hodnotě, u malých dílků uvidíte název po najetí nebo klepnutí.' : '') + ' Klik na druh ukáže jen jeho.';
  }
  var platno = document.createElement('canvas').getContext('2d');
  // velikost písma, při které se název do dílku vejde celý; 0 = nevejde se
  function pismo(t, w, h, max) {
    for (var p = max; p >= 12; p -= 1) {
      platno.font = '800 ' + p + 'px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';
      var rad = 1, x = 0, ok = true;
      t.split(/(?<=[ -])/).forEach(function (s) { var d = platno.measureText(s).width; if (d > w) ok = false; if (x + d > w) { rad++; x = d; } else x += d; });
      if (ok && rad * p <= h) return { p: p, r: rad };
    }
    return null;
  }
  function kresli() {
    legenda();
    var s = seznam(), st = D.soucet(s, D.vykon);
    D.$('prehled-pocet').textContent = s.length + (s.length === 1 ? ' místo' : s.length < 5 && s.length ? ' místa' : ' míst') + ', dohromady ' + c(st, 0) + ' MW instalovaných';
    o.dataset.typ = S.typ; tab.hidden = S.typ !== 'tabulka'; o.hidden = S.typ === 'tabulka';
    if (S.typ === 'tabulka') { var id = {}; s.forEach(function (m) { id[m.id] = 1; }); tab.querySelectorAll('tbody tr').forEach(function (r) { r.hidden = !id[r.dataset.id]; }); return; }
    if (!s.length) { o.innerHTML = '<p class="prazdno">Nic takového tu není. Zkuste jiný název nebo stav.</p>'; dl = {}; o.style.height = ''; return; }
    if (S.typ === 'mozaika') {
      if (!o.querySelector('.dl')) { o.textContent = ''; dl = {}; }
      var W = o.clientWidth, H = W < 620 ? 720 : Math.min(680, Math.max(480, innerHeight * 0.72)); o.style.height = H + 'px';
      var mv = Math.max(1, st * 0.0016), po = S.mira === 'instal' ? st : D.soucet(s, function (m) { return hodnota(m) || 0; }) || 1, sk = D.PALIVA.map(function (p) { var l = s.filter(function (m) { return m.palivo === p.id; }).map(function (m) { return { m: m, v: Math.max(po * 0.0028, hodnota(m) || 0) }; }); return { m: p, l: l, v: D.soucet(l, function (x) { return x.v; }) }; }).filter(function (x) { return x.l.length; }).sort(function (a, b) { return b.v - a.v; });
      var nove = {}, ram = [];
      rozloz(sk, 0, 0, W, H).forEach(function (r) { var g = sk.filter(function (x) { return x.m === r.m; })[0]; rozloz(g.l, r.x, r.y, r.w, r.h).forEach(function (q) { nove[q.m.id] = q; }); });
      Object.keys(dl).forEach(function (id) { if (!nove[id]) { dl[id].remove(); delete dl[id]; } });
      s.forEach(function (m) {
        var q = nove[m.id], e = dl[m.id]; if (!q) return;
        if (!e) { e = dl[m.id] = document.createElement('button'); e.type = 'button'; e.className = 'dl'; e.dataset.id = m.id; e.dataset.palivo = m.palivo; e.dataset.stav = D.stavMista(m); e.innerHTML = D.ikona(m.palivo, D.stavMista(m)) + '<b></b><span></span>'; o.appendChild(e); }
        e.querySelector('b').textContent = m.nazev; e.querySelector('span').textContent = txt(m); e.setAttribute('aria-label', m.nazev + ', ' + txt(m));
        e.style.cssText = 'left:' + q.x.toFixed(1) + 'px;top:' + q.y.toFixed(1) + 'px;width:' + q.w.toFixed(1) + 'px;height:' + q.h.toFixed(1) + 'px';
var pi = q.w > 34 && q.h > 22 ? pismo(m.nazev, q.w - 22, q.h - 14, Math.max(13, Math.min(34, Math.round(Math.sqrt(q.w * q.h) / 6.5)))) : null, zb = pi ? q.h - 14 - pi.r * pi.p : 0;
        platno.font = '600 16.5px "Sofia Sans Semi Condensed", sans-serif';
        var cis = pi && zb > 21 && platno.measureText(txt(m)).width < q.w - 20;
        e.dataset.v = !pi ? 0 : !cis ? 1 : q.w > 120 && zb > 74 ? 3 : 2; e.style.setProperty('--ps', (pi ? pi.p : 13) + 'px');
      });
      return;
    }
    dl = {}; o.style.height = '';
    if (S.typ === 'zebricek') { var max = Math.max.apply(null, s.map(function (m) { return hodnota(m) || 0; })) || 1; o.innerHTML = '<ol class="zeb">' + s.map(function (m, i) { return '<li style="--i:' + Math.min(i, 24) + '"><button type="button" data-id="' + m.id + '" data-palivo="' + m.palivo + '" data-stav="' + D.stavMista(m) + '">' + D.ikona(m.palivo, D.stavMista(m)) + '<b>' + esc(m.nazev) + '</b><span class="tyc"><i style="width:' + ((hodnota(m) || 0) / max * 100).toFixed(1) + '%"></i></span><span class="h">' + txt(m) + '</span></button></li>'; }).join('') + '</ol>'; }
    else { s.sort(function (a, b) { return !!FOTO[b.id] - !!FOTO[a.id] || hodnota(b) - hodnota(a); }); o.innerHTML = '<div class="gal">' + s.map(function (m) { var f = FOTO[m.id] && FOTO[m.id][0]; return '<button type="button" data-id="' + m.id + '" data-palivo="' + m.palivo + '" data-stav="' + D.stavMista(m) + '">' + (f ? '<img src="' + esc(f.src) + '" alt="" loading="lazy">' : '<span class="kres">' + D.ikona(m.palivo, D.stavMista(m)) + '</span>') + '<b>' + esc(m.nazev) + '</b><span>' + txt(m) + '</span></button>'; }).join('') + '</div>'; }
  }
  function klik(e) { var b = e.target.closest('[data-id]'); if (b) { D.vyber(b.dataset.id, 'prehled'); D.$('mapa').scrollIntoView({ behavior: D.klid ? 'auto' : 'smooth' }); } }
  o.addEventListener('click', klik); tab.addEventListener('click', function (e) { if (!e.target.closest('th, a:not([href^="#"])')) klik(e); });
  o.addEventListener('pointermove', function (e) { var b = e.target.closest('[data-id]'); if (b && e.pointerType === 'mouse') D.emit('najeti', { id: b.dataset.id, x: e.clientX, y: e.clientY }); });
  o.addEventListener('pointerleave', function () { D.emit('najeti', null); });
  tab.querySelectorAll('thead button').forEach(function (b, i) { b.addEventListener('click', function () { var sm = b.dataset.s === 'd' ? 'a' : 'd', t = tab.querySelector('tbody'); tab.querySelectorAll('thead button').forEach(function (x) { x.dataset.s = ''; }); b.dataset.s = sm; Array.from(t.rows).sort(function (x, y) { var A = x.cells[i].dataset.n || x.cells[i].textContent, B = y.cells[i].dataset.n || y.cells[i].textContent, r = x.cells[i].dataset.n != null ? A - B : A.localeCompare(B, 'cs'); return sm === 'a' ? r : -r; }).forEach(function (r) { t.appendChild(r); }); }); });
  D.volba('prehled-typ', function (h) { S.typ = h; if (h !== 'mozaika') o.textContent = ''; kresli(); });
  D.volba('prehled-mira', function (h) { S.mira = h; kresli(); });
  D.volba('prehled-stav', function (h) { S.stav = h; kresli(); });
  D.$('prehled-q').addEventListener('input', function () { S.q = this.value; kresli(); });
  D.on('filtr', kresli); kresli();
  var w = innerWidth; addEventListener('resize', function () { if (innerWidth !== w) { w = innerWidth; kresli(); } });
})();
