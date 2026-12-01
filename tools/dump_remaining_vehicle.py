"""Detail des occurrences restantes du vocabulaire vehicule dans le front."""
import io
import os
import re

ROOT = r"C:\Users\Tresor\Documents\hallam\frontend\src"
SEP = chr(92)

FILES = [
    "features/admin/pages/AdminSettingsPages.tsx",
    "features/legal/services/legal-content.ts",
    "features/content/pages/ContentPages.tsx",
    "features/careers/site-content.tsx",
    "features/auth/pages/AuthPages.tsx",
    "data/store.ts",
    "App.tsx",
    "features/admin/pages/AdminFormsPage.tsx",
    "features/forms/pages/FormsPages.tsx",
    "features/trades/pages/TradesPage.tsx",
    "features/admin/pages/AdminReferralsPage.tsx",
    "components/AppLayout.tsx",
    "lib/analytics.ts",
    "services/media-url.ts",
    "features/wallet/components/AdminUserFinancePanel.tsx",
    "features/settings/SettingsPage.tsx",
    "features/records/pages/RecordsPage.tsx",
    "features/careers/CandidateTrainingPage.tsx",
    "features/careers/CareersPages.tsx",
]

PAT = re.compile(r"\b(vehicle|vehicles|promoter|promoters|dealership|dealerships|dealer|dealers|automotive|cars?)\b", re.I)

for rel in FILES:
    path = os.path.join(ROOT, rel.replace("/", SEP))
    if not os.path.exists(path):
        continue
    with io.open(path, encoding="utf-8", errors="replace") as fh:
        lines = fh.read().split("\n")
    hits = [(i + 1, line) for i, line in enumerate(lines) if PAT.search(line)]
    if not hits:
        continue
    print("=" * 78)
    print("%s  (%d ligne(s))" % (rel, len(hits)))
    for number, line in hits:
        print("  %4d | %s" % (number, line.strip()[:185]))
