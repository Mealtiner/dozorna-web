# Sestaví trh.js: přeshraniční toky a zatížení z ČEPS, ceny denního trhu ze SMARD.de, roční bilance z ERÚ.
import json, re, sys
base, out = sys.argv[1], sys.argv[2]
def items(fn):
    s = open(fn, encoding='utf-8').read()
    return [(d, {k: float(v) for k, v in re.findall(r'(value\d+)="([^"]*)"', r) if v != ''})
            for d, r in re.findall(r'<item date="([^"]+)"([^/]*)/>', s)]
toky = [t for t in items(base + 'toky.xml') if t[0] < '2026-12-31']
zat = dict(items(base + 'zatizeni.xml'))
HR = {'pl': 'value1', 'sk': 'value3', 'at': 'value5', 'de_tennet': 'value7', 'de_50hz': 'value9', 'cr': 'value11'}
saldo = [round(v['value11']) for _, v in toky]                      # kladné = dovoz, záporné = vývoz
hranice = {}
for k, col in HR.items():
    if k == 'cr': continue
    r = [v[col] for _, v in toky]
    hranice[k] = {'dovozGWh': round(sum(x for x in r if x > 0) / 1000), 'vyvozGWh': round(-sum(x for x in r if x < 0) / 1000),
                  'posledniMW': round(r[-1])}
de = {'dovozGWh': hranice['de_tennet']['dovozGWh'] + hranice['de_50hz']['dovozGWh'], 'vyvozGWh': hranice['de_tennet']['vyvozGWh'] + hranice['de_50hz']['vyvozGWh'],
      'posledniMW': hranice['de_tennet']['posledniMW'] + hranice['de_50hz']['posledniMW']}
hr = {'de': de, 'pl': hranice['pl'], 'sk': hranice['sk'], 'at': hranice['at']}
zatizeni = [round(zat[d]['value1']) for d, _ in toky]
smard = json.load(open(base + 'ceny-smard.json'))
assert len(smard['hodina']) == 720 and len(smard['ctvrt']) == 2880
zatDny = [round(v['value1']) for d, v in sorted(zat.items()) if d < '2026-12-31']
ceny = []
for i in range(30):
    ce, ho, zt = smard['ctvrt'][i * 96:i * 96 + 96], smard['hodina'][i * 24:i * 24 + 24], zatDny[i * 24:i * 24 + 24]
    # hodnota: spotřeba v hodině krát cena v hodině, v milionech eur
    ceny.append({'den': i + 1, 'cena': round(sum(ce) / 96, 1), 'min': round(min(ce), 1), 'max': round(max(ce), 1), 'hodnota': round(sum(a * b for a, b in zip(ho, zt)) / 1e6, 1), 'hodin': len(zt)})
n = len(saldo)
data = {
    'od': toky[0][0][:16], 'do': toky[-1][0][:16],
    'saldoMW': saldo, 'zatizeniMW': zatizeni,
    'hranice': hr,
    'mesic': {'vyvozCistyGWh': round(-sum(saldo) / 1000), 'spotrebaGWh': round(sum(zatizeni) / 1000), 'hodinDovozu': sum(1 for x in saldo if x > 0), 'hodin': n},
    'ceny': ceny,
    'cenaMesic': round(sum(o['cena'] for o in ceny) / len(ceny), 1),
    # ERÚ, Roční zpráva o provozu elektrizační soustavy ČR 2025: přeshraniční saldo v GWh (záporné = vývoz)
    'roky': {'od': 2016, 'saldoGWh': [-10974, -13037, -13907, -13097, -10153, -11075, -13529, -9184, -6659, -7432]},
    'rok2025': {'vyrobaGWh': 76368, 'spotrebaBruttoGWh': 68685, 'spotrebaNettoGWh': 59110, 'dovozGWh': 17173, 'vyvozGWh': 24605, 'saldoGWh': -7432},
}
open(out, 'w', encoding='utf-8').write('// Přeshraniční toky a zatížení (ČEPS), ceny denního trhu (SMARD) a roční bilance (ERÚ). Generuje nastroje/gen_trh.py.\nwindow.JE_TRH = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(n, 'hodin; saldo min', min(saldo), 'max', max(saldo), 'posledni', saldo[-1], 'zatizeni posledni', zatizeni[-1])
print('cena měsíce', data['cenaMesic'], 'min', min(o['min'] for o in ceny), 'max', max(o['max'] for o in ceny), 'hodnota mil. EUR', round(sum(o['hodnota'] for o in ceny)), 'hodin posledního dne', ceny[-1]['hodin'])
