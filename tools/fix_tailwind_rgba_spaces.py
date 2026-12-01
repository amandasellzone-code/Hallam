"""Corrige les classes Tailwind arbitraires cassees par les espaces dans rgba()/rgb()/hsl().

Tailwind decoupe les classes sur les espaces : `bg-[rgba(255, 215, 0, 0.08)]` n'est
donc jamais genere. La forme correcte ne contient aucun espace :
`bg-[rgba(255,215,0,0.08)]`.

La correction ne touche QUE les appels de couleur dont le contenu est numerique
(rgba/rgb/hsl/hsla) : aucune chaine de caracteres n'est modifiee.
"""
import collections
import io
import os
import re

ROOT = r"C:\Users\Tresor\Documents\hallam\frontend\src"

# rgba( 255 , 215 , 0 , 0.08 ) -> contenu purement numerique uniquement
COLOR_FUNC = re.compile(
    r"\b(rgba|rgb|hsla|hsl)\(\s*([0-9]+(?:\s*,\s*[0-9]+){2,3}(?:\s*,\s*[0-9.]+)?)\s*\)"
)

counter = collections.Counter()
files_changed = 0


def fix(match):
    func = match.group(1)
    parts = [part.strip() for part in match.group(2).split(",")]
    if not parts:
        return match.group(0)
    fixed = "%s(%s)" % (func, ",".join(parts))
    if fixed != match.group(0):
        counter[match.group(0)] += 1
    return fixed


for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if d not in ("node_modules", "dist")]
    for name in filenames:
        if not name.endswith((".ts", ".tsx")):
            continue
        path = os.path.join(dirpath, name)
        with io.open(path, "rb") as fh:
            raw = fh.read()
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError:
            continue
        updated = COLOR_FUNC.sub(fix, text)
        if updated != text:
            with io.open(path, "wb") as fh:
                fh.write(updated.encode("utf-8"))
            files_changed += 1

print("appels de couleur corriges : %d valeurs distinctes / %d fichier(s)"
      % (len(counter), files_changed))
for key in counter.most_common(12):
    print("  %-46s -> %s" % (key[0][:46], key[1]))
