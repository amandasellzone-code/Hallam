"""Migre les classes Tailwind nommees hors palette vers la palette Hallam.

Meme principe que la migration deja appliquee au back-office Next.js :
chaque famille Tailwind est replacee par une teinte Hallam, les nuances
legeres (50-300) passent par des opacites, les families neutres par la
rampe de gris Hallam.

Ecriture en binaire pour preserveer exactement les fins de ligne d'origine.
"""
import collections
import io
import os
import re

ROOT = r"C:\Users\Tresor\Documents\hallam\frontend\src"

# ── familles → teinte Hallam ─────────────────────────────────────────────────
FAMILY = {
    "red": "#ff4c56",
    "rose": "#ff4ba3",
    "pink": "#ff4ba3",
    "orange": "#ffd700",
    "amber": "#ffd700",
    "yellow": "#ffd700",
    "lime": "#00f5be",
    "green": "#00f5be",
    "emerald": "#00f5be",
    "teal": "#00f5be",
    "cyan": "#06daf6",
    "sky": "#06daf6",
    "blue": "#0066ff",
    "indigo": "#0047b3",
    "violet": "#9130ff",
    "purple": "#9130ff",
    "fuchsia": "#9130ff",
}

# familles neutres → rampe Hallam
NEUTRAL = {
    "slate": "#272125",
    "gray": "#272125",
    "zinc": "#272125",
    "neutral": "#272125",
    "stone": "#272125",
}
NEUTRAL_SHADE = {
    50: "#f7f7f7",
    100: "#f1f1f1",
    200: "#e6e6e6",
    300: "#c9c6c8",
    400: "#a7a5a7",
    500: "#878385",
    600: "#666666",
    700: "#4a4247",
    800: "#322c30",
    900: "#231e22",
    950: "#141114",
}

# variations de teinte pour les familles saturees
FAMILY_DARK = {
    ("blue", 600): "#0058db",
    ("blue", 700): "#0047b3",
    ("blue", 800): "#10346f",
    ("blue", 900): "#10346f",
    ("indigo", 500): "#0047b3",
    ("indigo", 600): "#10346f",
    ("indigo", 700): "#10346f",
}

UTILITIES = (
    "text|bg|border|ring|ring-offset|from|via|to|fill|stroke|outline|divide|"
    "placeholder|decoration|caret|accent|shadow"
)

PAT = re.compile(
    r"(?<![\w-])(?P<util>" + UTILITIES + r")-(?P<fam>[a-z]+)-(?P<shade>\d{2,3})"
    r"(?:/(?P<op>\d{1,3}))?(?![\w-])"
)

# opacite appliquee selon la nuance, par type d'utilitaire
BG_OPACITY = {50: 15, 100: 30, 200: 40, 300: 70, 400: 70}
BORDER_OPACITY = {50: 20, 100: 30, 200: 40, 300: 60, 400: 60}
TEXT_OPACITY = {50: 70, 100: 80, 200: 90}


def resolve(util, fam, shade, op):
    """Retourne la classe arbitraire equivalente, ou None si deja conforme."""
    if fam not in FAMILY and fam not in NEUTRAL:
        return None

    if fam in NEUTRAL:
        color = NEUTRAL_SHADE.get(shade)
        if color is None:
            return None
        return "%s-[%s]" % (util, color)

    color = FAMILY_DARK.get((fam, shade), FAMILY[fam])

    if op:
        # opacite explicite d'origine : on la conserve avec la teinte pleine
        return "%s-[%s]/%s" % (util, color, op)

    if util == "bg":
        alpha = BG_OPACITY.get(shade)
    elif util in ("border", "ring", "ring-offset", "divide", "outline"):
        alpha = BORDER_OPACITY.get(shade)
    elif util == "text":
        alpha = TEXT_OPACITY.get(shade)
    else:
        alpha = None

    if alpha and alpha < 100:
        return "%s-[%s]/%d" % (util, color, alpha)
    return "%s-[%s]" % (util, color)


def read_bytes(path):
    with io.open(path, "rb") as fh:
        return fh.read()


def write_bytes(path, raw):
    with io.open(path, "wb") as fh:
        fh.write(raw)


def main():
    counter = collections.Counter()
    files_changed = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in ("node_modules", "dist")]
        for name in filenames:
            if not name.endswith((".ts", ".tsx", ".css")):
                continue
            path = os.path.join(dirpath, name)
            raw = read_bytes(path)
            try:
                text = raw.decode("utf-8")
            except UnicodeDecodeError:
                continue

            def repl(match):
                util = match.group("util")
                fam = match.group("fam")
                shade = int(match.group("shade"))
                op = match.group("op")
                new = resolve(util, fam, shade, op)
                if not new:
                    return match.group(0)
                counter[match.group(0)] += 1
                return new

            updated = PAT.sub(repl, text)
            if updated != text:
                write_bytes(path, updated.encode("utf-8"))
                files_changed += 1

    total = sum(counter.values())
    print("migrees : %d occurrences / %d classes distinctes dans %d fichier(s)"
          % (total, len(counter), files_changed))
    for key, count in counter.most_common(25):
        print("  %-26s x%d" % (key, count))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
