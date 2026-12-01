"""Normalise les fins de ligne des fichiers modifies sur le style de HEAD.

Repare les fins de ligne cassees (CRCRLF) introduites par un remplacement de
texte : le contenu des lignes n'est jamais modifie, seuls les separateurs
sont normalises.
"""
import io
import os
import subprocess
import sys

REPO = r"C:\Users\Tresor\Documents\hallam"


def head_newline(rel: str) -> str:
    """Fin de ligne d'origine du fichier dans HEAD (LF par defaut)."""
    raw = subprocess.run(
        ["git", "-C", REPO, "show", "HEAD:" + rel],
        capture_output=True,
    ).stdout
    if not raw:
        return "\n"
    if b"\r\n" in raw:
        return "\r\n"
    return "\n"


def normalize(raw: bytes, newline: str) -> bytes:
    text = raw.decode("utf-8")
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    if newline == "\r\n":
        text = text.replace("\n", "\r\n")
    return text.encode("utf-8")


def main() -> int:
    changed = subprocess.run(
        ["git", "-C", REPO, "diff", "--name-only", "HEAD"],
        capture_output=True, text=True,
    ).stdout.split()

    fixed = []
    for rel in changed:
        path = os.path.join(REPO, rel.replace("/", os.sep))
        if not os.path.isfile(path):
            continue
        with io.open(path, "rb") as fh:
            raw = fh.read()
        if b"\r" not in raw:
            continue
        newline = head_newline(rel)
        normalized = normalize(raw, newline)
        if normalized == raw:
            continue
        with io.open(path, "wb") as fh:
            fh.write(normalized)
        fixed.append((rel, newline))

    for rel, newline in fixed:
        print("  %-58s -> %s" % (rel, "CRLF" if newline == "\r\n" else "LF"))
    print("\n%d fichier(s) normalise(s)" % len(fixed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
