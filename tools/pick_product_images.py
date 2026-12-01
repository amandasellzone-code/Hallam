"""Extrait des images produits premium (montres, audio, informatique) du catalogue."""
import io
import re

CAT = r"C:\Users\Tresor\Documents\hallam\frontend\src\data\product-catalog.ts"

with io.open(CAT, encoding="utf-8") as fh:
    text = fh.read()

entries = re.findall(
    r'"id":\s*"([^"]*)",\s*"name":\s*"([^"]*)",\s*"price":\s*"([^"]*)",\s*"category":\s*"([^"]*)",\s*"description":\s*"([^"]*)",\s*"image_url":\s*"([^"]*)"',
    text,
)
print("entrees parsees :", len(entries))

KEYWORDS = ["watch", "headphone", "laptop", "speaker", "camera", "console", "diamond", "gold"]
picked = []
for pid, name, price, cat, desc, img in entries:
    blob = (name + " " + desc).lower()
    if any(k in blob for k in KEYWORDS):
        picked.append((name, price, img))

print("candidats :", len(picked))
for name, price, img in picked[:20]:
    print("  %-60s %s" % (name[:58], img))

with io.open(r"C:\Users\Tresor\Documents\hallam\tools\premium_products.txt", "w", encoding="utf-8", newline="\n") as fh:
    for name, price, img in picked:
        fh.write("%s\t%s\t%s\n" % (name, price, img))
