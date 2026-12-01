"""Liste les images du site hallam.agency via l'API WordPress (candidats hero)."""
import io
import json
import ssl
import urllib.request

API = "https://hallam.agency/wp-json/wp/v2/media?per_page=100&orderby=date&order=desc"
OUT = r"C:\Users\Tresor\Documents\hallam\tools\site_media.json"

ctx = ssl.create_default_context()
req = urllib.request.Request(API, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
with urllib.request.urlopen(req, timeout=60, context=ctx) as resp:
    items = json.loads(resp.read().decode("utf-8"))

with io.open(OUT, "w", encoding="utf-8", newline="\n") as fh:
    fh.write(json.dumps(items, indent=1, ensure_ascii=False))

print("%d medias" % len(items))
for item in items:
    sizes = item.get("media_details", {}).get("sizes", {})
    big = ""
    for key in ("1920x1080", "2048x1152", "1536x864", "large", "full"):
        if key in sizes:
            big = sizes[key].get("source_url", "")
            break
    title = item.get("title", {}).get("rendered", "")
    print("%-28s | %-9s | %s" % (title[:28], item.get("media_type"), (big or item.get("source_url", ""))[:130]))
