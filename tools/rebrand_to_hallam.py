#!/usr/bin/env python
"""Remplace la marque Marketflow par Hallam dans le front et corrige les liens
profonds de la plateforme.

  - logo / texte de marque -> logo vectoriel Hallam
  - liens /#/route -> /app.html#/route (la racine sert desormais la vitrine,
    l'application reste servie par app.html)
"""
from __future__ import annotations

import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "frontend", "src")

LOGO = "/images/hallam-logo.svg"

# (fichier, ancien, nouveau)
EDITS = [
    # -- liens profonds : la racine sert la vitrine, l'app est sur app.html ----
    ("features/careers/SiteEditorial.tsx", "href='/#/login'", "href='/app.html#/login'"),
    ("features/careers/SiteEditorial.tsx", 'href="/#/login"', 'href="/app.html#/login"'),
    ("features/careers/SiteEditorial.tsx", "mailto:hr@marketflowing.com", "mailto:hr@hallam.services"),
    ("features/careers/CareersPages.tsx", 'href="/#/login"', 'href="/app.html#/login"'),
    ("features/careers/CareersPages.tsx", 'href="/#/register"', 'href="/app.html#/register"'),
    ("features/careers/CareersPages.tsx", 'href="/#/terms-of-service"', 'href="/app.html#/terms-of-service"'),
    (
        "features/careers/CareersPages.tsx",
        'href="/#/forms/candidate-rater/status"',
        'href="/app.html#/forms/candidate-rater/status"',
    ),
    (
        "features/admin/pages/AdminReferralsPage.tsx",
        "window.open(`/#/receipt?${params.toString()}`",
        "window.open(`/app.html#/receipt?${params.toString()}`",
    ),
    # -- logo et texte de marque ------------------------------------------------
    ("features/forms/pages/FormsPages.tsx", 'src="/images/marketflow-logo.png"', 'src="%s"' % LOGO),
    ("features/forms/pages/FormsPages.tsx", 'alt="Marketflow"', 'alt="Hallam"'),
    ("features/forms/pages/FormsPages.tsx", 'className="h-9 w-9 object-contain"', 'className="h-7 w-auto"'),
    (
        "features/forms/pages/FormsPages.tsx",
        '<span className="text-lg font-black tracking-tight">Market<span className="text-[#b46de0]">flow</span></span>',
        '<span className="text-lg font-black tracking-tight">Hallam</span>',
    ),
    ("features/careers/CareersPages.tsx", 'src="/images/marketflow-logo.png"', 'src="%s"' % LOGO),
    (
        "features/careers/CareersPages.tsx",
        '<a href="/" className="mf-brand" aria-label="Marketflow home">',
        '<a href="/" className="mf-brand" aria-label="Hallam home">',
    ),
    (
        "features/careers/CareersPages.tsx",
        "<span>Market<span className=\"mf-brand-accent\">flow</span></span>",
        "<span>Hallam</span>",
    ),
    ("features/careers/CareersPages.tsx", "MARKETFLOW / {home ? 'OVERVIEW' : 'CAREERS'}", "HALLAM / {home ? 'OVERVIEW' : 'CAREERS'}"),
    ("features/careers/CareersPages.tsx", "© {new Date().getFullYear()} Marketflow", "© {new Date().getFullYear()} Hallam"),
    ("features/careers/CareersPages.tsx", "mailto:hr@marketflowing.com", "mailto:hr@hallam.services"),
    (
        "features/content/pages/ContentPages.tsx",
        'src="/images/marketflow-logo.png"',
        'src="%s"' % LOGO,
    ),
    ("features/content/pages/ContentPages.tsx", 'alt="Marketflow Support"', 'alt="Hallam"'),
    (
        "features/content/pages/ContentPages.tsx",
        'className="w-14 h-14 mx-auto mb-3 drop-shadow-[0_0_15px_rgba(200,164,92,0.3)]"',
        'className="h-10 w-auto mx-auto mb-3 drop-shadow-[0_0_15px_rgba(200,164,92,0.3)]"',
    ),
    # -- ecrans d'authentification ------------------------------------------------
    ("features/auth/pages/AuthPages.tsx", 'src="/images/marketflow-logo.png"', 'src="%s"' % LOGO),
    ("features/auth/pages/AuthPages.tsx", 'alt="Marketflow"', 'alt="Hallam"'),
    (
        "features/auth/pages/AuthPages.tsx",
        'className="w-16 h-16 object-contain drop-shadow-[0_0_28px_rgba(228,196,103,0.45)]"',
        'className="h-12 w-auto drop-shadow-[0_0_28px_rgba(228,196,103,0.45)]"',
    ),
    (
        "features/auth/pages/AuthPages.tsx",
        'className="w-5 h-5 object-contain"',
        'className="h-4 w-auto"',
    ),
    (
        "features/auth/pages/AuthPages.tsx",
        'className="w-20 h-20 mx-auto mb-5 drop-shadow-[0_0_30px_rgba(228,196,103,0.42)]"',
        'className="h-14 w-auto mx-auto mb-5 drop-shadow-[0_0_30px_rgba(228,196,103,0.42)]"',
    ),
    (
        "features/auth/pages/AuthPages.tsx",
        'className="w-14 h-14 mx-auto mb-3 drop-shadow-[0_0_15px_rgba(200,164,92,0.4)]"',
        'className="h-10 w-auto mx-auto mb-3 drop-shadow-[0_0_15px_rgba(200,164,92,0.4)]"',
    ),
    (
        "features/auth/pages/AuthPages.tsx",
        'className="w-16 h-16 mx-auto mb-4 drop-shadow-[0_0_30px_rgba(228,196,103,0.42)]"',
        'className="h-12 w-auto mx-auto mb-4 drop-shadow-[0_0_30px_rgba(228,196,103,0.42)]"',
    ),
    (
        "features/auth/pages/AuthPages.tsx",
        '<span className="text-4xl font-black tracking-tight gold-text-gradient">Marketflow</span>',
        '<span className="text-4xl font-black tracking-tight gold-text-gradient">Hallam</span>',
    ),
    (
        "features/auth/pages/AuthPages.tsx",
        '<span className="font-bold gold-text-gradient">Marketflow</span>',
        '<span className="font-bold gold-text-gradient">Hallam</span>',
    ),
    (
        "features/admin/pages/AdminManagementPages.tsx",
        "'/images/marketflow-logo.png'",
        "'%s'" % LOGO,
    ),
]


def main() -> int:
    touched = {}
    missed = []
    for rel, old, new in EDITS:
        path = os.path.join(SRC, rel.replace("/", os.sep))
        if not os.path.exists(path):
            missed.append((rel, "fichier absent"))
            continue
        with io.open(path, encoding="utf-8") as fh:
            txt = fh.read()
        if old not in txt:
            missed.append((rel, old[:70]))
            continue
        count = txt.count(old)
        txt = txt.replace(old, new)
        with io.open(path, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(txt)
        touched.setdefault(rel, 0)
        touched[rel] += count

    for rel, n in sorted(touched.items()):
        print("  + %-52s %d remplacement(s)" % (rel, n))
    if missed:
        print("\n  motifs non trouves :")
        for rel, why in missed:
            print("    - %s : %s" % (rel, why))

    # controle final : plus aucune reference au logo Marketflow
    left = []
    for dirpath, _dirs, files in os.walk(SRC):
        for name in files:
            if not name.endswith((".tsx", ".ts")):
                continue
            p = os.path.join(dirpath, name)
            with io.open(p, encoding="utf-8", errors="replace") as fh:
                txt = fh.read()
            if "marketflow-logo" in txt:
                left.append(os.path.relpath(p, SRC))
    if left:
        print("  [KO ] logo Marketflow encore present : %s" % left)
        return 1
    print("  [OK ] plus aucune reference au logo Marketflow dans le front")
    return 0


if __name__ == "__main__":
    sys.exit(main())
