"""Reecrit DashboardPage.tsx : le tableau de bord passe des vehicules aux produits."""
import io
import re
import sys

PATH = r"C:\Users\Tresor\Documents\hallam\frontend\src\features\dashboard\pages\DashboardPage.tsx"

BLOCKS = [
    # ── marquee des marques automobiles -> categories produits ────────────
    ("""const AUTOMOTIVE_BRANDS = [
  'acura', 'astonmartin', 'audi', 'bentley', 'bmw', 'cadillac', 'chevrolet',
  'ferrari', 'fiat', 'ford', 'honda', 'hyundai', 'infiniti', 'jeep', 'kia',
  'lamborghini', 'maserati', 'mazda', 'mini', 'mitsubishi', 'nissan', 'porsche', 'subaru',
  'toyota', 'volkswagen', 'volvo',
];""",
     """const DASHBOARD_PRODUCT_CATEGORIES = [
  'WATCHES',
  'JEWELRIES',
  'ELECTRONICS',
  'ACCESSORIES',
  'APPAREL',
  'FURNITURES',
  'SHOES',
];"""),

    # ── images de repli : des produits reels du catalogue ─────────────────
    ("""const DASHBOARD_CAR_FALLBACKS = [
  '/images/cars/rolls-royce-cullinan.jpg',
  '/images/cars/porsche-911-gt3.jpg',
  '/images/cars/mercedes-g63.jpg',
  '/images/cars/lamborghini-urus.jpg',
  '/images/cars/ferrari-sf90.jpg',
  '/images/cars/bentley-continental.jpg',
];""",
     """const DASHBOARD_PRODUCT_FALLBACKS = [
  'https://hallam-agency.com/static/products/69cd8c3953afc.jpg',
  'https://hallam-agency.com/static/products/69983aa6e4142.webp',
  'https://hallam-agency.com/static/products/67bc875963d7f.jpg',
  'https://hallam-agency.com/static/products/699845a60b746.webp',
  'https://hallam-agency.com/static/products/699847090d0d3.webp',
  'https://hallam-agency.com/static/products/6acaaced20649.jpg',
];"""),

    # ── priorites marque -> categorie ─────────────────────────────────────
    ("""const DASHBOARD_BRAND_PRIORITY = [
  'Bugatti',
  'Rolls-Royce',
  'Maybach',
  'Bentley',
  'Ferrari',
  'Lamborghini',
  'McLaren',
  'Lucid',
  'Cadillac',
  'Rivian',
  'Alpine',
  'Ceer',
  'Maserati',
  'Porsche',
  'Mercedes-Benz',
  'Land Rover',
  'BMW',
  'Audi',
];""",
     """const DASHBOARD_PREMIUM_CATEGORIES = ['WATCHES', 'JEWELRIES'];"""),

    # ── suppression des listes de marques et de vehicules ─────────────────
    ("""const DASHBOARD_PREMIUM_VEHICLE_IDS = [
  'cadillac-celestiq-2025',
  'ferrari-sf90xx-2024',
  'ferrari-daytona-2024',
  'lamborghini-temerario-2025',
  'lamborghini-revuelto-2024',
  'rolls-spectre-2024',
  'rolls-cullinan-2024',
  'bentley-batur-2024',
  'bentley-continental-2024',
  'lucid-sapphire-2024',
  'cadillac-escalade-iq-2025',
  'rivian-r2-2026',
  'rivian-r3-2026',
  'ceer-sports-2027',
  'ceer-luxury-2027',
  'alpine-a310-2026',
  'porsche-taycan-2025',
  'mercedes-amg-gt-2025',
  'maybach-eqs-2024',
];
const DASHBOARD_REJECTED_BRANDS = [
  'Seat',
  'Opel',
  'Volkswagen',
  'Smart',
  'Fiat',
  'Abarth',
  'Dacia',
  'Skoda',
  'Suzuki',
  'Daihatsu',
  'Isuzu',
];
const DASHBOARD_REJECTED_IMAGE_HINTS = [
  'seat-',
  'opel-',
  'vw-',
  'volkswagen-',
  'smart-',
  'fiat-',
  'abarth-',
  'dacia-',
  'skoda-',
  'isuzu-',
];

const DASHBOARD_PREMIUM_ID_SET = new Set(DASHBOARD_PREMIUM_VEHICLE_IDS);

function baseVehicleIdFromCarId(id: string) {
  return String(id || '')
    .replace(/-lot-\\d+.*$/i, '')
    .replace(/-seq-\\d+.*$/i, '');
}

function isDashboardPremiumCar(car: ReturnType<typeof getProductCatalog>[number]) {
  const title = String(car.demand.title || '');
  const image = String(car.demand.image || '').toLowerCase();
  const baseId = baseVehicleIdFromCarId(car.id);
  if (DASHBOARD_REJECTED_BRANDS.some((brand) => title.includes(brand))) return false;
  if (DASHBOARD_REJECTED_IMAGE_HINTS.some((hint) => image.includes(hint))) return false;
  if (DASHBOARD_PREMIUM_ID_SET.has(baseId)) return true;
  return (
    Number(car.demand.vipRequired || 0) >= 2
    && DASHBOARD_BRAND_PRIORITY.some((brand) => title.includes(brand))
  );
}

const DASHBOARD_BRAND_SORT_PRIORITY = [
  'Rolls-Royce',
  'Bugatti',
  'Ferrari',
  'Lamborghini',
  'Bentley',
  'Maybach',
  'Lucid',
  'Cadillac',
  'Rivian',
  'Ceer',
  'Alpine',
  'Porsche',
  'Maserati',
  'Mercedes-Benz',
  'McLaren',
  'Land Rover',
  'BMW',
  'Audi',
];""",
     """function baseProductIdFromProductId(id: string) {
  return String(id || '')
    .replace(/-dp-\\d+.*$/i, '')
    .replace(/-seq-\\d+.*$/i, '');
}

function isDashboardPremiumProduct(product: ReturnType<typeof getProductCatalog>[number]) {
  const category = String(product.demand.category || '').toUpperCase();
  if (DASHBOARD_PREMIUM_CATEGORIES.includes(category)) return true;
  return Number(product.demand.vipRequired || 0) >= 2;
}

const DASHBOARD_CATEGORY_SORT_PRIORITY = [
  'WATCHES',
  'JEWELRIES',
  'ELECTRONICS',
  'ACCESSORIES',
  'APPAREL',
  'SHOES',
  'FURNITURES',
];"""),

    # ── carte stock ───────────────────────────────────────────────────────
    ("""function CarStockCard({ car, index, t }: { car: ReturnType<typeof getProductCatalog>[number]; index: number; t: (key: string) => string }) {
  const signal = ((index * 17) % 11) - 5;
  const fallbackImage = DASHBOARD_CAR_FALLBACKS[index % DASHBOARD_CAR_FALLBACKS.length];
  const title = car.demand.title.replace(/\\s+Lot\\s+\\d+$/i, '').replace(/^\\d+\\s+/, '').trim();""",
     """function ProductStockCard({ product, index, t }: { product: ReturnType<typeof getProductCatalog>[number]; index: number; t: (key: string) => string }) {
  const signal = ((index * 17) % 11) - 5;
  const fallbackImage = DASHBOARD_PRODUCT_FALLBACKS[index % DASHBOARD_PRODUCT_FALLBACKS.length];
  const title = product.demand.title.replace(/\\s+DrivePoint\\s+\\d+$/i, '').replace(/^\\d+\\s+/, '').trim();"""),

    # ── selection du catalogue ────────────────────────────────────────────
    ("""    const manualDashboardCars = dashboardIds
      .map(id => catalog.find(car => car.id === id))
      .filter(Boolean)
      .filter(isDashboardPremiumCar) as typeof catalog;
    const premiumPool = catalog.filter(isDashboardPremiumCar);
    const preferredCars = manualDashboardCars.length >= FEATURED_COUNT
      ? manualDashboardCars""",
     """    const manualDashboardProducts = dashboardIds
      .map(id => catalog.find(product => product.id === id))
      .filter(Boolean)
      .filter(isDashboardPremiumProduct) as typeof catalog;
    const premiumPool = catalog.filter(isDashboardPremiumProduct);
    const preferredProducts = manualDashboardProducts.length >= FEATURED_COUNT
      ? manualDashboardProducts"""),

    ("""        const bBase = baseVehicleIdFromCarId(b.id);
        const aIdPriority = DASHBOARD_PREMIUM_VEHICLE_IDS.indexOf(aBase);
        const bIdPriority = DASHBOARD_PREMIUM_VEHICLE_IDS.indexOf(bBase);
        if (aIdPriority !== bIdPriority) return (aIdPriority === -1 ? 999 : aIdPriority) - (bIdPriority === -1 ? 999 : bIdPriority);
        const aPriority = DASHBOARD_BRAND_SORT_PRIORITY.findIndex((brand) => a.demand.title.includes(brand));
        const bPriority = DASHBOARD_BRAND_SORT_PRIORITY.findIndex((brand) => b.demand.title.includes(brand));""",
     """        const aPriority = DASHBOARD_CATEGORY_SORT_PRIORITY.indexOf(String(a.demand.category || '').toUpperCase());
        const bPriority = DASHBOARD_CATEGORY_SORT_PRIORITY.indexOf(String(b.demand.category || '').toUpperCase());"""),

    # ── marquee des marques -> marquee des categories ─────────────────────
    ("""            {[...AUTOMOTIVE_BRANDS, ...AUTOMOTIVE_BRANDS].map((brand, index) => (
              <div key={`${brand}-${index}`} className="flex h-16 w-28 shrink-0 items-center justify-center">
                <img
                  src={`/images/brands/${brand}.svg`}
                  alt={brand}""",
     """            {[...DASHBOARD_PRODUCT_CATEGORIES, ...DASHBOARD_PRODUCT_CATEGORIES].map((category, index) => (
              <div key={`${category}-${index}`} className="flex h-16 w-28 shrink-0 items-center justify-center">
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#a7a5a7]"
                  aria-label={category}"""),
]

# Renommages d'identifiants generiques (apres les blocs precis).
TOKENS = [
    (r"\bCarStockCard\b", "ProductStockCard"),
    (r"\bmanualDashboardCars\b", "manualDashboardProducts"),
    (r"\bpreferredCars\b", "preferredProducts"),
    (r"\bcar\.demand\b", "product.demand"),
    (r"\bcar\.id\b", "product.id"),
    (r"\bcar\b", "product"),
]


def main() -> int:
    with io.open(PATH, "rb") as fh:
        raw = fh.read()
    newline = "\r\n" if b"\r\n" in raw else "\n"
    text = raw.decode("utf-8")

    for old, new in BLOCKS:
        if old not in text:
            print("ERREUR: bloc introuvable :")
            print("   " + old.split("\n")[0][:110])
            return 1
        text = text.replace(old, new, 1)

    for pattern, replacement in TOKENS:
        text = re.sub(pattern, replacement, text)

    # Nettoyage : `product` ne doit pas avoir casse les libelles techniques.
    text = text.replace("products.demand", "product.demand")

    with io.open(PATH, "w", encoding="utf-8", newline="") as fh:
        fh.write(text.replace("\n", newline) if newline == "\r\n" else text)

    print("OK DashboardPage.tsx : %d bloc(s) + %d renommage(s)" % (len(BLOCKS), len(TOKENS)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
