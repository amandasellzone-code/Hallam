"""Detail complet des occurrences vehicule dans AdminManagementPages.tsx."""
import io
import re

PATH = r"C:\Users\Tresor\Documents\hallam\frontend\src\features\admin\pages\AdminManagementPages.tsx"
PAT = re.compile(r"\b(vehicle|vehicles|promoter|promoters|dealership|dealerships|dealer|dealers|automotive|cars?)\b", re.I)

with io.open(PATH, encoding="utf-8", errors="replace") as fh:
    lines = fh.read().split("\n")

for index, line in enumerate(lines, 1):
    if PAT.search(line):
        print("%5d | %s" % (index, line.rstrip()[:200]))
