#!/usr/bin/env python3
"""Všechny licencované výrobny elektřiny z ERÚ → vyrobny.js (součty a dlaždice pro mapu) a obce.js (výkon podle obcí).

Použití: python3 -I nastroje/gen_vyrobny.py podklady/eru/tez-sk-11.xml podklady/eru/ST_UZSZ.xml.zip vyrobny.js obce.js
  ERÚ, Zpřístupněná data, skupina 11: https://eru.gov.cz/zpristupnena-data
  ČÚZK, RÚIAN (stát až katastrální území, základní sada): https://vdp.cuzk.gov.cz/ , CC BY 4.0
Poloha výrobny = definiční bod jejího katastrálního území.
"""
import json, math, re, sys, zipfile
from collections import defaultdict
DRUHY = ['slunce', 'voda', 'vitr', 'bioplyn', 'plyn', 'biomasa', 'teplo', 'jadro']
# od jakého výkonu je zdroj samostatně na mapě; menší jdou do dlaždic (shodné s "od" v JE_PALIVA)
OD = {'slunce': 20, 'voda': 13, 'vitr': 10, 'bioplyn': 1e9, 'plyn': 20, 'biomasa': 4, 'teplo': 4, 'jadro': 0}
LON0, LON1, LAT0, LAT1, W, OKR, DL = 12.092, 18.859, 48.552, 51.056, 1000, 30, 14       # mřížka ploché mapy (mapa2d.js)
K = (W - 2 * OKR) / ((LON1 - LON0) * math.cos(math.radians(49.8)))


def krovak(x, y):
    """S-JTSK (EPSG:5514, záporné souřadnice) → zeměpisná délka a šířka. Bez posunu elipsoidu, přesnost kolem 100 m."""
    Y, X = -x, -y
    e, n, al = 0.081696831215303, 0.97992470462083, 1.000597498371542
    ro = math.hypot(X, Y)
    d = 2 * math.atan(Y / (ro + X)) / n
    s = 2 * math.atan(math.exp(math.log(12310230.12797036 / ro) / n)) - math.pi / 2
    su = 0.863499969506341 * math.sin(s) - 0.504348889819882 * math.cos(s) * math.cos(d)
    cu = math.sqrt(1 - su * su)
    sdv = math.sin(d) * math.cos(s) / cu
    cdv = math.sqrt(1 - sdv * sdv)
    sv = 0.420215144586493 * cdv - 0.907424504992097 * sdv
    cv = 0.907424504992097 * cdv + 0.420215144586493 * sdv
    lon = 2 * math.atan(sv / (1 + cv)) / al
    t = math.exp(2 / al * math.log((1 + su) / cu / 1.003419163966575))
    q = (t - 1) / (t + 1)
    for _ in range(8):
        r = t * math.exp(e * math.log((1 + e * q) / (1 - e * q)))
        q = (r - 1) / (r + 1)
    return math.degrees(lon), math.degrees(math.asin(q))


def druh(typ, palivo):
    if typ in ('SLE', 'JE', 'VTE', 'VE', 'PVE'):
        return {'SLE': 'slunce', 'JE': 'jadro', 'VTE': 'vitr'}.get(typ, 'voda')
    if palivo == 'Bioplyn':
        return 'bioplyn'
    if typ in ('PSE', 'PPE'):
        return 'plyn'
    return 'biomasa' if palivo == 'Biomasa' else 'teplo'


def main(eru, ruian, vystup, obce_js):
    z = zipfile.ZipFile(ruian)
    s = z.read(z.namelist()[0]).decode('utf-8')
    okresy = dict(re.findall(r'<vf:Okres gml:id="[^"]*"><oki:Kod>(\d+)</oki:Kod><oki:Nazev>(.*?)</oki:Nazev>', s))
    obce = {}
    for b in re.findall(r'<vf:Obec .*?</vf:Obec>', s, re.S):
        p = re.search(r'<gml:pos>(-?[\d.]+) (-?[\d.]+)</gml:pos>', b)
        obce[re.search(r'<obi:Kod>(\d+)', b)[1]] = (re.search(r'<obi:Nazev>(.*?)<', b)[1], okresy.get((re.search(r'<oki:Kod>(\d+)', b) or [0, ''])[1], ''), krovak(float(p[1]), float(p[2])) if p else None)
    ku = {}
    for b in re.findall(r'<vf:KatastralniUzemi .*?</vf:KatastralniUzemi>', s, re.S):
        p = re.search(r'<gml:pos>(-?[\d.]+) (-?[\d.]+)</gml:pos>', b)
        if p:
            ku[re.search(r'<kui:Kod>(\d+)', b)[1]] = (krovak(float(p[1]), float(p[2])), re.search(r'<obi:Kod>(\d+)', b)[1])
    print(len(obce), 'obcí,', len(ku), 'katastrů, zkouška Komařice:', [round(v, 3) for v in ku['668753'][0]])
    x = open(eru, encoding='utf-8').read()
    celkem = {d: [0, 0.0] for d in DRUHY}
    male = {d: [0, 0.0] for d in DRUHY}
    dlazdice, po_obci, velke, bez = defaultdict(lambda: [0.0] * 8), defaultdict(lambda: [[0, 0.0] for _ in DRUHY]), [], 0
    for p in re.findall(r'<PremiseElec>(.*?)</PremiseElec>', x, re.S):
        v = defaultdict(float)
        for mw, pal, typ in re.findall(r'<OutputElec>([\d.]+)</OutputElec>.*?<FuelTypeDes>(.*?)</FuelTypeDes><ElecPremiseTypeId>(.*?)</ElecPremiseTypeId>', p, re.S):
            v[druh(typ, pal)] += float(mw)
        k = ku.get((re.search(r'<CadasterId>(\d+)', p) or [0, ''])[1])
        if not k:
            bez += 1
        for d, mw in v.items():
            if mw <= 0:
                continue
            i = DRUHY.index(d)
            celkem[d][0] += 1
            celkem[d][1] += mw
            if k:
                po_obci[k[1]][i][0] += 1
                po_obci[k[1]][i][1] += mw
            if mw < OD[d]:
                male[d][0] += 1
                male[d][1] += mw
                if k:
                    lo, la = k[0]
                    dlazdice[(int((OKR + (lo - LON0) * math.cos(math.radians(49.8)) * K) // DL), int((OKR + (LAT1 - la) * K) // DL))][i] += mw
            else:
                velke.append((round(mw, 1), d, re.search(r'<Name>(.*?)</Name>', p)[1][:46], re.search(r'<City>(.*?)</City>', p)[1] if '<City>' in p else ''))
    o = {'datum': '1. 12. 2026', 'druhy': DRUHY, 'celkem': {d: [a, round(b, 1)] for d, (a, b) in celkem.items()}, 'male': {d: [a, round(b, 1)] for d, (a, b) in male.items()},
         'dlazdice': [[a, b] + [round(q, 2) if q else 0 for q in h[:7]] for (a, b), h in sorted(dlazdice.items())]}
    hl = '// Generuje nastroje/gen_vyrobny.py. Data: ERÚ, Zpřístupněná data (výrobny elektřiny, 1. 12. 2026); polohy katastrů ČÚZK RÚIAN, CC BY 4.0.\n'
    open(vystup, 'w', encoding='utf-8').write(hl + 'window.JE_VYROBNY = ' + json.dumps(o, ensure_ascii=False, separators=(',', ':')) + ';\n')
    ok = sorted({v[1] for v in obce.values()})
    r = []
    for kod, (n, okr, pos) in sorted(obce.items(), key=lambda q: q[1][0]):
        h = po_obci.get(kod)
        r.append([n, ok.index(okr), round(pos[0], 3) if pos else 0, round(pos[1], 3) if pos else 0] + ([q for i, (a, b) in enumerate(h) if a for q in (i, a, round(b, 3))] if h else []))
    open(obce_js, 'w', encoding='utf-8').write(hl + 'window.JE_OBCE = ' + json.dumps({'okresy': ok, 'obce': r}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('bez katastru', bez, '| dlaždic', len(dlazdice), '| obcí s výrobnou', len(po_obci))
    for d in DRUHY:
        print('%-8s celkem %6d %9.1f MW | menší %6d %8.1f MW' % (d, *celkem[d], *male[d]))
    print('celkem', sum(a for a, _ in celkem.values()), round(sum(b for _, b in celkem.values())))
    print('samostatně na mapě má být', len(velke), 'výroben')


main(*sys.argv[1:5])
