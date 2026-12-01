"""Cherche le visuel hero du site hallam.agency (page d'accueil)."""
import io
import re
import ssl
import urllib.request

URL = "https://hallam.agency/"
ctx = ssl.create_default_context()
req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
with urllib.request.urlopen(req, timeout=60, context=ctx) as resp:
    html = resp.read().decode("utf-8", errors="replace")

print("=== balises hero / video / background ===")
for pat in (r"<video[^>]*>", r"background-image:[^;\"]+", r"<source[^>]*>", r"poster=\"[^\"]+\""):
    for m in re.findall(pat, html)[:12]:
        print("  ", m[:220])

print()
print("=== liens de themes/assets (dist) ===")
for m in sorted(set(re.findall(r"https://hallam\.agency/wp-content/themes/[^\"'\s)]+", html)))[:40]:
    print("  ", m)

print()
print("=== images uploads dans les 400 premiers caracteres de chaque balise img ===")
for m in re.findall(r"<img[^>]+>", html)[:20]:
    src = re.search(r'src="([^"]+)"', m)
    alt = re.search(r'alt="([^"]*)"', m)
    print("  src=%s | alt=%s" % (src.group(1)[:110] if src else "?", (alt.group(1)[:60] if alt else "")))

io.open(r"C:\Users\Tresor\Documents\hallam\tools\home.html", "w", encoding="utf-8", newline="\n").write(html)
print("\nHTML enregistre dans tools/home.html (%d octets)" % len(html))
