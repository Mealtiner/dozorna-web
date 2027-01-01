// Kamery ČHMÚ (CC BY 4.0). Časosběr je součást portálu; živý snímek se zkusí načíst přímo od ČHMÚ.
window.JE_KAMERY = [
  { id: 'dukovany', nazev: 'Dukovany', u: ['dukovany'], popis: 'Pohled na elektrárnu z observatoře 1,5 km daleko. Na záběru je jedna ze dvou skupin chladicích věží.' },
  { id: 'temelin', nazev: 'Temelín', u: ['temelin'], popis: 'Čtyři věže ze vzdálenosti tří kilometrů. Podle páry poznáte, odkud fouká.' },
  { id: 'tusimice', nazev: 'Tušimice', u: ['tusimice', 'prunerov', 'bess-tusimice', 'bess-cez'], popis: 'Kamera stojí kilometr od elektrárny, míří na sever ke Krušným horám.' },
  { id: 'ustinadlabem', nazev: 'Ústí nad Labem', u: ['strekov', 'trmice', 'uzin'], popis: 'České středohoří nad Labem, pod kopci leží Střekov i Trmice.' },
  { id: 'plzen2', nazev: 'Plzeň', u: ['plzen', 'chotikov', 'energetika-plzen'], popis: 'Plzeň z Mikulky, směrem k jihozápadu.' }
];
D.kamera = function (k) {
  return '<figure class="kamera" data-kam="' + k.id + '"><div class="obraz"><video src="media/kam-' + k.id + '.mp4" poster="media/kam-' + k.id + '.jpg" muted loop playsinline preload="none" aria-label="Časosběr z kamery ' + D.esc(k.nazev) + ', 30. 12. 2026"></video><img class="zivy" alt="Aktuální snímek z kamery ' + D.esc(k.nazev) + '" hidden>' +
    '<span class="kam-stav">30. 12. za 6 sekund</span><button type="button" class="kam-prep" hidden>Živě</button></div><figcaption><b>' + D.esc(k.nazev) + '</b> ' + D.esc(k.popis) + ' <a href="https://produkty.chmi.cz/webkamery/webcamDetail.php?cam=' + k.id + '" target="_blank" rel="noopener">Živá kamera na webu ČHMÚ</a></figcaption></figure>';
};
D.oziv = function (kde) {
  kde.querySelectorAll('.kamera').forEach(function (f) {
    if (f.dataset.hotovo) return; f.dataset.hotovo = 1;
    var v = f.querySelector('video'), z = f.querySelector('.zivy'), p = f.querySelector('.kam-prep'), st = f.querySelector('.kam-stav'), url = 'https://produkty.chmi.cz/webkamery/input_data/kam/' + f.dataset.kam + '.jpg?t=';
    new IntersectionObserver(function (e) { if (e[0].isIntersecting && !D.klid) v.play().catch(function () {}); else v.pause(); }, { threshold: 0.25 }).observe(f);
    if (D.klid) v.controls = true;
    // v artefaktu cizí obrázky neprojdou, tlačítko Živě se pak vůbec neukáže
    // na vlastním webu se snímek od ČHMÚ načte až po kliknutí, ne při otevření stránky
    if (window.JE_WEB) { p.hidden = false; z.addEventListener('error', function () { if (z.hidden) return; z.hidden = true; p.textContent = 'Živě'; st.textContent = 'živý snímek teď není dostupný'; }); }
    else { var t = new Image(); t.onload = function () { p.hidden = false; }; t.src = url + Date.now(); }
    p.addEventListener('click', function () { var je = z.hidden; z.hidden = !je; if (je) z.src = url + Date.now(); p.textContent = je ? 'Časosběr' : 'Živě'; st.textContent = je ? 'živě, obnovuje se po 5 minutách' : '30. 12. za 6 sekund'; });
    setInterval(function () { if (!z.hidden && !document.hidden) z.src = url + Date.now(); }, 3e5);
  });
};
