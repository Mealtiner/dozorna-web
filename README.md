# Dozorna: portál o elektrárnách v Česku

Interaktivní stránka o 129 místech, která v Česku vyrábějí elektřinu, chystají se, skončila nebo nikdy nevznikla.
Vzhled vychází z mozaikových panelů v dozornách elektráren: smaltované dlaždice, rytinové štítky, barevná přípojnice,
ručkové přístroje. Celý portál řídí jedna časová osa: živě poslední dva dny po čtvrthodinách, nebo prosinec 2026 po hodinách.

- Web: https://mealtiner.github.io/dozorna-web/
- Místně: spustit ve složce `python3 -m http.server` a otevřít http://localhost:8000. Písma a three.js se načítají z CDN.

## Co umí

- **Mapa:** položená 3D s malými modely, denním světlem, toky přes hranice a přelety; plochá mozaiková se zoomem a animovanými siluetami.
- **Pult:** čtyři ručkové přístroje, kontrolky zdrojů, časová osa s přehráváním a skoky na zajímavé hodiny.
- **Karta elektrárny:** 3D model s okny, vodou, stromy a párou, fotky, kamera, bloky, emise od roku 2013, odkaz na virtuální prohlídku ČEZ.
- **Grafy:** výroba (vrstvy, čáry, dny, kalendář, ciferník; výkon nebo podíl), výměna (saldo, podle zemí, kalendář, roky),
  cena (rozpětí, cenová mapa, množství). Klik do grafu přesune celý portál na danou hodinu.
- **Přehled:** mozaika, žebříček, galerie, tabulka; instalovaný výkon nebo emise; stav; hledání.
- **Ovládání:** `/` hledání, mezerník přehrávání, Esc zavře kartu, Ctrl nebo Cmd + kolečko přiblíží mapu. Respektuje omezení pohybu.

## Soubory

| Soubor | Co v něm je |
|---|---|
| `index.html` | **generuje se**, neupravovat ručně: `node nastroje/sestav.js` ze šablony `nastroje/sablona.html` |
| `styl.css` | celý vzhled, barvy v `:root` (denní a noční směna) |
| `mista.js`, `mista-dalsi.js` | elektrárny, bloky, stav, zdroje; přepisuje se ručně |
| `foto.js`, `media/` | fotky z Wikimedia Commons s autory a licencemi, časosběry z kamer ČHMÚ |
| `data-cas.js` | hodinové toky po hranicích, spotřeba a cena (`nastroje/gen_cas.py`) |
| `geo-ceps.js`, `trh.js` | hranice krajů a výroba, denní trh a roční bilance |
| `zive.json`, `zive-snimek.js` | živá data a jejich zabalený snímek (`nastroje/zive.py`) |
| `vyrobny.js`, `obce.js`, `mensi.js` | všechny výrobny z ERÚ, podle obcí, jejich zobrazení (`nastroje/gen_vyrobny.py`) |
| `sit.js` | přenosová síť (`nastroje/gen_sit.py`) |
| `reky.js` | hlavní řeky a nádrže z podkladu Moraviště (`nastroje/gen_reky.py`) |
| `emise.js`, `emise-grafy.js` | emise zařízení 2013–2025, vývoj od 1990, tok elektřiny (`nastroje/gen_emise.py`, vstupy `podklady/emise/`) |
| `web/` | hotová verze pro vlastní web, **generuje se** |
| `spolecne.js` | data, stav portálu, události, ikony; `portal.js` řízení, `karta.js` detail, `grafy.js`, `prehled.js`, `kamery.js` |
| `mapa3d.js`, `mapa2d.js`, `model3d.js` | obě mapy a 3D modely |
| `nastroje/` | generátory; vstupy pro ně jsou v `podklady/` (mimo repozitář) |

## Zdroje dat

Portál stojí jen na volně dostupných datech. Kde zdroj licenci výslovně uvádí, je v závorce.

- **Živá výroba, spotřeba, toky:** ČEPS, veřejná webová služba `https://www.ceps.cz/_layouts/CepsData.asmx` (`Generation`, `Load`, `CrossborderPowerFlows`), bez registrace. Licenci ČEPS na webu neuvádí, ani nic nezakazuje.
- **Cena denního trhu:** Bundesnetzagentur | SMARD.de (CC BY 4.0). Regulátor licencování velkoobchodních cen právě prověřuje (řízení HEDWIG). Od OTE se nepřebírá nic, chce písemný souhlas.
- **Všechny výrobny, výkony, paliva:** ERÚ, https://eru.gov.cz/zpristupnena-data, skupina 11, zveřejněno ke strojovému zpracování. Polohy katastrů: ČÚZK, RÚIAN (CC BY 4.0), soubor `RRRRMMDD_ST_UZSZ.xml.zip` z https://vdp.cuzk.gov.cz/.
- **Přenosová síť, řeky, polohy:** © přispěvatelé OpenStreetMap (ODbL). Dotazy na Overpass API:
  `way["power"="line"]["voltage"~"400000|380000|220000"](area.cz);out geom tags;` a `nwr["power"="substation"]["voltage"~"400000|380000|220000"](area.cz);out center tags;`
- **Emise:** Evropská komise, Union Registry; Eurostat; Fakta o klimatu (CC BY 4.0). **Roční bilance:** ERÚ, roční zpráva 2025.
- **Kamery:** ČHMÚ (CC BY 4.0). **Fotky:** Wikimedia Commons, licence u každé.
- **Jaderné bloky:** ČEZ, denní informace z 30. 12. 2026.

**Co se záměrně nepřebírá:** výroba jednotlivých bloků z ENTSO-E. Seznam volně použitelných dat ENTSO-E (18. 10. 2023) ji neobsahuje, ani výrobu podle druhů a ceny,
takže by byl potřeba souhlas vlastníka dat. Portál proto ukazuje výrobu po druzích zdrojů, ne po elektrárnách.

## Živá data

`nastroje/zive.py` stáhne včerejšek a dnešek po čtvrthodinách a přepíše `zive.json`. Stačí Python 3.9, žádné další balíčky.

Na GitHubu to dělá `.github/workflows/nasazeni.yml`: podle plánu každých 15 minut (GitHub plán nezaručuje a běhy zpožďuje nebo vynechává) stáhne data, sestaví web
a nasadí ho na Pages. Protože plán GitHubu běhy vynechává, posílá mu každých 15 minut
povel (`workflow_dispatch`) ještě časovač odjinud. Když ČEPS neodpoví, nenasadí se nic a na webu zůstane poslední dobrá verze. GitHub plán ve veřejném repozitáři
po 60 dnech bez změny vypíná, znovu ho potvrdí ruční spuštění `udrzba.yml`. Na vlastním serveru stačí cron:

```bash
*/10 * * * * python3 /cesta/nastroje/zive.py /cesta/k/webu/zive.json
```

Stránka si soubor sama čte každých 5 minut. Když je starší než 2 hodiny nebo chybí, přepínač místo „Živě“ nabídne „Poslední data“ a portál začne prosincem 2026.
Kde se nedá nic stahovat (artefakt na claude.ai), ukazuje se zabalený snímek `zive-snimek.js` (`python3 nastroje/zive.py --snimek zive-snimek.js`).

## Co je ověřené a co ne

- Ve 3D modelech jsou počty chladicích věží a výšky komínů u většiny uhelných elektráren a tepláren odhad (pole `stavba`).
- Rychlost vrtulí, pára a noční záře ukazují vytížení celého druhu zdroje v dané hodině, ne jednotlivé elektrárny.
- Licence ERÚ se místy liší od čísel provozovatelů: Dlouhé stráně 640 proti 650 MW, Dalešice 475 proti 480, Lipno 139 proti 120, Slapy 158 proti 144.
- FVE Brno-Tuřany (21,2 MW z OpenStreetMap) se v licencích nad 20 MW nenašla.
- Fotky chybí u 101 míst, mimo jiné Tušimice, Komořany, Lipno, Střekov, Kryštofovy Hamry; galerie u nich ukazuje siluetu.

## Aktualizace

1. Živá data běží samy z cronu. Prosincová sada je pevná ukázka (`gen_data.py`, `gen_trh.py`, `gen_cas.py`, ceny `stahni_ceny.py`).
2. Jednou za měsíc nový soubor ERÚ: `gen_vyrobny.py`. Jednou za rok emise: `gen_emise.py`. Síť: `gen_sit.py`.
3. Stav bloků v `mista.js` a `mista-dalsi.js`, pak `node nastroje/sestav.js && node nastroje/web.js && node nastroje/kontrola_webu.js`.

## Verze pro vlastní web

Složka `web/` se generuje, neupravuje se ručně. Má 143 stránek: portál, stránku pro každé ze 129 míst, 10 druhů, seznam, O webu a 404.
Nic se nenačítá z cizích serverů, písma i three.js jsou místní. Živý snímek ČHMÚ se načte až po kliknutí.

```bash
node nastroje/sestav.js && node nastroje/web.js && node nastroje/kontrola_webu.js
```

1. V `nastroje/web.json` je `adresa`, `indexovat` a údaje provozovatele. S `"indexovat": false` mají stránky `noindex` a vyhledávače je vynechají.
2. Změna v `main` se na web dostane sama (`nasazeni.yml`), kontrola musí hlásit 0 chyb.
3. Hlavičky a mezipaměť GitHub Pages nastavit neumí, pravidla CSP jsou proto i přímo ve stránkách. Pro jiný hosting je tu `.htaccess` (Apache) a `_headers` (Cloudflare Pages, Netlify).
4. Po zapnutí vyhledávačů odeslat `sitemap.xml` v Google Search Console a Seznam Webmasteru.

Místní zkouška se stejnými hlavičkami: `python3 nastroje/server_webu.py` a http://localhost:8792.
Náhledový obrázek pro sítě je `nastroje/web-zdroje/og.jpg` (1200 × 630), po změně vzhledu vyfotit znovu.

## Otevřené

- **Chybí provozovatel** v `nastroje/web.json`; do té doby je web bez vyhledávačů.
- **Práva k datům:** ČEPS a ERÚ data zveřejňují, licenci ale výslovně neuvádějí. SMARD je CC BY 4.0, licenci velkoobchodních cen regulátor prověřuje (řízení HEDWIG).
- **Fotky** jsou z Wikimedia Commons pod licencemi CC BY a CC BY-SA, u každé je autor, licence a odkaz.

## Modely na mapě

`dioramaMapy` v `model3d.js` kreslí malý model pro položenou mapu a zároveň náhled v kartě u uhlí, tepláren, biomasy, plynu, slunce, baterií a odpadu.
Jádro a vítr mají v kartě podrobnější model, voda má vlastní (`DILA`). Počty bloků, věží a komínů jsou z dat, tvary a barvy typové. Záměry jsou z modrého skla.

## Co zlepšit

1. Odběr elektřiny po blocích jen se souhlasem vlastníků dat (ČEZ, Sev.en, ČEPS), nebo až ho ENTSO-E zařadí mezi volná data.
2. Zatížení jednotlivých vedení ČEPS volně nezveřejňuje, vrstva Síť proto ukazuje jen trasy a rozvodny, ne toky po nich.
3. Živou cenu i na zítřek, SMARD ji má po 13. hodině.
4. FVE Brno-Tuřany (21,2 MW z OpenStreetMap) v evidenci ERÚ není, polohu a stav prověřit.
