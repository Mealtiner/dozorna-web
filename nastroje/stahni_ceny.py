#!/usr/bin/env python3
"""Ceny denního trhu pro Česko ze SMARD.de (Bundesnetzagentur, CC BY 4.0) → ceny-smard.json.

Použití: python3 -I nastroje/stahni_ceny.py 2026-12-01 30 podklady/trh/ceny-smard.json
Výstup: {"od", "dni", "hodina": [...], "ctvrt": [...]} v EUR/MWh, čas středoevropský.
"""
import json, sys, urllib.request
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
URL, FILTR = 'https://www.smard.de/app/chart_data', 261      # 261 = velkoobchodní cena Tschechien


def nacti(cesta):
    with urllib.request.urlopen(urllib.request.Request(URL + cesta, headers={'User-Agent': 'Mozilla/5.0'}), timeout=25) as r:
        return json.load(r)


def rada(krok, od, do):
    tydny = [t for t in nacti('/%d/DE/index_%s.json' % (FILTR, krok))['timestamps'] if od - 8 * 864e5 < t < do]
    h = {a: b for t in tydny for a, b in nacti('/%d/DE/%d_DE_%s_%d.json' % (FILTR, FILTR, krok, t))['series'] if b is not None and od <= a < do}
    return [h[k] for k in sorted(h)]


def main(den, dni, vystup):
    z = datetime.fromisoformat(den).replace(tzinfo=ZoneInfo('Europe/Prague'))
    od, do = z.timestamp() * 1000, (z + timedelta(days=int(dni))).timestamp() * 1000
    o = {'od': den, 'dni': int(dni), 'hodina': rada('hour', od, do), 'ctvrt': rada('quarterhour', od, do)}
    json.dump(o, open(vystup, 'w'))
    print(len(o['hodina']), 'hodin,', len(o['ctvrt']), 'čtvrthodin')


main(*sys.argv[1:4])
