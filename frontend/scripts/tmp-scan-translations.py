import re, sys, io

PATH = r'C:\Users\Tresor\Documents\hallam\frontend\src\hooks\useTranslation.ts'
TERM = re.compile(r'vehicle|car|promoter|dealership|dealer', re.I)

lines = io.open(PATH, encoding='utf-8-sig').read().split('\n')
key_re = re.compile(r"^(\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*):(\s*)'(.*)',?\s*$")

lang = None
unparsed = []
for i, line in enumerate(lines, 1):
    s = line.strip()
    if s.startswith("en: {") or s.startswith("fr: {") or s.startswith("es: {"):
        lang = s.split(':')[0]
        continue
    if s in ('},', '}'):
        lang = None
        continue
    m = key_re.match(line)
    if not m:
        if TERM.search(line):
            unparsed.append((i, lang, line))
        continue
    key, val = m.group(2), m.group(5)
    if TERM.search(val):
        print(f'{i}\t{lang}\t{key}\t{val}')

print('--- UNPARSED LINES WITH TERM ---', file=sys.stderr)
for i, lang, line in unparsed:
    print(f'{i}\t{lang}\t{line}', file=sys.stderr)
