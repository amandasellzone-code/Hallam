"""Renomme les methodes API 'assigned vehicle orders' -> 'assigned product orders'."""
import io
import os
import re
import sys

ROOT = r"C:\Users\Tresor\Documents\hallam\frontend\src"
SEP = chr(92)

PAIRS = [
    ("getMyAssignedVehicleOrders", "getMyAssignedProductOrders"),
    ("getAssignedVehicleOrders", "getAssignedProductOrders"),
    ("getUserAssignedVehicleOrders", "getUserAssignedProductOrders"),
    ("previewUserVehicleOrders", "previewUserProductOrders"),
    ("assignVehicleOrder", "assignProductOrder"),
    ("cancelAssignedVehicleOrder", "cancelAssignedProductOrder"),
    ("/admin/vehicle-orders", "/admin/product-orders"),
    ("/admin/users/${id}/vehicle-orders", "/admin/users/${id}/product-orders"),
]

FILES = [
    "lib/api.ts",
    "features/trades/pages/TradesPage.tsx",
    "features/admin/pages/AdminManagementPages.tsx",
]


def main() -> int:
    total = 0
    for rel in FILES:
        path = os.path.join(ROOT, rel.replace("/", SEP))
        if not os.path.exists(path):
            continue
        with io.open(path, "rb") as fh:
            raw = fh.read()
        newline = "\r\n" if b"\r\n" in raw else "\n"
        text = raw.decode("utf-8")
        updated = text
        count = 0
        for old, new in PAIRS:
            occurrences = updated.count(old)
            if occurrences:
                updated = updated.replace(old, new)
                count += occurrences
        if updated != text:
            with io.open(path, "w", encoding="utf-8", newline="") as fh:
                fh.write(updated.replace("\n", newline) if newline == "\r\n" else updated)
            print("  OK %-52s %d remplacement(s)" % (rel, count))
            total += count
    print("\n%d remplacement(s) au total" % total)
    return 0


if __name__ == "__main__":
    sys.exit(main())
