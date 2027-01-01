#!/usr/bin/env python3
"""Hlavní řeky ČR pro obě mapy portálu: reky-cr.json z Moraviště → reky.js.

Vstup: database/data/reky/reky-cr.json z repozitáře Moraviště (OpenStreetMap, ODbL, čáry od pramene k ústí).
Použití: python3 -I nastroje/gen_reky.py podklady/reky-cr.json reky.js
Šířka nádrží je schematická, skutečné břehy v datech nejsou.
"""
import json, math, sys
KX, KY = 111.32 * math.cos(math.radians(49.8)), 110.57
# řeka: řád (1 hlavní, 2 významný přítok), popisek na mapě v díle délky (0 pramen, 1 ústí)
REKY = {'labe': (1, .62), 'vltava': (1, .74), 'morava': (1, .60), 'dyje': (1, .62), 'odra': (1, .55), 'ohre': (1, .52), 'berounka': (1, .45), 'sazava': (1, .50),
        'jihlava': (2, .30), 'svratka': (2, .35), 'otava': (2, .5), 'luznice': (2, .5), 'becva': (2, .5), 'jizera': (2, .55), 'opava': (2, .6), 'orlice': (2, 0), 'divoka-orlice': (2, 0),
        'ticha-orlice': (2, 0), 'svitava': (2, 0), 'malse': (2, 0), 'mze': (2, 0), 'radbuza': (2, 0), 'uhlava': (2, 0), 'moravice': (2, 0), 'ostravice': (2, 0), 'olse': (2, 0), 'desna': (2, 0),
        'bilina': (2, 0), 'ploucnice': (2, 0), 'luzicka-nisa': (2, 0), 'metuje': (2, 0), 'upa': (2, 0), 'chrudimka': (2, 0), 'vsetinska-becva': (2, 0), 'zelivka': (2, 0), 'hron': (2, 0)}
# nádrž: řeka, hráz (šířka, délka zeměpisná), délka vzdutí v km, největší šířka na mapě v km
NADRZE = [('vltava', 48.6325, 14.2370, 42, 3.6), ('vltava', 49.6067, 14.1806, 60, 1.9), ('vltava', 49.8230, 14.4340, 40, 1.6), ('jihlava', 49.1240, 16.1210, 20, 1.8),
          ('dyje', 48.9060, 15.8180, 28, 1.8), ('dyje', 48.8590, 16.7250, 17, 3.4), ('moravice', 49.8920, 17.5790, 12, 2.2)]


def zjednodus(b, eps):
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


def zpet(b):
    return [[round(x / KX, 4), round(y / KY, 4)] for x, y in b]


def main(vstup, vystup):
    data = {r['slug']: r for r in json.load(open(vstup, encoding='utf-8'))['reky']}
    km = {s: [(lo * KX, la * KY) for la, lo in r['cara']] for s, r in data.items()}
    chybi = [s for s in REKY if s not in data]
    reky = [{'id': s, 'n': data[s]['nazev'], 'r': r, 'p': p, 'b': zpet(zjednodus(km[s], 0.28 if r == 1 else 0.4))} for s, (r, p) in REKY.items() if s in data]
    nadrze = []
    for s, la, lo, delka, sir in NADRZE:
        c, h = km[s], (lo * KX, la * KY)
        i = min(range(len(c)), key=lambda k: math.dist(c[k], h))
        print(s, 'hráz %.2f km od čáry' % math.dist(c[i], h))
        usek, d = [(c[i], 0.0)], 0.0
        while i > 0 and d < delka:
            d += math.dist(c[i], c[i - 1])
            i -= 1
            usek.append((c[i], d))
        b = zjednodus([u[0] for u in usek], 0.15)
        dal = {u[0]: u[1] for u in usek}
        nadrze.append([z + [round(sir * (0.55 + 0.45 * math.sin(min(1, dal[p] / d * 2.2) * math.pi / 2)) * (1 - (dal[p] / d) ** 2.2) + 0.25, 2)] for z, p in zip(zpet(b), b)])
    with open(vystup, 'w', encoding='utf-8') as f:
        f.write('// Generuje nastroje/gen_reky.py. Řeky: © přispěvatelé OpenStreetMap, ODbL, přes podklad Moraviště. Čáry vedou od pramene k ústí.\nwindow.JE_REKY = ')
        json.dump({'reky': reky, 'nadrze': nadrze}, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print(len(reky), 'řek,', sum(len(r['b']) for r in reky), 'bodů; chybí:', chybi)


main(*sys.argv[1:3])
