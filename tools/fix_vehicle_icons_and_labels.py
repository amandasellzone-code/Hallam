#!/usr/bin/env python3
"""Derniere passe anti-vehicule sur le front React.

1. Remplace l'icone lucide `Car` (silhouette de voiture) par une icone produit
   neutre : Package / ListChecks / Building2 / ClipboardList.
   `Car` est retire des imports lucide des 5 fichiers concernes.

2. Purge les derniers libelles metier vehicule :
   - placeholder de categorie "SUV, Sedan, EV..." -> categories produit
   - textes par defaut "dealership visibility campaign" -> "merchant ..."
   - "dealer credibility" -> "merchant credibility"
   - i18n fr.json / es.json : "Examiner le vehicule" / "Revisar vehiculo"

Chaque remplacement doit avoir le nombre d'occurrences attendu, sinon abandon
avant toute ecriture.
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(r"C:\Users\Tresor\Documents\hallam")

# (chemin relatif, ancien, nouveau, nombre d'occurrences attendu)
EDITS: list[tuple[str, str, str, int]] = [
    # ---- AppLayout : icone de navigation "Product Stock" -------------------
    (
        "frontend/src/components/AppLayout.tsx",
        "  Car,\n",
        "  Package,\n",
        1,
    ),
    (
        "frontend/src/components/AppLayout.tsx",
        "{ label: 'Product Stock', icon: Car,",
        "{ label: 'Product Stock', icon: Package,",
        1,
    ),
    # ---- AdminSettingsPages : section "Partner Operations" -----------------
    (
        "frontend/src/features/admin/pages/AdminSettingsPages.tsx",
        "Award, Bell, BookOpen, Car, CheckCircle,",
        "Award, Bell, BookOpen, Building2, CheckCircle,",
        1,
    ),
    (
        "frontend/src/features/admin/pages/AdminSettingsPages.tsx",
        '<Car size={16} className="text-[var(--accent-primary)]" /> Partner Operations',
        '<Building2 size={16} className="text-[var(--accent-primary)]" /> Partner Operations',
        1,
    ),
    (
        "frontend/src/features/admin/pages/AdminSettingsPages.tsx",
        'icon={<Car size={14} />}',
        'icon={<Building2 size={14} />}',
        1,
    ),
    (
        "frontend/src/features/admin/pages/AdminSettingsPages.tsx",
        "Launch each dealership visibility campaign in strict sequence.",
        "Launch each merchant visibility campaign in strict sequence.",
        1,
    ),
    (
        "frontend/src/features/admin/pages/AdminSettingsPages.tsx",
        "Launch the next available dealership visibility campaign.",
        "Launch the next available merchant visibility campaign.",
        1,
    ),
    # ---- AdminManagementPages : priorite de listing + modele de sequence ----
    (
        "frontend/src/features/admin/pages/AdminManagementPages.tsx",
        "  Car,\n",
        "  Package,\n  ListChecks,\n",
        1,
    ),
    (
        "frontend/src/features/admin/pages/AdminManagementPages.tsx",
        '<Car size={16} className="text-[var(--accent-primary)]" /> Assign Priority Listing',
        '<Package size={16} className="text-[var(--accent-primary)]" /> Assign Priority Listing',
        1,
    ),
    (
        "frontend/src/features/admin/pages/AdminManagementPages.tsx",
        '<Car size={18} className="mt-0.5 text-[#0066ff]" />',
        '<ListChecks size={18} className="mt-0.5 text-[#0066ff]" />',
        1,
    ),
    (
        "frontend/src/features/admin/pages/AdminManagementPages.tsx",
        'placeholder="SUV, Sedan, EV..."',
        'placeholder="Electronics, Home, Fashion..."',
        1,
    ),
    # ---- DashboardPage : tuiles + bouton du Centre de Taches ---------------
    (
        "frontend/src/features/dashboard/pages/DashboardPage.tsx",
        "  Car,\n",
        "  ListChecks,\n",
        1,
    ),
    (
        "frontend/src/features/dashboard/pages/DashboardPage.tsx",
        "icon={Car}",
        "icon={ListChecks}",
        1,
    ),
    (
        "frontend/src/features/dashboard/pages/DashboardPage.tsx",
        "<Car size={15} /> {t('dashOpenCampaignCenter')}",
        "<ListChecks size={15} /> {t('dashOpenCampaignCenter')}",
        1,
    ),
    # ---- FormsPages : bandeau "Review participation details" ---------------
    (
        "frontend/src/features/forms/pages/FormsPages.tsx",
        "import { Car, CheckCircle, ClipboardList,",
        "import { CheckCircle, ClipboardList,",
        1,
    ),
    (
        "frontend/src/features/forms/pages/FormsPages.tsx",
        '<Car className="mt-0.5 text-[#ffd700]" size={20} />',
        '<ClipboardList className="mt-0.5 text-[#ffd700]" size={20} />',
        1,
    ),
    # ---- legal-content : "dealer credibility" ------------------------------
    (
        "frontend/src/features/legal/services/legal-content.ts",
        "improve dealer credibility, visibility, and buyer confidence",
        "improve merchant credibility, visibility, and buyer confidence",
        1,
    ),
    # ---- i18n : libelle du bouton de revue ---------------------------------
    (
        "frontend/src/i18n/locales/fr.json",
        '"buyNow": "Examiner le vehicule"',
        '"buyNow": "Examiner la campagne"',
        1,
    ),
    (
        "frontend/src/i18n/locales/es.json",
        '"buyNow": "Revisar vehiculo"',
        '"buyNow": "Revisar campana"',
        1,
    ),
]


def main() -> int:
    cache: dict[str, str] = {}

    for relative, old, new, expected in EDITS:
        path = ROOT / relative
        if relative not in cache:
            if not path.exists():
                print(f"Fichier introuvable : {relative}", file=sys.stderr)
                return 1
            cache[relative] = path.read_text(encoding="utf-8")
        text = cache[relative]
        count = text.count(old)
        if count != expected:
            print(
                f"{relative}: occurrence x{count} (attendu {expected}) pour {old[:60]!r}",
                file=sys.stderr,
            )
            return 1
        cache[relative] = text.replace(old, new)

    for relative, text in cache.items():
        (ROOT / relative).write_text(text, encoding="utf-8", newline="")

    print(f"{len(EDITS)} remplacements appliques sur {len(cache)} fichier(s)")
    for relative in cache:
        print(f"  - {relative}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
