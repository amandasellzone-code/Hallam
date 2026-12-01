# -*- coding: utf-8 -*-
"""
Migration de la palette MarketFlow -> palette Hallam.

Source de verite : les 19 couleurs du site public Hallam
(https://hallam.agency/creative-agency/ -> showcase-assets/css/app.css)

  blanc  #ffffff / #f7f7f7 / #f1f1f1 / #e6e6e6
  noir   #231e22 / #272125
  gris   #a7a5a7 / #878385 / #7b787a / #666
  bleu   #0066ff / #0058db / #0047b3 / #10346f
  cyan   #06daf6
  mint   #00f5be
  rose   #ff4ba3
  rouge  #ff4c56
  violet #9130ff
  or     #ffd700 (mot-cle CSS `gold` du theme)

Regles :
  * mapping exact curaté pour les couleurs structurantes (>= 2 usages)
  * fallback deterministe par famille de teinte + luminance pour le reste
  * les alpha (rgba / hex 8 digits) sont conserves
"""
import os
import re
import sys
import json
import colorsys
from collections import defaultdict

# --------------------------------------------------------------------------
# Palette Hallam cible
# --------------------------------------------------------------------------
HALLAM = {
    "white": "#ffffff",
    "offwhite": "#f7f7f7",
    "offwhite2": "#f1f1f1",
    "lightgrey": "#e6e6e6",
    "dark": "#231e22",
    "dark2": "#272125",
    "grey": "#a7a5a7",
    "grey2": "#878385",
    "grey3": "#7b787a",
    "grey4": "#666666",
    "blue": "#0066ff",
    "blue_dark": "#0058db",
    "blue_deep": "#0047b3",
    "blue_navy": "#10346f",
    "cyan": "#06daf6",
    "mint": "#00f5be",
    "pink": "#ff4ba3",
    "red": "#ff4c56",
    "violet": "#9130ff",
    "gold": "#ffd700",
    "gold_soft": "#c9a227",
}

# Rampes utilisees par le fallback luminance
DARK_RAMP = ["#0f0d0e", "#141114", "#161215", "#1c181b", "#221d21", "#231e22",
             "#262124", "#272125", "#2b2529", "#322c30", "#383137", "#3a3338",
             "#3e373c", "#423a3f", "#4a4247"]
LIGHT_RAMP = ["#7b787a", "#878385", "#a7a5a7", "#c9c6c8", "#e6e6e6", "#f1f1f1",
              "#f7f7f7", "#ffffff"]
VIOLET_RAMP = ["#10346f", "#0047b3", "#0058db", "#0066ff", "#06daf6"]

# --------------------------------------------------------------------------
# Mapping exact curaté
# --------------------------------------------------------------------------
EXACT = {
    # --- fonds sombres violets MarketFlow -> rampes neutres Hallam --------
    "#050507": "#0f0d0e", "#050607": "#0f0d0e", "#050608": "#0f0d0e",
    "#07040d": "#141114", "#08060d": "#141114", "#080b12": "#161215",
    "#09060e": "#141114", "#0a0a0b": "#141114", "#0a0b0f": "#141215",
    "#0b0710": "#161215", "#0b0d12": "#161215", "#0b1120": "#161215",
    "#0f0917": "#231e22", "#0f1218": "#1c181b", "#100819": "#1c181b",
    "#100918": "#1c181b", "#100b18": "#1c181b", "#101114": "#1c181b",
    "#101216": "#1c181b", "#10141b": "#221d21", "#111216": "#1c181b",
    "#111318": "#1c181b", "#11141a": "#221d21", "#11141b": "#221d21",
    "#111018": "#1c181b", "#111113": "#221d21", "#111827": "#262124",
    "#12091c": "#1c181b", "#120a1c": "#1c181b", "#150c20": "#221d21",
    "#151025": "#221d21", "#15111d": "#221d21", "#151318": "#221d21",
    "#15151a": "#262124", "#160d22": "#262124", "#161618": "#221d21",
    "#17101f": "#262124", "#171021": "#2b2529", "#171b22": "#2b2529",
    "#181b23": "#2b2529", "#1a1026": "#2b2529", "#1b1029": "#2b2529",
    "#1b1128": "#2b2529", "#1c1c1e": "#262124", "#1d1b16": "#262124",
    "#1e2330": "#322c30", "#202027": "#322c30", "#211331": "#322c30",
    "#241533": "#322c30", "#25222a": "#383137", "#26133a": "#383137",
    "#27183a": "#383137", "#2a173b": "#3e373c", "#2b1940": "#423a3f",
    "#302047": "#4a4247", "#101012": "#1c181b",

    # --- gris / lavandes neutres -> echelle de gris Hallam ----------------
    "#56566a": "#6f6a6d", "#636366": "#7b787a", "#64646e": "#7b787a",
    "#68636e": "#878385", "#74717d": "#878385", "#75717b": "#878385",
    "#79747f": "#878385", "#7a8199": "#a7a5a7", "#85818b": "#a7a5a7",
    "#87818a": "#a7a5a7", "#8e8795": "#a7a5a7", "#948b9f": "#a7a5a7",
    "#94919a": "#a7a5a7", "#a8a0b2": "#a7a5a7", "#b4a4c4": "#a7a5a7",
    "#b5aabd": "#a7a5a7", "#b7a7c2": "#a7a5a7", "#c4add6": "#a7a5a7",
    "#c8c1d0": "#a7a5a7", "#c9bdd7": "#e6e6e6", "#cabed8": "#e6e6e6",
    "#cdc1d9": "#e6e6e6", "#d4c3e2": "#a7a5a7", "#d4b7e8": "#a7a5a7",
    "#d5b5e9": "#a7a5a7", "#d8c9e8": "#e6e6e6", "#d8d2de": "#e6e6e6",
    "#d9c4e8": "#e6e6e6", "#d9d6dc": "#e6e6e6", "#d9d4df": "#e6e6e6",
    "#d9d1e2": "#e6e6e6", "#dcd9de": "#e6e6e6", "#dbc3ed": "#e6e6e6",
    "#ddcaeb": "#e6e6e6", "#dcd9de": "#e6e6e6", "#ded0e8": "#e6e6e6",
    "#ded8e4": "#e6e6e6", "#dedbe1": "#e6e6e6", "#dedbe2": "#e6e6e6",
    "#dfd9e5": "#e6e6e6", "#dfdce2": "#e6e6e6", "#e1dce5": "#e6e6e6",
    "#e2dce8": "#e6e6e6", "#e2e4e9": "#e6e6e6", "#e3dbe9": "#e6e6e6",
    "#e3dfe7": "#e6e6e6", "#e5e2df": "#e6e6e6", "#e9e3ed": "#e6e6e6",
    "#eae3ee": "#e6e6e6", "#ece7ef": "#f1f1f1", "#ece8ef": "#f1f1f1",
    "#ede7f2": "#f1f1f1", "#eee3f5": "#f1f1f1", "#eee8f3": "#f1f1f1",
    "#eeeef2": "#f1f1f1", "#eeede9": "#f7f7f7", "#f0eaf5": "#f1f1f1",
    "#f0eef2": "#f1f1f1", "#f3ecf8": "#f1f1f1", "#f6f1fa": "#f7f7f7",
    "#f8f5fb": "#f7f7f7", "#f8f7f4": "#f7f7f7", "#fbf9fc": "#ffffff",
    "#fcfaff": "#ffffff", "#fdfcfb": "#ffffff", "#fdfcfa": "#ffffff",
    "#fffefa": "#ffffff", "#e5e2df": "#e6e6e6",

    # --- famille violette MarketFlow -> bleu Hallam -----------------------
    "#4d176f": "#10346f", "#4f176f": "#10346f", "#552080": "#10346f",
    "#5b258d": "#0047b3", "#5e35b1": "#0047b3", "#632391": "#0047b3",
    "#6f2a9e": "#0047b3", "#6e4497": "#0047b3", "#7332a7": "#0047b3",
    "#7a2fb2": "#0047b3", "#7b2cbf": "#0047b3", "#8b3fc7": "#0066ff",
    "#8f36d8": "#0066ff", "#9146ca": "#0066ff", "#9333ea": "#0066ff",
    "#9b4de0": "#0066ff", "#a85de0": "#0066ff", "#b46de0": "#0066ff",
    "#b873e6": "#0066ff", "#c084fc": "#0066ff", "#c16ff2": "#0066ff",
    "#c28ee7": "#0066ff", "#c896f0": "#0066ff", "#cfaaea": "#06daf6",
    "#d9aef4": "#06daf6", "#d9b7ef": "#06daf6", "#d6b3ff": "#06daf6",
    "#dcb8f7": "#06daf6", "#ddcaeb": "#06daf6", "#e2c5f6": "#06daf6",
    "#e3d1f0": "#06daf6", "#e5e2df": "#e6e6e6", "#c4add6": "#a7a5a7",

    # --- teal MarketFlow -> mint / cyan Hallam ----------------------------
    "#47c7c4": "#00f5be", "#71d7d1": "#06daf6", "#0bbf7a": "#00f5be",
    "#45c98f": "#00f5be", "#34c759": "#00f5be", "#10b981": "#00f5be",
    "#4ade80": "#00f5be", "#00b67a": "#00f5be", "#0ea5e9": "#06daf6",
    "#2aabee": "#06daf6", "#0bbf7a": "#00f5be",

    # --- bleu MarketFlow -> bleu Hallam -----------------------------------
    "#007aff": "#0066ff", "#2563eb": "#0066ff", "#4285f4": "#0066ff",
    "#1f7ae0": "#0066ff", "#1a3a6b": "#10346f", "#21759b": "#0066ff",
    "#5856d6": "#9130ff", "#7557ff": "#9130ff", "#9d8cff": "#9130ff",
    "#7c3aed": "#9130ff", "#646cff": "#9130ff",

    # --- orange / ambre -> or Hallam --------------------------------------
    "#c8a45c": "#c9a227", "#d4a843": "#ffd700", "#d4af37": "#ffd700",
    "#e6c65c": "#ffd700", "#f5a623": "#ffd700", "#ffcc00": "#ffd700",
    "#ff9500": "#ffd700", "#f59e0b": "#ffd700", "#ffb84d": "#ffd700",
    "#f6d98b": "#ffd700", "#8a6f2e": "#c9a227", "#6c757d": "#878385",
    "#4a5068": "#878385", "#48424f": "#878385",

    # --- rouge MarketFlow -> rouge Hallam ---------------------------------
    "#f87171": "#ff4c56", "#ff3b30": "#ff4c56", "#ef4444": "#ff4c56",
    "#ef233c": "#ff4c56", "#a22b3b": "#ff4c56", "#fca5a5": "#ff4c56",
    "#db7c7c": "#ff4c56",

    # --- divers ------------------------------------------------------------
    "#fff": "#ffffff", "#ffffff": "#ffffff", "#000": "#231e22",
    "#111": "#231e22", "#222": "#231e22", "#333": "#272125",
    "#444": "#383137", "#555": "#878385", "#666": "#878385",
    "#777": "#a7a5a7", "#888": "#a7a5a7", "#999": "#a7a5a7",
    "#ccc": "#c9c6c8", "#888": "#a7a5a7", "#245": "#10346f", "#246": "#10346f",
    "#e2e4e9": "#e6e6e6", "#e2dce8": "#e6e6e6",
}

# Corrections explicites post-mapping (clefs de la table ci-dessus)
EXACT["#8e8e93"] = "#878385"   # VIP couleur "Starter Promoter"
EXACT["#c8a45c"] = "#c9a227"
EXACT["#007aff"] = "#0066ff"
EXACT["#5856d6"] = "#9130ff"

# --- complements (textes, badges, degrades) ------------------------------
EXACT.update({
    "#9382a8": "#a7a5a7",   # --text-muted
    "#665675": "#878385",   # --text-disabled
    "#fdb888": "#ffd700",   # orange-300 (badge VIP)
    "#a5b4fc": "#06daf6",   # violet-200 (badge VIP)
    "#7dd3fc": "#06daf6",   # sky-300 (badge VIP)
    "#61dafbaa": "#00f5be",
    "#646cffaa": "#9130ff",
    "#fca5a5": "#ff4c56",
})

# --- identite : les 19 couleurs du site Hallam restent inchangées ---------
# Rend le script idempotent : une valeur deja Hallam ne bouge plus.
HALLAM_IDENTITY = [
    "#ffffff", "#f7f7f7", "#f1f1f1", "#e6e6e6", "#a7a5a7", "#878385",
    "#7b787a", "#666666", "#231e22", "#272125", "#0066ff", "#0058db",
    "#0047b3", "#10346f", "#06daf6", "#00f5be", "#ff4ba3", "#ff4c56",
    "#9130ff", "#ffd700", "#c9a227",
    # rampes de surfaces derivees du noir de marque
    "#141114", "#1c181b", "#2b2529", "#322c30", "#3a3338", "#3e373c",
    "#423a3f", "#4a4247", "#161215", "#221d21", "#262124", "#383137",
    "#141215", "#6f6a6d", "#c9c6c8",
]
for _c in HALLAM_IDENTITY:
    EXACT[_c] = _c

# --------------------------------------------------------------------------
# Utilitaires couleur
# --------------------------------------------------------------------------
def hex_to_rgb(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def rgb_to_hex(rgb):
    return "#%02x%02x%02x" % tuple(max(0, min(255, int(round(c)))) for c in rgb)


def rgb_to_hsl(rgb):
    r, g, b = [c / 255 for c in rgb]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    return h * 360, s * 100, l * 100


def hsl_to_rgb(h, s, l):
    r, g, b = colorsys.hls_to_rgb((h % 360) / 360, l / 100, s / 100)
    return (r * 255, g * 255, b * 255)


def ramp_pick(ramp, luminance):
    """Choisit la couleur de la rampe la plus proche en luminance (0..100)."""
    best, bestd = ramp[0], 1e9
    for c in ramp:
        _h, _s, l = rgb_to_hsl(hex_to_rgb(c))
        d = abs(l - luminance)
        if d < bestd:
            best, bestd = c, d
    return best


def fallback_map(hexval):
    """Mapping deterministe par famille de teinte."""
    rgb = hex_to_rgb(hexval)
    h, s, l = rgb_to_hsl(rgb)

    if s < 12:
        # neutre -> rampe claire ou sombre selon la luminance
        if l > 55:
            return ramp_pick(LIGHT_RAMP, l)
        return ramp_pick(DARK_RAMP, l)

    if 330 <= h or h < 12:
        return "#ff4c56" if l < 62 else "#ff4ba3"          # rouge / rose
    if 12 <= h < 42:
        return "#ffd700" if l > 45 else "#ff4c56"
    if 42 <= h < 70:
        return "#ffd700" if l > 45 else "#c9a227"
    if 70 <= h < 165:
        return "#00f5be" if l > 40 else "#00f5be"
    if 165 <= h < 195:
        return "#00f5be" if l > 62 else "#06daf6"
    if 195 <= h < 250:
        return "#06daf6" if l > 58 else "#0066ff"
    if 250 <= h < 330:
        return ramp_pick(VIOLET_RAMP, l)
    return "#0066ff"


def map_hex(hexval):
    key = hexval.lower()
    if key in EXACT:
        return EXACT[key]
    return fallback_map(key)


# --------------------------------------------------------------------------
# Regex de substitution
# --------------------------------------------------------------------------
HEX_RE = re.compile(r"#([0-9a-fA-F]{3,8})\b")
RGB_RE = re.compile(r"rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)")

CHANGE_LOG = defaultdict(int)


def replace_hex(m):
    raw = m.group(0)
    body = m.group(1)
    alpha = ""
    if len(body) == 8:
        alpha = body[6:]
        body = body[:6]
    elif len(body) == 4:
        alpha = body[3]
        body = body[:3]
    if len(body) not in (3, 6):
        return raw
    try:
        hex_to_rgb("#" + body)
    except ValueError:
        return raw
    new = map_hex("#" + body)
    CHANGE_LOG[raw.lower() + " -> " + new] += 1
    if alpha:
        return "#" + new.lstrip("#") + alpha
    return new


def replace_rgb(m):
    r, g, b = int(m.group(1)), int(m.group(2)), int(m.group(3))
    a = m.group(4)
    src = rgb_to_hex((r, g, b))
    new = map_hex(src)
    CHANGE_LOG[m.group(0).lower() + " -> " + new] += 1
    if new == src:
        return m.group(0)          # deja Hallam : on ne touche pas au formatage
    nr, ng, nb = hex_to_rgb(new)
    if a is None:
        return "rgb(%d, %d, %d)" % (nr, ng, nb)
    return "rgba(%d, %d, %d, %s)" % (nr, ng, nb, a)


def process_text(text):
    text = RGB_RE.sub(replace_rgb, text)
    text = HEX_RE.sub(replace_hex, text)
    return text


# --------------------------------------------------------------------------
# Fichiers cibles
# --------------------------------------------------------------------------
SKIP_DIR_PARTS = {"node_modules", ".git", "dist", ".next", "build", "coverage",
                  "public", "showcase-assets", "android", "ios", "cypress"}
EXTS = {".ts", ".tsx", ".css", ".scss", ".js", ".jsx", ".mjs", ".cjs"}

TARGETS = []
for root in (r"C:\Users\Tresor\Documents\hallam\frontend\src",
             r"C:\Users\Tresor\Documents\hallam\backend\src"):
    if not os.path.isdir(root):
        continue
    for dirpath, dirs, files in os.walk(root):
        dirs[:] = [d for d in dirs if d not in SKIP_DIR_PARTS]
        for fn in files:
            if os.path.splitext(fn)[1].lower() in EXTS:
                TARGETS.append(os.path.join(dirpath, fn))

# Fichiers de donnees a purger (catalogue vehicules) : exclus de la migration
VEHICLE_DATA = ("vehicle-catalog.ts", "verified-vehicle-expansion.generated.ts")
TARGETS = [t for t in TARGETS if not t.endswith(VEHICLE_DATA)]

apply_mode = "--apply" in sys.argv
report_only = "--report" in sys.argv

total = 0
for path in TARGETS:
    with open(path, "r", encoding="utf-8") as fh:
        original = fh.read()
    updated = process_text(original)
    if updated != original:
        total += 1
        if apply_mode:
            with open(path, "w", encoding="utf-8", newline="") as fh:
                fh.write(updated)

print("Fichiers cibles  :", len(TARGETS))
print("Fichiers modifies :", total, "(appliqué)" if apply_mode else "(dry-run)")
print()
print("--- correspondances ---")
for k, v in sorted(CHANGE_LOG.items(), key=lambda kv: -kv[1]):
    print("%6d  %s" % (v, k))
