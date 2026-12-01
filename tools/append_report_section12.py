"""Concatene la section 12 dans RAPPORT-MIGRATION.md en preservant l'encodage et les fins de ligne."""
import io
import os
import sys

BASE = r"C:\Users\Tresor\Documents\halam agency"
REPORT = os.path.join(BASE, "RAPPORT-MIGRATION.md")
SECTION = os.path.join(BASE, "rapport_section_12.md")


def detect_newline(raw: bytes) -> str:
    return "\r\n" if b"\r\n" in raw else "\n"


def main() -> int:
    with io.open(REPORT, "rb") as fh:
        report_raw = fh.read()
    with io.open(SECTION, "rb") as fh:
        section_raw = fh.read()

    newline = detect_newline(report_raw)
    report = report_raw.decode("utf-8")
    section = section_raw.decode("utf-8").replace("\r\n", "\n").replace("\r", "\n")

    if "## 12." in report:
        print("SKIP: la section 12 est deja presente dans RAPPORT-MIGRATION.md")
        return 0

    report_norm = report.replace("\r\n", "\n")
    if not report_norm.endswith("\n"):
        report_norm += "\n"

    section_norm = section.strip("\n")
    merged = report_norm + "\n" + section_norm + "\n"
    merged = merged.replace("\n", newline)

    with io.open(REPORT, "w", encoding="utf-8", newline="") as fh:
        fh.write(merged)

    print("OK: section 12 concatenee")
    print("  newline       : %r" % newline)
    print("  taille avant  : %d octets" % len(report_raw))
    print("  taille apres  : %d octets" % len(merged.encode("utf-8")))
    print("  section       : %d octets" % len(section_raw))
    return 0


if __name__ == "__main__":
    sys.exit(main())
