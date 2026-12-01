"""Extrait les URLs d'images du site public hallam.agency (candidats hero)."""
import io
import re
import ssl
import sys
import urllib.request

URL = "https://hallam.agency/creative-agency/"
OUT = r"C:\Users\Tresor\Documents\hallam\tools\site_images.txt"

ctx = ssl.create_default_context()
req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
with urllib.request.urlopen(req, timeout=60, context=ctx) as resp:
    html = resp.read().decode("utf-8", errors="replace")

urls = re.findall(r"https://hallam\.agency/wp-content/uploads/[^\"'\\s)]+?\.(?:jpg|jpeg|png|webp)", html)
# on garde la plus grande variante connue de chaque image de base
seen = {}
for url in urls:
    base = re.sub(r"-\d{2,4}x\d{2,4}(?=\.)", "", url)
    prev = seen.get(base)
    if prev is None or len(url) > len(prev):
        seen[base] = url

result = sorted(seen.values())
with io.open(OUT, "w", encoding="utf-8", newline="\n") as fh:
    fh.write("\n".join(result))
print("%d images uniques -> %s" % (len(result), OUT))
for url in result:
    print(url)
