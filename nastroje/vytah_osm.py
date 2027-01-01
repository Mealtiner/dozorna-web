# Výtah z OpenStreetMap: větrné turbíny seskupené do parků (do 2,5 km od sebe) a baterie.
import json, math, re, sys
d = json.load(open(sys.argv[1]))
T, B = [], []
def mw(o):
    m = re.match(r'\s*([\d.,]+)\s*(MW|kW)?', o or '', re.I)
    try: return float(m.group(1).replace(',', '.')) * {'mw': 1, 'kw': .001}[(m.group(2) or 'MW').lower()] if m else 0
    except ValueError: return 0
for e in d['elements']:
    t = e.get('tags', {}); c = e.get('center') or e
    if 'lat' not in c: continue
    if t.get('generator:source') == 'wind': T.append((c['lat'], c['lon'], mw(t.get('generator:output:electricity')), t.get('name', ''), t.get('operator', '')))
    else: B.append({'nazev': t.get('name', ''), 'provozovatel': t.get('operator', ''), 'lat': round(c['lat'], 4), 'lon': round(c['lon'], 4), 'vykon': t.get('plant:output:electricity') or t.get('generator:output:electricity', ''), 'od': t.get('start_date', '')})
def km(a, b): return math.hypot((a[0]-b[0])*111.2, (a[1]-b[1])*111.2*math.cos(math.radians(49.8)))
zb, parky = set(range(len(T))), []
while zb:
    q = [zb.pop()]; g = []
    while q:
        i = q.pop(); g.append(i)
        n = [j for j in zb if km(T[i], T[j]) < 2.5]
        zb -= set(n); q += n
    parky.append({'turbin': len(g), 'MW_z_OSM': round(sum(T[i][2] for i in g), 1), 'turbin_bez_vykonu': sum(1 for i in g if not T[i][2]),
                  'lat': round(sum(T[i][0] for i in g)/len(g), 4), 'lon': round(sum(T[i][1] for i in g)/len(g), 4),
                  'nazvy': sorted({T[i][3] for i in g if T[i][3]})[:4], 'provozovatele': sorted({T[i][4] for i in g if T[i][4]})[:3]})
parky.sort(key=lambda p: (-p['MW_z_OSM'], -p['turbin']))
json.dump({'stav_OSM': d['osm3s']['timestamp_osm_base'], 'vetrne_parky': parky, 'baterie': B}, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
print(len(T), 'turbin', len(parky), 'skupin', len(B), 'baterii')
for p in parky[:14]: print(p)
for b in B: print(b)
