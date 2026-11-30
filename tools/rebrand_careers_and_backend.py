#!/usr/bin/env python
"""Fin du passage de marque Marketflow -> Hallam (pages carriere, back) et
correction des liens profonds de la plateforme.

La racine du site sert la vitrine ; l'application React est servie par
/app.html (son routeur interne reste un routeur « hash »). Les liens
profonds /#/route deviennent donc /app.html#/route.
"""
from __future__ import annotations

import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONT = os.path.join(ROOT, "frontend", "src", "features", "careers")
BACK = os.path.join(ROOT, "backend", "src")

FRONT_EDITS = [
    ("SiteEditorial.tsx", "href={home ? '/#/login' :", "href={home ? '/app.html#/login' :"),
    ("SiteEditorial.tsx", "<span>MARKETFLOW / {home ? 'OVERVIEW' : 'CAREERS'}</span>", "<span>HALLAM / {home ? 'OVERVIEW' : 'CAREERS'}</span>"),
    ("SiteEditorial.tsx", "<p>MARKETFLOW · CONTACT</p>", "<p>HALLAM · CONTACT</p>"),
    ("SiteEditorial.tsx", '<p className="mf-eyebrow">MARKETFLOW</p>', '<p className="mf-eyebrow">HALLAM</p>'),
    ("CareersPages.tsx", "MARKETFLOW · RECRUITMENT", "HALLAM · RECRUITMENT"),
    ("CareersPages.tsx", "https://www.marketflowing.com${path}", "https://www.hallam.services${path}"),
    ("CareersPages.tsx", "hr@marketflowing.com", "hr@hallam.services"),
    ("CandidateTrainingPage.tsx", "> MARKETFLOW</p>", "> HALLAM</p>"),
    ("CandidateTrainingPage.tsx", "mailto:hr@marketflowing.com", "mailto:hr@hallam.services"),
    ("site-content.tsx", "MARKETFLOW · AUTOMOTIVE & PEOPLE", "HALLAM · AUTOMOTIVE & PEOPLE"),
    ("site-content.tsx", "MARKETFLOW · AUTOMOBILE & TALENTS", "HALLAM · AUTOMOBILE & TALENTS"),
    ("site-content.tsx", "CAREERS AT MARKETFLOW", "CAREERS AT HALLAM"),
    ("site-content.tsx", "CARRIÈRES CHEZ MARKETFLOW", "CARRIÈRES CHEZ HALLAM"),
    ("site-content.tsx", "hr@marketflowing.com", "hr@hallam.services"),
]

BACK_EDITS = [
    ("auth/auth.service.ts", "`/#/verify-email?token=${verifyToken}`", "`/app.html/#/verify-email?token=${verifyToken}`"),
    ("auth/auth.service.ts", "`/#/verify-email?token=${token}`", "`/app.html/#/verify-email?token=${token}`"),
    ("auth/auth.service.ts", "`/#/password-change/confirm?token=${changeToken}`", "`/app.html/#/password-change/confirm?token=${changeToken}`"),
    ("auth/auth.service.ts", "`/#/password-change/confirm?token=${resetToken}`", "`/app.html/#/password-change/confirm?token=${resetToken}`"),
    ("forms/careers.service.ts", "${site}/#/admin/forms", "${site}/app.html/#/admin/forms"),
    ("forms/careers.service.ts", "${site}/#/forms/candidate-rater/status", "${site}/app.html/#/forms/candidate-rater/status"),
]


def apply(base, edits, label):
    total = 0
    missed = []
    for rel, old, new in edits:
        path = os.path.join(base, rel.replace("/", os.sep))
        if not os.path.exists(path):
            missed.append((rel, "fichier absent"))
            continue
        with io.open(path, encoding="utf-8") as fh:
            txt = fh.read()
        if old not in txt:
            missed.append((rel, old[:60]))
            continue
        n = txt.count(old)
        with io.open(path, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(txt.replace(old, new))
        total += n
    print("  %s : %d remplacement(s)" % (label, total))
    for rel, why in missed:
        print("    ! %s : %s" % (rel, why))


def main() -> int:
    print("== front (pages carriere) ==")
    apply(FRONT, FRONT_EDITS, "carrieres")
    print("== back (liens profonds) ==")
    apply(BACK, BACK_EDITS, "backend")

    print("== controles ==")
    problems = []
    for base in (FRONT, BACK):
        for dirpath, _dirs, files in os.walk(base):
            for name in files:
                if not name.endswith((".tsx", ".ts")):
                    continue
                p = os.path.join(dirpath, name)
                with io.open(p, encoding="utf-8", errors="replace") as fh:
                    txt = fh.read()
                for needle in ("'/#/", "`/#/", "MARKETFLOW", "marketflowing.com"):
                    if needle in txt:
                        problems.append("%s : %s" % (os.path.relpath(p, ROOT), needle))
    for p in problems:
        print("  [KO ] %s" % p)
    if problems:
        return 1
    print("  [OK ] plus aucune marque Marketflow ni lien profond en hash nu")
    return 0


if __name__ == "__main__":
    sys.exit(main())
