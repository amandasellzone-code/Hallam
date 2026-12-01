"""Cherche dans la mediatheque WordPress de hallam.agency un visuel d'equipe / studio."""
import io
import json
import re
import ssl
import urllib.request

ctx = ssl.create_default_context()
API = "https://hallam.agency/wp-json/wp/v2/media?per_page=100&page=%d&orderby=date&order=desc"

KEYS = re.compile(
    r"(team|studio|office|hallam|nottingham|london|about|group|people|agency|"
    r"collab|portrait|workspace|agency-life|insight)", re.I)

found = []
for page in range(1, 7):
    try:
        req = urllib.request.Request(API % page, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=45, context=ctx) as resp:
            items = json.loads(resp.read().decode("utf-8"))
    except Exception as exc:
        print("page %d : %s" % (page, exc))
        break
    if not items:
        break
    for item in items:
        title = (item.get("title", {}) or {}).get("rendered", "") or ""
        alt = (item.get("alt_text", "") or "")
        src = item.get("source_url", "")
        sizes = (item.get("media_details", {}) or {}).get("sizes", {})
        big = ""
        for key in ("2048x1152", "1920x1080", "1536x864", "full", "large"):
            if key in sizes:
                big = sizes[key].get("source_url", "")
                break
        if KEYS.search(title) or KEYS.search(alt):
            found.append((title.strip()[:44], alt[:50], big or src))

print("%d candidats" % len(found))
for title, alt, url in found:
    print("  %-44s | %-50s | %s" % (title, alt, url))
