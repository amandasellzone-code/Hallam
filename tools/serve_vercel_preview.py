#!/usr/bin/env python
"""Serveur local qui reproduit les regles de routage de vercel.json.

Utile pour verifier le comportement du deploiement avant de le pousser :
  - /            -> dist/index.html   (vitrine, page de reference)
  - /creative-agency, /showcase -> dist/landing.html
  - fichiers statiques -> servis tels quels
  - tout le reste -> dist/app.html   (application React Hallam Station)
"""
from __future__ import annotations

import os
import posixpath
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "frontend", "dist")

ALIASES = {
    "/creative-agency": "/landing.html",
    "/creative-agency/": "/landing.html",
    "/showcase": "/landing.html",
    "/receiptlab": "/receiptlab/index.html",
}


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        clean = path.split("?", 1)[0].split("#", 1)[0]
        clean = posixpath.normpath(clean)
        parts = [p for p in clean.split("/") if p]

        if clean in ALIASES:
            parts = [p for p in ALIASES[clean].split("/") if p]
        elif not parts:
            parts = ["index.html"]
        elif parts[0] == "receiptlab":
            parts = ["receiptlab", "index.html"]
        else:
            candidate = os.path.join(DIST, *parts)
            if os.path.isdir(candidate):
                parts = parts + ["index.html"]
            elif not os.path.isfile(candidate):
                # regle catch-all de vercel.json -> application React
                parts = ["app.html"]

        return os.path.join(DIST, *parts)

    def log_message(self, fmt: str, *args) -> None:
        sys.stderr.write("[serveur] %s %s\n" % (self.address_string(), fmt % args))


def main() -> int:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8900
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print("routage Vercel simule sur http://127.0.0.1:%d (racine : %s)" % (port, DIST))
    server.serve_forever()
    return 0


if __name__ == "__main__":
    sys.exit(main())
