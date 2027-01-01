#!/usr/bin/env python3
"""Místní server pro složku web/ se stejnými hlavičkami jako ostrý web (čte web/_headers). Použití: python3 nastroje/server_webu.py [port]"""
import http.server, os, sys
KDE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')


class S(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=KDE, **k)

    def end_headers(self):
        blok = open(os.path.join(KDE, '_headers'), encoding='utf-8').read().split('/*\n', 1)[1]
        for r in blok.split('\n'):
            if not r.startswith('  '):
                break
            n, h = r.strip().split(': ', 1)
            self.send_header(n, h)
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def send_error(self, kod, *a, **k):
        if kod != 404:
            return super().send_error(kod, *a, **k)
        t = open(os.path.join(KDE, '404.html'), 'rb').read()
        self.send_response(404)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(t)))
        self.end_headers()
        self.wfile.write(t)


http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8792), S).serve_forever()
