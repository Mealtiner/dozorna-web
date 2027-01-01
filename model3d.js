// Schematický 3D model elektrárny (three.js). Rozměry v metrech, rozmístění budov je zjednodušené.
// Jaderné elektrárny mají vlastní model, ostatní typový podle paliva a údajů v poli "stavba".
// Stojící bloky jsou plné, nepostavené, připravované a rozestavěné drátěné.
// U jaderných bloků pára odpovídá výkonu reaktoru, u ostatních jen ukazuje, že elektrárna vyrábí.
(function () {
  'use strict';
  var T = window.THREE;
  var S = null; // sdílený stav: renderer, kamera, ovládání
  var hodStart = 12;
  var MINI = false;   // staví se malý model na mapu: hrubší tělesa, pára se jen zapíše
  var klid = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function css(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function barvy() {
    return {
      beton: new T.Color(css('--m-beton')),
      hala: new T.Color(css('--m-hala')),
      strecha: new T.Color(css('--m-strecha')),
      tma: new T.Color(css('--m-tma')),
      zem: new T.Color(css('--m-zem')),
      plocha: new T.Color(css('--m-plocha')),
      mlha: new T.Color(css('--m-mlha')),
      voda: new T.Color(css('--m-voda')),
      panel: new T.Color(css('--m-panel')),
      drat: new T.Color(css('--accent')),
      popis: new T.Color(css('--ink')),
      ok: new T.Color(css('--ok')),
      warn: new T.Color(css('--warn')),
      klid: new T.Color(css('--ink-2'))
    };
  }

  // --- materiály -----------------------------------------------------------

  function plny(barva, extra) {
    return new T.MeshLambertMaterial(Object.assign({ color: barva }, extra || {}));
  }

  function drateny(B) {
    return new T.MeshBasicMaterial({ color: B.drat, wireframe: true, transparent: true, opacity: 0.5 });
  }

  function teleso(geo, material, duch) {
    var m = new T.Mesh(geo, material);
    if (!duch) { m.castShadow = true; m.receiveShadow = true; }
    return m;
  }

  // --- kreslené textury: plech s okny, beton věží, krajina, hladina ---
  var TEX = {};
  function platno(id, w, h, kresli) {
    if (TEX[id]) return TEX[id];
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    kresli(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return (TEX[id] = t);
  }
  function nahoda(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5; return x - Math.floor(x); }
  function fasada(noc) {
    return platno(noc ? 'okna' : 'plech', 128, 128, function (g, w, h) {
      g.fillStyle = noc ? '#000' : '#f4f4f2'; g.fillRect(0, 0, w, h);
      if (!noc) for (var i = 0; i < 32; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.5)'; g.fillRect(i * 4, 0, 2, h); }
      for (var x = 0; x < 6; x++) {
        g.fillStyle = noc ? (nahoda(x) > 0.35 ? '#ffd98a' : '#3a2c10') : '#5d6b74';
        g.fillRect(6 + x * 21, 44, 14, 18);
        if (!noc) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(6 + x * 21, 44, 14, 3); }
      }
      if (!noc) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 0, w, 3); g.fillStyle = 'rgba(60,45,30,.12)'; g.fillRect(0, 108, w, 20); }
    });
  }
  function betonTex() {
    return platno('beton', 512, 256, function (g, w, h) {
      g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 260; i++) { var x = nahoda(i) * w, d = nahoda(i + 900) * h; g.fillStyle = 'rgba(70,68,60,' + (0.03 + nahoda(i + 50) * 0.07) + ')'; g.fillRect(x, 0, 1 + nahoda(i + 7) * 5, d); }
      for (var j = 0; j < 22; j++) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, j * h / 22, w, 1); }
      var gr = g.createLinearGradient(0, 0, 0, 60); gr.addColorStop(0, 'rgba(40,40,36,.45)'); gr.addColorStop(1, 'rgba(40,40,36,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, 60);
    });
  }
  function krajinaTex() {
    return platno('krajina', 1024, 1024, function (g, w, h) {
      g.fillStyle = '#e9ecdc'; g.fillRect(0, 0, w, h);
      var b = ['#d9dfb9', '#c9d3a6', '#e6dcb6', '#d3c79c', '#bccb9d', '#efe9cd'];
      for (var i = 0; i < 90; i++) {
        g.save(); g.translate(nahoda(i) * w, nahoda(i + 200) * h); g.rotate((nahoda(i + 400) - 0.5) * 1.1);
        var a = 60 + nahoda(i + 600) * 150, c = 30 + nahoda(i + 800) * 90;
        g.fillStyle = b[i % 6]; g.fillRect(-a / 2, -c / 2, a, c);
        g.strokeStyle = 'rgba(90,100,60,.22)'; g.lineWidth = 1; for (var r = -c / 2; r < c / 2; r += 5) { g.beginPath(); g.moveTo(-a / 2, r); g.lineTo(a / 2, r); g.stroke(); }
        g.restore();
      }
    });
  }
  function vlnyTex(pena) {
    return platno(pena ? 'pena' : 'vlny', 256, 256, function (g, w, h) {
      g.fillStyle = pena ? 'rgba(255,255,255,0)' : '#dfe9ef'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < (pena ? 420 : 170); i++) {
        g.strokeStyle = pena ? 'rgba(255,255,255,' + (0.25 + nahoda(i) * 0.6) + ')' : (i % 2 ? 'rgba(255,255,255,.75)' : 'rgba(40,80,110,.22)');
        g.lineWidth = pena ? 1 + nahoda(i + 3) * 3 : 1.4;
        var x = nahoda(i + 30) * w, y = nahoda(i + 60) * h, l = pena ? 14 + nahoda(i + 5) * 40 : 10 + nahoda(i + 9) * 34;
        g.beginPath(); if (pena) { g.moveTo(x, y); g.lineTo(x, y + l); } else { g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y); } g.stroke();
      }
    });
  }
  function kopie(t, u, v) { var k = t.clone(); k.needsUpdate = true; k.repeat.set(u, v); return k; }

  function kvadr(w, h, d, x, y, z, material, duch) {
    var seg = duch ? Math.max(1, Math.round(w / 40)) : 1;
    var segD = duch ? Math.max(1, Math.round(d / 40)) : 1;
    var geo = new T.BoxGeometry(w, h, d, seg, 1, segD);
    if (!duch && !MINI && h >= 12 && Math.max(w, d) >= 18 && !material.wireframe) {
      // plech s okny: měřítko textury podle skutečné velikosti stěny, střecha zůstane hladká
      var uv = geo.attributes.uv, roz = [d, d, 0, 0, w, w];
      for (var f = 0; f < 6; f++) for (var q = 0; q < 4; q++) {
        var ix = f * 4 + q;
        if (roz[f]) uv.setXY(ix, uv.getX(ix) * Math.round(roz[f] / 22 + 0.5), uv.getY(ix) * Math.max(1, Math.round(h / 24)));
        else uv.setXY(ix, 0.01, 0.9);
      }
      material = new T.MeshLambertMaterial({ color: material.color, map: fasada(false), emissive: 0xffd98a, emissiveMap: fasada(true), emissiveIntensity: 0 });
      material.userData.okna = true;
    }
    var m = teleso(geo, material, duch);
    m.position.set(x, y + h / 2, z);
    return m;
  }

  // --- stavební díly -------------------------------------------------------

  // Chladicí věž: hyperboloid s hrdlem ve třech čtvrtinách výšky.
  function vez(B, h, rPata, rHrdlo, duch) {
    var g = new T.Group();
    var y0 = h * 0.07, yH = h * 0.75;
    var a = yH / Math.sqrt(Math.pow(rPata / rHrdlo, 2) - 1);
    var body = [];
    var kr = MINI ? 8 : 24, ob = MINI ? 18 : 56;
    for (var i = 0; i <= kr; i++) {
      var y = y0 + (h - y0) * i / kr;
      body.push(new T.Vector2(rHrdlo * Math.sqrt(1 + Math.pow((y - yH) / a, 2)), y));
    }
    var plast = teleso(new T.LatheGeometry(body, duch ? (MINI ? 10 : 18) : ob),
      duch ? drateny(B) : plny(B.beton, { side: T.DoubleSide, map: MINI ? null : betonTex() }), duch);
    g.add(plast);
    if (!duch) {
      // tmavý pás u paty = vzduchové vstupy mezi nohami věže
      var pas = new T.Mesh(new T.CylinderGeometry(body[0].x * 0.985, rPata * 0.97, y0, ob, 1, true), plny(B.tma));
      pas.position.y = y0 / 2;
      g.add(pas);
      var dno = new T.Mesh(new T.CircleGeometry(body[0].x * 0.98, 40), plny(B.tma));
      dno.rotation.x = -Math.PI / 2; dno.position.y = y0 + 1;
      g.add(dno);
      if (!MINI) {
        // šikmé nohy věže
        var nn = 44, nohy = new T.InstancedMesh(new T.CylinderGeometry(0.9, 1.1, y0 * 1.12, 6), plny(B.beton), nn), o3 = new T.Object3D();
        for (var q = 0; q < nn; q++) {
          var u = Math.floor(q / 2) / (nn / 2) * Math.PI * 2 + (q % 2) * 0.09;
          o3.position.set(Math.cos(u) * rPata, y0 / 2, Math.sin(u) * rPata);
          o3.rotation.set(0, -u, 0); o3.rotateX(q % 2 ? 0.42 : -0.42); o3.updateMatrix(); nohy.setMatrixAt(q, o3.matrix);
        }
        g.add(nohy);
      }
    }
    g.userData.vrchol = h;
    g.userData.rVrchol = body[kr].x;
    return g;
  }

  // Blok s reaktorem VVER-1000: čtvercová obestavba, válcový kontejnment s kopulí, strojovna.
  function blok1000(B, duch) {
    var g = new T.Group();
    var mb = duch ? drateny(B) : plny(B.beton);
    var mh = duch ? mb : plny(B.hala);
    var ms = duch ? mb : plny(B.strecha);
    g.add(kvadr(72, 22, 72, 0, 0, 0, mh, duch));
    var valec = teleso(new T.CylinderGeometry(23, 23, 38, duch ? 16 : 48, 1, true), mb, duch);
    valec.position.y = 22 + 19;
    g.add(valec);
    var kopule = teleso(new T.SphereGeometry(23, duch ? 16 : 48, duch ? 5 : 16, 0, Math.PI * 2, 0, Math.PI / 2), mb, duch);
    kopule.scale.y = 0.5; kopule.position.y = 60;
    g.add(kopule);
    g.add(kvadr(56, 36, 150, 0, 0, 115, mh, duch));          // strojovna s turbínou
    if (!duch) g.add(kvadr(50, 3, 144, 0, 36, 115, ms, false));
    g.add(kvadr(44, 26, 46, -62, 0, 4, mh, duch));            // pomocné provozy
    g.add(kvadr(30, 14, 24, 58, 0, -20, mh, duch));           // dieselgenerátory
    var komin = teleso(new T.CylinderGeometry(2.6, 3.4, 100, duch ? 6 : 16), mb, duch);
    komin.position.set(-58, 50, -34);
    g.add(komin);
    g.userData.reaktory = [new T.Vector3(0, 73, 0)];
    return g;
  }

  // Dvojblok VVER-440: společná reaktorovna pro dva reaktory, podélná strojovna, ventilační komín.
  function dvojblok440(B) {
    var g = new T.Group();
    var mb = plny(B.beton), mh = plny(B.hala), ms = plny(B.strecha);
    g.add(kvadr(200, 46, 44, 0, 0, 0, mb, false));            // reaktorovna
    g.add(kvadr(196, 3, 40, 0, 46, 0, ms, false));
    g.add(kvadr(40, 54, 30, -50, 0, -37, mb, false));         // barbotážní věže
    g.add(kvadr(40, 54, 30, 50, 0, -37, mb, false));
    g.add(kvadr(226, 30, 50, 0, 0, 50, mh, false));           // strojovna, na každý reaktor dvě turbíny
    g.add(kvadr(220, 3, 44, 0, 30, 50, ms, false));
    g.add(kvadr(46, 22, 36, 0, 0, -42, mh, false));           // pomocné provozy
    var komin = teleso(new T.CylinderGeometry(3, 4.2, 125, 16), mb, false);
    komin.position.set(0, 62.5, -70);
    g.add(komin);
    g.userData.reaktory = [new T.Vector3(-50, 52, 0), new T.Vector3(50, 52, 0)];
    return g;
  }

  function vyrabi(b) { return b.stav === 'provoz'; }

  // Světlo nad blokem: zelené vyrábí, oranžové odstávka, šedé stojí.
  function majak(B, stav, poloha) {
    var barva = stav === 'provoz' ? B.ok : stav === 'stoji' ? B.klid : B.warn;
    var m = new T.Mesh(new T.CylinderGeometry(7, 7, 2.4, 24), new T.MeshBasicMaterial({ color: barva }));
    m.position.copy(poloha);
    m.position.y -= 1;
    return m;
  }

  var texturaPary = null;
  function paraTextura() {
    if (texturaPary) return texturaPary;
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var x = c.getContext('2d');
    var gr = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr;
    // obláček z několika chomáčů, aby pára nebyla jen rozmazaný kruh
    [[32, 34, 19], [22, 28, 13], [42, 27, 14], [28, 42, 12], [41, 41, 13], [32, 20, 11]].forEach(function (b) {
      var q = x.createRadialGradient(b[0], b[1], 1, b[0], b[1], b[2]);
      q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(0.6, 'rgba(255,255,255,.24)'); q.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = q; x.fillRect(0, 0, 64, 64);
    });
    texturaPary = new T.CanvasTexture(c);
    return texturaPary;
  }

  // Vlečka páry nad věží. Síla 0–1 podle výkonu reaktoru.
  function para(veze, sila, seznam) {
    if (MINI) { seznam.push(veze); return; }
    var n = 18;
    for (var i = 0; i < n; i++) {
      var s = new T.Sprite(new T.SpriteMaterial({ map: paraTextura(), transparent: true, depthWrite: false, opacity: 0, rotation: Math.random() * 6.28 }));
      veze.add(s);
      seznam.push({ s: s, faze: i / n + Math.random() * 0.05, r: veze.userData.rVrchol, y: veze.userData.vrchol, sila: sila, boc: Math.random() - 0.5 });
    }
  }

  function jeDuch(b) { return b.stav === 'nepostaveno' || b.stav === 'priprava' || b.stav === 'stavba'; }

  // Komín: štíhlý kužel. Vrací skupinu, ze které může stoupat kouř stejně jako pára z věže.
  function komin(B, h, duch) {
    var g = new T.Group();
    var rV = 1.6 + h * 0.016, rP = 3 + h * 0.04;
    var m = teleso(new T.CylinderGeometry(rV, rP, h, duch ? 8 : 24), duch ? drateny(B) : plny(B.beton), duch);
    m.position.y = h / 2;
    g.add(m);
    if (!duch) {
      // výstražné červenobílé pásy v horní třetině
      for (var k = 0; k < 5; k++) {
        var y1 = h * (1 - k * 0.075), kus = h * 0.075, r1 = rV + (rP - rV) * (1 - y1 / h) + 0.25, r2 = rV + (rP - rV) * (1 - (y1 - kus) / h) + 0.25;
        var p = new T.Mesh(new T.CylinderGeometry(r1, r2, kus, MINI ? 8 : 24, 1, true), plny(new T.Color(k % 2 ? '#f3f1ea' : '#b9352a')));
        p.position.y = y1 - kus / 2;
        g.add(p);
      }
    }
    g.userData.vrchol = h;
    g.userData.rVrchol = rV * 1.6;
    return g;
  }

  // --- typové areály: uhelná, paroplynová, přehradní a přečerpávací elektrárna ---

  function lampa(C, b, poloha, skrz) {
    if (b.stav !== 'provoz' && b.stav !== 'odstavka') return;
    var m = majak(C.B, b.stav === 'provoz' && !vyrabi(b) ? 'stoji' : b.stav, poloha);
    if (C.rMajak) m.scale.set(C.rMajak / 7, Math.max(0.5, C.rMajak / 7), C.rMajak / 7);
    if (skrz) { m.material.depthTest = false; m.renderOrder = 6; }
    C.koren.add(m);
  }

  // Uhelná elektrárna: řada kotelen se strojovnou, za nimi odlučovače a komíny, vzadu chladicí věže, vedle skládka uhlí.
  function uhelna(C) {
    var B = C.B, st = C.misto.stavba || {}, bloky = C.misto.bloky;
    var sirky = bloky.map(function (b) { return 34 + Math.sqrt(b.instal) * 2.2; });
    var celkem = sirky.reduce(function (a, b) { return a + b; }, 0);
    var x = -celkem / 2, jede = 0, stojici = 0;
    bloky.forEach(function (b, i) {
      var duch = jeDuch(b), w = sirky[i], cx = x + w / 2;
      x += w;
      if (!duch) stojici++;
      if (vyrabi(b)) jede++;
      var hK = (st.kotelna && st.kotelna[b.c]) || 40 + Math.sqrt(b.instal) * 3;
      var mb = duch ? drateny(B) : plny(B.beton), mh = duch ? mb : plny(B.hala), ms = duch ? mb : plny(B.strecha);
      C.koren.add(kvadr(w * 0.62, hK, 46, cx, 0, 0, mh, duch));              // kotelna
      if (!duch) C.koren.add(kvadr(w * 0.62 - 6, 3, 40, cx, hK, 0, ms, false));
      C.koren.add(kvadr(w - 4, hK * 0.58, 14, cx, 0, 31, mb, duch));          // zásobníky uhlí mezi kotelnou a strojovnou
      C.koren.add(kvadr(w - 2, 30, 44, cx, 0, 61, mh, duch));                 // strojovna
      if (!duch) C.koren.add(kvadr(w - 8, 3, 38, cx, 30, 61, ms, false));
      C.koren.add(kvadr(w * 0.5, 26, 30, cx, 0, -42, mb, duch));              // odlučovače popílku
      var abs = teleso(new T.CylinderGeometry(9, 9, 38, duch ? 8 : 24), mb, duch);   // odsíření
      abs.position.set(cx, 19, -78);
      C.koren.add(abs);
      C.zaber(cx, 0, w / 2 + 70, duch);
      var vrch = new T.Vector3(cx, hK + 4, 0);
      lampa(C, b, vrch);
      C.stitek(b, vrch);
    });
    var vseDuch = stojici === 0;
    (st.kominy || []).forEach(function (h, i, a) {
      var k = komin(B, h, vseDuch);
      var kx = (i - (a.length - 1) / 2) * Math.min(celkem / a.length, 150);
      k.position.set(kx, 0, -125);
      C.koren.add(k);
      C.zaber(kx, -125, 30, vseDuch);
      if (jede) para(k, 0.45, C.pary);
    });
    var n = st.veze || 0, h = st.vezeH || 100, rP = h * 0.42, krok = rP * 2.5;
    var kourici = stojici ? Math.round(n * jede / stojici) : 0;
    for (var i = 0; i < n; i++) {
      var v = vez(B, h, rP, h * 0.26, vseDuch);
      var vx = (i - (n - 1) / 2) * krok;
      v.position.set(vx, 0, -250 - rP);
      C.koren.add(v);
      C.zaber(vx, -250 - rP, rP + 20, vseDuch);
      if (i < kourici) para(v, 0.75, C.pary);
    }
    var hrom = st.hromada || 'uhli', drevo = hrom === 'stepka';
    if (!vseDuch && hrom !== 'zadna') {
      // skládka uhlí nebo dřevní štěpky a šikmý pásový most k zásobníkům
      var sx = celkem / 2 + 150;
      var hald = teleso(new T.CylinderGeometry(drevo ? 22 : 60, 95, drevo ? 30 : 14, drevo ? 14 : 6), plny(drevo ? new T.Color('#b88a4e') : B.tma), false);
      if (drevo) { C.koren.add(kvadr(120, 5, 74, sx - 30, 34, 78, plny(new T.Color('#7c8f5a')), false)); [[-86, 50], [26, 50], [-86, 106], [26, 106]].forEach(function (q) { C.koren.add(kvadr(4, 34, 4, sx + q[0], 0, q[1], plny(B.beton), false)); }); C.koren.add(kvadr(96, 22, 46, sx - 30, 0, 78, plny(new T.Color('#c79a5c')), false)); }
      hald.scale.z = 0.6; hald.position.set(sx, drevo ? 15 : 7, 20);
      C.koren.add(hald);
      var most = kvadr(130, 5, 6, celkem / 2 + 60, 22, 31, plny(B.strecha), false);
      most.rotation.z = -0.3;
      C.koren.add(most);
      C.zaber(sx, 20, 100, false);
    }
  }

  // Paroplynová elektrárna: plynové turbíny, za každou kotel na odpadní teplo s komínem, parní turbína, chlazení.
  // Stojící bloky sdílejí "plynove" turbín, každý nepostavený nebo připravovaný blok je drátěný vedle nich.
  function paroplynova(C) {
    var B = C.B, st = C.misto.stavba || {}, bloky = C.misto.bloky, n = st.plynove || 1;
    var stojici = bloky.filter(function (b) { return !jeDuch(b); });
    var duchove = bloky.filter(jeDuch);
    var jede = stojici.some(vyrabi);
    var poBloku = stojici.length === n;
    // jedna linka: hala plynové turbíny, sání, kotel, komín
    function linka(x, duch) {
      var mb = duch ? drateny(B) : plny(B.beton), mh = duch ? mb : plny(B.hala), ms = duch ? mb : plny(B.strecha);
      C.koren.add(kvadr(28, 20, 52, x, 0, 46, mh, duch));
      if (!duch) C.koren.add(kvadr(24, 3, 46, x, 20, 46, ms, false));
      C.koren.add(kvadr(12, 12, 16, x, 20, 16, mb, duch));
      C.koren.add(kvadr(24, 36, 40, x, 0, -6, mb, duch));
      var k = komin(B, 65, duch);
      k.position.set(x, 0, -40);
      C.koren.add(k);
      if (!duch && jede) para(k, 0.35, C.pary);
      C.zaber(x, 10, 70, duch);
    }
    function strojovna(x, sirka, duch) {
      var mh = duch ? drateny(B) : plny(B.hala);
      C.koren.add(kvadr(sirka, 26, 42, x, 0, 112, mh, duch));
      if (!duch) C.koren.add(kvadr(sirka - 6, 3, 36, x, 26, 112, plny(B.strecha), false));
      C.zaber(x, 112, sirka / 2 + 30, duch);
    }
    var x0 = 0;                                                     // pravý okraj už postaveného
    if (stojici.length) {
      for (var i = 0; i < n; i++) {
        var x = (i - (n - 1) / 2) * 76;
        linka(x, false);
        if (poBloku) {
          var vrch = new T.Vector3(x, 40, -6);
          lampa(C, stojici[i], vrch);
          C.stitek(stojici[i], vrch);
        }
      }
      var sirka = Math.max(60, n * 44);
      strojovna(0, sirka, false);
      if (!poBloku) {
        var v0 = new T.Vector3(0, 30, 112);
        lampa(C, stojici[0], v0);
        C.stitek(stojici[0], v0);
      }
      x0 = (n - 1) / 2 * 76 + 60;
      if (st.vez) {
        var v = vez(B, st.vez, st.vez * 0.42, st.vez * 0.26, false);
        v.position.set(-(n * 38 + 50), 0, -150);
        C.koren.add(v);
        C.zaber(-(n * 38 + 50), -150, st.vez * 0.42 + 20, false);
        if (jede) para(v, 0.7, C.pary);
      } else {
        // ventilátorové chladicí věže: nízký blok s řadou difuzorů
        C.koren.add(kvadr(110, 16, 28, 0, 0, -110, plny(B.beton), false));
        for (var j = 0; j < 6; j++) {
          var d = teleso(new T.CylinderGeometry(7, 6, 7, 20), plny(B.hala), false);
          d.position.set(-45 + j * 18, 19.5, -110);
          C.koren.add(d);
        }
        C.zaber(0, -110, 70, false);
      }
    }
    // drátěné bloky: bez stojící části tolik linek, kolik říká "plynove", jinak jedna na blok
    duchove.forEach(function (b, k) {
      var linek = stojici.length ? 1 : n;
      var stred = stojici.length ? x0 + 50 + k * 110 : (k - (duchove.length - 1) / 2) * (linek * 76 + 40);
      for (var q = 0; q < linek; q++) linka(stred + (q - (linek - 1) / 2) * 76, true);
      strojovna(stred, Math.max(50, linek * 44), true);
      C.stitek(b, new T.Vector3(stred, 40, -6));
    });
    C.stredY = 30;
  }

  // Profil vytažený podél osy x: body [z, y] průřezu, délka, střed.
  function profil(body, delka, material) {
    var s = new T.Shape();
    body.forEach(function (b, i) { if (i) s.lineTo(-b[0], b[1]); else s.moveTo(-b[0], b[1]); });
    var m = teleso(new T.ExtrudeGeometry(s, { depth: delka, bevelEnabled: false }), material, false);
    m.rotation.y = Math.PI / 2;
    m.position.x = -delka / 2;
    return m;
  }

  function vodniMaterial(B, u, v, C, rychlost) {
    if (MINI) return new T.MeshLambertMaterial({ color: B.voda });
    var t = kopie(vlnyTex(false), u || 6, v || 6);
    if (C) C.voda.push({ t: t, v: rychlost || 0.015 });
    return new T.MeshPhongMaterial({ color: B.voda, map: t, shininess: 90, specular: 0x9fb6c4, transparent: true, opacity: 0.94 });
  }

  // --- vodní díla ------------------------------------------------------------
  // Podoba hrází podle fotografií a údajů ČEZ a správců povodí: výška, délka, počet přelivů, oblouk, plavební komory.
  // Pohled je proti proudu: levý břeh je vpravo (+x). Umístění budov a krajina jsou zjednodušené.
  var DILA = {
    dalesice: { druh: 'sypana', h: 100, L: 300, hala: { s: 0, w: 128, styl: 'dalesice' } },
    lipno: { druh: 'sypana', h: 26, L: 282, blok: { s: 78, w: 46, n: 2 }, podzemni: true },
    orlik: { druh: 'beton', h: 90, L: 450, prelivy: { s: -78, n: 3, w: 15, hh: 8 }, hala: { s: 52, w: 128, styl: 'orlik' } },
    slapy: { druh: 'beton', h: 65, L: 260, prelivy: { s: 0, n: 4, w: 15, hh: 8, pres: true }, hala: { s: 0, w: 80, styl: 'slapy' } },
    vranov: { druh: 'beton', h: 47, L: 290, oblouk: 500, zebra: 13, prelivy: { s: 30, n: 4, w: 11, hh: 4 }, hala: { s: -62, w: 44, styl: 'vranov' } },
    stechovice: { druh: 'jez', h: 22, poli: 5, w: 13, komory: [12], hala: { w: 34 }, zula: true },
    kamyk: { druh: 'jez', h: 17, poli: 4, w: 14, komory: [12], hala: { w: 58 } },
    vrane: { druh: 'jez', h: 12, poli: 4, w: 20, komory: [12, 12], hala: { w: 32 } },
    strekov: { druh: 'jez', h: 12, poli: 4, w: 24, komory: [24, 13], hala: { w: 46 }, veze: true, hrad: true }
  };
  function hladce(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function sum2(x, z) { return Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 + 0.4) + 0.5 * Math.sin(x * 0.047 + z * 0.031) + 0.3 * Math.cos(x * 0.083 - z * 0.071 + 2); }

  function hrazTex() {
    return platno('hraz', 512, 256, function (g, w, h) {
      for (var b = 0; b < 4; b++) {                                   // betonové bloky široké 15 m
        var s = 238 + Math.round(nahoda(b + 11) * 16); g.fillStyle = 'rgb(' + s + ',' + (s - 2) + ',' + (s - 9) + ')'; g.fillRect(b * 128, 0, 128, h);
      }
      for (var i = 0; i < 240; i++) { g.fillStyle = 'rgba(66,64,54,' + (0.03 + nahoda(i + 50) * 0.09) + ')'; g.fillRect(nahoda(i) * w, 0, 1 + nahoda(i + 7) * 7, nahoda(i + 900) * nahoda(i + 300) * h); }
      for (var j = 1; j < 26; j++) { g.fillStyle = 'rgba(30,30,24,.09)'; g.fillRect(0, j * h / 26, w, 1); }
      for (var k = 0; k < 4; k++) { g.fillStyle = 'rgba(30,30,24,.42)'; g.fillRect(k * 128, 0, 2, h); }
      var gr = g.createLinearGradient(0, h * 0.72, 0, h); gr.addColorStop(0, 'rgba(58,66,42,0)'); gr.addColorStop(1, 'rgba(58,66,42,.34)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
  }
  function kamenTex() {
    return platno('kamen', 256, 256, function (g, w, h) {
      g.fillStyle = '#e4e2d6'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 1500; i++) { var s = 130 + nahoda(i) * 120; g.fillStyle = 'rgba(' + s + ',' + s + ',' + (s - 14) + ',.55)'; g.beginPath(); g.ellipse(nahoda(i + 41) * w, nahoda(i + 87) * h, 1.5 + nahoda(i + 5) * 5, 1 + nahoda(i + 9) * 3, nahoda(i + 2) * 3, 0, 6.3); g.fill(); }
    });
  }

  // Bod na ose hráze: s podél koruny, z po proudu, y výška; Ro je poloměr oblouku vypuklého proti vodě.
  function naOse(s, z, y, Ro) { if (!Ro) return [s, y, z]; var a = s / Ro; return [(Ro - z) * Math.sin(a), y, Ro - (Ro - z) * Math.cos(a)]; }
  // Těleso vytažené podél osy z průřezu [[z, y], …], i s čely.
  function vytah(s0, s1, body, material, Ro, vys) {
    var n = Ro ? Math.max(1, Math.ceil((s1 - s0) / (MINI ? 40 : 12))) : 1, p = [], uv = [], m = body.length, i, j;
    function tr(a, b, c, ua, ub, uc) { p.push.apply(p, a.concat(b, c)); uv.push.apply(uv, ua.concat(ub, uc)); }
    for (j = 0; j < m; j++) for (i = 0; i < n; i++) {
      var a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, P = body[j], Q = body[(j + 1) % m], va = P[1] / (vys || 60), vb = Q[1] / (vys || 60);
      var A = naOse(a, P[0], P[1], Ro), B = naOse(b, P[0], P[1], Ro), Cc = naOse(b, Q[0], Q[1], Ro), Dd = naOse(a, Q[0], Q[1], Ro);
      tr(A, B, Cc, [a / 60, va], [b / 60, va], [b / 60, vb]); tr(A, Cc, Dd, [a / 60, va], [b / 60, vb], [a / 60, vb]);
    }
    T.ShapeUtils.triangulateShape(body.map(function (q) { return new T.Vector2(q[0], q[1]); }), []).forEach(function (t) {
      [s0, s1].forEach(function (s) { var q = t.map(function (k) { return naOse(s, body[k][0], body[k][1], Ro); }); tr(q[0], q[1], q[2], [0.1, 0.5], [0.12, 0.5], [0.1, 0.52]); });
    });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    material.side = T.DoubleSide;
    return teleso(g, material, !!material.wireframe);
  }
  function osad(m, s, z, Ro) { var y = m.position.y, q = naOse(s, z, y, Ro); m.position.set(q[0], y, q[2]); if (Ro) m.rotation.y = -s / Ro; return m; }
  function skupina(C) { var g = new T.Group(); C.koren.add(g); return g; }

  // Výřez krajiny: kruhová deska terénu s výškou podle funkce, lesy, louky, písčité břehy a hladiny.
  function teren(C, o) {
    var B = C.B, kr = MINI ? 22 : 74, dil = MINI ? 52 : 150, R = o.R, zc = o.zc || 0, p = [], c = [], ix = [], i, j, dno = MINI ? 0 : -Math.max(12, R * 0.05);
    var les = new T.Color(B.zem).lerp(new T.Color('#2c5232'), 0.6), louka = new T.Color(B.zem).lerp(new T.Color('#9fb56a'), 0.35), pisek = new T.Color('#c3b48c').lerp(new T.Color(B.zem), 0.25), skala = new T.Color('#87857a').lerp(new T.Color(B.zem), 0.3), rez = new T.Color('#6f5f49').lerp(new T.Color(B.zem), 0.25);
    function H(x, z) { return o.vyska(x, z); }
    function hl(x, z) { var v = null; o.hladiny.forEach(function (q) { if (q.kde(x, z)) v = q.y; }); return v; }
    function barva(x, z, y) {
      var e = 4, sk = Math.hypot(H(x + e, z) - y, H(x, z + e) - y) / e, v = hl(x, z), pas = o.pas || 5;
      if (v != null && y < v + pas) return pisek;
      if (sk > 1.25) return skala;
      return o.les(x, z, y) ? les : louka;
    }
    for (i = 0; i <= kr; i++) for (j = 0; j < dil; j++) {
      var r = R * Math.pow(i / kr, 1.12), u = j / dil * 6.28319, x = Math.sin(u) * r, z = zc + Math.cos(u) * r, y = H(x, z), b = barva(x, z, y), t = 0.93 + nahoda(i * 151 + j) * 0.14;
      p.push(x, MINI ? Math.max(0, y) : y, z); c.push(b.r * t, b.g * t, b.b * t);
      if (i) { var a = (i - 1) * dil + j, q = (i - 1) * dil + (j + 1) % dil, d = i * dil + j, f = i * dil + (j + 1) % dil; ix.push(a, d, q, q, d, f); }
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
    var m = teleso(g, new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: T.DoubleSide }), false); m.userData.teren = true; C.koren.add(m);
    // řez na okraji: půda a pod hladinou voda
    var sp = [], sc = [], vod = new T.Color(B.voda).multiplyScalar(0.72);
    function stena(a, b, yh, yd, bar) { [[a, yh[0]], [a, yd[0]], [b, yh[1]], [b, yh[1]], [a, yd[0]], [b, yd[1]]].forEach(function (q) { sp.push(q[0][0], q[1], q[0][1]); sc.push(bar.r, bar.g, bar.b); }); }
    for (j = 0; j < dil; j++) {
      var u1 = j / dil * 6.28319, u2 = (j + 1) / dil * 6.28319, A = [Math.sin(u1) * R, zc + Math.cos(u1) * R], E = [Math.sin(u2) * R, zc + Math.cos(u2) * R], ya = Math.max(MINI ? 0 : -1e9, H(A[0], A[1])), yb = Math.max(MINI ? 0 : -1e9, H(E[0], E[1])), v1 = hl(A[0], A[1]), v2 = hl(E[0], E[1]);
      stena(A, E, [ya, yb], [dno, dno], rez);
      if (v1 != null && v2 != null && (v1 > ya || v2 > yb)) stena(A, E, [Math.max(v1, ya), Math.max(v2, yb)], [ya, yb], vod);
    }
    var sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new T.Float32BufferAttribute(sc, 3)); sg.computeVertexNormals();
    var sm = teleso(sg, new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: T.DoubleSide }), false); sm.castShadow = false; sm.userData.teren = true; C.koren.add(sm);
    C.vyska = function (x, z) {
      if (Math.hypot(x, z - zc) > R * 0.985) return null;
      var y = H(x, z), v = hl(x, z);
      if ((v != null && y < v + (o.pas || 5) + 2) || (o.volno && o.volno(x, z)) || !o.les(x, z, y)) return null;
      return y - 1;
    };
    if (MINI) {
      // na mapě stačí pár desítek stromů, zato větších
      var kuz = new T.ConeGeometry(o.strom || 9, (o.strom || 9) * 2.4, 5), mat = plny(new T.Color(les).multiplyScalar(0.72));
      for (i = 0, j = 0; i < 420 && j < 58; i++) { var w = nahoda(i + 3) * 6.283, s = R * (0.2 + 0.75 * Math.sqrt(nahoda(i + 700))), sx = Math.cos(w) * s, sz = zc + Math.sin(w) * s, sy = C.vyska(sx, sz); if (sy == null) continue; var k = new T.Mesh(kuz, mat); k.position.set(sx, sy + (o.strom || 9), sz); k.userData.teren = true; C.koren.add(k); j++; }
    }
    C.bezZeme = C.bezPlochy = true; C.R = R; C.stromu = o.stromu || 1100; C.stredZ = zc;
    C.zaber(0, zc, R, false);
  }
  // Vodní plocha: mnohoúhelník [x, z] ve výšce y.
  function hladina(C, body, y, u, rychlost, smer) {
    var s = new T.Shape(); body.forEach(function (b, i) { if (i) s.lineTo(b[0], -b[1]); else s.moveTo(b[0], -b[1]); });
    var mat = vodniMaterial(C.B, 1, 1, C, rychlost || 0.012);
    if (mat.map) { mat.map.repeat.set(1 / u, 1 / u); if (smer) mat.map.rotation = smer; }
    var m = new T.Mesh(new T.ShapeGeometry(s), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; C.koren.add(m); return m;
  }
  function pulkruh(R, z0, kam, okraj) {      // část kruhu za přímkou z = z0; kam -1 proti proudu, +1 po proudu; okraj je lomená čára místo přímky
    var r = R - 0.5, b = (okraj || [[-Math.sqrt(r * r - z0 * z0), z0], [Math.sqrt(r * r - z0 * z0), z0]]).slice(), P = b[b.length - 1], L = b[0], a0 = Math.atan2(P[1], P[0]), a1 = Math.atan2(L[1], L[0]), n = 40, i;
    if (kam < 0) { if (a0 > 0) a0 -= 6.28319; a1 -= a1 > 0 ? 6.28319 : 0; if (a1 > a0) a1 -= 6.28319; } else if (a1 < a0) a1 += 6.28319;
    for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; b.push([Math.cos(a) * r, Math.sin(a) * r]); }
    return b;
  }
  function pena(C, x, z, sirka, delka, uhel) {
    if (MINI) return;
    var pt = kopie(vlnyTex(true), 1, Math.max(1, delka / 45)); C.voda.push({ t: pt, v: 0.55 });
    var m = new T.Mesh(new T.PlaneGeometry(sirka, delka), new T.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, opacity: 0.8 }));
    m.rotation.x = -Math.PI / 2; if (uhel) m.rotation.z = uhel; m.position.set(x, 2.3, z + delka / 2); C.koren.add(m);
  }
  function tryska(C, x, z, r) { if (!MINI) return; var u = new T.Group(); u.position.set(x, 0, z); u.userData = { vrchol: 3, rVrchol: r, voda: true }; C.koren.add(u); C.pary.push(u); }
  function sloupek(C, x, y, z, h, mat) { var m = new T.Mesh(new T.CylinderGeometry(0.35, 0.45, h, 5), mat); m.position.set(x, y + h / 2, z); C.koren.add(m); }

  // Strojovna u paty hráze. Vrací výšku střechy; přední stěna je v z = z0 + hloubka.
  function strojovna(C, d, z0) {
    var B = C.B, bl = C.misto.bloky, n = bl.length, x = d.s, w = d.w, bet = plny(B.beton), bila = plny(new T.Color('#eeeee8')), cerv = plny(new T.Color('#b8322a')), tma = plny(new T.Color('#2c3436')), strecha = plny(new T.Color('#c9cac4')), i, vrch = 26, hl = 26;
    function vytoky(zp, yp, sv) { var kus = w / n; for (i = 0; i < n; i++) { C.koren.add(kvadr(kus * 0.52, sv || 5, 1.2, x - w / 2 + kus * (i + 0.5), yp || 0.5, zp - 0.3, tma, false)); } }
    if (d.styl === 'dalesice') {
      // zahnutá bílá hala s červenými poli a vyšší provozní budovou
      var Ro = 230, g = skupina(C); g.position.set(x, 0, z0);
      g.add(vytah(-w / 2 - 8, w / 2 + 34, [[-4, 0], [-4, 6], [40, 6], [40, 0]], bet, Ro));
      g.add(vytah(-w / 2, w / 2, [[0, 6], [0, 24], [27, 23], [27, 6]], bila, Ro));
      g.add(vytah(-w / 2 - 1, w / 2 + 1, [[-1, 24], [-1, 25.4], [28.5, 24.4], [28.5, 23]], strecha, Ro));
      for (i = 0; i < 20; i++) { var s = -w / 2 + w * (i + 0.5) / 20, okno = kvadr(w / 20 * 0.66, 11, 0.8, 0, 9, 0, i % 5 === 2 ? cerv : tma, false); g.add(osad(okno, s, 27.2, Ro)); if (!MINI) { g.add(osad(kvadr(0.7, 1, 29, 0, 24.6, 0, plny(new T.Color('#a7a9a4')), false), s + w / 40, 13.5, Ro)); } }
      g.add(osad(kvadr(27, 27, 30, 0, 6, 0, bila, false), w / 2 + 14, 14, Ro)); g.add(osad(kvadr(28, 5, 31, 0, 23, 0, cerv, false), w / 2 + 14, 14, Ro)); g.add(osad(kvadr(12, 6, 14, 0, 33, 0, bila, false), w / 2 + 14, 14, Ro));
      vytoky(z0 + 41, 0.5, 5); hl = 40; vrch = 27;
    } else if (d.styl === 'orlik') {
      // nízká bílá hala s oranžovými jeřáby a růžová provozní budova
      C.koren.add(kvadr(w + 46, 13, 36, x + 18, 0, z0 + 16, bet, false)); C.koren.add(kvadr(w, 10, 22, x, 13, z0 + 11, bila, false)); C.koren.add(kvadr(w + 2, 1.2, 24, x, 23, z0 + 11, strecha, false));
      for (i = 0; i < 7; i++) { var ox = x - w / 2 + w * (i + 0.5) / 7, or = plny(new T.Color('#e5941f')); C.koren.add(kvadr(9, 4.2, 3, ox, 16, z0 + 24, or, false)); C.koren.add(kvadr(2, 7, 2, ox - 3, 13, z0 + 25, or, false)); C.koren.add(kvadr(2, 7, 2, ox + 3, 13, z0 + 25, or, false)); }
      C.koren.add(kvadr(30, 36, 16, x + w / 2 + 22, 13, z0 + 8, plny(new T.Color('#d79aa2')), false));
      C.koren.add(kvadr(9, 13, 10, x - w / 2 - 9, 13, z0 + 20, plny(new T.Color('#2d62b0')), false)); C.koren.add(kvadr(w + 46, 1.3, 0.8, x + 18, 13, z0 + 34, plny(new T.Color('#2d62b0')), false));
      vytoky(z0 + 34.3, 0.5, 8); hl = 34; vrch = 25;
    } else if (d.styl === 'vranov') {
      // dvě samostatné okrové budovy pod pilíři hráze
      var okr = plny(new T.Color('#cfc096')), hn = plny(new T.Color('#6f4336'));
      C.koren.add(kvadr(w + 16, 5, 34, x, 0, z0 + 15, bet, false));
      [[-w * 0.27, w * 0.52, 15, 20], [w * 0.29, w * 0.4, 12, 17]].forEach(function (q, k) { C.koren.add(kvadr(q[1], q[2], q[3], x + q[0], 5, z0 + 13, okr, false)); C.koren.add(kvadr(q[1] + 2, 1.6, q[3] + 2, x + q[0], 5 + q[2], z0 + 13, k ? hn : plny(new T.Color('#5c7f78')), false)); });
      vytoky(z0 + 32, 0.5, 3.4); hl = 32; vrch = 22;
    }
    bl.forEach(function (b, k) { var s = new T.Vector3(x - w / 2 + w / n * (k + 0.5), vrch + 1, z0 + hl * 0.36); lampa(C, b, s); C.stitek(b, s); if (vyrabi(b)) { pena(C, s.x, z0 + hl, w / n * 0.7, C.mira * 0.24); tryska(C, s.x, z0 + hl + 6, w / n * 0.5); } });
    return vrch;
  }

  // Údolní přehrada: betonová tížná nebo sypaná hráz mezi svahy.
  function prehradni(C) {
    var d = DILA[C.misto.id] || { druh: 'beton', h: 40, L: 220, hala: { s: 0, w: 60, styl: 'orlik' } };
    if (d.druh === 'jez') return jezovy(C, d);
    var B = C.B, h = d.h, L = d.L, Ro = d.oblouk || 0, sy = d.druh === 'sypana', pata = sy ? h * 1.5 : h * 0.74, zv = sy ? pata : pata, R = MINI ? L * 0.74 + 40 : L * 1.7, hv = h - 6, i;
    C.mira = L; C.rMajak = Math.max(3.4, L / 80); C.skok = Math.max(0.42, L / 460);
    var rk = L * (h > 60 ? 0.2 : 0.24), kop = 24 + h * 0.6;
    function osa(z) { return z > 0 ? L * 0.5 * Math.pow(hladce((z - pata - 60) / (L * 1.5)), 1.2) : -L * 0.42 * hladce((-z - 70) / (L * 1.4)); }
    function H(x, z) {
      var a = Math.abs(x - osa(z)), t = (a - rk) / (L / 2 - rk), ohyb = Ro ? 0 : 0;
      if (t < 0) return -5 + 6 * hladce(1 + t * 4);
      if (t < 1) return 1 + (h + 1) * Math.pow(t, h > 60 ? 1.12 : 1.4) + ohyb;
      var v = a - L / 2; return h + 2 + kop * hladce(v / (L * 0.8)) + sum2(x, z) * Math.min(1, v / 60) * (6 + h * 0.07) + Math.min(6, v * 0.12);
    }
    teren(C, { R: R, vyska: H, pas: Math.max(2.5, h * 0.045), strom: L * 0.028, stromu: 1500,
      hladiny: [{ y: hv, kde: function (x, z) { return z < 3; } }, { y: 1.5, kde: function (x, z) { return z >= pata * 0.8; } }],
      les: function (x, z, y) { return Math.sin(x * 0.013 + 2) + Math.cos(z * 0.015 + x * 0.006) + nahoda(Math.floor(x / 40) * 13 + Math.floor(z / 40)) * 0.5 > (y < h * 0.12 ? 0.7 : -0.55); },
      volno: function (x, z) { return z > -14 && z < pata + (d.podzemni ? 14 : 62) && Math.abs(x) < L / 2 + 14; } });
    // hladina nádrže sleduje oblouk hráze, dole teče řeka
    var kraj = []; for (i = 0; i <= 12; i++) { var q = naOse(-L / 2 - 26 + (L + 52) * i / 12, 3, 0, Ro); kraj.push([q[0], q[2]]); }
    hladina(C, pulkruh(R, 3, -1, kraj), hv, L * 0.22, 0.008);
    hladina(C, pulkruh(R, pata * 0.72, 1), 1.5, L * 0.16, 0.12);
    var kon = L / 2 + 16;
    if (sy) {
      // sypaná hráz: kamenný návodní líc, zatravněný vzdušný líc s lavičkami a cestou
      var kam = plny(new T.Color('#a9a698'), MINI ? null : { map: kamenTex() }), trava = plny(new T.Color(B.zem).lerp(new T.Color('#8d9a63'), 0.45), MINI ? null : { map: kamenTex() }), b = [[-pata, 0], [-4, h], [6, h]], stup = h > 60 ? 3 : 1;
      for (i = 1; i <= stup; i++) { var yy = h * (1 - i / (stup + 1)), zz = 6 + (pata - 12) * i / (stup + 1); b.push([zz - 3, yy], [zz + 5, yy]); }
      b.push([pata, 0]);
      var dil = d.blok ? [[-kon, d.blok.s - d.blok.w / 2], [d.blok.s + d.blok.w / 2, kon]] : [[-kon, kon]];
      dil.forEach(function (r) { C.koren.add(vytah(r[0], r[1], b, trava, 0, h)); C.koren.add(vytah(r[0], r[1], [[-pata - 1, 0], [-5, h - 0.6], [-4, h - 0.6], [-pata + 2, 0]], kam, 0, h)); });
      for (i = 1; i <= stup; i++) C.koren.add(vytah(-kon, d.blok ? d.blok.s - d.blok.w / 2 : kon, [[6 + (pata - 12) * i / (stup + 1) - 2.4, h * (1 - i / (stup + 1)) + 0.1], [6 + (pata - 12) * i / (stup + 1) - 2.4, h * (1 - i / (stup + 1)) + 0.7], [6 + (pata - 12) * i / (stup + 1) + 4.4, h * (1 - i / (stup + 1)) + 0.7], [6 + (pata - 12) * i / (stup + 1) + 4.4, h * (1 - i / (stup + 1)) + 0.1]], plny(new T.Color('#c9c5b4')), 0));
      if (d.blok) {
        // betonový blok s přelivy a výpustmi (Lipno)
        var bs = d.blok.s, bw = d.blok.w, pb = plny(B.beton, MINI ? null : { map: hrazTex() });
        C.koren.add(vytah(bs - bw / 2, bs + bw / 2, [[-6, 0], [-6, h - 7], [2, h - 6], [7, h - 9], [h * 0.72, 5], [h * 0.95, 3], [h * 0.95, 0]], pb, 0, h));
        for (i = 0; i <= d.blok.n; i++) C.koren.add(vytah(bs - bw / 2 + i * (bw - 4) / d.blok.n, bs - bw / 2 + 4 + i * (bw - 4) / d.blok.n, [[-9, 0], [-9, h + 0.6], [9, h + 0.6], [14, h - 8], [h * 0.95, 8], [h * 0.95, 0]], plny(B.beton), 0, h));
        C.koren.add(kvadr(bw - 6, 7, 1.4, bs, h - 7, 0, plny(new T.Color('#5a6d77')), false));
      }
      C.koren.add(kvadr(kon * 2, 1.2, 8, 0, h, 1, plny(new T.Color('#5c5f5e')), false));
      if (!MINI) { [-3.4, 5.4].forEach(function (z) { C.koren.add(kvadr(kon * 2, 1.4, 0.5, 0, h + 1.1, z, plny(new T.Color('#d9d8cf')), false)); }); }
      if (h > 60) { var vez1 = kvadr(12, 34, 12, L * 0.27, h - 30, -pata * 0.36, plny(B.beton), false); C.koren.add(vez1); C.koren.add(kvadr(14, 6, 14, L * 0.27, h + 4, -pata * 0.36, plny(B.hala), false)); C.koren.add(kvadr(4, 1.2, pata * 0.36, L * 0.27, h, -pata * 0.18, plny(B.beton), false)); }
    } else {
      var bet = plny(B.beton, MINI ? null : { map: hrazTex() }), P = d.prelivy, sP = P ? P.n * (P.w + 3.4) + 3.4 : 0, p0 = P ? P.s - sP / 2 : 0, p1 = P ? P.s + sP / 2 : 0, hc = P ? h - P.hh : h;
      var plne = [[0, 0], [0, h], [8, h], [8, h * 0.87], [pata, 0]];
      (P ? [[-kon, p0], [p1, kon]] : [[-kon, kon]]).forEach(function (r) { C.koren.add(vytah(r[0], r[1], plne, bet, Ro, h)); });
      if (P) {
        // přelivy: snížená koruna, skluz, pilíře a uzávěry
        var zs = pata * (1 - 24 / h), konec = pata + 22, sk = P.pres
          ? [[0, 0], [0, hc - 1.5], [3, hc], [7, hc - 2.2], [zs - 3, 30], [zs + 9, 23.5], [konec - 7, 21], [konec, 24], [konec, 0]]
          : [[0, 0], [0, hc - 1.5], [3, hc], [7, hc - 2], [pata * 0.93, h * 0.1 + 2], [pata + 10, 5], [pata + 17, 7], [pata + 17, 0]];
        C.koren.add(vytah(p0, p1, sk, plny(new T.Color(B.beton).lerp(new T.Color('#ffffff'), 0.35), MINI ? null : { map: hrazTex() }), Ro, h));
        var rameno = P.pres ? [[-3, hc - 6], [-3, h], [11, h], [13, hc - 1], [zs + 2, 33], [zs + 12, 28], [konec - 6, 25.5], [konec, 28], [konec, 18], [zs, 18], [6, hc - 8]]
          : [[-3, hc - 6], [-3, h], [11, h], [13, hc - 1], [pata * 0.93 + 1, h * 0.1 + 7], [pata + 17, 11], [pata + 17, 2], [pata * 0.85, h * 0.1], [6, hc - 8]];
        for (i = 0; i <= P.n; i++) { var ps = p0 + i * (P.w + 3.4); C.koren.add(vytah(ps, ps + 3.4, rameno, plny(B.beton), Ro, h)); if (P.hh > 6) C.koren.add(osad(kvadr(3, 6.5, 9, 0, h + 1, 0, plny(B.beton), false), ps + 1.7, 3, Ro)); }
        for (i = 0; i < P.n; i++) C.koren.add(osad(kvadr(P.w, P.hh * 0.86, 1.2, 0, hc, 0, plny(new T.Color('#4f6470')), false), p0 + 3.4 + P.w / 2 + i * (P.w + 3.4), 2.2, Ro));
        if (P.pres) {
          // strojovna je pod přelivem, voda padá přes její střechu (Slapy)
          var n = C.misto.bloky.length, tm = plny(new T.Color('#2c3436'));
          for (i = 0; i < P.n * 4; i++) C.koren.add(kvadr(2.2, 3.6, 4, p0 + 5 + (sP - 10) * (i + 0.5) / (P.n * 4), 23.4, konec - 1.4, plny(B.beton), false));
          C.koren.add(kvadr(sP - 6, 5, 0.8, P.s, 11, konec, tm, false)); C.koren.add(kvadr(sP + 6, 1.2, 7, P.s, 8, konec + 3, plny(B.beton), false));
          if (!MINI) for (i = 0; i < 22; i++) C.koren.add(kvadr(1, 5, 1.2, p0 + 4 + (sP - 8) * i / 21, 11, konec + 0.3, plny(B.beton), false));
          for (i = 0; i < n; i++) C.koren.add(kvadr(sP / n * 0.5, 5.5, 1, p0 + sP / n * (i + 0.5), 0.5, konec + 0.2, tm, false));
          C.misto.bloky.forEach(function (b2, k) { var v = new T.Vector3(p0 + sP / n * (k + 0.5), 27, konec - 9); lampa(C, b2, v); C.stitek(b2, v); if (vyrabi(b2)) { pena(C, v.x, konec + 5, sP / n * 0.62, L * 0.3); tryska(C, v.x, konec + 9, 8); } });
        }
      }
      if (d.zebra) for (var s2 = -L / 2 + 12; s2 < L / 2; s2 += d.zebra) { if (s2 > p0 - 6 && s2 < p1 + 4) continue; C.koren.add(vytah(s2, s2 + 2.6, [[7, h], [12.5, h], [13.5, h - 6], [pata + 4, 2], [pata - 2, 0], [8, h * 0.8]], plny(new T.Color(B.beton).multiplyScalar(0.94)), Ro, h)); }
      // koruna: vozovka, zábradlí, lampy
      C.koren.add(vytah(-kon, kon, [[-2, h], [-2, h + 1.4], [10, h + 1.4], [10, h]], plny(new T.Color(B.beton).lerp(new T.Color('#ffffff'), 0.2)), Ro));
      if (!MINI) {
        C.koren.add(vytah(-kon, kon, [[0, h + 1.4], [0, h + 1.6], [8, h + 1.6], [8, h + 1.4]], plny(new T.Color('#5c5f5e')), Ro));
        [-1.8, 9.4].forEach(function (z) { C.koren.add(vytah(-kon, kon, [[z, h + 1.4], [z, h + 2.7], [z + 0.4, h + 2.7], [z + 0.4, h + 1.4]], plny(new T.Color('#e4e3da')), Ro)); });
        for (i = 0; i < 11; i++) { var ls = -L / 2 + L * (i + 0.5) / 11, lp = naOse(ls, -1.5, 0, Ro); sloupek(C, lp[0], h + 1.4, lp[2], 9, plny(new T.Color('#4a5257'))); }
      }
      var zved = osad(kvadr(16, 7, 11, 0, h + 1.4, 0, plny(B.hala), false), P ? p1 + 16 : 0, 4, Ro); C.koren.add(zved);       // strojovna uzávěrů na koruně
    }
    if (d.hala && d.hala.styl !== 'slapy') strojovna(C, d.hala, Ro ? naOse(d.hala.s, pata, 0, Ro)[2] + 1 : pata - (sy ? 14 : 2));
    if (d.podzemni) {
      // Lipno: kaverna 160 m pod povrchem, na povrchu jen vstupní budova a rozvodna
      var skrz = drateny(B); skrz.depthTest = false; skrz.opacity = 0.85;
      var kx = -L * 0.47, kz = pata + L * 0.34, kv = kvadr(60, 24, 20, kx, -L * 0.2, kz, skrz, true); kv.renderOrder = 5; if (!MINI) C.koren.add(kv);
      var sy0 = Math.max(4, H(kx, kz)); C.koren.add(kvadr(58, 14, 22, kx, sy0 - 2, kz, plny(new T.Color('#e9e6da')), false)); C.koren.add(kvadr(60, 1.4, 24, kx, sy0 + 12, kz, plny(B.strecha), false));
      if (!MINI) { var sach = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(kx, sy0, kz), new T.Vector3(kx, -L * 0.12, kz)]), new T.LineDashedMaterial({ color: B.drat, dashSize: 6, gapSize: 4, depthTest: false })); sach.computeLineDistances(); C.koren.add(sach); }
      C.misto.bloky.forEach(function (b3, k) { var v = new T.Vector3(kx - 14 + k * 28, sy0 + 15, kz); lampa(C, b3, v); C.stitek(b3, v); });
    }
    C.kamera = sy || h > 60 ? [0.36, 0.42, 0.95] : [0.4, 0.4, 0.92]; C.dalka = L * (MINI ? 1 : 1.75);
    C.stredY = h * 0.42; C.stredZ = pata * 0.3;
  }

  // Zdymadlo: jez s pilíři a uzávěry, vedle něj strojovna a plavební komory.
  function jezovy(C, d) {
    var B = C.B, h = d.h, pil = 5, sj = d.poli * (d.w + pil) + pil, sk = d.komory.reduce(function (a, w) { return a + w + 5; }, 5), celk = sj + d.hala.w + sk, L = celk, R = MINI ? L * 0.62 + 26 : L * 1.6, x0 = -celk / 2, hv = h - 1.5, i;
    C.mira = L; C.rMajak = Math.max(3, L / 60); C.skok = Math.max(0.4, L / 420);
    var bar = d.zula ? new T.Color(B.beton).lerp(new T.Color('#a89c86'), 0.45) : new T.Color(B.beton), bet = plny(bar, MINI ? null : { map: hrazTex() }), hl = plny(bar), kov = plny(new T.Color('#4f6470')), tma = plny(new T.Color('#2c3436'));
    function osa(z) { return L * 0.35 * hladce((Math.abs(z) - 90) / (L * 1.5)) * (z > 0 ? 1 : -1); }
    function H(x, z) {
      var xs = x - osa(z), a = Math.abs(xs), v = a - (L / 2 - 6), y = v < 0 ? -5 : v < 14 ? -5 + (h + 8) * hladce(v / 14) : h + 3 + (24 + h * 3.4) * hladce((v - 34) / (L * 0.75)) + sum2(x, z) * 5 * Math.min(1, v / 90);
      if (d.hrad) y += 52 * Math.exp(-(Math.pow(x + L / 2 + 62, 2) + Math.pow(z - 46, 2)) / 1500);       // skála se Střekovem na pravém břehu
      return y;
    }
    teren(C, { R: R, vyska: H, pas: 2.2, strom: L * 0.026, stromu: 1300,
      hladiny: [{ y: hv, kde: function (x, z) { return z < 4; } }, { y: 1.5, kde: function (x, z) { return z >= 4; } }],
      les: function (x, z, y) { return y > h + 12 && Math.sin(x * 0.017 + 1) + Math.cos(z * 0.014 + x * 0.008) > -0.75; },
      volno: function (x, z) { return Math.abs(x) < L / 2 + 26 && Math.abs(z) < 110; } });
    hladina(C, pulkruh(R, 4, -1), hv, L * 0.2, 0.012);
    hladina(C, pulkruh(R, 6, 1), 1.5, L * 0.16, 0.1);
    // jezová pole
    var xj = x0, vys = d.veze ? 17 : 7;
    C.koren.add(vytah(xj, xj + sj, [[-6, -4], [-6, h * 0.34], [2, h * 0.4], [12, h * 0.12], [30, 0.8], [30, -4]], bet, 0, h));
    for (i = 0; i <= d.poli; i++) {
      var px = xj + i * (d.w + pil) + pil / 2;
      C.koren.add(vytah(px - pil / 2, px + pil / 2, [[-13, -4], [-13, h + 2], [-9, h + 4], [16, h + 4], [24, h * 0.5], [27, -4]], hl, 0, h));
      C.koren.add(kvadr(pil * 0.8, vys, 9, px, h + 4, 0, hl, false));
      if (d.veze) { C.koren.add(kvadr(pil * 1.7, 7, 13, px, h + 4 + vys, 0, plny(new T.Color('#e6dfc8')), false)); var st = new T.Mesh(new T.ConeGeometry(pil * 1.55, 5, 4), plny(new T.Color('#8d4434'))); st.rotation.y = Math.PI / 4; st.position.set(px, h + 13.5 + vys, 0); st.scale.z = 1.35; C.koren.add(st); }
    }
    for (i = 0; i < d.poli; i++) {
      var pxs = xj + pil + d.w / 2 + i * (d.w + pil);
      C.koren.add(kvadr(d.w, h * 0.66, 1.6, pxs, h * 0.36, 0, kov, false));
      if (!MINI) { [-0.25, 0.25].forEach(function (q) { C.koren.add(kvadr(1, h * 0.66, 2.4, pxs + d.w * q, h * 0.36, 0.4, plny(new T.Color('#3d4f59')), false)); }); pena(C, pxs, 30, d.w * 0.8, 26); }
    }
    C.koren.add(kvadr(sj + d.hala.w, 1.6, 6, xj + (sj + d.hala.w) / 2, h + 4, 11, hl, false));                              // lávka přes jez
    if (d.veze || d.zula) C.koren.add(kvadr(sj, 2, 5, xj + sj / 2, h + 4 + vys, 0, d.veze ? kov : hl, false));
    // strojovna v ose jezu
    var xh = xj + sj + d.hala.w / 2, hw = d.hala.w, n = C.misto.bloky.length, hh = d.hala.w > 50 ? 20 : 16, fas = plny(new T.Color(d.veze ? '#e6dfc8' : '#e9ebe7'));
    C.koren.add(vytah(xh - hw / 2, xh + hw / 2, [[-16, -4], [-16, h + 3], [30, h + 3], [30, -4]], bet, 0, h));
    C.koren.add(kvadr(hw - 3, hh, 24, xh, h + 3, 10, fas, false)); C.koren.add(kvadr(hw - 1, 1.6, 26, xh, h + 3 + hh, 10, plny(d.veze ? new T.Color('#8d4434') : new T.Color('#b9bcb6')), false));
    var ok = Math.round(hw / 5.4); for (i = 0; i < ok; i++) C.koren.add(kvadr(hw / ok * 0.6, hh * 0.66, 0.8, xh - hw / 2 + 1.5 + (hw - 3) * (i + 0.5) / ok, h + 3 + hh * 0.17, 22.1, plny(new T.Color('#51646c')), false));
    var vt = Math.max(2, Math.min(4, n === 1 ? 3 : n)); for (i = 0; i < vt; i++) C.koren.add(kvadr(hw / vt * 0.6, Math.min(6, h * 0.45), 0.9, xh - hw / 2 + hw / vt * (i + 0.5), 0.4, 30, tma, false));
    C.misto.bloky.forEach(function (b, k) { var v = new T.Vector3(xh - hw / 2 + hw / n * (k + 0.5), h + hh + 5.5, 10); lampa(C, b, v); C.stitek(b, v); });
    if (C.misto.bloky.some(vyrabi)) { pena(C, xh, 31, hw * 0.8, L * 0.42); tryska(C, xh, 38, hw * 0.3); }
    // plavební komory: dvě zdi, vrata a voda uvnitř
    var xk = xj + sj + hw, dk = Math.min(170, L * 0.8);
    C.koren.add(vytah(xk, xk + 5, [[-26, -4], [-26, h + 2.5], [dk - 20, h + 2.5], [dk - 20, -4]], hl, 0, h));
    d.komory.forEach(function (w, k) {
      C.koren.add(vytah(xk + 5 + w, xk + 10 + w, [[-26, -4], [-26, h + 2.5], [dk - 20, h + 2.5], [dk - 20, -4]], hl, 0, h));
      var hor = k % 2 === 0; hladina(C, [[xk + 5, -20], [xk + 5 + w, -20], [xk + 5 + w, dk - 26], [xk + 5, dk - 26]], hor ? hv : 1.9, L * 0.2, 0.004);
      [[-20, h + 1], [dk - 26, h + 1]].forEach(function (q) { C.koren.add(kvadr(w, q[1] + 3, 1.8, xk + 5 + w / 2, -3, q[0], plny(new T.Color('#5b4636')), false)); });
      if (!MINI && hor) { var lod = new T.Group(), tr = kvadr(Math.min(9, w * 0.62), 3.2, 46, 0, 0, 0, plny(new T.Color('#27343f')), false), nas = kvadr(Math.min(7, w * 0.5), 4.4, 13, 0, 3, 14, plny(new T.Color('#f0efe8')), false); lod.add(tr, nas); lod.position.set(xk + 5 + w / 2, hv - 1, dk * 0.32); C.koren.add(lod); }
      xk += w + 5;
    });
    C.koren.add(kvadr(9, 10, 9, xk + 11, h + 2, 4, fas, false)); C.koren.add(kvadr(10.5, 1.4, 10.5, xk + 11, h + 12, 4, plny(new T.Color('#8d4434')), false));      // velín komor
    if (d.hrad) {
      var kam = plny(new T.Color('#8f887a')), hx = -L / 2 - 62, hz = 46, hy = H(hx, hz) - 3, vz = new T.Mesh(new T.CylinderGeometry(6.5, 7.5, 27, MINI ? 8 : 16), kam); vz.position.set(hx, hy + 13.5, hz); vz.castShadow = true; C.koren.add(vz);
      [[16, 0, 26, 13, 3], [8, -12, 3, 10, 24], [28, -7, 3, 16, 14], [-15, 5, 16, 8, 3]].forEach(function (q) { C.koren.add(kvadr(q[2], q[3], q[4], hx + q[0], hy - 1, hz + q[1], plny(new T.Color('#8f887a')), false)); });
    }
    C.kamera = [0.3, 0.44, 0.9]; C.dalka = L * 1.75; C.stredY = h * 0.6; C.stredZ = 20;
  }

  // Přečerpávací elektrárna: vyasfaltovaná nádrž na vrcholu hory, dolní přehrada v údolí, kaverna s turbínami uvnitř masivu.
  function precerpavaci(C) {
    var B = C.B, bloky = C.misto.bloky, duch = bloky.every(jeDuch), R = MINI ? 900 : 1500, zc = 330, i;
    C.mira = 800; C.rMajak = 15; C.skok = 3.4;
    function H(x, z) {
      var d = Math.hypot(x * 0.8, z), hora = 304 * hladce((830 - d) / 560), b = Math.abs(z - 850 - 40 * Math.sin(x * 0.004)), udoli = 150 * hladce((b - 40) / 330) + 60 * hladce((-x - 260) / 320) * hladce((190 - b) / 150);
      var y = Math.max(hora, udoli, 0) + sum2(x * 0.45, z * 0.45) * 22 * hladce((d - 300) / 200) * hladce((b - 60) / 160);
      return x > 190 && b < 26 ? -4 : y;
    }
    teren(C, { R: R, zc: zc, vyska: H, pas: 7, strom: 21, stromu: 2600,
      hladiny: [{ y: 47, kde: function (x, z) { return x < 200 && x > -640 && z > 560 && z < 1080; } }, { y: 1.5, kde: function (x, z) { return x >= 200 && Math.abs(z - 850) < 90; } }],
      les: function (x, z) { return Math.sin(x * 0.006 + 1) + Math.cos(z * 0.0065 + x * 0.003) > -1.05; },
      volno: function (x, z) { return Math.hypot(x / 325, z / 178) < 1.05 || (Math.abs(x - 215) < 130 && Math.abs(z - 850) < 210) || (Math.abs(x + 20) < 110 && Math.abs(z - 690) < 46); } });
    // horní nádrž: oválný prstenec s asfaltovým návodním lícem
    function prstenec(kr, bar, tex) {
      var n = MINI ? 36 : 84, p = [], ix = [], uv = []; kr.forEach(function (k, a) { for (var j = 0; j < n; j++) { var u = j / n * 6.28319; p.push(Math.cos(u) * k[0], k[2], Math.sin(u) * k[1]); uv.push(j / 3, k[2] / 26); if (a) { var q = (a - 1) * n + j, r = (a - 1) * n + (j + 1) % n, s = a * n + j, t = a * n + (j + 1) % n; ix.push(q, s, r, r, s, t); } } });
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals();
      C.koren.add(teleso(g, plny(new T.Color(bar), Object.assign({ side: T.DoubleSide }, tex && !MINI ? { map: tex } : {})), false));
    }
    prstenec([[318, 172, 292], [268, 142, 330], [259, 135, 330]], '#a7a596', kamenTex());
    prstenec([[259, 135, 330.5], [206, 98, 304]], '#565b5e');
    if (!MINI) { prstenec([[266, 140.6, 330.6], [262, 137.6, 330.6]], '#d9d6c9'); }
    var ho = new T.Mesh(new T.CircleGeometry(1, 64), vodniMaterial(B, 5, 3, C, 0.01)); ho.scale.set(244, 124, 1); ho.rotation.x = -Math.PI / 2; ho.position.y = 322; C.koren.add(ho);
    C.koren.add(kvadr(34, 14, 22, -214, 327, 64, plny(new T.Color('#e4e2d8')), false));                                   // vtokový objekt
    // dolní nádrž a sypaná hráz napříč údolím
    var zl = MINI ? -400 : -640, xr = Math.sqrt(R * R - 330000) - 4; hladina(C, [[zl, 560], [196, 560], [196, 1070], [zl, 1070]], 47, 150, 0.01);
    var g2 = new T.Group(); g2.rotation.y = -Math.PI / 2; g2.position.set(196, 0, 850); C.koren.add(g2);
    var trava = plny(new T.Color(B.zem).lerp(new T.Color('#8d9a63'), 0.45), MINI ? null : { map: kamenTex() });
    g2.add(vytah(-190, 190, [[90, 0], [5, 56], [-5, 56], [-46, 30], [-54, 30], [-100, 0]], trava, 0, 56)); g2.add(vytah(-190, 190, [[92, 0], [6, 55.4], [4, 55.4], [88, 0]], plny(new T.Color('#a9a698'), MINI ? null : { map: kamenTex() }), 0, 56)); g2.add(vytah(-186, 186, [[5, 56], [5, 57.4], [-5, 57.4], [-5, 56]], plny(new T.Color('#5c5f5e')), 0));
    if (!duch) hladina(C, [[290, 828], [xr, 806], [xr, 894], [290, 872]], 1.5, 90, 0.1, 0);
    // provozní budovy u ústí tunelu
    var yb = Math.max(50, H(-20, 690)); [[-60, 64, 22, 26], [16, 46, 30, 24], [62, 26, 16, 20]].forEach(function (q, k) { C.koren.add(kvadr(q[1], q[2], q[3], q[0], yb - 4, 690, plny(new T.Color(k === 1 ? '#dfe3e4' : '#ece9df')), false)); C.koren.add(kvadr(q[1] + 3, 2, q[3] + 3, q[0], yb - 4 + q[2], 690, plny(B.strecha), false)); });
    // kaverna a přivaděče jsou pod zemí: kreslí se drátem přes masiv
    var skrz = drateny(B); skrz.depthTest = false; skrz.opacity = 0.85;
    var kaverna = kvadr(87, 50, 26, 0, 20, 470, skrz, true); kaverna.renderOrder = 5; kaverna.userData.teren = true; C.koren.add(kaverna);
    if (!MINI) [-20, 20].forEach(function (dx) {
      var cara = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-200 + dx, 312, 60), new T.Vector3(dx, 45, 470), new T.Vector3(dx - 40, 20, 740)]), new T.LineDashedMaterial({ color: B.drat, dashSize: 14, gapSize: 9, depthTest: false }));
      cara.computeLineDistances(); cara.renderOrder = 5; C.koren.add(cara);
    });
    bloky.forEach(function (b, k) { var v = new T.Vector3((k - (bloky.length - 1) / 2) * 44, 74, 470); lampa(C, b, v, true); C.stitek(b, v); });
    if (duch) C.koren.traverse(function (o) { if (o.isMesh && !o.userData.teren) o.material = drateny(B); });
    C.kamera = [0.42, 0.5, 0.86]; C.dalka = 1950; C.stredY = 120; C.stredZ = 420;
  }

  // --- dioramata na mapu ------------------------------------------------------
  // Malý model pro položenou mapu: kruhový výřez krajiny o poloměru 100, na něm to, podle čeho se zdroj pozná.
  // Počty bloků, věží a komínů jsou z dat, tvary a barvy jsou typové. Záměry jsou z modrého skla, skutečné stavby v barvách.
  function dioramaMapy(C) {
    var m = C.misto, B = C.B, bl = m.bloky, st = m.stavba || {}, duch = false, paleta = {}, G = new T.Group(), Y0 = 6, KR = MINI ? 1 : 4.5;
    var stoji = bl.filter(function (b) { return !jeDuch(b); }), zamer = !stoji.length, jede = stoji.some(vyrabi), zavod = /závod/.test(m.typ), sem = m.id.length * 7 + m.id.charCodeAt(0) + m.id.charCodeAt(m.id.length - 1);
    var tmave = B.zem.r + B.zem.g + B.zem.b < 1.2;
    G.position.y = Y0 * KR; G.scale.setScalar(KR); C.koren.add(G); C.bezPlochy = C.bezZeme = C.bezOkoli = true; C.zaber(0, 0, 100 * KR, false); C.stredY = MINI ? 0 : 70;
    if (!MINI) { C.dalka = 1250; C.kamera = [0.34, 0.46, 0.86]; C.stredZ = 10; C.skok = 1.5; }
    function cedule(b, x, y, z) { if (!MINI) C.stitek(b, new T.Vector3(x * KR, (y + Y0) * KR, z * KR)); }
    function nah(i) { return nahoda(i + sem * 13); }
    function mat(c) { if (duch) return paleta.duch || (paleta.duch = MINI ? drateny(B) : new T.MeshLambertMaterial({ color: new T.Color(B.drat).lerp(new T.Color('#a9d2f5'), 0.6), transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false })); if (!paleta[c]) { var q = new T.Color(c); if (tmave) q.multiplyScalar(0.8); paleta[c] = plny(q); } return paleta[c]; }
    function dej(g, c, x, y, z) { var o = new T.Mesh(g, mat(c)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !duch; G.add(o); return o; }
    function box(w, h, d, x, y, z, c, ry) { var o = dej(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z); if (ry) o.rotation.y = ry; return o; }
    function valec(r1, r2, h, x, y, z, c, seg) { return dej(new T.CylinderGeometry(r1, r2, h, seg || 14), c, x, y + h / 2, z); }
    function lezici(r, d, x, y, z, c, ry) { var o = dej(new T.CylinderGeometry(r, r, d, 8), c, x, y, z); o.rotation.z = Math.PI / 2; if (ry) { o.rotation.order = 'YXZ'; o.rotation.y = ry; } return o; }
    function most(a, b, t, c, v) { var A = new T.Vector3(a[0], a[1], a[2]), D = new T.Vector3(b[0], b[1], b[2]), o = dej(new T.BoxGeometry(t, v || t, A.distanceTo(D)), c, 0, 0, 0); o.position.copy(A).lerp(D, 0.5); G.updateMatrixWorld(true); o.lookAt(G.localToWorld(D.clone())); return o; }
    function okna(w, h, d, x, y, z, ry) { if (duch) return; var o = new T.Mesh(new T.BoxGeometry(w, h, d), paleta.okna || (paleta.okna = plny(new T.Color('#4a616d'), MINI ? null : { emissive: 0xffcf73, emissiveIntensity: 0 }))); paleta.okna.userData.svit = paleta.okna.userData.okna = true; o.position.set(x, y + h / 2, z); if (ry) o.rotation.y = ry; G.add(o); }
    function dym(x, y, z, r) { var u = new T.Group(); u.position.set(x * KR, Y0 * KR, z * KR); u.userData = { vrchol: y * KR, rVrchol: r * KR * (MINI ? 1 : 0.8) }; C.koren.add(u); para(u, 0.45, C.pary); }
    // hala: plášť, tmavší sokl, střecha s atikou, pás oken po obvodu
    function hala(w, h, d, x, z, c, o) {
      o = o || {}; box(w, h, d, x, 0, z, c); box(w + 0.8, h * 0.13, d + 0.8, x, 0, z, o.sokl || '#8d9296'); box(w - 1.6, 1.4, d - 1.6, x, h, z, o.strecha || '#7c8890');
      if (o.pruh) box(w + 0.5, h * 0.1, d + 0.5, x, h * 0.82, z, o.pruh);
      if (o.okna !== 0) { var y = h * (o.oy || 0.42), v = h * (o.ov || 0.2), n = Math.max(2, Math.round(w / 5)), nd = Math.max(2, Math.round(d / 5)), i; for (i = 0; i < n; i++) okna(w / n * 0.62, v, d + 0.7, x - w / 2 + w / n * (i + 0.5), y, z); for (i = 0; i < nd; i++) okna(w + 0.7, v, d / nd * 0.62, x, y, z - d / 2 + d / nd * (i + 0.5)); }
    }
    function kominek(h, r, x, z, pruhy, c) {
      valec(r * 0.72, r * 1.25, h, x, 0, z, c || '#d9d6cc', 12);
      if (pruhy && !duch) for (var i = 0; i < 4; i++) valec(r * 0.76 + i * 0.05 * r, r * 0.8 + i * 0.05 * r, h * 0.085, x, h * (0.915 - i * 0.085), z, i % 2 ? '#f5f3ec' : '#c0342a', 12);
      if (jede && !duch) dym(x, h, z, r * 1.5);
    }
    function chladici(h, r, x, z, kouri) {
      var b = [], i, n = 9; for (i = 0; i <= n; i++) { var t = i / n; b.push(new T.Vector2(r * (0.6 + 0.4 * Math.pow(Math.abs(t - 0.78) / 0.78, 1.7)), h * (0.08 + 0.92 * t))); }
      var o = dej(new T.LatheGeometry(b, 22), '#dcd9cf', x, 0, z); o.material.side = T.DoubleSide;
      if (!duch) { valec(r * 0.93, r * 0.98, h * 0.08, x, 0, z, '#3b4343', 22); valec(b[n].x * 0.9, b[n].x * 0.9, 0.6, x, h * 0.93, z, '#59625f', 22); valec(b[n].x * 1.04, b[n].x * 1.03, h * 0.025, x, h * 0.975, z, '#c4c1b6', 22); valec(r * 1.12, r * 1.12, 0.8, x, 0, z, '#7fa3b5', 22); }
      if (kouri) dym(x, h, z, b[n].x * 1.25);
    }
    function trafo(x, z) { box(20, 0.5, 13, x, 0.4, z, '#b9b7ad'); [-6, 0, 6].forEach(function (q) { box(4, 4, 3.4, x + q, 0.8, z + 2, '#66757c'); valec(0.4, 0.5, 2.6, x + q, 4.8, z + 2, '#8a5a44', 6); }); [-8.5, 8.5].forEach(function (q) { box(0.9, 13, 0.9, x + q, 0, z - 4, '#a9b0b2'); }); box(18, 0.9, 0.9, x, 12, z - 4, '#a9b0b2'); }
    function halda(x, z, r, h, c) { [[0, 0, 1, 1], [-0.75, 0.16, 0.72, 0.72], [0.72, -0.12, 0.66, 0.62]].forEach(function (q) { valec(r * 0.1 * q[2], r * q[2], h * q[3], x + r * q[0], 0.3, z + r * q[1], c, 9); }); }
    function plocha(w, d, x, z, c) { box(w, 0.7, d, x, 0, z, c || '#c3c2b8'); }
    function cesta(x1, z1, x2, z2, s) { most([x1, 0.45, z1], [x2, 0.45, z2], s || 6, '#8b8f8d', 0.7); }
    function auto(x, z, c, ry, k) { k = k || 1; var g = G, s = new T.Group(); s.position.set(x, 0, z); s.rotation.y = ry || 0; g.add(s); G = s; box(7 * k, 3.4 * k, 3.2 * k, -1 * k, 1, 0, c); box(2.6 * k, 2.8 * k, 3.2 * k, 4 * k, 1, 0, '#e8e8e2'); G = g; }
    function panelak(x, z, w, h, c, ry) { var g = G, s = new T.Group(); s.position.set(x, 0, z); s.rotation.y = ry || 0; g.add(s); G = s; box(w, h, 6.5, 0, 0, 0, c); box(w + 0.5, 0.8, 7, 0, h, 0, '#8b8780'); for (var i = 0; i < Math.round(h / 4); i++) okna(w * 0.86, 1.5, 7, 0, 1.6 + i * 4, 0); G = g; }
    function domek(x, z, c, ry) { var g = G, s = new T.Group(); s.position.set(x, 0, z); s.rotation.y = ry || 0; g.add(s); G = s; box(6.4, 4, 5, 0, 0, 0, c); var t = dej(new T.CylinderGeometry(0.1, 4.3, 3.6, 4), '#a8452f', 0, 5.8, 0); t.rotation.y = Math.PI / 4; t.scale.set(1.08, 1, 0.92); okna(4.4, 1.2, 5.3, 0, 1.6, 0); G = g; }
    function strom(x, z, v, listnac) { if (listnac) { valec(0.5, 0.7, 3 * v, x, 0, z, '#6b5136', 5); var o = dej(new T.IcosahedronGeometry(3.6 * v, 0), nah(x * 3) > 0.5 ? '#5f8b43' : '#6f9a4a', x, 5.6 * v, z); o.scale.y = 1.12; } else { valec(0, 3.3 * v, 7 * v, x, 1.4 * v, z, '#2f5f3c', 6); valec(0, 2.5 * v, 5.4 * v, x, 5 * v, z, '#376b44', 6); } }
    // krajina: louka, políčka, hlína na řezu, stromy tam, kde nestojí areál
    function krajina(volno, pocet, jehl) {
      var bok = new T.Mesh(new T.CylinderGeometry(100, 97, Y0, 60, 1, true), mat('#7b6850')); bok.position.y = -Y0 / 2; G.add(bok);
      var tr = new T.Color(B.zem).lerp(new T.Color('#93b163'), 0.62), vr = new T.Mesh(new T.CircleGeometry(100, 60), plny(tr)); vr.rotation.x = -Math.PI / 2; vr.receiveShadow = true; G.add(vr);
      for (var q = 0; q < 5; q++) { var u = nah(q + 5) * 6.28, r = 46 + nah(q + 9) * 26, k2 = new T.Mesh(new T.CircleGeometry(16 + nah(q + 20) * 11, 7), plny(tr.clone().lerp(new T.Color(['#c9c17a', '#7fa050', '#b6bf6e', '#6f9448', '#d3c98c'][q]), 0.6))); k2.rotation.x = -Math.PI / 2; k2.position.set(Math.cos(u) * r, 0.12 + q * 0.03, Math.sin(u) * r); k2.receiveShadow = true; G.add(k2); }
      for (var i = 0, n = 0; i < 260 && n < pocet; i++) { var a = nah(i + 40) * 6.283, s = 100 * Math.sqrt(0.12 + 0.8 * nah(i + 400)), x = Math.cos(a) * s, z = Math.sin(a) * s; if (volno(x, z)) continue; strom(x, z, 0.95 + nah(i + 700) * 0.75, nah(i + 900) > (jehl == null ? 0.5 : jehl)); n++; }
    }
    function obdelnik(l) { return function (x, z) { return l.some(function (o) { return Math.abs(x - o[0]) < o[2] / 2 + 5 && Math.abs(z - o[1]) < o[3] / 2 + 5; }); }; }

    var KRESLI = {
      jadro: function () {
        krajina(obdelnik([[0, 0, 190, 118], [0, 62, 96, 30]]), 34); plocha(172, 104, 0, -2); cesta(0, 50, 0, 97);
        function blok(x, z, k) {
          var g = G, s = new T.Group(); s.position.set(x, 0, z); s.scale.setScalar(k); g.add(s); G = s;
          hala(24, 9, 24, 0, 0, '#d9d5c8', { ov: 0.16 }); valec(9, 9, 15, 0, 9, 0, '#f0ece1', 24); valec(9.25, 9.25, 1.2, 0, 21, 0, '#b9b4a6', 24);
          var kop = dej(new T.SphereGeometry(9, 22, 8, 0, 6.2832, 0, Math.PI / 2), '#e6e1d4', 0, 24, 0); kop.scale.y = 0.6; valec(0.8, 0.8, 1.6, 0, 29, 0, '#c0342a', 8);
          hala(19, 14, 38, 0, 33, '#b7c6cf', { pruh: '#2f6fa8', strecha: '#8798a3' }); box(12, 10, 14, -17, 0, 3, '#cbc7ba'); G = g;
        }
        if (m.model === 'vver440') {
          [-42, 42].forEach(function (x) {
            hala(60, 17, 15, x, 2, '#e8e2d0', { okna: 0 }); [-15, 15].forEach(function (q) { box(13, 23, 10, x + q, 0, -10, '#d6cfbc'); box(14, 1, 11, x + q, 23, -10, '#8d9296'); valec(4.4, 4.4, 1, x + q, 18.4, 2, '#c7bfa9', 14); });
            hala(68, 11, 17, x, 19, '#b9c6cc', { pruh: '#2f6fa8' }); valec(1, 1.5, 44, x, 0, -13, '#e4e0d4', 10); valec(1.15, 1.2, 4, x, 40, -13, '#c0342a', 10);
          });
          for (var i = 0; i < 8; i++) chladici(37, 11.2, -80 + i * 22.6 + (i > 3 ? 2 : 0), -39 + (i === 0 || i === 7 ? 9 : 0), stoji.some(function (b) { return b.stav === 'provoz' && b.veze && b.veze.indexOf(i) >= 0; }));
          trafo(0, 38); duch = true; bl.filter(jeDuch).forEach(function (b, i) { blok(-26 + i * 52, 60, 0.72); });
        } else {
          var n = bl.length, kr = Math.min(40, 150 / n), s = stoji.length || n;
          bl.forEach(function (b, i) { duch = jeDuch(b); blok((i - (n - 1) / 2) * kr, 4, b.c === 'SMR' ? 0.55 : 0.92); });
          duch = zamer; var sx = zamer ? 0 : -(n - s) * kr / 2, rr = Math.min(17, 150 / (s * 2) / 2.15), zac = Math.max(-84 + rr, sx - (s * 2 - 1) * rr * 1.08);
          for (var j = 0; j < s * 2; j++) { var vb = (stoji.length ? stoji : bl)[Math.floor(j / 2)]; chladici(rr * 3, rr, zac + j * rr * 2.16, -36, !zamer && vb.stav === 'provoz'); }
          duch = false; if (!zamer) trafo(62, 42);
        }
      },

      uhli: function () {
        krajina(obdelnik([[-6, -14, 180, 100], [46, 52, 92, 44], [0, 82, 150, 8]]), 26); plocha(170, 88, -4, -14); plocha(84, 36, 44, 52, '#8f8b80');
        var n = bl.length, sir = Math.min(26, 122 / n), x0 = -22 - (n - 1) * sir / 2, stX = [];
        bl.forEach(function (b, i) {
          duch = jeDuch(b); var h = 22 + Math.sqrt(b.instal || 100) * 0.9, x = x0 + i * sir, w = sir * 0.8, stary = b.stav === 'ukonceno'; if (!duch) stX.push(x); cedule(b, x, b.c === 'SMR' ? 20 : h + 6, 0);
          if (b.c === 'SMR') { valec(6, 6, 13, x, 0, 4, '#f0ece1', 18); var kp = dej(new T.SphereGeometry(6, 16, 6, 0, 6.2832, 0, Math.PI / 2), '#e6e1d4', x, 13, 4); kp.scale.y = 0.6; box(sir * 0.8, 9, 18, x, 0, 20, '#b7c6cf'); return; }
          hala(w, h, 22, x, 0, stary ? '#a7a398' : i % 2 ? '#c9d2d4' : '#d6dcdb', { pruh: stary ? null : '#4a7f9e', okna: 0, strecha: '#6f7c84' }); box(w * 0.34, h * 0.84, 22.8, x - w * 0.12, h * 0.08, 0, stary ? '#8d897e' : '#8ea4ae'); box(w * 0.5, 5, 9, x, h + 1, -2, '#8a979d'); okna(w * 0.16, h * 0.7, 23, x + w * 0.3, h * 0.1, 0);
          box(w * 0.86, h * 0.62, 7, x, 0, 14, '#b3aa98'); box(w * 0.74, 13, 13, x, 0, -19, '#9fa9ab'); valec(2.6, 2.6, 17, x, 0, -31, '#e2e0d8', 12);
        });
        duch = zamer; if (stX.length) { var a = Math.min.apply(null, stX) - sir / 2, z = Math.max.apply(null, stX) + sir / 2; hala(z - a, 13, 17, (a + z) / 2, 26, '#c7b9a0', { strecha: '#77706a', pruh: '#8b3f2f' }); }
        (st.kominy || []).forEach(function (h, i, p) { kominek(h * 0.27, 2.9, x0 + (n - 1) * sir / 2 + (i - (p.length - 1) / 2) * 40, -26, true); });
        var v = st.veze || 0, r = v ? Math.min((st.vezeH || 100) * 0.165, 158 / v / 2.12) : 0, kour = stoji.length ? Math.round(v * stoji.filter(vyrabi).length / stoji.length) : 0;
        for (var j = 0; j < v; j++) chladici(r * 2.55, r, (n < 3 ? 34 : 0) + (j - (v - 1) / 2) * r * 2.12, n < 3 ? -40 : -56 + r * 0.25, j < kour);
        duch = false; halda(46, 53, 21, 11, '#202327'); halda(74, 40, 11, 7, '#2a2d31'); most([40, 4, 46], [x0 + (n - 1) * sir + 4, 27, 12], 4, '#c98a35'); box(2, 14, 2, 31, 0, 34, '#8c9497'); most([58, 1, 66], [58, 12, 52], 1.6, '#e0a52c'); box(7, 5, 7, 58, 0, 68, '#e0a52c');
        box(140, 0.6, 5, -2, 0.1, 80, '#77705f'); for (var q = 0; q < 8; q++) box(9.6, 5, 4.4, -44 + q * 11.4, 1, 80, q % 3 ? '#7a4a34' : '#565c5e'); box(9, 7, 4.6, 48, 1, 80, '#2f6fa8'); trafo(-68, 34);
      },

      teplarna: function () {
        var plyn = m.model === 'paroplyn' || /plynov|zemní plyn/.test(m.typ), stepka = st.hromada === 'stepka', uhlP = !plyn && st.hromada !== 'zadna' && !stepka, vel = Math.min(1.25, 0.82 + Math.sqrt(vykM(m)) * 0.028), cihla = sem % 3 !== 0;
        krajina(obdelnik([[-22, -8, 104, 76], [58, 14, 74, 84], [-10, 56, 120, 26]]), 26); plocha(96, 66, -24, -10); cesta(-24, 22, -24, 97);
        var g = G, s = new T.Group(); s.position.set(-24, 0, -10); s.scale.setScalar(vel); g.add(s); G = s; duch = zamer;
        var c = m.bloky[0].stav === 'ukonceno' ? '#a39a8c' : cihla ? '#b0563c' : '#d9cfb4';
        hala(30, 30, 24, -4, -2, c, { okna: 0, strecha: '#5f6769', sokl: '#6e6257' }); [-12, -4, 4].forEach(function (x) { okna(4, 17, 24.7, x, 7, -2); }); box(31, 1.4, 25, -4, 24.6, -2, '#ede4cd'); box(14, 5, 10, -4, 31, -4, '#7c8890');
        hala(40, 14, 17, 1, 19, cihla ? '#c06a4c' : '#c9d3d6', { strecha: '#666d70', ov: 0.34, oy: 0.34 }); box(15, 15, 14, -26, 0, -4, '#a5adae');
        var km = st.kominy || [90]; if (plyn) { [-4, 5, 14].slice(0, st.plynove === 1 ? 2 : 3).forEach(function (x) { kominek(36, 1.5, x - 26, -20, false, '#c7ced0'); }); } else km.forEach(function (h, i) { kominek(Math.max(44, h * 0.42), 2.7, -26 + i * 14, -22, h > 80); });
        for (var j = 0; j < (st.veze || 0); j++) chladici(27, 10.5, 8 + j * 23, -27, jede);
        bl.forEach(function (b, i) { cedule(b, -24 + (i - (bl.length - 1) / 2) * 26, 44 * vel, -10); });
        // zásobník horké vody: poznávací znak teplárny
        valec(8, 8, 25, 27, 0, 4, '#eef0ec', 22); valec(8.2, 8.2, 2.4, 27, 17, 4, '#c0342a', 22); valec(3, 8, 3, 27, 25, 4, '#c9cdc9', 22); G = g;
        if (uhlP) { plocha(40, 24, -46, 47, '#8f8b80'); halda(-46, 47, 12, 8, '#202327'); most([-42, 3, 40], [-32, 20, 4], 3, '#c98a35'); }
        if (stepka) { plocha(40, 24, -46, 47, '#a99f88'); halda(-46, 47, 12, 9, '#c08d4c'); }
        if (plyn) { most([-78, 3, 32], [-38, 3, 10], 1.6, '#e8c02c'); box(9, 6, 7, -76, 0, 34, '#e8c02c'); }
        // horkovod s kompenzační smyčkou a to, co vytápí: město, nebo závod
        [0, 2.6].forEach(function (q) { most([4, 3, 8 + q], [26, 3, 8 + q], 1.7, '#d3d8d8'); most([26, 3, 8 + q], [26, 9, 8 + q], 1.7, '#d3d8d8'); most([26, 9, 8 + q], [33, 9, 8 + q], 1.7, '#d3d8d8'); most([33, 9, 8 + q], [33, 3, 8 + q], 1.7, '#d3d8d8'); most([33, 3, 8 + q], [52, 3, 8 + q], 1.7, '#d3d8d8'); });
        if (zavod) {
          [0, 1, 2].forEach(function (i) { var z = -12 + i * 22; box(38, 9, 18, 64, 0, z, i % 2 ? '#c8ced0' : '#dcd8cb'); for (var q = 0; q < 4; q++) { var pil = dej(new T.CylinderGeometry(4.6, 4.6, 17.6, 3), '#7f8b91', 50.5 + q * 9.4, 10.6, z); pil.rotation.x = Math.PI / 2; pil.scale.set(1, 1, 0.62); } okna(34, 3, 18.7, 64, 3, z); });
        } else {
          [[56, -18, 20, 22, '#e6d9b8', 0.2], [78, -2, 18, 18, '#c9d8df', 0.2], [56, 8, 20, 14, '#e2c3b0', 0.2], [80, 24, 16, 22, '#e9e6da', 0.2]].forEach(function (p) { panelak(p[0], p[1], p[2], p[3], p[4], p[5]); });
          [[52, 34, '#efe6cf'], [64, 40, '#e8d5bd'], [48, 48, '#f2ede0'], [62, 55, '#e6dfcf'], [36, 58, '#efe6cf']].forEach(function (p, i) { domek(p[0], p[1], p[2], i * 0.5); });
        }
      },

      biomasa: function () {
        krajina(obdelnik([[-26, -8, 86, 70], [40, 12, 88, 72]]), 44, 0.72); plocha(150, 76, 4, 2, '#cbbf9f'); cesta(10, 38, 24, 96);
        hala(26, 31, 24, -34, -8, '#5f8a4c', { okna: 0, strecha: '#4d5a50', sokl: '#d8d2bf' }); box(27, 6, 25, -34, 20, -8, '#e8e3d2'); okna(4, 16, 24.8, -40, 6, -8); okna(4, 16, 24.8, -28, 6, -8); hala(34, 13, 18, -32, 17, '#b98a55', { strecha: '#5a5347', ov: 0.3 }); valec(4, 4, 20, -14, 0, -12, '#dfe3e0', 14); valec(0.5, 4, 3, -14, 20, -12, '#9aa39f', 14);
        kominek(52, 2.4, -50, -20, true, '#cfd3d1');
        bl.forEach(function (b, i) { cedule(b, -34 + i * 22, 40, -8); });
        box(56, 2, 34, 38, 21, -10, '#6e7f58').rotation.x = 0.1; [[12, -25], [64, -25], [12, 5], [64, 5], [38, -25], [38, 5]].forEach(function (p) { box(1.8, 21, 1.8, p[0], 0, p[1], '#8a6a45'); }); halda(38, -10, 19, 15, '#cf9b57'); halda(66, 34, 15, 11, '#c08d4c'); most([22, 5, -8], [-20, 25, -8], 3.4, '#8a6a45');
        [[14, 26], [14, 34]].forEach(function (p) { for (var r = 0; r < 3; r++) for (var q = 0; q < 4 - r; q++) lezici(1.9, 20, p[0], 2.4 + r * 3.3, p[1] - 5 + q * 3.7 + r * 1.85, q % 2 ? '#8d6338' : '#9d7244'); }); auto(40, 36, '#3f7f4a', 0.4, 1.5);
      },

      plyn: function () {
        var motory = /motor|Energy nest/.test(m.typ), n = Math.max(1, Math.min(3, st.plynove || 1)), pl = zamer ? n : Math.max(1, stoji.length);
        krajina(obdelnik([[-4, -4, 152, 96], [0, 60, 90, 20]]), 30); plocha(146, 88, -4, -4, '#cfcdc2'); cesta(20, 40, 34, 95); duch = zamer;
        function linka(x, z) {
          box(17, 13, 30, x, 0, z + 14, '#dfe5e7'); box(17.6, 2, 30.6, x, 9, z + 14, '#e0a52c'); box(15, 1.4, 28, x, 13, z + 14, '#8b989f'); [0, 1, 2].forEach(function (q) { okna(3, 4, 31, x - 5 + q * 5, 3, z + 14); });
          box(14, 13, 10, x, 14, z + 25, '#f0f1ec'); for (var q = 0; q < 4; q++) box(14.6, 1, 10.6, x, 16 + q * 2.8, z + 25, '#aab6bb');
          box(15, 27, 17, x, 0, z - 11, '#aeb9bd'); box(15.8, 1.6, 17.8, x, 9, z - 11, '#7d8a90'); box(15.8, 1.6, 17.8, x, 19, z - 11, '#7d8a90'); lezici(2.4, 13, x, 29.5, z - 11, '#dfe3e0'); kominek(50, 2.5, x, z - 26, false, '#d3d9da'); if (!duch) valec(2.2, 2.25, 3, x, 45, z - 26, '#c0342a', 12);
        }
        if (motory) {
          for (var i = 0; i < 6; i++) { box(11, 9, 24, -56 + i * 15, 0, -4, i % 2 ? '#e7ebe9' : '#d3dcdf'); box(11.6, 1.6, 24.6, -56 + i * 15, 6, -4, '#e0a52c'); lezici(1.6, 9, -56 + i * 15, 10.6, -9, '#8b989f'); valec(1.1, 1.2, 25, -56 + i * 15, 9, -13, '#c7ced0', 10); if (jede && i % 2) dym(-56 + i * 15, 34, -13, 1.8); }
          hala(28, 14, 34, 44, -4, '#c7d2d6', { pruh: '#e0a52c' });
        } else {
          var tt = stoji.length || zamer ? n : 0; for (var j = 0; j < tt; j++) linka(-44 + j * 24, 0);
          hala(34, 20, 30, 36, 10, '#c7d2d6', { pruh: '#e0a52c' });
          if (st.vez) chladici(38, 15, 48, -32, jede); else { box(52, 9, 14, 36, 0, -30, '#b9c0bf'); for (var q = 0; q < 5; q++) { valec(4.4, 3.8, 4, 16 + q * 10, 9, -30, '#e7ebe9', 14); valec(3.6, 3.6, 0.5, 16 + q * 10, 12.6, -30, '#4c5659', 14); } if (jede) dym(36, 13, -30, 5); }
          duch = true; if (!zamer) bl.filter(jeDuch).slice(0, 2).forEach(function (b, i) { linka(-44 + (n + i) * 24, 0); });
        }
        bl.forEach(function (b, i) { cedule(b, -44 + (jeDuch(b) && !zamer ? n + bl.filter(jeDuch).indexOf(b) : i) * 24 + (motory ? 30 : 0), 40, 0); });
        duch = false; if (!zamer) { most([-88, 3, 44], [-60, 3, 44], 2.2, '#e8c02c'); most([-60, 3, 44], [-60, 3, 26], 2.2, '#e8c02c'); box(12, 6, 8, -80, 0, 36, '#e8c02c'); [0, 1].forEach(function (i) { valec(8.5, 8.5, 11, -10 + i * 21, 0, 62, '#eef0ec', 20); valec(0.6, 8.6, 2.4, -10 + i * 21, 11, 62, '#c9cdc9', 20); }); trafo(62, 48); }
      },

      slunce: function () {
        krajina(obdelnik([[0, 0, 164, 122]]), 22, 0.3);
        for (var r = 0; r < 7; r++) for (var s = 0; s < 2; s++) {
          var z = -50 + r * 16.4, sir = 2 * Math.sqrt(Math.max(0, 86 * 86 - z * z)), w = Math.min(70, sir / 2 - 7), x = (s ? 1 : -1) * (w / 2 + 3.5), g = G, p = new T.Group(); if (s && r === 6) continue;
          [-0.36, 0, 0.36].forEach(function (q) { box(0.9, 6.5, 0.9, x + w * q, 0, z - 2.6, '#9aa3a6'); box(0.9, 2.4, 0.9, x + w * q, 0, z + 3.4, '#9aa3a6'); });
          p.position.set(x, 5.4, z); p.rotation.x = 0.52; g.add(p); G = p; box(w, 0.8, 11.5, 0, 0, 0, '#d6dde0'); var n = Math.max(3, Math.round(w / 9)); for (var i = 0; i < n; i++) for (var k = 0; k < 2; k++) box(w / n - 0.9, 0.5, 5, -w / 2 + w / n * (i + 0.5), 0.75, k ? 2.8 : -2.8, (i + k + r) % 5 === 0 ? '#3c66a4' : '#1f3d73'); G = g;
        }
        cedule(bl[0], 0, 12, 0); box(13, 8, 8, 40, 0, 50, '#e9e6da'); box(13.6, 1.2, 8.6, 40, 8, 50, '#6e7f58'); box(4, 5, 8.3, 38, 0, 50, '#4a7f9e'); trafo(62, 40);
        [[-6, 62], [0, 58], [6, 64], [-14, 66], [14, 60]].forEach(function (p) { box(3.4, 2.4, 2, p[0], 1, p[1], '#f4f1e6'); box(1.2, 1.4, 1.2, p[0] + 2.1, 2.2, p[1], '#3b3a36'); });      // ovce, které parky spásají
      },

      vitr: function () {
        krajina(function (x, z) { return Math.abs(z - 8 - x * 0.12) < 9 || [[-52, 16], [4, -34], [54, 22]].some(function (p) { return Math.hypot(x - p[0], z - p[1]) < 15; }); }, 74, 0.7); cesta(-95, -4, 95, 19, 5);
        duch = zamer;
        [[-52, 16, 88], [4, -34, 100], [54, 22, 92]].forEach(function (p, i) {
          var h = p[2]; if (!duch) { valec(8, 8, 0.8, p[0], 0, p[1], '#c9c4b2', 18); cesta(p[0], p[1], p[0] * 0.98, 8 + p[0] * 0.12, 3.4); }
          valec(1.7, 3.6, h, p[0], 0, p[1], '#f3f3ee', 14); valec(3.65, 3.7, 3, p[0], 0, p[1], '#9db88a', 14); box(5.4, 5.6, 14, p[0], h - 1.5, p[1] - 1.5, '#ecece6'); if (!duch) box(1, 1, 1, p[0], h + 4.2, p[1] - 6, '#c0342a');
          var tvar = new T.Shape(); tvar.moveTo(-1.5, 0); tvar.lineTo(-2.9, 9); tvar.quadraticCurveTo(-1.2, 34, -0.4, 50); tvar.lineTo(0.5, 50); tvar.quadraticCurveTo(1.1, 24, 1.5, 0);
          var ro = new T.Group(); for (var l = 0; l < 3; l++) { var li = new T.Mesh(new T.ExtrudeGeometry(tvar, { depth: 0.9, bevelEnabled: false }), mat('#f6f6f2')); li.rotation.z = l * 2.0944; ro.add(li); }
          var nab = new T.Mesh(new T.SphereGeometry(3, 10, 8), mat('#e2e2dc')); nab.position.z = 0.5; ro.add(nab); ro.position.set(p[0], h + 1.4 + Y0, p[1] + 6.6); ro.rotation.z = i * 0.7;
          if (duch) C.koren.add(ro); else { ro.userData.zvlast = true; C.rotory.push(ro); }
        });
        if (!zamer) trafo(34, 58);
      },

      baterie: function () {
        krajina(obdelnik([[0, 0, 158, 112]]), 26); duch = false; plocha(148, 100, 0, 0, '#c9c7bc'); cesta(0, 50, 0, 97); duch = zamer;
        var n = Math.min(4, Math.max(2, Math.round(Math.sqrt(vykM(m) / 9)))) + 1;
        for (var i = 0; i < 2; i++) for (var j = 0; j < n + 1; j++) {
          var x = (i ? 1 : -1) * 35, z = -38 + j * (76 / n);
          box(46, 11, 9.5, x, 1.4, z, '#f1f2ee'); box(46.6, 1.5, 10, x, 10.4, z, '#d9609a'); for (var q = 0; q < 6; q++) box(5.6, 6.8, 10.1, x - 19 + q * 7.6, 2.6, z, q % 3 === 2 ? '#8d999d' : '#dfe3e1'); [-14, 0, 14].forEach(function (o) { valec(2.8, 2.8, 1.4, x + o, 12, z, '#5d686c', 12); }); if (!duch) okna(1.4, 1.4, 10.3, x + 21, 8, z);
        }
        bl.forEach(function (b, i) { cedule(b, (i - (bl.length - 1) / 2) * 60, 14, 0); }); box(10, 9, 60, 0, 0, -6, '#b9c4c8'); box(10.6, 1.3, 60.6, 0, 9, -6, '#6f7c84'); if (!zamer) { trafo(0, 40); [-73, 73].forEach(function (x) { box(0.8, 5, 98, x, 0, 0, '#7f9a72'); }); }
      },

      odpad: function () {
        krajina(obdelnik([[0, -4, 158, 96], [-30, 60, 90, 24]]), 30); plocha(150, 84, 0, -6); cesta(-46, 34, -60, 88, 9);
        hala(40, 16, 46, -48, -4, '#5f8f57', { strecha: '#466b43', okna: 0 }); [-60, -48, -36].forEach(function (x) { box(7.5, 10, 1.2, x, 0, 19.6, '#39423f'); });
        hala(24, 37, 46, -16, -4, '#cfd6d3', { okna: 0 }); ['#5f8f57', '#8fb45c', '#d8c25a', '#e08d3c'].forEach(function (c, i) { box(24.8, 4.4, 46.8, -16, 13 + i * 5.4, -4, c); });
        hala(34, 47, 40, 14, -4, '#e4e7e3', { okna: 0, pruh: '#5f8f57' }); okna(5, 32, 40.8, 6, 8, -4); okna(5, 32, 40.8, 20, 8, -4); hala(28, 24, 32, 46, -6, '#a9b4b4', { okna: 0 }); [40, 52].forEach(function (x) { valec(4.4, 4.4, 30, x, 0, 16, '#dfe3e0', 14); valec(0.5, 4.4, 3.4, x, 30, 16, '#9aa39f', 14); });
        cedule(bl[0], 14, 50, -4); kominek(80, 3, 66, -18, true, '#d3d9da'); hala(26, 12, 16, 14, 26, '#c7d2d6', {}); auto(-62, 40, '#e07a28', -1.2, 1.7); auto(-40, 34, '#e07a28', -1.5, 1.7); auto(-66, 66, '#e07a28', -1.25, 1.7);
      }
    };
    KRESLI[m.palivo]();
  }
  function vykM(m) { var a = m.bloky.filter(function (b) { return b.stav === 'provoz' || b.stav === 'odstavka'; }); return (a.length ? a : m.bloky).reduce(function (s, b) { return s + (b.instal || 0); }, 0); }

  // Solární park: řady skloněných panelů, vedle měnírna.
  function solarni(C) {
    var B = C.B, b = C.misto.bloky[0], duch = jeDuch(b), mw = b.instal || 20;
    var rad = MINI ? 6 : Math.max(6, Math.min(16, Math.round(Math.sqrt(mw) * 1.9))), poli = MINI ? 2 : 4;
    var delka = rad * 13, sire = delka / poli;
    var mp = duch ? drateny(B) : plny(B.panel), mn = duch ? mp : plny(B.hala);
    for (var i = 0; i < rad; i++) for (var j = 0; j < poli; j++) {
      var x = (j - (poli - 1) / 2) * sire, z = (i - (rad - 1) / 2) * 13;
      var p = kvadr(sire - 5, 0.7, 9, x, 4, z, mp, duch);
      p.rotation.x = 0.5;                                          // sklon k jihu
      C.koren.add(p);
      if (!duch && !MINI) C.koren.add(kvadr(sire - 9, 3.4, 0.6, x, 0, z, mn, false));
    }
    C.koren.add(kvadr(9, 6, 6, delka / 2 + 12, 0, 0, mn, duch));
    C.zaber(4, 0, delka / 2 + 16, duch);
    var vrch = new T.Vector3(0, 9, 0);
    lampa(C, b, vrch);
    C.stitek(b, vrch);
    C.stredY = 6;
  }

  // Větrný park: turbíny ve dvou řadách, v provozu se točí. Na mapě jen tři silnější, aby byly vidět.
  function vetrny(C) {
    var B = C.B, b = C.misto.bloky[0], duch = jeDuch(b);
    var n = MINI ? 3 : Math.min(21, (C.misto.stavba && C.misto.stavba.turbin) || 6), t = MINI ? 3.4 : 1, krok = MINI ? 95 : 130;
    var mb = duch ? drateny(B) : plny(B.beton), sl = Math.ceil(n / 2);
    for (var i = 0; i < n; i++) {
      var x = MINI ? (i - 1) * krok : (Math.floor(i / 2) - (sl - 1) / 2) * krok + (i % 2) * krok / 2, z = (i % 2 ? -1 : 1) * krok * (MINI ? 0.3 : 0.55);
      var stoz = teleso(new T.CylinderGeometry(1.7 * t, 2.9 * t, 100, 10), mb, duch);
      stoz.position.set(x, 50, z);
      C.koren.add(stoz);
      C.koren.add(kvadr(5 * t, 5 * t, 13 * t, x, 98, z, mb, duch));
      var rotor = new T.Group();
      for (var l = 0; l < 3; l++) {
        var list = teleso(new T.BoxGeometry(2.6 * t, 46, 0.9 * t), mb, duch);
        list.geometry.translate(0, 23, 0);
        list.rotation.z = l * Math.PI * 2 / 3;
        rotor.add(list);
      }
      rotor.position.set(x, 98 + 2.5 * t, z + 7.5 * t);
      rotor.rotation.z = i * 0.7;
      if (!MINI || duch) C.koren.add(rotor);
      if (b.stav === 'provoz' || MINI) C.rotory.push(rotor);
      if (MINI && !duch) rotor.userData.zvlast = true;
      C.zaber(x, z, MINI ? 40 : 60, duch);
    }
    C.stitek(b, new T.Vector3(0, 150, 0));
    C.stredY = 60;
    C.bezPlochy = !MINI;
  }

  // Bateriové úložiště: řady kontejnerů s měniči a trafem. Jeden kontejner odpovídá zhruba 2,5 MW.
  function bateriova(C) {
    var B = C.B, bloky = C.misto.bloky, x0 = 0, sirky = bloky.map(function (b) { return Math.max(3, Math.min(MINI ? 4 : 9, Math.ceil(Math.sqrt((b.instal || 20) / 2.5)))) * 16 + 20; });
    var cel = sirky.reduce(function (a, b) { return a + b; }, 0);
    bloky.forEach(function (b, q) {
      var duch = jeDuch(b), sl = (sirky[q] - 20) / 16, rad = sl, cx = x0 + sirky[q] / 2 - cel / 2;
      x0 += sirky[q];
      var mb = duch ? drateny(B) : plny(B.beton), mh = duch ? mb : plny(B.strecha);
      for (var i = 0; i < sl; i++) for (var j = 0; j < rad; j++) {
        var x = cx + (i - (sl - 1) / 2) * 16, z = (j - (rad - 1) / 2) * 9;
        C.koren.add(kvadr(12.5, 5, 4, x, 0, z, mb, duch));
        if (!duch && !MINI) C.koren.add(kvadr(12, 0.6, 3.4, x, 5, z, mh, false));
      }
      C.koren.add(kvadr(12, 8, 8, cx, 0, rad * 4.5 + 10, mh, duch));
      C.zaber(cx, 5, sirky[q] / 2 + 6, duch);
      var vrch = new T.Vector3(cx, 7, 0);
      lampa(C, b, vrch);
      C.stitek(b, vrch);
    });
    C.stredY = 6;
  }

  // Spalovna: vykládací hala, bunkr, kotelna, čištění spalin a komín.
  function spalovna(C) {
    var B = C.B, b = C.misto.bloky[0], mh = plny(B.hala), ms = plny(B.strecha), mb = plny(B.beton);
    C.koren.add(kvadr(40, 16, 60, -62, 0, 0, mh, false));
    C.koren.add(kvadr(26, 36, 60, -28, 0, 0, mb, false));
    C.koren.add(kvadr(44, 48, 56, 8, 0, 0, mh, false));
    C.koren.add(kvadr(38, 3, 50, 8, 48, 0, ms, false));
    C.koren.add(kvadr(40, 28, 44, 51, 0, 0, mb, false));
    C.koren.add(kvadr(34, 20, 30, 8, 0, 48, mh, false));                        // strojovna
    var k = komin(B, 100, false);
    k.position.set(84, 0, 0);
    C.koren.add(k);
    if (vyrabi(b)) para(k, 0.4, C.pary);
    C.zaber(5, 10, 100, false);
    var vrch = new T.Vector3(8, 53, 0);
    lampa(C, b, vrch);
    C.stitek(b, vrch);
  }

  // Stromy v okolí a vedení velmi vysokého napětí, které odvádí výkon z areálu.
  function okoli(C, areal, R, cx, cz, stojici) {
    var B = C.B, n = C.stromu || Math.min(420, 160 + Math.round(R * 0.25)), mist = [], o = new T.Object3D(), i;
    for (i = 0; i < n * 3 && mist.length < n; i++) {
      var u = nahoda(i) * 6.283, r = R * (0.15 + 0.8 * Math.sqrt(nahoda(i + 5000)));
      var x = cx + Math.cos(u) * r, z = cz + Math.sin(u) * r, y = 0;
      if (C.vyska) { y = C.vyska(x, z); if (y == null) continue; }
      else if (x > areal.x0 - 45 && x < areal.x1 + 45 && z > areal.z0 - 45 && z < areal.z1 + 45) continue;
      else if (nahoda(Math.floor(x / 90) * 7 + Math.floor(z / 90) * 13) < 0.45) continue;      // remízky, ne rovnoměrný posyp
      mist.push([x, y, z, 0.7 + nahoda(i + 99) * 0.8, i % 3]);
    }
    if (!mist.length) return;
    var m = C.bezZeme ? Math.max(0.55, Math.min(2.6, R / 560)) : Math.max(1, Math.min(2, R / 520));
    var kor = new T.InstancedMesh(new T.ConeGeometry(4.6 * m, 15 * m, 7), plny(new T.Color(B.zem).lerp(new T.Color('#24452c'), 0.72)), mist.length);
    var lis = new T.InstancedMesh(new T.SphereGeometry(5 * m, 7, 6), plny(new T.Color(B.zem).lerp(new T.Color('#3d5a2c'), 0.62)), mist.length);
    var a = 0, b = 0;
    mist.forEach(function (t) {
      o.position.set(t[0], t[1] + (t[4] ? 7.5 : 5) * m * t[3], t[2]); o.scale.setScalar(t[3]); o.updateMatrix();
      if (t[4]) kor.setMatrixAt(a++, o.matrix); else lis.setMatrixAt(b++, o.matrix);
    });
    kor.count = a; lis.count = b;
    [kor, lis].forEach(function (x) { x.castShadow = true; C.koren.add(x); });
    if (!stojici || C.bezPlochy || !isFinite(areal.x1)) return;
    var kov = plny(new T.Color('#8d979c')), dr = [], pred = null;
    for (i = 0; i < 4; i++) {
      var px = areal.x1 + 40 + i * R * 0.2, pz = areal.z1 - 20 + i * R * 0.05;
      if (Math.hypot(px - cx, pz - cz) > R * 0.96) break;
      var s = new T.Mesh(new T.CylinderGeometry(0.9, 4, 46, 4), kov); s.position.set(px, 23, pz); s.castShadow = true; C.koren.add(s);
      [[40, 26], [32, 34]].forEach(function (q) { C.koren.add(kvadr(1.2, 1.2, q[1], px, q[0], pz, kov, false)); });
      var ted = [[40, -12], [40, 12], [32, -16], [32, 16]].map(function (q) { return new T.Vector3(px, q[0], pz + q[1]); });
      if (pred) ted.forEach(function (t, k) {
        for (var d = 0; d < 8; d++) [d, d + 1].forEach(function (e) { var f = e / 8, p = pred[k].clone().lerp(t, f); p.y -= Math.sin(f * Math.PI) * 9; dr.push(p.x, p.y, p.z); });
      });
      pred = ted;
    }
    if (dr.length) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(dr, 3)); C.koren.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x4a5358, transparent: true, opacity: 0.8 }))); }
  }

  // Denní světlo v prosinci: 0 v noci, 1 kolem poledne, mezi tím svítání a soumrak.
  function den(hod) { return Math.max(0, Math.min(1, (4.9 - Math.abs(hod - 12)) / 1.5)); }

  // --- sestavení areálu ----------------------------------------------------

  function sestav(misto, B) {
    var koren = new T.Group();
    var stitky = [], pary = [];
    var rozsah = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };   // celý model
    var areal = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };    // jen postavená část
    function zaber(x, z, r, duch) {
      [rozsah].concat(duch ? [] : [areal]).forEach(function (o) {
        o.x0 = Math.min(o.x0, x - r); o.x1 = Math.max(o.x1, x + r);
        o.z0 = Math.min(o.z0, z - r); o.z1 = Math.max(o.z1, z + r);
      });
    }
    // Popisek bloku: střídavě níž a výš, aby se sousední bloky nepřekrývaly; k reaktoru vede tenká čára.
    function stitek(blok, poloha) {
      var kotva = poloha.clone().add(new T.Vector3(0, (C.urovne === 2 ? 34 + (stitky.length % 2) * 52 : 26 + (stitky.length % 3) * 34) * (C.skok || 1), 0));
      var cara = new T.Line(new T.BufferGeometry().setFromPoints([poloha, kotva]),
        new T.LineBasicMaterial({ color: B.popis, transparent: true, opacity: 0.7 }));
      koren.add(cara);
      stitky.push({ blok: blok, poloha: kotva });
    }
    var postavene = misto.bloky.filter(function (b) { return b.stav === 'provoz' || b.stav === 'odstavka'; });
    var duchove = misto.bloky.filter(jeDuch);
    var C = { B: B, misto: misto, koren: koren, pary: pary, zaber: zaber, stitek: stitek, stredY: 45, bezPlochy: false, urovne: 2, rotory: [], voda: [], vyska: null };
    var typove = { uhli: uhelna, paroplyn: paroplynova, prehrada: prehradni, pve: precerpavaci, solar: solarni, vitr: vetrny, baterie: bateriova, odpad: spalovna };

    if (MINI ? misto.palivo !== 'voda' : /uhli|teplarna|biomasa|plyn|slunce|baterie|odpad/.test(misto.palivo)) {
      dioramaMapy(C);
    } else if (typove[misto.model]) {
      C.urovne = 3;
      typove[misto.model](C);
    } else if (misto.model === 'vver440') {
      // dva dvojbloky vedle sebe, za nimi řada osmi věží ve dvou čtveřicích
      [-150, 150].forEach(function (x, i) {
        var d = dvojblok440(B);
        d.position.set(x, 0, 90);
        koren.add(d);
        zaber(x, 90, 150, false);
        d.userData.reaktory.forEach(function (p, j) {
          var blok = postavene[i * 2 + j];
          if (!blok) return;
          var svet = p.clone().add(d.position);
          koren.add(majak(B, blok.stav, svet));
          stitek(blok, svet);
        });
      });
      var xs = [-545, -420, -295, -170, 170, 295, 420, 545];
      xs.forEach(function (x, i) {
        var v = vez(B, 125, 44, 27, false);
        v.position.set(x, 0, -190);
        koren.add(v);
        zaber(x, -190, 60, false);
        var blok = postavene.find(function (b) { return b.veze && b.veze.indexOf(i) >= 0; });
        if (blok && blok.stav === 'provoz') para(v, blok.reaktor / 100, pary);
      });
      duchove.forEach(function (blok, i) {
        var d = blok1000(B, true);
        var x = -130 + i * 260;
        d.position.set(x, 0, 370);
        koren.add(d);
        zaber(x, 430, 150, true);
        stitek(blok, new T.Vector3(x, 73, 370));
      });
    } else {
      // řada bloků VVER-1000, za nimi řada věží (dvě na blok)
      var krok = 220;
      var prvni = -krok * (misto.bloky.length - 1) / 2;
      var sVezemi = postavene.length ? postavene : misto.bloky;   // věže stojí jen u postavených bloků
      var stredVezi = 0;
      misto.bloky.forEach(function (blok, i) {
        if (sVezemi.indexOf(blok) >= 0) stredVezi += (prvni + i * krok) / sVezemi.length;
        var duch = jeDuch(blok);
        var b = blok1000(B, duch);
        var x = prvni + i * krok;
        b.position.set(x, 0, 60);
        koren.add(b);
        zaber(x, 110, 150, duch);
        var svet = b.userData.reaktory[0].clone().add(b.position);
        if (!duch) koren.add(majak(B, blok.stav, svet));
        stitek(blok, svet);
      });
      var pocetVezi = sVezemi.length * 2;
      for (var i = 0; i < pocetVezi; i++) {
        var blok = sVezemi[Math.floor(i / 2)];
        var duch = jeDuch(blok);
        var v = vez(B, 155, 65, 41, duch);
        var x = stredVezi + (i - (pocetVezi - 1) / 2) * 172;
        v.position.set(x, 0, -230);
        koren.add(v);
        zaber(x, -230, 80, duch);
        if (!duch && blok.stav === 'provoz') para(v, blok.reaktor / 100, pary);
      }
    }

    // zem a zpevněná plocha areálu
    var cx = (rozsah.x0 + rozsah.x1) / 2, cz = (rozsah.z0 + rozsah.z1) / 2;
    var sirka = rozsah.x1 - rozsah.x0, hloubka = rozsah.z1 - rozsah.z0;
    var R = Math.max(sirka, hloubka) * 0.95;
    var zem = new T.Mesh(new T.CircleGeometry(R, 72), plny(B.zem, MINI ? null : { map: kopie(krajinaTex(), Math.max(1, R / 700), Math.max(1, R / 700)) }));
    zem.rotation.x = -Math.PI / 2; zem.position.set(cx, -0.5, cz); zem.receiveShadow = true;
    if (!MINI && !C.bezZeme) koren.add(zem);
    var stojici = misto.bloky.some(function (b) { return !jeDuch(b); });
    if (C.bezPlochy) {
      // terén si kreslí model sám
    } else if (stojici) {
      var plocha = new T.Mesh(new T.PlaneGeometry(areal.x1 - areal.x0 + 50, areal.z1 - areal.z0 + 50), plny(B.plocha));
      plocha.rotation.x = -Math.PI / 2; plocha.receiveShadow = true;
      plocha.position.set((areal.x0 + areal.x1) / 2, 0, (areal.z0 + areal.z1) / 2);
      koren.add(plocha);
    } else {
      var mriz = new T.GridHelper(R * 1.6, 24, B.drat, B.drat);
      mriz.material.transparent = true; mriz.material.opacity = 0.22;
      mriz.position.set(cx, 0.5, cz);
      koren.add(mriz);
    }
    if (C.R) R = C.R;
    if (!MINI && !C.bezOkoli) okoli(C, areal, R, cx, cz, stojici);
    if (C.stredZ != null && !MINI) cz = C.stredZ;
    return { koren: koren, stitky: stitky, pary: pary, rotory: C.rotory, voda: C.voda, polomer: Math.max(sirka, hloubka) / 2, stred: new T.Vector3(cx, C.stredY, cz), sirka: Math.max(sirka, hloubka * 1.3), R: R, dalka: C.dalka, kamera: C.kamera };
  }

  // --- vykreslování --------------------------------------------------------

  function uklid(objekt) {
    objekt.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();   // sdílená textura páry zůstává
    });
  }

  function priprav(obal) {
    var platno = obal.querySelector('canvas');
    var renderer = new T.WebGLRenderer({ canvas: platno, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    var kamera = new T.PerspectiveCamera(32, 1.6, 10, 12000);
    var ovladani = new T.OrbitControls(kamera, platno);
    ovladani.enableDamping = true;
    ovladani.dampingFactor = 0.08;
    ovladani.maxPolarAngle = Math.PI * 0.47;
    ovladani.enablePan = false;
    ovladani.autoRotate = !klid;
    ovladani.autoRotateSpeed = 0.45;
    ovladani.addEventListener('start', function () { ovladani.autoRotate = false; });
    S = { obal: obal, renderer: renderer, kamera: kamera, ovladani: ovladani, scena: null, data: null, bezi: false, hod: hodStart };

    function rozmer() {
      var w = obal.clientWidth, h = obal.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      kamera.aspect = w / h;
      kamera.updateProjectionMatrix();
    }
    S.rozmer = rozmer;
    if (window.ResizeObserver) new ResizeObserver(rozmer).observe(obal);
    window.addEventListener('resize', rozmer);
    rozmer();
  }

  function spust() {
    if (!S || S.bezi) return;
    S.bezi = true;
    requestAnimationFrame(snimek);
  }

  var v3 = null;
  function snimek(cas) {
    requestAnimationFrame(snimek);
    if (!S.scena) return;
    // mimo obrazovku se nekreslí, smyčka jen čeká
    var ram = S.obal.getBoundingClientRect();
    if (ram.bottom < 0 || ram.top > window.innerHeight) return;
    var t = klid ? 3.3 : cas / 1000;
    S.data.pary.forEach(function (p) {
      var k = (t * 0.085 + p.faze) % 1;                 // 0 u ústí věže, 1 nahoře
      var r = p.r * (0.9 + 2.3 * k) * (0.6 + 0.4 * p.sila);
      p.s.material.rotation += p.boc * 0.004;
      p.s.position.set(Math.pow(k, 1.7) * 170 + p.boc * p.r * 0.9 * k + Math.sin(t * 0.6 + p.faze * 20) * p.r * 0.12, p.y + 4 + k * 230 * (0.5 + 0.5 * p.sila), p.boc * p.r * 0.6 * k);
      p.s.scale.set(r * 2, r * 2, 1);
      p.s.material.opacity = Math.sin(Math.min(1, k * 5) * Math.PI / 2) * (1 - k) * 0.5 * (0.35 + 0.65 * p.sila);
    });
    if (!klid) S.data.voda.forEach(function (w) { w.t.offset.y = (t * w.v) % 1; });
    if (!klid) S.data.rotory.forEach(function (r, i) { r.rotation.z = -(t * 1.1 + i * 0.7); });
    S.ovladani.update();
    S.renderer.render(S.scena, S.kamera);
    var w = S.obal.clientWidth, h = S.obal.clientHeight;
    v3 = v3 || new T.Vector3();
    S.data.stitky.forEach(function (s) {
      v3.copy(s.poloha).project(S.kamera);
      var videt = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05;
      s.el.style.display = videt ? '' : 'none';
      if (videt) s.el.style.transform = 'translate(-50%,-100%) translate(' + ((v3.x + 1) / 2 * w).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * h).toFixed(1) + 'px)';
    });
  }

  // Zobrazí model zvoleného místa. textStitku(blok) vrací HTML popisku nad blokem.
  // Denní doba: v noci zhasne slunce a rozsvítí se okna.
  function svetlo(hod) {
    if (!S) return;
    S.hod = hod == null ? 12 : hod;
    if (!S.scena) return;
    var f = den(S.hod), k = Math.min(1, Math.abs(S.hod - 12) / 4.2);
    S.obloha.intensity = 0.32 + 0.24 * f;
    S.obloha.color.setRGB(0.62 + 0.38 * f, 0.72 + 0.28 * f, 1);
    S.slunce.intensity = 0.12 + 0.46 * f;
    S.slunce.color.setRGB(f ? 1 : 0.55, f ? 0.97 - 0.25 * k * k : 0.66, f ? 0.9 - 0.45 * k * k : 1);
    S.scena.traverse(function (o) { if (o.material && o.material.userData && o.material.userData.okna) o.material.emissiveIntensity = 1.1 * (1 - f); });
    S.obal.style.setProperty('--den', f.toFixed(2));
  }

  function ukaz(misto, obal, textStitku) {
    if (!T || !T.OrbitControls) throw new Error('Knihovna three.js se nenačetla.');
    if (!S) priprav(obal);
    if (S.scena) uklid(S.scena);
    var B = barvy();
    var scena = new T.Scene();
    scena.fog = new T.Fog(B.mlha, 1, 2);
    var obloha = new T.HemisphereLight(0xffffff, B.zem, 0.6);
    scena.add(obloha);
    var slunce = new T.DirectionalLight(0xfff4e0, 0.5);
    var d = sestav(misto, B);
    slunce.position.set(d.stred.x - d.R * 0.7, d.R * 1.1, d.stred.z + d.R * 0.5);
    slunce.target.position.copy(d.stred);
    slunce.castShadow = true;
    slunce.shadow.mapSize.set(2048, 2048);
    var k = slunce.shadow.camera;
    k.left = -d.R; k.right = d.R; k.top = d.R; k.bottom = -d.R; k.near = 10; k.far = d.R * 4;
    slunce.shadow.bias = -0.0008;
    scena.add(slunce, slunce.target, d.koren);

    var dalka = d.dalka || d.sirka * 1.2, smer = d.kamera || [0.52, 0.36, 0.78];
    scena.fog.near = dalka * 0.9; scena.fog.far = dalka * 3.2;
    S.kamera.position.set(d.stred.x + dalka * smer[0], dalka * smer[1], d.stred.z + dalka * smer[2]);
    S.ovladani.target.copy(d.stred);
    S.ovladani.minDistance = dalka * 0.3;
    S.ovladani.maxDistance = dalka * 1.7;
    S.ovladani.autoRotate = !klid;
    S.ovladani.update();

    var vrstva = obal.querySelector('.stitky');
    vrstva.textContent = '';
    d.stitky.forEach(function (s) {
      s.el = document.createElement('div');
      s.el.className = 'stitek';
      s.el.dataset.stav = s.blok.stav;
      s.el.innerHTML = textStitku(s.blok);
      vrstva.appendChild(s.el);
    });
    S.scena = scena; S.data = d; S.obloha = obloha; S.slunce = slunce;
    svetlo(S.hod);
    S.rozmer();
    spust();
  }

  // Malý model na mapu: celý areál spečený do jednoho plného a jednoho drátěného tělesa, ať mapa zvládne desítky elektráren.
  function mini(misto) {
    MINI = true;
    var d;
    try { d = sestav(misto, barvy()); } finally { MINI = false; }
    d.koren.updateMatrixWorld(true);
    var sady = { plny: { p: [], n: [], c: [], i: [] }, drat: { p: [], n: [], c: [], i: [] }, svit: { p: [], n: [], c: [], i: [] } }, vyska = 0;
    var v = new T.Vector3(), nm = new T.Matrix3(), cx = d.stred.x, cz = d.stred.z;
    d.koren.traverse(function (o) {
      if (!o.isMesh || !o.geometry.attributes.position) return;
      var g = o.geometry, a = g.attributes.position, nn = g.attributes.normal, s = o.material.wireframe ? sady.drat : o.material.userData.svit ? sady.svit : sady.plny, zac = s.p.length / 3, c = s === sady.drat ? o.material.color.clone().lerp(new T.Color('#a9d2f5'), 0.72) : o.material.color, bv = o.material.vertexColors && g.attributes.color;
      nm.getNormalMatrix(o.matrixWorld);
      for (var i = 0; i < a.count; i++) {
        v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
        vyska = Math.max(vyska, v.y);
        s.p.push(v.x - cx, v.y, v.z - cz);
        v.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize();
        s.n.push(v.x, v.y, v.z);
        if (bv) s.c.push(bv.getX(i), bv.getY(i), bv.getZ(i)); else s.c.push(c.r, c.g, c.b);
      }
      if (g.index) for (var j = 0; j < g.index.count; j++) s.i.push(zac + g.index.getX(j));
      else for (var k = 0; k < a.count; k++) s.i.push(zac + k);
    });
    var pary = d.pary.map(function (u) { u.getWorldPosition(v); return { x: v.x - cx, y: v.y + u.userData.vrchol, z: v.z - cz, r: u.userData.rVrchol, voda: !!u.userData.voda }; });
    var casti = Object.keys(sady).filter(function (k) { return sady[k].p.length; }).map(function (k) {
      var s = sady[k], g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(s.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(s.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(s.c, 3));
      g.setIndex(s.i);
      var m = new T.Mesh(g, k === 'drat' ? new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: true })
        : k === 'svit' ? new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0xffcf73, emissiveIntensity: 0 })
        : new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
      m.castShadow = m.receiveShadow = k === 'plny'; m.userData.svit = k === 'svit';
      return m;
    });
    uklid(d.koren);
    // rotory zůstávají samostatné, aby se na mapě točily
    var rotory = d.rotory.filter(function (r) { return r.userData.zvlast; }).map(function (r) {
      var tvar = [], q = new T.Vector3();
      r.position.x -= cx; r.position.z -= cz;
      r.children.forEach(function (l) { l.updateMatrix(); var a = (l.geometry.index ? l.geometry.toNonIndexed() : l.geometry).attributes.position; for (var i = 0; i < a.count; i++) { q.fromBufferAttribute(a, i).applyMatrix4(l.matrix); tvar.push(q.x, q.y, q.z); } });
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tvar, 3)); g.computeVertexNormals();
      return { m: new T.Mesh(g, new T.MeshLambertMaterial({ color: 0xf4f4f0, side: T.DoubleSide })), p: r.position.clone() };
    });
    return { casti: casti, rotory: rotory, polomer: d.polomer, vyska: vyska, pary: pary };
  }

  window.JE3D = { ukaz: ukaz, mini: mini, textura: paraTextura, svetlo: function (h) { if (S) svetlo(h); else hodStart = h; }, den: den, zoom: function (k) { if (!S) return; var o = S.ovladani, v = S.kamera.position.clone().sub(o.target).multiplyScalar(k); var d = v.length(); if (d > o.minDistance && d < o.maxDistance) S.kamera.position.copy(o.target).add(v); o.autoRotate = false; } };
})();
