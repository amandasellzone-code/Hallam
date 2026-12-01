"""Chantier B : purge du modele vehicule dans le backend NestJS."""
import io
import os
import re
import sys

ROOT = r"C:\Users\Tresor\Documents\hallam\backend\src"
SEP = chr(92)

# ── renommages d'identifiants et de chemins ───────────────────────────────────
TOKENS = [
    (r"\bAssignedVehicleOrder\b", "AssignedProductOrder"),
    (r"assigned-vehicle-order\.entity", "assigned-product-order.entity"),
    (r"\bassignedVehicleOrderRepo\b", "assignedProductOrderRepo"),
    (r"\bgetVehicleVipRuleFromProgram\b", "getProductVipRuleFromProgram"),
    (r"\bgetVehicleVipRule\b", "getProductVipRule"),
    (r"\bcalculateVehicleOrderProfit\b", "calculateProductOrderProfit"),
    (r"\bVehicleVipRule\b", "ProductVipRule"),
    (r"\bVehicleProfitBreakdown\b", "ProductProfitBreakdown"),
    (r"\bVEHICLE_VIP_RULES\b", "PRODUCT_VIP_RULES"),
    (r"common/vehicle-program", "common/product-program"),
    (r"\./vehicle-program", "./product-program"),
    (r"\bgetAssignedVehicleOrders\b", "getAssignedProductOrders"),
    (r"\bassignVehicleOrder\b", "assignProductOrder"),
    (r"\bpreviewVehicleOrders\b", "previewProductOrders"),
    (r"\bcancelAssignedVehicleOrder\b", "cancelAssignedProductOrder"),
    (r"'vehicle-orders'", "'product-orders'"),
    (r"'vehicle-orders/:id/cancel'", "'product-orders/:id/cancel'"),
    (r"vehicle-orders/preview", "product-orders/preview"),
    (r"vehicle-orders/:id/cancel", "product-orders/:id/cancel"),
    (r"\bvehicleId\b", "productId"),
]

# ── libelles utilisateur ─────────────────────────────────────────────────────
PHRASES = [
    ("promoter level upgrade", "partner level upgrade"),
    ("promoter level update", "partner level update"),
    ("promoter level request", "partner level request"),
    ("promoter level requests", "partner level requests"),
    ("promoter level activated", "partner level activated"),
    ("promoter level changed", "partner level changed"),
    ("promoter level has changed", "partner level has changed"),
    ("Invalid promoter level", "Invalid partner level"),
    ("Target promoter level", "Target partner level"),
    ("pending promoter level request", "pending partner level request"),
    ("this promoter level", "this partner level"),
    ("promoter level", "partner level"),
    ("promoter campaigns", "data tasks"),
    ("promoter campaign", "data task"),
    ("promoter reviews", "data tasks"),
    ("promoter review", "data task"),
    ("vehicle promotion", "data task"),
    ("Vehicle promotion", "Data task"),
    ("vehicle order", "product task"),
    ("Vehicle order", "Product task"),
    ("car order", "product task"),
    ("Car order", "Product task"),
    ("car title", "product name"),
    ("Car title", "Product name"),
    ("automotive dealerships", "merchants"),
    ("automotive dealership", "merchant"),
    ("dealership visibility", "merchant visibility"),
    ("dealership", "merchant"),
    ("Dealership", "Merchant"),
    ("promoter", "partner"),
    ("Promoter", "Partner"),
]

# Fichiers ou seule une reecriture de libelles a lieu.
LABEL_FILES = {
    "admin/admin.service.ts",
    "trades/trades.service.ts",
    "notifications/notifications.service.ts",
    "forms/forms.service.ts",
    "users/users.service.ts",
    "forms/careers.defaults.ts",
}

SKIP = {
    "common/vehicle-program.ts",
    "common/vehicle-program.spec.ts",
    "database/seeds/vehicles.seed.ts",
}


def main() -> int:
    changed = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in ("node_modules", "dist")]
        for name in filenames:
            if not name.endswith(".ts"):
                continue
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, ROOT).replace(SEP, "/")
            if rel in SKIP:
                continue
            with io.open(path, "rb") as fh:
                raw = fh.read()
            newline = "\r\n" if b"\r\n" in raw else "\n"
            text = raw.decode("utf-8")
            updated = text

            for pattern, replacement in TOKENS:
                updated = re.sub(pattern, replacement, updated)

            if rel in LABEL_FILES:
                for old, new in PHRASES:
                    updated = updated.replace(old, new)

            if updated != text:
                with io.open(path, "w", encoding="utf-8", newline="") as fh:
                    fh.write(updated.replace("\n", newline) if newline == "\r\n" else updated)
                changed.append(rel)

    for rel in sorted(changed):
        print("  " + rel)
    print("\n%d fichier(s) modifie(s)" % len(changed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
