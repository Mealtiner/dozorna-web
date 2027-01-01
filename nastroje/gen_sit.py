#!/usr/bin/env python3
"""Přenosová síť 400 a 220 kV z OpenStreetMap → sit.js.

Použití: python3 -I nastroje/gen_sit.py podklady/sit/vedeni.json podklady/sit/rozvodny.json sit.js
Dotazy na Overpass API jsou v README. Data: © přispěvatelé OpenStreetMap, ODbL.
"""
import json, math, re, sys
KX, KY = 111.32 * math.cos(math.radians(49.8)), 110.57


def zj(b, eps):
    keep, z = [False] * len(b), [(0, len(b) - 1)]
    keep[0] = keep[-1] = True
    while z:
        i, j = z.pop()
        (ax, ay), (bx, by) = b[i], b[j]
        d, nej, kde = math.hypot(bx - ax, by - ay), -1, -1
        for k in range(i + 1, j):
            px, py = b[k]
            v = math.hypot(px - ax, py - ay) if d == 0 else abs((by - ay) * (px - ax) - (bx - ax) * (py - ay)) / d
            if v > nej:
                nej, kde = v, k
        if nej > eps:
            keep[kde] = True
            z += [(i, kde), (kde, j)]
    return [p for p, k in zip(b, keep) if k]


def main(ved, roz, out):
    useky = {400: [], 220: []}
    for e in json.load(open(ved))['elements']:
        v = e['tags'].get('voltage', '')
        kv = 400 if re.search('400000|380000', v) else 220
        useky[kv].append([(p['lon'] * KX, p['lat'] * KY) for p in e['geometry']])
    o = {}
    for kv, l in useky.items():
        # spojit navazující úseky do delších tahů
        konce = {}
        klic = lambda p: (round(p[0], 3), round(p[1], 3))
        l = sorted(l, key=len, reverse=True)
        hotove = []
        while l:
            c = l.pop(0)
            zm = True
            while zm:
                zm = False
                for i, d in enumerate(l):
                    if klic(d[0]) == klic(c[-1]): c = c + d[1:]
                    elif klic(d[-1]) == klic(c[-1]): c = c + d[::-1][1:]
                    elif klic(d[-1]) == klic(c[0]): c = d + c[1:]
                    elif klic(d[0]) == klic(c[0]): c = d[::-1] + c[1:]
                    else: continue
                    l.pop(i)
                    zm = True
                    break
            hotove.append(c)
        delka = lambda c: sum(math.dist(a, b) for a, b in zip(c, c[1:]))
        hotove = [c for c in hotove if delka(c) > 0.8]
        o[kv] = [[[round(x / KX, 3), round(y / KY, 3)] for x, y in zj(c, 0.12)] for c in hotove]
        print(kv, 'kV:', len(hotove), 'tahů,', round(sum(map(delka, hotove))), 'km')
    r = {}
    for e in json.load(open(roz))['elements']:
        t, v = e['tags'], e['tags'].get('voltage', '')
        c = e.get('center') or e
        n = re.sub(r'^(rozvodna|stanice|transformovna)\s+|\s+\d+ kV$', '', t.get('name', ''), flags=re.I).strip()
        if n in ('LDS Sever', 'EDS'): continue
        kv = 400 if re.search('400000|380000', v) else 220
        k = next((q for q in r if math.dist((r[q][1] * KX, r[q][2] * KY), (c['lon'] * KX, c['lat'] * KY)) < 2.5), None)
        if k is None: r[len(r)] = [n, round(c['lon'], 3), round(c['lat'], 3), kv]
        else:
            if not r[k][0]: r[k][0] = n
            r[k][3] = max(r[k][3], kv)
    open(out, 'w', encoding='utf-8').write('// Generuje nastroje/gen_sit.py. Přenosová síť: © přispěvatelé OpenStreetMap, ODbL, stav 31. 12. 2026.\nwindow.JE_SIT = ' + json.dumps({'v400': o[400], 'v220': o[220], 'rozvodny': list(r.values())}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(len(r), 'rozvoden')


main(*sys.argv[1:4])
