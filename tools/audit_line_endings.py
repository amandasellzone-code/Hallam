"""Diagnostic des fins de ligne : compare l'etat de travail a HEAD.

Detecte les fins de ligne cassees (CRCRLF) introduites par un script de
remplacement de texte.
"""
import io
import os
import subprocess
import sys

REPO = r"C:\Users\Tresor\Documents\hallam"


def stats(raw: bytes):
    crlf = raw.count(b"\r\n")
    lf = raw.count(b"\n")
    cr = raw.count(b"\r")
    return {
        "crcrlf": raw.count(b"\r\r\n"),
        "crlf": crlf,
        "lf": lf,
        "lone_cr": cr - crlf,
        "bare_lf": lf - crlf,
        "bytes": len(raw),
    }


def main() -> int:
    changed = subprocess.run(
        ["git", "-C", REPO, "diff", "--name-only", "HEAD"],
        capture_output=True, text=True,
    ).stdout.split()

    problems = []
    for rel in changed:
        path = os.path.join(REPO, rel.replace("/", os.sep))
        if not os.path.isfile(path):
            continue
        with io.open(path, "rb") as fh:
            now = fh.read()
        try:
            before = subprocess.run(
                ["git", "-C", REPO, "show", "HEAD:" + rel],
                capture_output=True,
            ).stdout
        except Exception:
            before = b""
        s_now = stats(now)
        s_before = stats(before) if before else None
        if s_now["crcrlf"] or s_now["lone_cr"]:
            problems.append((rel, s_before, s_now))

    if not problems:
        print("Aucun fichier avec CRCRLF ou CR isole.")
        return 0

    print("%d fichier(s) concerne(s) :" % len(problems))
    for rel, before, now in problems:
        print("  %s" % rel)
        if before:
            print("     HEAD : crcrlf=%d crlf=%d lf=%d lone_cr=%d bare_lf=%d"
                  % (before["crcrlf"], before["crlf"], before["lf"], before["lone_cr"], before["bare_lf"]))
        print("     NOW  : crcrlf=%d crlf=%d lf=%d lone_cr=%d bare_lf=%d"
              % (now["crcrlf"], now["crlf"], now["lf"], now["lone_cr"], now["bare_lf"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
