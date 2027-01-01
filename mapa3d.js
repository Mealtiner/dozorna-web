// Položená mapa Česka (three.js): malé modely elektráren, toky přes hranice, denní světlo a přelety. Jednotka scény je 1 km.
window.MAPA3D = (function () {
  'use strict';
  var T = window.THREE, S = null, v3 = T && new T.Vector3();
  var LON = 15.475, LAT = 49.804, KM = 111.2, COS = Math.cos(49.8 * Math.PI / 180), DESKA = 9, PREVYSENI = 1.35;
  function barva(n) { return new T.Color(D.css(n)); }
  function km(lon, lat) { return [(lon - LON) * COS * KM, -(lat - LAT) * KM]; }

  function mozaika() {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { g.fillStyle = 'rgba(0,0,0,' + (0.015 + ((i * 7 + j * 5) % 4) * 0.012) + ')'; g.fillRect(i * 32, j * 32, 32, 32); }
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.5;
    for (var k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32, 128); g.moveTo(0, k * 32); g.lineTo(128, k * 32); g.stroke(); }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 36, 1 / 36); t.anisotropy = 8;
    return t;
  }

  function deska(koren) {
    var vrch = new T.MeshLambertMaterial({ color: barva('--m-mapa'), map: mozaika() }), bok = new T.MeshLambertMaterial({ color: barva('--m-mapa-bok') }), h = [];
    window.JE_GEO.kraje.forEach(function (k) {
      var m = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(k.map(function (b) { var p = km(b[0], b[1]); return new T.Vector2(p[0], -p[1]); })), { depth: DESKA, bevelEnabled: false }), [vrch, bok]);
      m.rotation.x = -Math.PI / 2; m.position.y = -DESKA; m.receiveShadow = true;
      koren.add(m);
      k.forEach(function (b, i) { var a = km(b[0], b[1]), c = k[(i + 1) % k.length], d = km(c[0], c[1]); h.push(a[0], 0.3, a[1], d[0], 0.3, d[1]); });
    });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(h, 3));
    koren.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: barva('--ink-2'), transparent: true, opacity: 0.5 })));
  }

  // Řeky: pás podél toku, po kterém se posouvá textura od pramene k ústí. Šířka roste po proudu, nádrže jsou širší a schematické.
  function vlneni() {
    var c = document.createElement('canvas'); c.width = 32; c.height = 128;
    var g = c.getContext('2d'); g.fillStyle = '#c4d6e4'; g.fillRect(0, 0, 32, 128);
    [[4, 8, 5, 46], [15, 40, 6, 58], [25, 84, 4, 38], [9, 92, 3, 30]].forEach(function (q) { var gr = g.createLinearGradient(0, q[1], 0, q[1] + q[3]); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(q[0], q[1], q[2], q[3]); });
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  }
  function pas(b, sirka, y, uz) {
    var d = 0, i;
    for (i = 0; i < b.length; i++) {
      var p = b[Math.max(0, i - 1)], n = b[Math.min(b.length - 1, i + 1)], dx = n[0] - p[0], dy = n[1] - p[1], l = Math.hypot(dx, dy) || 1, s = sirka(i) / 2;
      if (i) d += Math.hypot(b[i][0] - b[i - 1][0], b[i][1] - b[i - 1][1]);
      uz.p.push(b[i][0] - dy / l * s, y, b[i][1] + dx / l * s, b[i][0] + dy / l * s, y, b[i][1] - dx / l * s);
      uz.u.push(0, -d / 16, 1, -d / 16);
      if (i) { var k = uz.p.length / 3 - 4; uz.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
  }
  // zaoblení lomené čáry (Chaikin), ať meandry nejsou hranaté; třetí souřadnice (šířka) se zaobluje s nimi
  function zaobli(b, n) { while (n--) { var o = [b[0]]; for (var i = 0; i < b.length - 1; i++) { var p = b[i], q = b[i + 1]; o.push(p.map(function (v, k) { return v * 0.75 + q[k] * 0.25; }), p.map(function (v, k) { return v * 0.25 + q[k] * 0.75; })); } o.push(b[b.length - 1]); b = o; } return b; }
  function reky(koren) {
    if (!window.JE_REKY) return { popis: [] };
    var uz = { p: [], u: [], i: [] }, popis = [], kap = function (x) { var q = km(x[0], x[1]); return [q[0], q[1], x[2] || 0]; };
    window.JE_REKY.reky.forEach(function (r) {
      var b = zaobli(r.b.map(kap), 2), n = b.length, od = r.r === 1 ? 0.7 : 0.45, po = r.r === 1 ? 2.5 : 1.15;
      pas(b, function (i) { return od + (po - od) * Math.pow(i / n, 0.7); }, 0.42, uz);
      if (r.r === 1) { var q = b[Math.round(r.p * (n - 1))]; popis.push({ n: r.n, x: q[0], z: q[1] }); }
    });
    window.JE_REKY.nadrze.forEach(function (r) { var b = zaobli(zaobli(r.map(kap).reverse(), 3).filter(function (x, i, a) { return i % 4 === 0 || i === a.length - 1; }), 2); pas(b, function (i) { return b[i][2]; }, 0.46, uz); });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(uz.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uz.u, 2)); g.setIndex(uz.i); g.setAttribute('normal', new T.Float32BufferAttribute(uz.p.map(function (x, i) { return i % 3 === 1 ? 1 : 0; }), 3));
    var t = vlneni(), m = new T.Mesh(g, new T.MeshLambertMaterial({ color: barva('--m-reka'), map: t }));
    m.receiveShadow = true; koren.add(m);
    return { t: t, m: m, popis: popis };
  }

  // Přenosová síť z OpenStreetMap: pásy nad deskou (400 kV žlutě, 220 kV světle), stožáry a rozvodny.
  function sitMapy(koren) {
    var g = new T.Group(), V = window.JE_SIT, stoz = []; g.visible = false; koren.add(g); if (!V) return g;
    [['v220', 0.95, 0.42, '#eef1ea'], ['v400', 1.35, 0.7, '#f5c211']].forEach(function (q, i) {
      var tma = { p: [], u: [], i: [] }, jas = { p: [], u: [], i: [] };
      V[q[0]].forEach(function (l) { var b = l.map(function (x) { return km(x[0], x[1]); }), d = 0; pas(b, function () { return q[1]; }, 2.5 + i * 0.3, tma); pas(b, function () { return q[2]; }, 2.56 + i * 0.3, jas); b.forEach(function (p, k) { if (k) d += Math.hypot(p[0] - b[k - 1][0], p[1] - b[k - 1][1]); if (d > 9 || !k) { stoz.push(p); d = 0; } }); });
      [[tma, '#20261f'], [jas, q[3]]].forEach(function (z) { var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(z[0].p, 3)); ge.setIndex(z[0].i); g.add(new T.Mesh(ge, new T.MeshBasicMaterial({ color: z[1] }))); });
    });
    var im = new T.InstancedMesh(new T.ConeGeometry(0.34, 2.7, 4), new T.MeshLambertMaterial({ color: '#4a5358' }), stoz.length), o = new T.Object3D(); stoz.forEach(function (p, i) { o.position.set(p[0], 1.35, p[1]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); g.add(im);
    V.rozvodny.forEach(function (r) { var p = km(r[1], r[2]), v = r[3] === 400, a = new T.Mesh(new T.BoxGeometry(v ? 4 : 3, 3.4, v ? 4 : 3), new T.MeshLambertMaterial({ color: '#20261f' })), b = new T.Mesh(new T.BoxGeometry(v ? 2.6 : 1.9, 0.5, v ? 2.6 : 1.9), new T.MeshBasicMaterial({ color: v ? '#f5c211' : '#eef1ea' })); a.position.set(p[0], 1.7, p[1]); b.position.set(p[0], 3.6, p[1]); g.add(a, b); });
    return g;
  }
  // Menší zdroje: sloupec za každou dlaždici mozaiky, výška roste s výkonem (mírně stlačeně, aby byly vidět i malé).
  function maleMapy(koren) {
    var V = window.JE_VYROBNY, d = D.S.maleDruh, l = V.dlazdice.filter(function (x) { return x[2 + d] > 0; }), jm = V.druhy[d], cb = barva('--p-' + (jm === 'bioplyn' ? 'biomasa' : jm)), sv = new T.Color('#f4f1e4'), im = new T.InstancedMesh(new T.BoxGeometry(5, 1, 5), new T.MeshLambertMaterial({ color: '#ffffff', emissive: cb, emissiveIntensity: 0.28 }), l.length), o = new T.Object3D();
    var DL = 14, LON0 = 12.092, LAT1 = 51.056, K = 940 / ((18.859 - LON0) * COS), nej = Math.max.apply(null, l.map(function (x) { return x[2 + d]; }));
    l.forEach(function (x, i) { var lo = LON0 + ((x[0] + 0.5) * DL - 30) / K / COS, la = LAT1 - ((x[1] + 0.5) * DL - 30) / K, p = km(lo, la), u = Math.pow(x[2 + d] / nej, 0.72), h = Math.max(0.5, 44 * u); im.setColorAt(i, cb.clone().lerp(sv, 0.55 * (1 - Math.min(1, u * 2.2)))); o.position.set(p[0], h / 2 + 0.3, p[1]); o.scale.set(1, h, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = true; koren.add(im); return im;
  }

  function misto(m, bod) {
    var g = new T.Group(), d = window.JE3D.mini(m), PREV = m.palivo === 'voda' ? 1.15 : PREVYSENI, okna = d.casti.filter(function (c) { return c.userData.svit; }), k = bod.r / d.polomer, stoji = m.bloky.some(D.jede), stav = D.stavMista(m);
    var pods = new T.Mesh(new T.CylinderGeometry(bod.r * 1.07, bod.r * 1.13, 1, 44), new T.MeshLambertMaterial({ color: barva('--p-' + m.palivo), transparent: !stoji, opacity: stoji ? 1 : 0.35 }));
    pods.position.y = 0.5; pods.receiveShadow = true; g.add(pods);
    var model = new T.Group(); d.casti.forEach(function (c) { model.add(c); });
    model.scale.set(k, k * PREV, k); model.position.y = 1.05; g.add(model);
    var rotory = d.rotory.map(function (r) { r.m.scale.setScalar(k); r.m.position.set(r.p.x * k, 1.05 + r.p.y * k * PREV, r.p.z * k); g.add(r.m); return r.m; });
    g.position.set(bod.x, 0, bod.y);
    var vyska = Math.max(4, d.vyska * k * PREV);
    var zasah = new T.Mesh(new T.CylinderGeometry(bod.r * 1.15, bod.r * 1.15, vyska + 1, 12), new T.MeshBasicMaterial({ visible: false }));
    zasah.position.y = (vyska + 1) / 2; zasah.userData.id = m.id; g.add(zasah);
    var kruh = new T.Mesh(new T.RingGeometry(bod.r * 1.2, bod.r * 1.36, 56), new T.MeshBasicMaterial({ color: barva('--signal'), side: T.DoubleSide }));
    kruh.rotation.x = -Math.PI / 2; kruh.position.y = 0.6; kruh.visible = false; g.add(kruh);
    // záře v noci: zdroj, který jede, svítí barvou svého druhu
    var zare = null;
    if (stav === 'provoz') {
      zare = new T.Sprite(new T.SpriteMaterial({ map: window.JE3D.textura(), color: barva('--p-' + m.palivo).lerp(new T.Color('#ffc65c'), 0.6), blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
      zare.scale.setScalar(bod.r * 2.5); zare.position.y = 1; g.add(zare);
    }
    if (Math.hypot(bod.x - bod.x0, bod.y - bod.y0) > 2.5) {
      var mat = new T.LineBasicMaterial({ color: barva('--ink') });
      g.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0.6, 0), new T.Vector3(bod.x0 - bod.x, 0.6, bod.y0 - bod.y)]), mat));
    }
    var pary = [];
    d.pary.slice(0, 3).forEach(function (p, j) {
      for (var i = 0; i < 4; i++) {
        var s = new T.Sprite(new T.SpriteMaterial({ map: window.JE3D.textura(), transparent: true, depthWrite: false, opacity: 0, rotation: i * 1.7 + j }));
        g.add(s);
        pary.push({ s: s, f: i / 4 + j * 0.13, x: p.x * k, y: 1.05 + p.y * k * PREV, z: p.z * k, r: Math.max(0.5, p.r * k), voda: p.voda });
      }
    });
    // vrstva CO₂: sloupec z kostek, jedna je 100 tisíc tun za rok
    var emi = null, et = D.emise(m);
    if (et >= 5e4) {
      var nk = Math.max(1, Math.round(et / 1e5)), str = nk > 12 ? 2 : 1, vr = str * str, km1 = 2.6, im = new T.InstancedMesh(new T.BoxGeometry(km1 * 0.86, km1 * 0.86, km1 * 0.86), new T.MeshLambertMaterial({ color: barva('--p-' + m.palivo) }), nk), mt = new T.Matrix4();
      for (var q = 0; q < nk; q++) { mt.setPosition(((q % str) - (str - 1) / 2) * km1, (Math.floor(q / vr) + 0.5) * km1, (Math.floor((q % vr) / str) - (str - 1) / 2) * km1); im.setMatrixAt(q, mt); }
      im.castShadow = true; emi = new T.Group(); emi.add(im); emi.position.y = 1.05; emi.scale.y = 0.001; emi.visible = false; emi.userData = { vyska: Math.ceil(nk / vr) * km1 }; g.add(emi);
    }
    return { okna: okna, stojiTu: stav === 'provoz', pods: pods, emi: emi, m: m, g: g, model: model, zasah: zasah, kruh: kruh, pary: pary, rotory: rotory, zare: zare, vyska: vyska, bod: bod };
  }

  // Toky přes hranice: oblouk, po kterém běží kuličky; směr a množství podle hodiny na časové ose.
  var HRANICE = { de: ['Německo', [-262, -52], [-150, -22]], pl: ['Polsko', [142, -118], [70, -52]], sk: ['Slovensko', [262, 62], [165, 28]], at: ['Rakousko', [42, 148], [22, 62]] };
  function toky(koren) {
    return Object.keys(HRANICE).map(function (id) {
      var h = HRANICE[id], a = new T.Vector3(h[1][0], 0, h[1][1]), b = new T.Vector3(h[2][0], 1, h[2][1]);
      var kr = new T.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).setY(34), b);
      koren.add(new T.Mesh(new T.TubeGeometry(kr, 40, 0.45, 6), new T.MeshBasicMaterial({ color: barva('--ink-2'), transparent: true, opacity: 0.45 })));
      var kul = [];
      for (var i = 0; i < 13; i++) { var m = new T.Mesh(new T.SphereGeometry(1.7, 10, 8), new T.MeshBasicMaterial({ color: barva('--signal') })); koren.add(m); kul.push(m); }
      return { id: id, nazev: h[0], kr: kr, kul: kul, stred: a.clone().lerp(b, 0.32).setY(26), v: 0, cil: 0 };
    });
  }

  function sestav() {
    var sc = new T.Scene(), koren = new T.Group();
    var ob = new T.HemisphereLight(0xffffff, barva('--m-zem'), 0.62), sl = new T.DirectionalLight(0xfff4e0, 0.55);
    sl.castShadow = true; sl.shadow.mapSize.set(4096, 4096);
    var c = sl.shadow.camera; c.left = -290; c.right = 290; c.top = 250; c.bottom = -250; c.near = 10; c.far = 1000; sl.shadow.bias = -0.0006;
    sc.add(ob, sl, sl.target, koren);
    deska(koren);
    var body = D.MISTA.map(function (m) { var p = km(m.lon, m.lat); return { x: p[0], y: p[1], x0: p[0], y0: p[1], r: (4.2 + Math.sqrt(D.vykon(m)) * 0.19) * (m.bloky.some(D.jede) ? 1 : 0.72) }; });
    window.JE_ROZESTUP(body, 1.1);
    var rk = reky(koren);
    return { koren: koren, sit: sitMapy(koren), male: null, sc: sc, ob: ob, sl: sl, reky: rk, toky: toky(koren), mista: D.MISTA.map(function (m, i) { var x = misto(m, body[i]); koren.add(x.g); return x; }) };
  }

  function popisky() {
    var vr = S.obal.querySelector('.stitky3d');
    vr.textContent = '';
    S.d.mista.forEach(function (x) {
      x.el = document.createElement('div'); x.el.className = 'cedule'; x.el.dataset.palivo = x.m.palivo;
      x.el.textContent = x.m.naMape || x.m.nazev;
      vr.appendChild(x.el); x.w = x.el.offsetWidth; x.h = x.el.offsetHeight;
    });
    S.d.toky.forEach(function (t) { t.el = document.createElement('div'); t.el.className = 'cedule tok-cedule'; vr.appendChild(t.el); });
    S.d.reky.popis.forEach(function (x) { x.el = document.createElement('div'); x.el.className = 'reka-jm'; x.el.textContent = x.n; vr.appendChild(x.el); x.w = x.el.offsetWidth; x.h = x.el.offsetHeight; });
    S.poradi = S.d.mista.slice().sort(function (a, b) { return b.bod.r - a.bod.r; });
  }
  function uklid(o) { o.traverse(function (x) { if (x.geometry) x.geometry.dispose(); if (x.material) [].concat(x.material).forEach(function (m) { m.dispose(); }); }); }
  function postav() { if (S.d) uklid(S.d.sc); S.d = sestav(); popisky(); stav(); cas(D.S.h, true); }
  function stav() {
    S.d.sit.visible = !!D.S.sit;
    if (S.d.male && (!D.S.male || S.d.male.userData.d !== D.S.maleDruh)) { S.d.koren.remove(S.d.male); S.d.male.geometry.dispose(); S.d.male.material.dispose(); S.d.male = null; }
    if (D.S.male && !S.d.male) { S.d.male = maleMapy(S.d.koren); S.d.male.userData.d = D.S.maleDruh; S.d.male.scale.y = D.klid ? 1 : 0.01; S.d.maleOd = 0; }
    S.d.mista.forEach(function (x) { var em = !!D.S.emise; x.g.visible = !D.S.male && D.vidi(x.m) && (!em || !!x.emi); x.model.visible = !em; x.pods.material.transparent = em || !x.m.bloky.some(D.jede); x.pods.material.opacity = em ? 0.28 : x.m.bloky.some(D.jede) ? 1 : 0.35; x.pods.material.needsUpdate = true; x.rotory.forEach(function (r) { r.visible = !em; }); x.pary.forEach(function (p) { p.s.visible = !em; }); if (x.emi) x.emi.visible = em; if (x.el) { x.el.textContent = (x.m.naMape || x.m.nazev) + (em && x.emi ? ' ' + D.tuny(D.emise(x.m)) : ''); x.w = x.el.offsetWidth; } x.kruh.visible = x.m.id === D.S.vybrane; });
    S.r.shadowMap.needsUpdate = true;
  }

  function cas(h, hned) {
    if (!S || !S.d) return;
    var hod = D.hodina(h), f = window.JE3D.den(hod), k = Math.max(-1, Math.min(1, (hod - 12) / 4.6));
    S.svetlo.cil = f;
    if (hned) S.svetlo.f = f;
    S.svetlo.k = k;
    S.d.toky.forEach(function (t) { t.cil = D.sada().toky[t.id][h]; if (hned) t.v = t.cil; });
    S.d.mista.forEach(function (x) { x.zatez = D.vytizeni(x.m.palivo, h); });
  }
  function osvetli() {
    var f = S.svetlo.f, k = S.svetlo.k;
    S.d.ob.intensity = 0.44 + 0.16 * f; S.d.ob.color.setRGB(0.6 + 0.4 * f, 0.7 + 0.3 * f, 1);
    S.d.sl.intensity = 0.16 + 0.36 * f; S.d.sl.color.setRGB(f > 0.02 ? 1 : 0.6, 0.72 + 0.25 * f, 0.6 + 0.32 * f);
    var x = -260 * k, y = 120 + 230 * (1 - k * k);
    if (Math.abs(x - S.d.sl.position.x) > 6 || !S.svetlo.hotovo) { S.d.sl.position.set(x, y, 170); S.r.shadowMap.needsUpdate = true; S.svetlo.hotovo = true; }
    S.obal.style.setProperty('--den', f.toFixed(3));
  }

  function rozmisti(w, h) {
    // z dálky jen cedulky největších zdrojů, zblízka všechny, které se vejdou
    if (!(S.krok = ((S.krok || 0) + 1) % 30) || !S.uvod) { var uv = document.querySelector('.uvod'), ur = uv.getBoundingClientRect(), so = S.obal.getBoundingClientRect(); S.uvod = uv.offsetParent && !document.body.classList.contains('s-kartou') ? [0, 0, ur.right - so.left + 6, ur.bottom - so.top + 6] : [0, 0, 0, 0]; }
    var obs = [], dal = S.k.position.distanceTo(S.o.target), limit = dal > 430 ? 13 : dal > 300 ? 24 : 200, pocet = 0;
    function dej(x) {
      v3.set(x.g.position.x, (D.S.emise && x.emi ? x.emi.userData.vyska * x.emi.scale.y : x.vyska) + 2.5, x.g.position.z).project(S.k);
      var zd = x.bod.r / S.k.position.distanceTo(x.g.position) * h * 1.02, px = (v3.x + 1) / 2 * w, py = (1 - v3.y) / 2 * h - zd;
      var r = [px - x.w / 2 - 2, py - x.h - 1, px + x.w / 2 + 2, py + 1];
      var ok = x.g.visible && (pocet < limit || x.m.id === S.najety || x.m.id === D.S.vybrane) && v3.z < 1 && r[0] > 0 && r[2] < w && r[1] > 0 && r[3] < h && !obs.some(function (o) { return r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]; });
      if (ok) { pocet++; obs.push(r); x.el.style.transform = 'translate(-50%,-100%) translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)'; }
      x.el.style.opacity = ok ? 1 : 0;
      x.el.dataset.vybrany = x.m.id === D.S.vybrane ? '1' : ''; x.el.dataset.najety = x.m.id === S.najety ? '1' : '';
    }
    S.d.toky.forEach(function (t) {
      v3.copy(t.stred).project(S.k);
      var px = (v3.x + 1) / 2 * w, py = (1 - v3.y) / 2 * h, ok = v3.z < 1 && px > 50 && px < w - 50 && py > 16 && py < h - 6;
      if (ok && S.uvod && px - 62 < S.uvod[2] && py - 36 < S.uvod[3]) ok = false;      // neschovávat popisek pod titulek
      t.el.style.opacity = ok ? 1 : 0;
      if (ok) { t.el.style.transform = 'translate(-50%,-100%) translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)'; obs.push([px - 62, py - 36, px + 62, py]); }
      var txt = t.nazev + ' ' + (t.cil >= 0 ? 'k nám ' : 'od nás ') + D.cislo(Math.abs(t.cil)) + ' MW';
      if (t.txt !== txt) t.el.textContent = t.txt = txt;
    });
    var p = S.poradi.filter(function (x) { return x.m.id === D.S.vybrane || x.m.id === S.najety; });
    p.concat(S.poradi.filter(function (x) { return p.indexOf(x) < 0; })).forEach(dej);
    S.d.reky.popis.forEach(function (x) {
      v3.set(x.x, 0.5, x.z).project(S.k);
      var px = (v3.x + 1) / 2 * w, py = (1 - v3.y) / 2 * h, r = [px - x.w / 2, py - x.h, px + x.w / 2, py], ok = v3.z < 1 && r[0] > 4 && r[2] < w - 4 && r[1] > 4 && r[3] < h && !obs.some(function (o) { return r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]; });
      if (ok) { obs.push(r); x.el.style.transform = 'translate(-50%,-100%) translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)'; }
      x.el.style.opacity = ok ? 1 : 0;
    });
  }

  function snimek(ms) {
    requestAnimationFrame(snimek);
    if (!S.d || S.obal.hidden || ms - S.minule < 28) return;
    var ram = S.obal.getBoundingClientRect();
    if (ram.bottom < 0 || ram.top > window.innerHeight) return;
    S.minule = ms;
    var t = D.klid ? 2 : ms / 1000, noc = 1 - S.svetlo.f;
    S.svetlo.f += (S.svetlo.cil - S.svetlo.f) * (D.klid ? 1 : 0.12);
    osvetli();
    S.d.mista.forEach(function (x) {
      if (!x.g.visible) return;
      // najetí: model povyroste
      if (x.emi && x.emi.visible && x.emi.scale.y < 1) { x.emiOd = x.emiOd || ms; var rust = D.klid ? 1 : Math.min(1, (ms - x.emiOd) / 900); x.emi.scale.y = Math.max(0.001, 1 - Math.pow(1 - rust, 3)); S.r.shadowMap.needsUpdate = true; } else if (x.emi && !x.emi.visible) { x.emi.scale.y = 0.001; x.emiOd = 0; }
      var c = x.m.id === S.najety || x.m.id === D.S.vybrane ? 1.18 : 1; x.zv = (x.zv || 1) + (c - (x.zv || 1)) * 0.2; x.g.scale.setScalar(x.zv);
      x.rotory.forEach(function (r, i) { r.rotation.z = -(t * (0.5 + 2.4 * x.zatez) + i); });
      x.okna.forEach(function (o) { o.material.emissiveIntensity = noc * (x.stojiTu ? 0.95 : 0.25); });
      if (x.zare) x.zare.material.opacity = noc * (0.1 + 0.34 * x.zatez);
      if (x.kruh.visible) { var q = D.klid ? 0.3 : (t * 0.6) % 1; x.kruh.scale.setScalar(1 + q * 0.35); x.kruh.material.opacity = 1 - q; x.kruh.material.transparent = true; }
      var sila = 0.35 + 0.65 * x.zatez;
      x.pary.forEach(function (p) {
        var k = (t * 0.13 + p.f) % 1, r = p.r * (p.voda ? 0.7 + k * 0.5 : 0.9 + 2 * k);
        if (p.voda) p.s.position.set(p.x + Math.sin(p.f * 20) * p.r * 0.5, p.y + 0.4, p.z + k * 4);
        else p.s.position.set(p.x + Math.pow(k, 1.6) * 6, p.y + k * 8 * sila, p.z);
        p.s.scale.set(r * 2.2, r * (p.voda ? 1 : 2.2), 1);
        p.s.material.opacity = Math.min(1, k * 5) * (1 - k) * 0.75 * sila * (0.45 + 0.55 * S.svetlo.f);
      });
    });
    if (S.d.reky.t && !D.klid) S.d.reky.t.offset.y = (t * 0.22) % 1;
    S.d.toky.forEach(function (q) {
      q.v += (q.cil - q.v) * 0.15;
      var a = Math.abs(q.v) / 2700, n = Math.max(1, Math.round(2 + a * 11));
      q.kul.forEach(function (m, i) {
        m.visible = i < n && a > 0.01;
        if (!m.visible) return;
        var u = (t * (0.1 + 0.16 * a) + i / n) % 1;
        q.kr.getPoint(q.v >= 0 ? u : 1 - u, m.position); m.scale.setScalar(0.55 + 1.1 * a);
      });
    });
    if (S.let) {
      var L = S.let, e = Math.min(1, (ms - L.od) / L.trva), z = D.klid ? 1 : e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
      S.o.target.lerpVectors(L.t0, L.t1, z); S.k.position.lerpVectors(L.k0, L.k1, z); S.k.position.y += Math.sin(z * Math.PI) * L.oblouk;
      if (e >= 1 || D.klid) S.let = null;
    }
    if (S.d.male && S.d.male.scale.y < 1) { S.d.maleOd = S.d.maleOd || ms; S.d.male.scale.y = Math.min(1, Math.max(0.01, 1 - Math.pow(1 - Math.min(1, (ms - S.d.maleOd) / 800), 3))); S.r.shadowMap.needsUpdate = true; }
    S.o.update();
    // mapa se nedá odtáhnout z obrazovky
    var tx = Math.max(-250, Math.min(250, S.o.target.x)) - S.o.target.x, tz = Math.max(-160, Math.min(160, S.o.target.z)) - S.o.target.z; if (tx || tz) { S.o.target.x += tx; S.k.position.x += tx; S.o.target.z += tz; S.k.position.z += tz; }
    S.r.render(S.d.sc, S.k);
    rozmisti(S.obal.clientWidth, S.obal.clientHeight);
  }

  function let_(cil, kam, trva) {
    S.let = { od: performance.now(), trva: trva || 1500, t0: S.o.target.clone(), t1: cil, k0: S.k.position.clone(), k1: kam, oblouk: Math.min(70, S.o.target.distanceTo(cil) * 0.3) };
  }
  // na širokém displeji je mapa posunutá doprava, vlevo nahoře je titulek
  function zaklad() { var sir = S.k.aspect > 1.75, d = (sir ? 505 : 500) * Math.max(1, 1.62 / S.k.aspect), x = sir ? -62 : 0; return [new T.Vector3(x, 0, 4), new T.Vector3(x, d * 0.82, 4 + d * 0.62)]; }
  function rozmer() {
    var w = S.obal.clientWidth, h = S.obal.clientHeight;
    if (!w || !h) return;
    S.r.setSize(w, h, false); S.k.aspect = w / h; S.k.updateProjectionMatrix();
    if (!S.sahl) { var z = zaklad(); S.o.target.copy(z[0]); S.k.position.copy(z[1]); }
  }

  function start(obal) {
    if (S) { rozmer(); return; }
    if (!T || !T.OrbitControls) throw new Error('three.js chybí');
    var pl = obal.querySelector('canvas'), r = new T.WebGLRenderer({ canvas: pl, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    var k = new T.PerspectiveCamera(30, 1.6, 4, 3000), o = new T.OrbitControls(k, pl);
    o.enableDamping = true; o.dampingFactor = 0.1; o.screenSpacePanning = false; o.maxPolarAngle = Math.PI * 0.46; o.minDistance = 45; o.maxDistance = 1200;
    S = { obal: obal, r: r, k: k, o: o, d: null, minule: 0, najety: null, let: null, sahl: false, svetlo: { f: 1, cil: 1, k: 0 } };
    o.addEventListener('start', function () { S.let = null; S.sahl = true; });
    // levé tlačítko mapu posouvá, pravé (nebo se Shiftem) otáčí; na dotyku dva prsty posouvají a přibližují, jeden patří stránce
    o.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE }; o.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_PAN }; o.panSpeed = 1;
    ['touchstart', 'touchmove'].forEach(function (u) { obal.addEventListener(u, function (e) { if (e.touches.length === 1 && !document.fullscreenElement) { e.stopPropagation(); if (u === 'touchmove') D.emit('kolecko', 'prst'); } }, { capture: true, passive: true }); });
    pl.tabIndex = 0;
    pl.addEventListener('keydown', function (e) { var q = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!q) return; e.preventDefault(); posun(q[0], q[1]); });
    // kolečko patří stránce; mapu přibližuje jen s klávesou Ctrl nebo Cmd
    obal.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) { e.stopPropagation(); D.emit('kolecko'); } else S.sahl = true; }, true);
    var ray = new T.Raycaster(), b = new T.Vector2(), dolu = null;
    function pod(e) {
      var q = pl.getBoundingClientRect(); b.set((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2); ray.setFromCamera(b, k);
      var z = ray.intersectObjects(S.d.mista.filter(function (x) { return x.g.visible; }).map(function (x) { return x.zasah; }));
      return z.length ? z[0].object.userData.id : null;
    }
    pl.addEventListener('pointerdown', function (e) { dolu = [e.clientX, e.clientY]; });
    pl.addEventListener('pointerup', function (e) { if (dolu && Math.hypot(e.clientX - dolu[0], e.clientY - dolu[1]) < 6) { var id = pod(e); if (id) D.vyber(id, 'mapa'); } dolu = null; });
    pl.addEventListener('pointermove', function (e) { if (e.buttons) return; var id = pod(e); if (id !== S.najety) { S.najety = id; D.emit('najeti', id ? { id: id, x: e.clientX, y: e.clientY } : null); } else if (id) D.emit('najeti', { id: id, x: e.clientX, y: e.clientY }); pl.style.cursor = id ? 'pointer' : 'grab'; });
    pl.addEventListener('pointerleave', function () { S.najety = null; D.emit('najeti', null); });
    postav(); rozmer();
    new ResizeObserver(rozmer).observe(obal);
    requestAnimationFrame(snimek);
    D.on('cas', function (h) { cas(h); });
    D.on('filtr', stav); D.on('vrstvy', stav);
    D.on('kam', function (o2) { if (S.obal.hidden) return; S.sahl = true; var p = km(o2.lon, o2.lat), c2 = new T.Vector3(p[0], 1, p[1]); vlajka(p); let_(c2, new T.Vector3(c2.x, 62, c2.z + 88), 1700); });
    D.on('vyber', function (e) { stav(); if (e.m) doleti(e.m.id); });
    if (D.S.vybrane) doleti(D.S.vybrane);
  }
  function posun(x, z) { S.sahl = true; var a = S.o.getAzimuthalAngle(), d = S.k.position.distanceTo(S.o.target) * 0.16, v = new T.Vector3((x * Math.cos(a) + z * Math.sin(a)) * d, 0, (-x * Math.sin(a) + z * Math.cos(a)) * d); let_(S.o.target.clone().add(v), S.k.position.clone().add(v), 260); S.let.oblouk = 0; }
  // červený praporek nad hledanou obcí
  function vlajka(p) { if (S.d.vlajka) S.d.koren.remove(S.d.vlajka); var g = new T.Group(), t = new T.Mesh(new T.CylinderGeometry(0.25, 0.25, 14, 8), new T.MeshBasicMaterial({ color: '#20261f' })), f = new T.Mesh(new T.BoxGeometry(6, 3.6, 0.3), new T.MeshBasicMaterial({ color: barva('--signal') })); t.position.y = 7; f.position.set(3.1, 12, 0); g.add(t, f); g.position.set(p[0], 0.4, p[1]); S.d.koren.add(g); S.d.vlajka = g; }
  function doleti(id) {
    if (!S || S.obal.hidden) return;
    var x = S.d.mista.filter(function (y) { return y.m.id === id; })[0];
    if (!x) return;
    S.sahl = true;
    var d = Math.max(84, x.bod.r * 10.5), posun = S.obal.clientWidth > 900 ? d * 0.17 : 0;        // na širokém displeji nechá místo kartě vpravo
    var c = new T.Vector3(x.bod.x + posun, 2, x.bod.y);
    let_(c, new T.Vector3(c.x - d * 0.12, d * 0.58, c.z + d * 0.86), 1700);
  }
  return {
    start: start, otoc: function (u) { if (!S) return; S.sahl = true; var v = S.k.position.clone().sub(S.o.target).applyAxisAngle(new T.Vector3(0, 1, 0), u); let_(S.o.target.clone(), S.o.target.clone().add(v), 420); S.let.oblouk = 0; }, prebarvi: function () { if (S) postav(); },
    zoom: function (f) { if (!S) return; S.sahl = true; var v = S.k.position.clone().sub(S.o.target).multiplyScalar(f); if (v.length() > S.o.minDistance && v.length() < S.o.maxDistance) let_(S.o.target.clone(), S.o.target.clone().add(v), 350); },
    cela: function () { if (!S) return; S.sahl = false; var z = zaklad(); let_(z[0], z[1], 1300); }
  };
})();
