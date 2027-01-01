# Sestaví data.js: zjednodušené hranice krajů + řada výroby jádra z ČEPS.
import json, re, sys, math
geo_path, ceps_hr, ceps_qh, out = sys.argv[1:5]

def simplify(pts, tol):
    keep = [False]*len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts)-1)]
    while stack:
        a, b = stack.pop()
        if b <= a+1: continue
        ax, ay = pts[a]; bx, by = pts[b]
        dx, dy = bx-ax, by-ay; L = dx*dx+dy*dy
        best, bi = -1, -1
        for i in range(a+1, b):
            px, py = pts[i]
            if L == 0: d = (px-ax)**2+(py-ay)**2
            else:
                t = max(0, min(1, ((px-ax)*dx+(py-ay)*dy)/L))
                d = (px-ax-t*dx)**2+(py-ay-t*dy)**2
            if d > best: best, bi = d, i
        if best > tol*tol:
            keep[bi] = True; stack.append((a, bi)); stack.append((bi, b))
    return [p for p, k in zip(pts, keep) if k]

kraje = []
for f in json.load(open(geo_path))['features']:
    g = f['geometry']
    polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
    for poly in polys:
        ring = poly[0]
        # rozdělit uzavřený prstenec na dvě půlky, aby zjednodušení mělo pevné konce
        h = len(ring)//2
        s = simplify(ring[:h+1], 0.006)[:-1] + simplify(ring[h:], 0.006)
        if len(s) >= 8:
            kraje.append([[round(x, 3), round(y, 3)] for x, y in s])

def items(fn):
    s = open(fn, encoding='utf-8').read()
    return [(d, {k: float(v) for k, v in re.findall(r'(value\d)="([^"]*)"', r)})
            for d, r in re.findall(r'<item date="([^"]+)"([^/]*)/>', s)]

hr = items(ceps_hr); qh = items(ceps_qh)
last_d, last = qh[-1]
names = {'value1': 'uhlí a ostatní parní', 'value2': 'paroplyn', 'value3': 'jádro', 'value4': 'voda',
         'value5': 'přečerpávací', 'value6': 'alternativní', 'value7': 'závodní', 'value8': 'vítr', 'value9': 'slunce'}
ceps = {
    'od': hr[0][0][:16], 'do': hr[-1][0][:16], 'krokHodin': 1,
    'jadroMW': [round(v['value3']) for _, v in hr],
    # řady pro skládaný graf: jádro, uhlí a ostatní parní, paroplyn, voda vč. přečerpávacích, slunce, vítr, ostatní
    'rady': {
        'jadro': [round(v['value3']) for _, v in hr],
        'uhli': [round(v['value1']) for _, v in hr],
        'plyn': [round(v['value2']) for _, v in hr],
        'voda': [round(v['value4'] + v['value5']) for _, v in hr],
        'slunce': [round(v['value9']) for _, v in hr],
        'vitr': [round(v['value8']) for _, v in hr],
        'ostatni': [round(v['value6'] + v['value7']) for _, v in hr],
    },
    'posledni': {'cas': last_d[:16], 'jadroMW': round(last['value3']),
                 'celkemMW': round(sum(last.values())),
                 'zdroje': {'jadro': round(last['value3']), 'uhli': round(last['value1']), 'plyn': round(last['value2']),
                            'voda': round(last['value4'] + last['value5']),
                            'slunce': round(last['value9']), 'vitr': round(last['value8']),
                            'ostatni': round(last['value6'] + last['value7'])},
                 'mix': {names[k]: round(v) for k, v in last.items()}},
}
pts = sum(len(k) for k in kraje)
js = 'window.JE_GEO = ' + json.dumps({'kraje': kraje}, separators=(',', ':')) + ';\n' \
   + 'window.JE_CEPS = ' + json.dumps(ceps, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(out, 'w', encoding='utf-8').write(js)
print('kraje', len(kraje), 'bodu', pts, 'hodin', len(hr), 'bajtu', len(js))
print(ceps['posledni'])
lons = [p[0] for k in kraje for p in k]; lats = [p[1] for k in kraje for p in k]
print(min(lons), max(lons), min(lats), max(lats))
