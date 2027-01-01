import re, html, json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
def curl(url, *data):
    c = ['curl','-sS','-m','25','-L','-A','Mozilla/5.0','-c','ck3','-b','ck3',url]
    for d in data: c += ['--data-urlencode', d]
    return subprocess.run(c, capture_output=True, text=True).stdout
def radky(s):
    v = {}
    for m in re.finditer(r'(?s)<tr[^>]*>(.*?)</tr>', s):
        u = re.search(r'href="\./(detail\.php[^"]*)"', m.group(1))
        if u:
            b = [re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',t))).strip() for t in re.findall(r'(?s)<td[^>]*>(.*?)</td>', m.group(1))]
            v[html.unescape(u.group(1))] = [x for x in b if x]
    return v
lic = {o['u']: ('11', o['b']) for o in json.load(open('lic.json'))}
s = curl('https://licence.eru.cz/index.php?action=filter&','GroupId=17','SelAdProcStatusId=Udělená licence','_apply=Filtrovat')
bat = radky(s)
for off in (30, 60, 90):
    if 'roff=%d' % off not in s: break
    s = curl('https://licence.eru.cz/index.php?roff=%d' % off); bat.update(radky(s))
print('baterie licencí', len(bat))
for u, b in bat.items(): lic[u] = ('17', b)
def detail(u):
    s = subprocess.run(['curl','-sS','-m','25','-L','-A','Mozilla/5.0','https://licence.eru.cz/'+u], capture_output=True, text=True).stdout
    s = re.sub(r'(?s)<(script|style)[^>]*>.*?</\1>', ' ', s)
    s = re.sub(r'<(?:/tr|/p|br|/div|/h\d)[^>]*>', '\n', re.sub(r'</t[dh]>', ' | ', s, flags=re.I), flags=re.I)
    t = re.sub(r'(\s*\n\s*)+', '\n', re.sub(r'[ \t\xa0]+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))))
    t = re.sub(r'\n\|\s*', '\n', t)
    pr = []
    for c in re.split(r'Evidenční číslo: ?', t)[1:]:
        l = [x.strip(' |') for x in c.split('\n') if x.strip(' |')]
        i = next((k for k, x in enumerate(l) if x.startswith('Celkový instalovaný výkon provozovny')), None)
        if i is None: pr.append((l[1:5], None, [])); continue
        hodn = ' '.join(l[i+1:])
        cis = re.search(r'Celkový\D*?([\d.]+)', hodn)
        druhy = re.findall(r'(Parní|Paroplynový|Plynový a spalovací|Vodní|Přečerpávací|Větrný|Sluneční|Jaderný|Akumulace[^|\d]*)\s*\|?\s*([\d.]+)', hodn)
        pr.append((l[1:5], float(cis.group(1)) if cis else None, druhy))
    return u, pr, t
vys = {}
with ThreadPoolExecutor(4) as ex:
    for u, pr, t in ex.map(detail, lic): vys[u] = {'g': lic[u][0], 'b': lic[u][1], 'p': pr, 't': t}
json.dump(vys, open('licence.json','w'), ensure_ascii=False)
for u, x in vys.items():
    if x['g'] == '11':
        v = [(p[0][0][:48], p[0][2][:22] if len(p[0])>2 else '', p[1], '+'.join('%s %s'%(a[:9],b) for a,b in p[2] if float(b)>0)) for p in x['p'] if (p[1] or 0) >= 10]
        print(x['b'][1][:34], len(x['p'])); [print('    ', *q, sep=' | ') for q in v]

print('=== BATERIE')
for u, x in vys.items():
    if x['g'] == '17':
        m = [float(z) for z in re.findall(r'\b(\d+\.\d{3})\b', x['t'])]
        if m and max(m) >= 10: print(x['b'][1][:40], '|', x['b'][2][:20], '|', [q[0][0][:40] + ' / ' + (q[0][2] if len(q[0])>2 else '') for q in x['p']][:3], m[:6])
