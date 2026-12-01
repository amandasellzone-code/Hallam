"""Renomme l'API vehicule -> produit dans le front React (chantier A).

Ne touche que les IDENTIFIANTS et les CHEMINS d'import. Le vocabulaire
utilisateur (libelles i18n, textes) est traite separement.
"""
import io
import os
import re
import sys

ROOT = r"C:\Users\Tresor\Documents\hallam\frontend\src"

# Fichiers supprimes par le chantier : ils n'ont pas besoin d'etre renommes.
SKIP = {
    "data/vehicle-catalog.ts",
    "data/vehicle-program.ts",
    "data/verified-vehicle-expansion.generated.ts",
    "data/vehicle-catalog.test.ts",
    "data/vehicle-program.test.ts",
}

# Modules deja renommes a la main.
SKIP |= {
    "data/product-lot-catalog.ts",
    "data/product-lot-program.ts",
    "data/product-lot-catalog.test.ts",
    "data/product-lot-program.test.ts",
    "data/product-catalog.ts",
}

RENAMES = [
    # programme
    ("calculateVehicleOrderProfit", "calculateProductOrderProfit"),
    ("getStoredVehicleVipRules", "getStoredProductVipRules"),
    ("getVehicleVipRuleFromProgram", "getProductVipRuleFromProgram"),
    ("getVehicleVipRule", "getProductVipRule"),
    ("normalizeVehicleVipRules", "normalizeProductVipRules"),
    ("canStartVehicleOrder", "canStartProductOrder"),
    ("getProjectedBalanceAfterVehicleBuy", "getProjectedBalanceAfterProductBuy"),
    ("getVehicleSequencePositions", "getProductSequencePositions"),
    ("VEHICLE_VIP_RULES", "PRODUCT_VIP_RULES"),
    ("VEHICLE_SEQUENCE_TARGETS", "PRODUCT_SEQUENCE_TARGETS"),
    ("VehicleVipRule", "ProductVipRule"),
    ("VehicleVipLevel", "ProductVipLevel"),
    ("VehicleProfitBreakdown", "ProductProfitBreakdown"),
    # catalogue
    ("getVehicleCatalogIssue", "getProductCatalogIssue"),
    ("getVehicleOrdersForVip", "getProductOrdersForVip"),
    ("getVehicleOrderSequence", "getProductOrderSequence"),
    ("getVehicleSequenceVersion", "getProductSequenceVersion"),
    ("bumpVehicleSequenceVersion", "bumpProductSequenceVersion"),
    ("getVehicleCatalog", "getProductCatalog"),
    ("getAdminVehicleRecords", "getAdminProductRecords"),
    ("saveAdminVehicleRecord", "saveAdminProductRecord"),
    ("deleteAdminVehicleRecord", "deleteAdminProductRecord"),
    ("getHiddenVehicleIds", "getHiddenProductIds"),
    ("hideVehicleRecord", "hideProductRecord"),
    ("getDashboardVehicleIds", "getDashboardProductIds"),
    ("saveDashboardVehicleIds", "saveDashboardProductIds"),
    ("AdminVehicleRecord", "AdminProductRecord"),
    # chemins d'import
    ("@/data/vehicle-catalog", "@/data/product-lot-catalog"),
    ("@/data/vehicle-program", "@/data/product-lot-program"),
    ("./vehicle-catalog", "./product-lot-catalog"),
    ("./vehicle-program", "./product-lot-program"),
]


def main() -> int:
    touched = []
    total = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in ("node_modules", "dist")]
        for name in filenames:
            if not name.endswith((".ts", ".tsx")):
                continue
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, ROOT).replace("\\", "/")
            if rel in SKIP:
                continue
            with io.open(path, "rb") as fh:
                raw = fh.read()
            newline = "\r\n" if b"\r\n" in raw else "\n"
            text = raw.decode("utf-8")
            updated = text
            for old, new in RENAMES:
                updated = re.sub(r"\b%s\b" % re.escape(old), new, updated)
            if updated != text:
                count = sum(
                    len(re.findall(r"\b%s\b" % re.escape(old), text))
                    for old, _ in RENAMES
                )
                with io.open(path, "w", encoding="utf-8", newline="") as fh:
                    fh.write(updated.replace("\n", newline) if newline == "\r\n" else updated)
                touched.append((rel, count))
                total += count

    for rel, count in sorted(touched):
        print("  %-58s %3d occurrence(s)" % (rel, count))
    print("\n%d fichier(s) modifie(s), %d renommage(s) au total" % (len(touched), total))
    return 0


if __name__ == "__main__":
    sys.exit(main())
