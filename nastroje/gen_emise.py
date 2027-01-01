#!/usr/bin/env python3
"""Emise pro portál: podklady/emise/{ve2025.xlsx, ve2020.xlsx, gge.json} → emise.js.

Použití: python3 -I nastroje/gen_emise.py podklady/emise emise.js
  ve*.xlsx  Evropská komise, Union Registry, verified emissions (soubory za 2025 a 2020, dohromady roky 2013–2025)
  gge.json  Eurostat env_air_gge, Česko, GHG, mil. t; dělení na sektory podle Fakta o klimatu
Tok 2022 je z tabulky Fakta o klimatu (CC BY 4.0), tok 2025 je spočítaný stejně z roční zprávy ERÚ 2025.
"""
import json, re, sys, zipfile
from xml.etree.ElementTree import iterparse
N = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
ROKY = list(range(2013, 2026))
# místo na mapě: čísla zařízení v registru, poznámka
MISTA = {'pocerady': [124], 'pocerady-plyn': [201279], 'tusimice': [129], 'prunerov': [127], 'ledvice': [121], 'chvaletice': [120], 'kladno': [82, 401], 'trinec': [252], 'melnik': [45, 122, 123],
         'opatovice': [36], 'vresova-tep': [117], 'trebovice': [209], 'tisova': [128], 'detmarovice': [118], 'litvinov': [234], 'trmice': [151], 'boleslav': [164], 'komorany': [112], 'kralupy': [167],
         'karvina': [217], 'porici': [125], 'energetika-plzen': [76], 'plzen': [65], 'olomouc': [219], 'steti': [273], 'deza': [149], 'lovosice': [106, 107], 'synthesia': [22], 'otrokovice': [38],
         'budejovice': [245], 'zlin': [44], 'cerveny-mlyn': [143], 'dobrovice': [371], 'energy-usti': [367], 'privoz': [221], 'sokolov': [372], 'ceske-mezirici': [370], 'zdas': [187], 'spitalka': [142],
         'csa': [215], 'kolin': [191], 'frydek': [216], 'csm': [54], 'prerov': [220], 'strakonice': [40], 'hodonin': [119], 'krnov': [218], 'chomutov': [135], 'plana': [307, 50, 91], 'paskov': [280],
         'brno-sever': [141], 'koprivnice': [200], 'kuncice': [421], 'malesice': [46], 'pisek': [169]}
POZN = {'vresova-tep': 'Společně s paroplynovou elektrárnou ve stejném areálu.', 'litvinov': 'Za celou petrochemii, samostatný údaj za teplárnu registr nemá.', 'zdas': 'Včetně metalurgie.',
        'pocerady-plyn': 'Jen plynový blok.', 'melnik': 'Mělník I až III dohromady, třetí skončil v roce 2021.', 'prunerov': 'Jen Prunéřov II.', 'dobrovice': 'Celý cukrovar.', 'ceske-mezirici': 'Celý cukrovar.',
        'strakonice': 'Biomasa se v systému povolenek nepočítá.', 'hodonin': 'Biomasa se v systému povolenek nepočítá.', 'kolin': 'Biomasa se v systému povolenek nepočítá.', 'krnov': 'Biomasa se v systému povolenek nepočítá.',
        'frydek': 'Biomasa se v systému povolenek nepočítá.', 'paskov': 'Biomasa se v systému povolenek nepočítá.', 'brno-sever': 'Biomasa se v systému povolenek nepočítá.', 'prerov': 'Biomasa se v systému povolenek nepočítá.', 'pisek': 'Od roku 2020 je teplárna mimo systém povolenek.'}
PRUMYSL = [('Třinecké železárny', 'železárny', [114]), ('Liberty Ostrava', 'železárny', [73]), ('Rafinerie Kralupy', 'rafinerie', [340]), ('Rafinerie Litvínov', 'rafinerie', [260]), ('Agrochemie Litvínov', 'chemie', [92]),
           ('Cement Hranice', 'cementárna', [75]), ('Cementárna Prachovice', 'cementárna', [342]), ('Cementárna Mokrá', 'cementárna', [324]), ('Cementárna Radotín', 'cementárna', [325]), ('Cementárna Čížkovice', 'cementárna', [277]),
           ('Vápenka Čertovy schody', 'vápenka', [283]), ('Vápenka Vitošov', 'vápenka', [276])]


def radky(cesta):
    z = zipfile.ZipFile(cesta)
    ss = []
    for _, e in iterparse(z.open('xl/sharedStrings.xml')):
        if e.tag == N + 'si':
            ss.append(''.join(t.text or '' for t in e.iter(N + 't')))
            e.clear()
    list_ = max((i for i in z.infolist() if i.filename.startswith('xl/worksheets/sheet')), key=lambda i: i.file_size).filename
    for _, e in iterparse(z.open(list_)):
        if e.tag == N + 'row':
            d = {}
            for c in e:
                v = c.find(N + 'v')
                if v is not None:
                    d[re.match('[A-Z]+', c.get('r')).group(0)] = ss[int(v.text)] if c.get('t') == 's' else v.text
            yield d
            e.clear()


def registr(slozka):
    out = {}
    for soubor, od, do in (('ve2020.xlsx', 2013, 2020), ('ve2025.xlsx', 2021, 2025)):
        sl = None
        for d in radky(slozka + '/' + soubor):
            if sl is None:
                if 'INSTALLATION_IDENTIFIER' in d.values():
                    sl = {k: v for k, v in d.items()}
                continue
            if d.get('A') != 'CZ':
                continue
            r = {sl[k]: v for k, v in d.items() if k in sl}
            o = out.setdefault(int(float(r['INSTALLATION_IDENTIFIER'])), {})
            for rok in range(od, do + 1):
                v = r.get('VERIFIED_EMISSIONS_%d' % rok, '')
                if re.match(r'^[\d.]+(E\d+)?$', v):
                    o[rok] = int(float(v))
    return out


def rada(reg, cisla):
    return [(sum(reg.get(c, {}).get(r, 0) for c in cisla) if any(r in reg.get(c, {}) for c in cisla) else None) for r in ROKY]


def sektory(slozka):
    g = json.load(open(slozka + '/gge.json'))
    kod, cas = g['dimension']['src_crf']['category']['index'], g['dimension']['time']['category']['index']
    nt = len(cas)

    def v(k, r):
        return g['value'].get(str(kod[k] * nt + cas[str(r)])) or 0
    roky = sorted(int(r) for r in cas)
    s = {'energetika': ['CRF1A1A'], 'prumysl': ['CRF1A2', 'CRF1A1B', 'CRF1A1C', 'CRF1A3E', 'CRF2', 'CRF1B'], 'doprava': ['CRF1A3A', 'CRF1A3B', 'CRF1A3C', 'CRF1A3D', 'CRF1D1A'],
         'zemedelstvi': ['CRF3', 'CRF1A4C'], 'budovy': ['CRF1A4A', 'CRF1A4B'], 'odpady': ['CRF5']}
    nazvy = {'energetika': 'Elektřina a teplo', 'prumysl': 'Průmysl', 'doprava': 'Doprava', 'zemedelstvi': 'Zemědělství', 'budovy': 'Budovy', 'odpady': 'Odpady', 'jine': 'Jiné'}
    o = {k: [round(sum(v(x, r) for x in l), 2) for r in roky] for k, l in s.items()}
    celkem = [round(v('TOTX4_MEMO', r) + v('CRF1D1A', r), 2) for r in roky]
    o['jine'] = [round(max(0, c - sum(o[k][i] for k in s)), 2) for i, c in enumerate(celkem)]
    return {'od': roky[0], 'do': roky[-1], 'celkem': celkem, 'sektory': [{'id': k, 'n': nazvy[k], 'v': o[k]} for k in nazvy]}


TOK = {
    2022: {'vyroba': {'uhli': 36731.5, 'plyn': 4979.2, 'biomasa': 5274.5, 'jadro': 31021.8, 'voda': 3083.2, 'slunce': 2298.3, 'vitr': 641.3, 'ostatni': 473.3}, 'dovoz': 16700, 'vyvoz': 30300,
           'spotreba': {'Průmysl': 21981.7, 'Domácnosti': 15702.5, 'Obchod, služby, školy': 13009.7, 'Energetika': 3412.2, 'Zemědělství a lesnictví': 977.1, 'Doprava': 713.8, 'Stavebnictví': 496.4, 'Ostatní': 3006.6}},
    2025: {'vyroba': {'uhli': 26363.8, 'plyn': 4193.0, 'biomasa': 5640.8, 'jadro': 32066.6, 'voda': 2656.9, 'slunce': 4374.8, 'vitr': 666.2, 'ostatni': 405.6}, 'dovoz': 17173, 'vyvoz': 24605,
           'spotreba': {'Průmysl': 19558.6, 'Domácnosti': 16657.0, 'Obchod, služby, školy': 13342.0, 'Energetika': 4877.0, 'Zemědělství a lesnictví': 900.7, 'Doprava': 740.3, 'Stavebnictví': 448.4, 'Ostatní': 2586.0}}}
KOEF = {'uhli': 820, 'plyn': 490, 'biomasa': 230, 'jadro': 12, 'voda': 24, 'slunce': 48, 'vitr': 11, 'ostatni': 0}


def main(slozka, vystup):
    reg = registr(slozka)
    mista = {}
    for m, c in MISTA.items():
        r = rada(reg, c)
        if not any(r):
            print('bez emisí', m, c)
            continue
        mista[m] = {'e': r}
        if m in POZN:
            mista[m]['pozn'] = POZN[m]
    ets = [sum(o.get(r, 0) for o in reg.values()) for r in ROKY]
    d = {'roky': [ROKY[0], ROKY[-1]], 'ets': ets, 'mista': mista, 'prumysl': [{'n': n, 'druh': t, 'e': rada(reg, c)} for n, t, c in PRUMYSL], 'vyvoj': sektory(slozka), 'tok': TOK, 'koef': KOEF}
    with open(vystup, 'w', encoding='utf-8') as f:
        f.write('// Generuje nastroje/gen_emise.py. Ověřené emise zařízení: Evropská komise, Union Registry. Vývoj: Eurostat env_air_gge.\n// Tok elektřiny: Fakta o klimatu (CC BY 4.0), ERÚ, koeficienty IPCC 2014.\nwindow.JE_EMISE = ')
        json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print(len(mista), 'míst; ETS', dict(zip(ROKY, [round(x / 1e6, 1) for x in ets])))
    el = [sum((mista[m]['e'][i] or 0) for m in mista) / 1e6 for i in range(len(ROKY))]
    print('elektrárny a teplárny', dict(zip(ROKY, [round(x, 1) for x in el])))
    v = d['vyvoj']
    print(v['od'], v['do'], v['celkem'][0], v['celkem'][-1], {s['id']: (s['v'][0], s['v'][-1]) for s in v['sektory']})
    for r, t in TOK.items():
        em = {k: x * KOEF[k] / 1e6 for k, x in t['vyroba'].items()}
        s, vy = sum(em.values()), sum(t['vyroba'].values())
        print(r, 'výroba %.1f TWh, emise %.1f Mt, uhlí %.1f %% výroby a %.1f %% emisí, %.0f g/kWh; ztráty %.0f' % (vy / 1000, s, t['vyroba']['uhli'] / vy * 100, em['uhli'] / s * 100, s * 1e6 / vy, vy + t['dovoz'] - t['vyvoz'] - sum(t['spotreba'].values())))


main(*sys.argv[1:3])
