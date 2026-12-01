"""Extrait les images du hero de la page d'accueil hallam.agency."""
import io
import re
import ssl
import urllib.request

URL = "https://hallam.agency/"
ctx = ssl.create_default_context()
req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
with urllib.request.urlopen(req, timeout=60, context=ctx) as resp:
    html = resp.read().decode("utf-8", errors="replace")

urls = re.findall(r"https://hallam\.agency/wp-content/uploads/[^\"'\\s)]+?\.(?:jpg|jpeg|png|webp|svg)", html)
seen = {}
for url in urls:
    base = re.sub(r"-\d{2,4}x\d{2,4}(?=\.)", "", url)
    if base not in seen or len(url) > len(seen[base]):
        seen[base] = url
# on privilegie les grandes variantes
out = []
for base in sorted(seen):
    out.append(seen[base])
print("\n".join(out))
