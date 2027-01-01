# Sestaví data-cas.js: hodinové toky po hranicích, spotřeba a cena za prosinec 2026 pro časovou osu portálu.
# Použití: python3 -I gen_cas.py <složka s toky.xml, zatizeni.xml, ceny-smard.json>/ data-cas.js
import json, re, sys
base, out = sys.argv[1:3]
def items(fn):
    s = open(fn, encoding='utf-8').read()
    return [(d, {k: float(v) for k, v in re.findall(r'(value\d+)="([^"]+)"', r)}) for d, r in re.findall(r'<item date="([^"]+)"([^/]*)/>', s)]
t = [x for x in items(base + 'toky.xml') if x[0] < '2026-12-31'][:719]
z = dict(items(base + 'zatizeni.xml'))
cena = [round(x, 1) for x in json.load(open(base + 'ceny-smard.json'))['hodina']]
assert len(cena) == 720, len(cena)
f = lambda *k: [round(sum(v[x] for x in k)) for _, v in t]
o = {'n': 719, 'od': '2026-12-01T00:00', 'spotreba': [round(z[d]['value1']) for d, _ in t], 'cena': cena[:719],
     'saldo': f('value11'), 'toky': {'de': f('value7', 'value9'), 'pl': f('value1'), 'sk': f('value3'), 'at': f('value5')}}
open(out, 'w', encoding='utf-8').write('// Časová osa portálu, prosinec 2026 po hodinách. Kladný tok = do Česka. Generuje nastroje/gen_cas.py (ČEPS, SMARD).\nwindow.JE_CAS = ' + json.dumps(o, separators=(',', ':')) + ';\n')
print(len(t), len(cena), max(cena), min(cena), {k: (min(v), max(v)) for k, v in o['toky'].items()}, max(o['spotreba']))
