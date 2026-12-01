"""Reecriture du vocabulaire vehicule -> produits/partner dans le front React.

Regles :
- les chaines affichees a l'utilisateur sont reecrites ;
- les identifiants techniques persists (cles de settings `promoters`,
  `form_type` `payslip-cars`, champ `ownCar`, slug `/careers/dealership-promoter`,
  evenements analytics deja stockes) sont conserves ;
- les fins de ligne d'origine sont preservees.
"""
import io
import os
import re
import sys

ROOT = r"C:\Users\Tresor\Documents\hallam\frontend\src"
SEP = chr(92)

# ── remplacements exacts, par fichier ────────────────────────────────────────
EXACT = {
    "features/admin/pages/AdminSettingsPages.tsx": [
        ("`Promoter ${index + 1}`", "`Partner ${index + 1}`"),
        ("Top promoter card", "Top partner card"),
        ("Last Week Top Promoters page", "Last Week Top Partners page"),
        ("Promoter Program", "Partner Program"),
        ("`Promoter Level ${level}`", "`Partner Level ${level}`"),
        ("Select how each promoter level earns after a completed visibility campaign.",
         "Select how each partner level earns after a completed data task."),
        ("Edit promoter eligibility, campaign capacity, daily resets, and normal campaign balance usage.",
         "Edit partner eligibility, task capacity, daily resets, and normal task balance usage."),
        ("This video plays in the dashboard dealer-suite panel.",
         "This video plays in the dashboard partner panel."),
        ("<Car size={16} className=\"text-[var(--accent-primary)]\" /> Dealer Operations",
         "<Car size={16} className=\"text-[var(--accent-primary)]\" /> Partner Operations"),
        ("These values describe the active promoter campaign program.",
         "These values describe the active partner task program."),
        ("Structured dealership visibility campaigns and promoter operations",
         "Structured product data tasks and partner operations"),
    ],
    "features/content/pages/ContentPages.tsx": [
        ("`Promoter ${index + 1}`", "`Partner ${index + 1}`"),
    ],
    "features/admin/pages/AdminReferralsPage.tsx": [
        ("`Promoter Level ${level}`", "`Partner Level ${level}`"),
        ("'Demo Dealer'", "'Demo Merchant'"),
    ],
    "features/wallet/components/AdminUserFinancePanel.tsx": [
        ("Open My Promoter Reviews and complete your dealership visibility evaluation sequence when ready.",
         "Open My Data Tasks and complete your product data task sequence when ready."),
    ],
    "features/settings/SettingsPage.tsx": [
        ("complete KYC, evaluate dealerships, complete promoter reviews, and track account results.",
         "complete KYC, evaluate merchants, complete product data tasks, and track account results."),
    ],
    "components/AppLayout.tsx": [
        ("{ label: 'Car Stock', icon: Car, path: '/stock', badge: { text: '5,000', gold: true } },",
         "{ label: 'Product Stock', icon: Car, path: '/stock', badge: { text: '5,000', gold: true } },"),
        ("placeholder=\"Search cars, clients...\"", "placeholder=\"Search products, clients...\""),
    ],
    "features/records/pages/RecordsPage.tsx": [
        ("{ label: 'Cars.com', mark: 'C', color: '#0047b3' },",
         "{ label: 'Hallam Agency', mark: 'H', color: '#0047b3' },"),
        ("category: item.category || 'Car',", "category: item.category || 'PRODUCTS',"),
    ],
    "features/trades/pages/TradesPage.tsx": [
        ("category: item.category || 'Car',", "category: item.category || 'PRODUCTS',"),
        ("category: order.category || 'Car',", "category: order.category || 'PRODUCTS',"),
        ("/complete your current|active promoter review|starting another review|current vehicle promotion/i",
         "/complete your current|active data task|starting another review|current product task/i"),
    ],
    "App.tsx": [
        ("{ id: 'trades', label: 'Promoter Reviews', icon: TrendingUp },",
         "{ id: 'trades', label: 'Data Tasks', icon: TrendingUp },"),
        ("'Demo Dealer'", "'Demo Merchant'"),
        (">Digital Car Dealers<", ">Digital Merchant Network<"),
    ],
    "features/admin/pages/AdminFormsPage.tsx": [
        ("Review Payslip Cars and Candidate Rater submissions from Hallam Station forms.",
         "Review Payslip Partners and Candidate Rater submissions from Hallam Station forms."),
        ("<option value=\"payslip-cars\">Payslip Cars</option>",
         "<option value=\"payslip-cars\">Payslip Partners</option>"),
        ("These names feed the Payslip Cars public form.",
         "These names feed the Payslip Partners public form."),
        ("<h2 className=\"text-lg font-black\">Payslip Cars settings</h2>",
         "<h2 className=\"text-lg font-black\">Payslip Partners settings</h2>"),
        ("return value === 'payslip-cars' ? 'Payslip Cars' : 'Candidate Rater';",
         "return value === 'payslip-cars' ? 'Payslip Partners' : 'Candidate Rater';"),
    ],
    "features/forms/pages/FormsPages.tsx": [
        ("title=\"Cars.com Review Participation\"", "title=\"Hallam Station Data Partner Participation\""),
        ("<Select label=\"Own a car?\"", "<Select label=\"Working as a merchant partner?\""),
    ],
    "features/careers/CandidateTrainingPage.tsx": [
        ("t('Vehicles in an automotive showroom', 'Véhicules dans un showroom automobile')",
         "t('Products in a showroom', 'Produits dans un showroom')"),
    ],
    "features/careers/CareersPages.tsx": [
        ("t('Dealer promotion & careers', 'Promotion automobile et carrières')",
         "t('Partner promotion & careers', 'Promotion partenaires et carrières')"),
    ],
    "lib/analytics.ts": [
        ("'Car Order Viewed', { order_id: tradeId, car_order_title: tradeTitle }",
         "'Product Order Viewed', { order_id: tradeId, product_order_title: tradeTitle }"),
        ("'Car Order Bought', { order_id: tradeId, car_order_title: tradeTitle, amount, lots }",
         "'Product Order Bought', { order_id: tradeId, product_order_title: tradeTitle, amount, lots }"),
        ("'Car Promotion Completed'", "'Product Task Completed'"),
    ],
    "services/media-url.ts": [
        (" * The native bundle ships the application shell only: the vehicle photo\n * library weighs more than 200 MB, which exceeds the Google Play bundle limit\n * and would make the install enormous. On native the photos are therefore\n * streamed from the web origin, where they are already deployed.",
         " * The native bundle ships the application shell only: the legacy media\n * library weighs more than 200 MB, which exceeds the Google Play bundle limit\n * and would make the install enormous. On native the files are therefore\n * streamed from the web origin, where they are already deployed. The product\n * catalogue images are already served over HTTPS from the agency domain."),
    ],
    "data/store.ts": [
        ("`${rule.sequenceSize} vehicle campaigns per sequence`", "`${rule.sequenceSize} product data tasks per sequence`"),
        ("`${rule.sequenceSize} vehicle visibility campaigns per sequence`", "`${rule.sequenceSize} product data tasks per sequence`"),
        ("id: 'dem-004', title: 'Automotive Accessories', clientName: 'Prestige Motors',",
         "id: 'dem-004', title: 'Premium Accessories', clientName: 'Hallam Agency',"),
        ("description: 'Premium car accessories for dealership upgrade.',",
         "description: 'Premium accessories for merchant catalog upgrade.',"),
        ("category: 'Automotive', possibleMargin: 38,", "category: 'ACCESSORIES', possibleMargin: 38,"),
        ("description: 'Complete a $10,000 vehicle campaign'", "description: 'Complete a $10,000 product data task'"),
        ("// Calculate profit for the car order model:", "// Calculate profit for the product order model:"),
        ("// Net Result = campaign value * configured promoter rate or fixed campaign amount.",
         "// Net Result = task value * configured partner rate or fixed task amount."),
    ],
}

# ── remplacements par expression, par fichier ─────────────────────────────────
EXACT["features/auth/pages/AuthPages.tsx"] = [
    (".filter(car => car.demand.vipRequired >= 3 || /Bentley|Rolls-Royce|Ferrari|Lamborghini|McLaren|Porsche|Mercedes/i.test(car.demand.title))",
     ".filter(product => product.demand.vipRequired >= 2 || ['WATCHES', 'JEWELRIES'].includes(String(product.demand.category || '').toUpperCase()))"),
    (".filter((car, index, items) => {", ".filter((product, index, items) => {"),
    ("const modelKey = car.demand.title.replace(/\\s+Lot\\s+\\d+$/i, '').replace(/^\\d+\\s+/, '');",
     "const modelKey = product.demand.title.replace(/\\s+DrivePoint\\s+\\d+$/i, '').replace(/^\\d+\\s+/, '');"),
    ('alt="Luxury digital car dealer showroom with a tech executive presenting a futuristic vehicle"',
     'alt="Hallam Station partner workspace with a merchant product catalogue"'),
    ('alt="Hallam Station car desk preview"', 'alt="Hallam Station partner desk preview"'),
]

# ── legal-content.ts : reecriture par expressions ───────────────────────────
LEGAL_RULES = [
    ("car dealerships", "merchants"),
    ("vehicle promoters", "partners"),
    ("Vehicle Promoters", "Partners"),
    ("promoter campaigns", "data tasks"),
    ("promoter campaign", "data task"),
    ("promoter reviews", "data tasks"),
    ("promoter review", "data task"),
    ("promoter level", "partner level"),
    ("promoter levels", "partner levels"),
    ("Promoter Campaign Model", "Data Task Model"),
    ("Promoter Levels and Limits", "Partner Levels and Limits"),
    ("promoter", "partner"),
    ("Promoter", "Partner"),
    ("dealership visibility", "merchant visibility"),
    ("dealership", "merchant"),
    ("Dealership", "Merchant"),
]

# ── site-content.tsx (carrieres + accueil) ───────────────────────────────────
SITE_EXACT = [
    ("['Accueil', 'homeEyebrow', 'Sur-titre', 'HALLAM · AUTOMOTIVE & PEOPLE', 'HALLAM · AUTOMOBILE & TALENTS'],",
     "['Accueil', 'homeEyebrow', 'Sur-titre', 'HALLAM · DATA & PEOPLE', 'HALLAM · DONNEES & TALENTS'],"),
    ("['Accueil', 'homeTitle', 'Titre principal', 'Automotive ambition.', 'L’automobile avance.'],",
     "['Accueil', 'homeTitle', 'Titre principal', 'Product ambition.', 'Le produit avance.'],"),
    ("Hallam Station brings together people with an interest in automotive promotion.",
     "Hallam Station brings together people with an interest in product data promotion."),
    ("['Activité', 'aboutTitle', 'Titre', 'Bring clarity to automotive promotion.', 'Donner du sens à la promotion automobile.'],",
     "['Activité', 'aboutTitle', 'Titre', 'Bring clarity to product data promotion.', 'Donner du sens à la promotion des données produit.'],"),
    ("Behind a vehicle is a story worth presenting clearly.",
     "Behind a product is a story worth presenting clearly."),
    ("['Activité', 'valueOneTitle', 'Pilier 1 — titre', 'Understand the vehicle.', 'Comprendre le véhicule.'],",
     "['Activité', 'valueOneTitle', 'Pilier 1 — titre', 'Understand the product.', 'Comprendre le produit.'],"),
    ("['Entreprise', 'companySignature', 'Signature', 'Automotive promotion. Professional communication. People who care.', 'Promotion automobile. Communication professionnelle. Talents engages'],",
     "['Entreprise', 'companySignature', 'Signature', 'Product data promotion. Professional communication. People who care.', 'Promotion de donnees produit. Communication professionnelle. Talents engages'],"),
    ("Hallam Station is a workspace focused on automotive promotion and professional communication.",
     "Hallam Station is a workspace focused on product data promotion and professional communication."),
    ("['Pied de page', 'footerBody', 'Signature', 'Automotive promotion. Human connections.', 'Promotion automobile. Relations humaines.'],",
     "['Pied de page', 'footerBody', 'Signature', 'Product data promotion. Human connections.', 'Promotion de donnees produit. Relations humaines.'],"),
]


def read_text(path):
    with io.open(path, "rb") as fh:
        raw = fh.read()
    newline = "\r\n" if b"\r\n" in raw else "\n"
    return raw.decode("utf-8"), newline


def write_text(path, text, newline):
    with io.open(path, "w", encoding="utf-8", newline="") as fh:
        fh.write(text.replace("\n", newline) if newline == "\r\n" else text)


def apply(path, pairs, label):
    full = os.path.join(ROOT, path.replace("/", SEP))
    text, newline = read_text(full)
    misses = []
    for old, new in pairs:
        if old not in text:
            misses.append(old[:90])
            continue
        text = text.replace(old, new)
    if misses:
        print("  %s : %d motif(s) introuvable(s)" % (path, len(misses)))
        for miss in misses:
            print("      " + miss)
        return None
    write_text(full, text, newline)
    print("  OK %-58s %d remplacement(s)" % (path, len(pairs)))
    return text


def main() -> int:
    print("--- remplacements exacts ---")
    failed = 0
    for path, pairs in EXACT.items():
        if apply(path, pairs, "exact") is None:
            failed += 1

    print("--- legal-content.ts (expressions) ---")
    full = os.path.join(ROOT, "features", "legal", "services", "legal-content.ts")
    text, newline = read_text(full)
    for pattern, replacement in LEGAL_RULES:
        text = re.sub(re.escape(pattern), replacement, text)
    write_text(full, text, newline)
    print("  OK features/legal/services/legal-content.ts")

    print("--- site-content.tsx ---")
    if apply("features/careers/site-content.tsx", SITE_EXACT, "exact") is None:
        failed += 1

    print()
    print("OK" if failed == 0 else "%d fichier(s) avec motif(s) introuvable(s)" % failed)
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
