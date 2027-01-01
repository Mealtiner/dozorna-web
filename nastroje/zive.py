#!/usr/bin/env python3
"""Živá data pro portál: výroba, spotřeba a toky z ČEPS, cena ze SMARD.de → zive.json.

Použití:  python3 nastroje/zive.py web/zive.json            (na serveru každých 10 minut z cronu)
          python3 nastroje/zive.py --snimek zive-snimek.js   (snímek zabalený do stránky, kde se nedá nic stahovat)
Jen standardní knihovna Pythonu 3.9+. Když se něco nestáhne, starý soubor zůstane a skript skončí s chybou 1.
"""
import json, os, re, sys, tempfile, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
PRAHA, CTVRT = ZoneInfo('Europe/Prague'), 900
UA = {'User-Agent': 'Mozilla/5.0 (compatible; dozorna)'}


def ceps(metoda, od, do, para=''):
    t = ('<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><%s xmlns="https://www.ceps.cz/CepsData/">'
         '<dateFrom>%s</dateFrom><dateTo>%s</dateTo><agregation>QH</agregation><function>AVG</function><version>RT</version>%s</%s></soap:Body></soap:Envelope>'
         % (metoda, od.strftime('%Y-%m-%dT00:00:00'), do.strftime('%Y-%m-%dT00:00:00'), para, metoda))
    r = urllib.request.Request('https://www.ceps.cz/_layouts/CepsData.asmx', t.encode(), {**UA, 'Content-Type': 'text/xml; charset=utf-8', 'SOAPAction': '"https://www.ceps.cz/CepsData/%s"' % metoda})
    s = urllib.request.urlopen(r, timeout=25).read().decode('utf-8')
    return {int(datetime.fromisoformat(d).timestamp()): {k: float(v) for k, v in re.findall(r'(value\d+)="([-\d.]+)"', x)} for d, x in re.findall(r'<item date="([^"]+)"([^/]*)/>', s)}


def smard(od, do):
    u = 'https://www.smard.de/app/chart_data/261/DE/'
    j = lambda p: json.load(urllib.request.urlopen(urllib.request.Request(u + p, headers=UA), timeout=20))
    t = [x for x in j('index_quarterhour.json')['timestamps'] if (od - 8 * 86400) * 1000 < x < do * 1000]
    return {a // 1000: b for x in t for a, b in j('261_DE_quarterhour_%d.json' % x)['series'] if b is not None and od * 1000 <= a < do * 1000}


def main():
    snimek, cil = ('--snimek' in sys.argv), [a for a in sys.argv[1:] if not a.startswith('--')][0]
    dnes = datetime.now(PRAHA).replace(hour=0, minute=0, second=0, microsecond=0)
    od, do = dnes - timedelta(days=1), dnes + timedelta(days=1)
    with ThreadPoolExecutor(4) as ex:
        f = [ex.submit(ceps, 'Generation', od, do, '<para1>all</para1>'), ex.submit(ceps, 'Load', od, do), ex.submit(ceps, 'CrossborderPowerFlows', od, do), ex.submit(smard, int(od.timestamp()), int(do.timestamp()))]
        g, l, t = (x.result() for x in f[:3])
        try:
            c = f[3].result()
        except Exception as e:                                   # bez ceny se portál obejde
            print('cena:', e, file=sys.stderr)
            c = {}
    zac, kon = int(od.timestamp()), min(max(g), max(l), max(t))
    casy = range(zac, kon + 1, CTVRT)
    def r(zdroj, *k):
        o, p = [], 0
        for x in casy:
            if x in zdroj and all(q in zdroj[x] for q in k):
                p = round(sum(zdroj[x][q] for q in k))
            o.append(p)
        return o
    o = {'od': zac, 'krok': CTVRT, 'n': len(casy), 'stazeno': int(datetime.now().timestamp()),
         'rady': {'jadro': r(g, 'value3'), 'uhli': r(g, 'value1'), 'plyn': r(g, 'value2'), 'voda': r(g, 'value4', 'value5'), 'slunce': r(g, 'value9'), 'vitr': r(g, 'value8'), 'ostatni': r(g, 'value6', 'value7')},
         'spotreba': r(l, 'value1'), 'saldo': r(t, 'value11'), 'toky': {'de': r(t, 'value7', 'value9'), 'pl': r(t, 'value1'), 'sk': r(t, 'value3'), 'at': r(t, 'value5')}, 'cena': [c.get(x) for x in casy]}
    if o['n'] < 2 or sum(o['rady']['jadro']) <= 0:
        raise SystemExit('Neúplná data, soubor nechávám beze změny.')
    txt = json.dumps(o, separators=(',', ':'))
    if snimek:
        txt = '// Snímek živých dat, generuje nastroje/zive.py --snimek. Výroba, spotřeba a toky: ČEPS. Cena: Bundesnetzagentur | SMARD.de, CC BY 4.0.\nwindow.JE_ZIVE = ' + txt + ';\n'
    d = os.path.dirname(os.path.abspath(cil))
    h, tmp = tempfile.mkstemp(dir=d)
    with os.fdopen(h, 'w', encoding='utf-8') as x:
        x.write(txt)
    os.chmod(tmp, 0o644)
    os.replace(tmp, cil)
    print(len(casy), 'čtvrthodin, poslední', datetime.fromtimestamp(kon, PRAHA).strftime('%d. %m. %H.%M'), '| výroba', sum(v[-1] for v in o['rady'].values()), 'MW, cena', o['cena'][-1])


main()
