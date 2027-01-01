// Společný základ portálu: data, stav, události, pomocné funkce a ikony elektráren.
window.D = (function () {
  'use strict';
  var MISTA = window.JE_MISTA, PALIVA = window.JE_PALIVA, CEPS = window.JE_CEPS, CAS = window.JE_CAS;
  var klid = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STAVY = { provoz: 'V provozu', odstavka: 'V odstávce', priprava: 'V přípravě', stavba: 'Staví se', nepostaveno: 'Nepostaveno', ukonceno: 'Ukončeno' };

  function cislo(n, des) {
    if (n == null) return '–';
    var d = des != null ? des : Math.abs(n) < 100 && n % 1 ? 1 : 0;
    return Number(n).toLocaleString('cs-CZ', { maximumFractionDigits: d }).replace(/\s/g, '\u00a0');
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bez(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function soucet(p, f) { return p.reduce(function (s, x) { return s + (f ? f(x) : x); }, 0); }
  function $(id) { return document.getElementById(id); }
  function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }

  var podle = {};
  MISTA.forEach(function (m) { podle[m.id] = m; });

  function jede(b) { return b.stav === 'provoz' || b.stav === 'odstavka'; }
  function stavMista(m) {
    var s = m.bloky.map(function (b) { return b.stav; });
    return ['provoz', 'odstavka', 'ukonceno', 'stavba', 'priprava'].filter(function (x) { return s.indexOf(x) >= 0; })[0] || 'nepostaveno';
  }
  // instalovaný výkon toho, co stojí a běží; u ostatních původní nebo plánovaný
  function vykon(m) {
    var a = m.bloky.filter(jede);
    return soucet(a.length ? a : m.bloky, function (b) { return b.instal || 0; });
  }
  function vykonBloku(b) {               // jádro: měření ČEZ, u Temelína dopočet z procent reaktoru
    if (b.stav !== 'provoz' || b.reaktor == null) return 0;
    return b.mwe != null ? b.mwe : Math.round(b.instal * b.reaktor / 100);
  }
  // naměřený výkon zveřejňuje volně jen ČEZ u jaderných bloků (30. 12. v 7.00); výroba ostatních bloků v ENTSO-E volnou licenci nemá
  function namereno(m) {
    return m.palivo === 'jadro' && m.bloky.some(jede) ? soucet(m.bloky, vykonBloku) : null;
  }
  // ověřené emise CO₂ za poslední rok v tunách; null = místo není v systému povolenek
  var EMI = window.JE_EMISE;
  function emise(m) { var x = EMI && EMI.mista[m.id]; return x ? x.e[x.e.length - 1] : null; }
  function tuny(t) { return t >= 1e6 ? cislo(t / 1e6, 2) + ' mil. t' : t >= 1000 ? cislo(t / 1000, 0) + ' tis. t' : cislo(t, 0) + ' t'; }
  function mereni(m) {
    var x = namereno(m);
    if (x == null) return null;
    return typeof x === 'number' ? { v: x, z: vykon(m) } : x;
  }

  // --- časová osa ---
  var RADY = CEPS.rady, ZDROJE = [];
  PALIVA.forEach(function (p) { if (p.ceps) ZDROJE.push({ id: p.id, nazev: p.kratce || p.nazev, popis: p.ceps, v: RADY[p.id] }); });
  ZDROJE.push({ id: 'ostatni', nazev: 'Ostatní', popis: 'alternativní a závodní', v: RADY.ostatni });
  var N = CAS.n, CELKEM = [];
  for (var i = 0; i < N; i++) CELKEM.push(soucet(ZDROJE, function (z) { return z.v[i]; }));
  var DNY = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
  function datum(h) { return { den: Math.floor(h / 24) + 1, hod: h % 24, tyden: DNY[(Math.floor(h / 24) + 2) % 7] }; }   // 1. 12. 2026 je úterý
  function cas(h) { var d = datum(h); return d.den + '. 12. ' + ('0' + d.hod).slice(-2) + '.00'; }
  var instalDruhu = {};
  PALIVA.forEach(function (p) { instalDruhu[p.id] = soucet(MISTA.filter(function (m) { return m.palivo === p.id && stavMista(m) === 'provoz'; }), vykon); });
  // --- časové sady: prosinec 2026 po hodinách a živá data po čtvrthodinách (zive.json) ---
  var radyP = {}; ZDROJE.forEach(function (z) { radyP[z.id] = z.v; });
  var SADY = { prosinec: { n: N, krok: 3600, rady: radyP, spotreba: CAS.spotreba, cena: CAS.cena, saldo: CAS.saldo, toky: CAS.toky, celkem: CELKEM } };
  function sada() { return SADY[S.sada]; }
  function nactiZive(z) { z.celkem = z.spotreba.map(function (x, i) { return soucet(Object.keys(z.rady), function (k) { return z.rady[k][i]; }); }); SADY.zive = z; }
  var FMT = new Intl.DateTimeFormat('cs-CZ', { timeZone: 'Europe/Prague', day: 'numeric', month: 'numeric', year: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
  // okamžik v právě zvolené sadě: den, měsíc, rok, hodina, minuta, den v týdnu
  function ted(h) {
    if (S.sada === 'prosinec') { var d = datum(h); return { den: d.den, mes: 12, rok: 2026, hod: d.hod, min: 0, tyden: d.tyden }; }
    var z = SADY.zive, o = {}; FMT.formatToParts(new Date((z.od + h * z.krok) * 1000)).forEach(function (p) { o[p.type] = +p.value; });
    return { den: o.day, mes: o.month, rok: o.year, hod: o.hour, min: o.minute, tyden: DNY[new Date(Date.UTC(o.year, o.month - 1, o.day)).getUTCDay()] };
  }
  function hodina(h) { var t = ted(h); return t.hod + t.min / 60; }
  function prepni(id, h) { if (!SADY[id]) return; var zm = S.sada !== id; S.sada = id; S.h = h != null ? h : SADY[id].n - 1; if (zm) emit('sada', id); emit('cas', S.h); }
  function naProsinec(h) { if (S.sada !== 'prosinec') prepni('prosinec', h); else nastavCas(h); }
  // vytížení druhu v dané hodině 0–1; baterie a odpad ČEPS neměří
  function vytizeni(palivo, h) {
    var p0 = PALIVA.filter(function (p) { return p.id === palivo; })[0], jako = (p0 && p0.jako) || palivo, r = sada().rady[jako];
    if (!r) return 0.6;
    var strop = palivo === 'slunce' || palivo === 'vitr' ? Math.max(Math.max.apply(null, r), Math.max.apply(null, RADY[jako])) : soucet(PALIVA.filter(function (p) { return p.id === jako || p.jako === jako; }), function (p) { return instalDruhu[p.id]; });
    return Math.max(0, Math.min(1, r[h] / strop));
  }

  // --- stav a události ---
  var S = { h: N - 1, sada: 'prosinec', vybrane: null, druhy: {}, hraje: false }, posluchaci = {};
  PALIVA.forEach(function (p) { S.druhy[p.id] = true; });
  function on(e, f) { (posluchaci[e] = posluchaci[e] || []).push(f); }
  function emit(e, x) { (posluchaci[e] || []).forEach(function (f) { f(x); }); }
  function nastavCas(h) { h = Math.max(0, Math.min(sada().n - 1, Math.round(h))); if (h !== S.h) { S.h = h; emit('cas', h); } }
  function vyber(id, zdroj) {
    if (id && !podle[id]) return;
    S.vybrane = id || null;
    emit('vyber', { m: id ? podle[id] : null, zdroj: zdroj });
  }
  function vidi(m) { return S.druhy[m.palivo]; }

  // --- ikony: siluety skutečných staveb, výkres 24 × 24, zem na y = 9 ---
  function vez(x, w, h) { return '<path class="t" d="M' + (x - w) + ' 9C' + (x - w * 0.5) + ' 3 ' + (x - w * 0.5) + ' ' + (9 - h * 0.62) + ' ' + (x - w * 0.66) + ' ' + (9 - h) + 'H' + (x + w * 0.66) + 'C' + (x + w * 0.5) + ' ' + (9 - h * 0.62) + ' ' + (x + w * 0.5) + ' 3 ' + (x + w) + ' 9Z"/>'; }
  function para(x, y, r) { return '<g class="para" style="transform-origin:' + x + 'px ' + y + 'px"><circle cx="' + x + '" cy="' + y + '" r="' + r + '"/><circle cx="' + (x + 1) + '" cy="' + y + '" r="' + r * 0.8 + '"/><circle cx="' + (x + 0.4) + '" cy="' + y + '" r="' + r * 1.1 + '"/></g>'; }
  function komin(x, h) { return '<path class="t" d="M' + (x - 1.1) + ' 9L' + (x - 0.7) + ' ' + (9 - h) + 'H' + (x + 0.7) + 'L' + (x + 1.1) + ' 9Z"/><path class="pruh" d="M' + (x - 0.8) + ' ' + (10.5 - h) + 'H' + (x + 0.8) + 'M' + (x - 0.85) + ' ' + (13.5 - h) + 'H' + (x + 0.85) + '"/>'; }
  var KRESBY = {
    jadro: function () { return para(-5, -8, 2) + para(3, -8, 2) + vez(-5, 4.6, 15) + vez(3.2, 4.6, 15) + '<path class="t" d="M6.4 9V4.5a2.7 2.7 0 0 1 5.4 0V9Z"/>'; },
    uhli: function () { return para(7, -11.5, 1.5) + para(-7, -3.5, 1.8) + vez(-7, 4, 12) + komin(7, 20) + '<path class="t" d="M-3.6 9V-3H1.2V1H4.8V9Z"/><path class="okna" d="M-2.4-.6H0M-2.4 2H0M1.8 4H4"/>'; },
    // teplárna: kotelna s komínem a izolované potrubí s kompenzační smyčkou
    teplarna: function () { return para(-7, -11.5, 1.6) + komin(-7, 20) + '<path class="t" d="M-4.4 9V-1H3V9Z"/><path class="okna" d="M-2.8 1.6H1.4M-2.8 4.6H1.4"/><path class="trub" d="M3 6.4H5.4V1.6H9V6.4H12"/><path class="teplo" d="M6 -1.6q-1.2-1.6 0-3.2t0-3.2M9.4-1.6q-1.2-1.6 0-3.2t0-3.2"/>'; },
    // biomasa: kotelna, komín a hromada dřevní štěpky s listem
    biomasa: function () { return para(-8, -9.5, 1.4) + komin(-8, 18) + '<path class="t" d="M-5.6 9V-1L-1-4V9Z"/><path class="okna" d="M-4.2 2.4H-2.4M-4.2 5.4H-2.4"/><path class="hrom" d="M-.4 9Q2.4 1.6 5.6 2T12 9Z"/><path class="list" d="M3.6-1.2Q2.8-7.6 10-8.6 10.6-2 3.6-1.2ZM3.6-1.2L7.6-5.6"/>'; },
    plyn: function () { return para(-5, -5, 1.2) + para(1, -5, 1.2) + komin(-5, 13) + komin(1, 13) + '<path class="t" d="M-10 9V3H-2V0H11V9Z"/><path class="plamen" d="M7 7.4c-2-1.4-1-3.2.2-4.8 .3 1.4 1.9 1.9 1.5 3.6-.2.8-.9 1.2-1.7 1.2Z"/>'; },
    voda: function () { return '<path class="hlad" d="M-12-5H-3V9H-12Z"/><path class="t" d="M-4-8H0L6 9H-4Z"/><path class="proud" d="M.2-4.5C3-3.5 5.5 2 6.8 8M-.2-2.5C2-1 4 3 5.2 8"/><path class="hlad dole" d="M6 6.6q1.5-1.4 3 0t3 0V9H6Z"/>'; },
    slunce: function () { return '<circle class="slunko" cx="7" cy="-7" r="3"/><path class="nohy" d="M-6 3V9M4 3V9"/><path class="t" d="M-11 6L-7-4H8L4.5 6Z"/><path class="mrizka" d="M-9 1H6.3M-6-4L-9.4 6M-1-4L-4 6M4-4L1 6"/><path class="lesk" d="M-9 5L-5.4-3.4"/>'; },
    vitr: function () { return '<path class="t" d="M-.9 9L-.5-3H.5L.9 9Z"/><g class="rotor"><path class="t" d="M0-3L-.9-11.6 .5-12 .8-3ZM0-3L8 .6 7.4 1.9-.3-2.3ZM0-3L-7.2 2.3-8 1.1-.5-3.7Z"/><circle class="t" cx="0" cy="-3" r="1.1"/></g>'; },
    baterie: function () { return '<path class="t" d="M-11 9V-3H11V9Z"/><g class="clanky"><path d="M-9 7V-1"/><path d="M-5.4 7V-1"/><path d="M-1.8 7V-1"/><path d="M1.8 7V-1"/></g><path class="blesk" d="M8.4-1.2L5.6 3.6H7.6L6.8 7.4 9.8 2.4H7.8Z"/>'; },
    odpad: function () { return para(8, -9.5, 1.5) + komin(8, 18) + '<path class="t" d="M-11 9V2L-6-1V2L-1-1V-5H5V9Z"/><path class="okna" d="M-9 5H-3M.6-2H3.6M.6 1H3.6"/>'; }
  };
  function kresba(palivo) { return KRESBY[palivo] ? KRESBY[palivo]() : '<circle class="t" r="6"/>'; }
  function ikona(palivo, stav, trida) {
    return '<svg class="ik ' + (trida || '') + '" data-palivo="' + palivo + '" data-stav="' + (stav || 'provoz') + '" viewBox="-13 -15 26 26" aria-hidden="true">' + kresba(palivo) + '</svg>';
  }

  // Rozestoupí značky, které by se překrývaly, a drží je co nejblíž skutečné poloze (x0, y0). Používají obě mapy.
  window.JE_ROZESTUP = function (body, mezera) {
    for (var kolo = 0; kolo < 240; kolo++) {
      for (var i = 0; i < body.length; i++) for (var j = i + 1; j < body.length; j++) {
        var a = body[i], b = body[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r + mezera;
        if (d >= min) continue;
        if (d < 0.01) { dx = Math.cos(i * 2.4 + j); dy = Math.sin(i * 2.4 + j); d = 1; }
        var o = (min - Math.min(d, min)) / 2 + 0.01, va = b.r / (a.r + b.r) * 2, vb = 2 - va;
        a.x -= dx / d * o * va; a.y -= dy / d * o * va; b.x += dx / d * o * vb; b.y += dy / d * o * vb;
      }
      if (kolo < 205) body.forEach(function (p) { p.x += (p.x0 - p.x) * 0.045; p.y += (p.y0 - p.y) * 0.045; });
    }
  };

  // přepínač voleb: <div data-volba="nazev"><button data-h="hodnota">
  function volba(id, fn) {
    var o = $(id);
    o.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-h]');
      if (!b) return;
      o.querySelectorAll('button[data-h]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      fn(b.dataset.h);
    });
  }

  return { MISTA: MISTA, PALIVA: PALIVA, ZDROJE: ZDROJE, CELKEM: CELKEM, CAS: CAS, N: N, STAVY: STAVY, S: S, klid: klid, podle: podle,
    cislo: cislo, esc: esc, bez: bez, soucet: soucet, $: $, css: css, jede: jede, stavMista: stavMista, vykon: vykon, vykonBloku: vykonBloku, mereni: mereni,
    datum: datum, cas: cas, vytizeni: vytizeni, on: on, emit: emit, nastavCas: nastavCas, vyber: vyber, vidi: vidi, kresba: kresba, ikona: ikona, volba: volba, emise: emise, tuny: tuny, sada: sada, sady: SADY, nactiZive: nactiZive, ted: ted, hodina: hodina, prepni: prepni, naProsinec: naProsinec };
})();
