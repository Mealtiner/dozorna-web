// Karta elektrárny: 3D model, fotografie, bloky, emise, kamera a odkazy.
(function () {
  'use strict';
  var c = D.cislo, esc = D.esc, FOTO = window.JE_FOTO || {}, KAM = window.JE_KAMERY, zal = 'model';
  var PROHLIDKY = { temelin: 'temelin', dukovany: 'dukovany', 'dlouhe-strane': 'dlouhe-strane', ledvice: 'ledvice', lipno: 'lipno', melnik: 'melnik', orlik: 'orlik', pocerady: 'pocerady', 'pocerady-plyn': 'pocerady', stechovice: 'stechovice', strekov: 'strekov', tusimice: 'tusimice', hodonin: 'hodonin', detmarovice: 'detmarovice' };

  function vykonTxt(b) {
    if (b.instal == null) return 'výkon neznámý';
    if (b.stav === 'odstavka') return '0 MW';
    if (b.reaktor != null && b.stav === 'provoz') return (b.mwe == null ? '≈ ' : '') + c(D.vykonBloku(b)) + ' MW';
    return c(b.instal) + ' MW';
  }
  // popisek nad blokem ve 3D modelu
  function stitek(b) {
    var t = b.stav === 'provoz' ? vykonTxt(b) : { odstavka: 'odstávka', priprava: 'plán', stavba: 'staví se', ukonceno: 'ukončeno', nepostaveno: 'nepostaveno' }[b.stav];
    return b.nazev && b.c === 1 && b.stav === 'provoz' ? t : '<b>' + esc(b.c) + '</b>' + t;
  }
  function bloky(m) {
    return '<ol class="bloky">' + m.bloky.map(function (b) {
      var p = [];
      if (b.reaktor != null && b.stav === 'provoz') p.push('Reaktor na ' + b.reaktor + ' %.');
      if (b.vyrobaRok) p.push('Letos vyrobil ' + c(b.vyrobaRok / 1000) + ' GWh.');
      if (b.pozn) p.push(b.pozn);
      return '<li data-stav="' + b.stav + '"><span class="kontrolka" aria-hidden="true"></span><div><p class="r"><strong>' + esc(b.nazev || (m.jednotka || 'Blok') + ' ' + b.c) + '</strong><span class="st">' + D.STAVY[b.stav].toLowerCase() + '</span><span class="hod">' + vykonTxt(b) + '</span></p>' +
        (b.reaktor != null && b.stav === 'provoz' ? '<div class="sloup"><i style="width:' + b.reaktor + '%"></i></div>' : '') + (p.length ? '<p class="pozn">' + esc(p.join(' ')) + '</p>' : '') + '</div></li>';
    }).join('') + '</ol>';
  }
  function velke(m) {
    var st = D.stavMista(m), n = D.mereni(m), v = D.vykon(m);
    if (st === 'provoz' && n) return ['' + (m.id === 'temelin' ? '≈ ' : '') + c(n.v), 'MW 30. 12. v 7.00', Math.round(n.v / n.z * 100) + ' % z instalovaných ' + c(n.z) + ' MW', n.v / n.z];
    if (!v) return ['?', '', 'výkon tohoto místa není zveřejněný', 0];
    return [c(v), 'MW', st === 'provoz' ? 'instalovaný výkon, okamžitý se nezveřejňuje' : st === 'ukonceno' ? 'původní výkon, elektrárna už neběží' : 'plánovaný výkon, ' + D.STAVY[st].toLowerCase(), 0];
  }

  // emise z registru povolenek: poslední rok a sloupce od roku 2013
  function emise(m) {
    var x = window.JE_EMISE.mista[m.id]; if (!x) return '';
    var R = window.JE_EMISE.roky, max = Math.max.apply(null, x.e), i = x.e.length - 1; while (i > 0 && x.e[i] == null) i--;
    return '<div class="k-emise"><p><b>' + D.tuny(x.e[i]) + '</b> CO₂ v roce ' + (R[0] + i) + (x.e[0] && i > 0 ? ', ' + (x.e[i] < x.e[0] ? 'o ' + Math.round((1 - x.e[i] / x.e[0]) * 100) + ' % méně' : 'o ' + Math.round((x.e[i] / x.e[0] - 1) * 100) + ' % více') + ' než v roce ' + R[0] : '') + '</p><div class="roky" role="img" aria-label="Emise od roku ' + R[0] + ' do roku ' + R[1] + '">' + x.e.map(function (v, k) { return '<i style="--v:' + (v / max || 0).toFixed(3) + '" title="' + (R[0] + k) + ': ' + (v == null ? 'bez údaje' : D.tuny(v)) + '"></i>'; }).join('') + '</div><p class="roky-p"><span>' + R[0] + '</span><span>' + R[1] + '</span></p>' + (x.pozn ? '<p class="pozn">' + esc(x.pozn) + '</p>' : '') + '</div>';
  }
  function ukaz(m) {
    var k = D.$('karta'), st = D.stavMista(m), v = velke(m), f = FOTO[m.id], kam = KAM.filter(function (x) { return x.u.indexOf(m.id) >= 0; })[0];
    k.dataset.palivo = m.palivo; k.dataset.stav = st;
    var zalozky = [['model', '3D model']];
    if (f && f.length) zalozky.push(['foto', f.length > 1 ? 'Fotky' : 'Fotka']);
    if (kam) zalozky.push(['kamera', 'Kamera']);
    if (!zalozky.some(function (z) { return z[0] === zal; })) zal = 'model';
    D.$('karta-zal').innerHTML = zalozky.length > 1 ? zalozky.map(function (z) { return '<button type="button" data-z="' + z[0] + '" aria-pressed="' + (z[0] === zal) + '">' + z[1] + '</button>'; }).join('') : '';
    D.$('karta-text').innerHTML = '<header>' + D.ikona(m.palivo, st) + '<div><h2>' + esc(m.nazev) + '</h2><p>' + esc(m.typ) + '</p></div></header>' +
      '<div class="velke"><strong>' + v[0] + '</strong><span>' + v[1] + '</span><p>' + v[2] + '</p>' + (v[3] ? '<div class="sloup"><i style="width:' + Math.min(100, v[3] * 100).toFixed(0) + '%"></i></div>' : '') + '</div>' +
      '<p class="shrnuti">' + esc(m.shrnuti) + '</p>' + emise(m) + bloky(m) +
      '<dl>' + [['Kde', m.kde], ['Provozovatel', m.provozovatel], ['Souřadnice', m.lat.toFixed(m.presnaPoloha ? 4 : 2).replace('.', ',') + ' N, ' + m.lon.toFixed(m.presnaPoloha ? 4 : 2).replace('.', ',') + ' E' + (m.presnaPoloha ? '' : ' (přibližně)')]].concat(m.fakta).map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>' +
      (window.JE_WEB ? '<p><a class="tl vedl" href="' + window.JE_WEB + 'elektrarny/' + m.id + '/">Celá stránka elektrárny</a></p>' : '') +
      (PROHLIDKY[m.id] ? '<p><a class="tl" href="https://virtualniprohlidky.cez.cz/cez-' + PROHLIDKY[m.id] + '" target="_blank" rel="noopener">Projít virtuální prohlídku ČEZ</a></p>' : '') +
      '<p class="zdroj">Zdroje: ' + m.zdroje.map(function (z) { return '<a href="' + esc(z.u) + '" target="_blank" rel="noopener">' + esc(z.t) + '</a>'; }).join(', ') + '</p>';
    pohled(m); k.hidden = false; requestAnimationFrame(function () { k.classList.add('ven'); }); k.scrollTop = 0;
    document.body.classList.add('s-kartou');
  }
  function pohled(m) {
    var o = D.$('karta-media'), f = FOTO[m.id], kam = KAM.filter(function (x) { return x.u.indexOf(m.id) >= 0; })[0], jine = D.$('karta-jine');
    o.dataset.z = zal; jine.textContent = '';
    if (zal === 'foto') {
      jine.innerHTML = '<div class="fotky">' + f.map(function (x) { return '<figure><img src="' + esc(x.src) + '" alt="' + esc(m.nazev + ': ' + x.popis) + '" loading="lazy"><figcaption>' + esc(x.popis) + '. Foto <a href="' + esc(x.str) + '" target="_blank" rel="noopener">' + esc(x.autor) + '</a>, ' + esc(x.lic) + '</figcaption></figure>'; }).join('') + '</div>';
    } else if (zal === 'kamera') { jine.innerHTML = D.kamera(kam); D.oziv(jine); }
    else try { window.JE3D.ukaz(m, D.$('prohlizec'), stitek); window.JE3D.svetlo(D.hodina(D.S.h)); } catch (e) { jine.innerHTML = '<p class="bez3d">Prohlížeč nepovolil 3D zobrazení.</p>'; }
  }
  function zavri() { var k = D.$('karta'); k.classList.remove('ven'); document.body.classList.remove('s-kartou'); setTimeout(function () { if (!D.S.vybrane) k.hidden = true; }, D.klid ? 0 : 420); }

  D.on('vyber', function (e) { if (e.m) ukaz(e.m); else zavri(); });
  D.on('cas', function (h) { if (!D.$('karta').hidden) window.JE3D.svetlo(D.hodina(h)); });
  D.$('karta-zal').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; zal = b.dataset.z; this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); pohled(D.podle[D.S.vybrane]); });
  D.$('karta-zavri').addEventListener('click', function () { D.vyber(null); });
  D.prebarviKartu = function () { if (D.S.vybrane && zal === 'model') pohled(D.podle[D.S.vybrane]); };
})();
