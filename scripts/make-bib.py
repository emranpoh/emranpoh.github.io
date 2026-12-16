#!/usr/bin/env python3
"""Build publications.bib from _data/pubs.yml.

Papers with a DOI get the publisher's own BibTeX record from doi.org (only the DOI is sent).
Papers without one get an entry built from pubs.yml.
Run again after adding or changing a publication:  python3 scripts/make-bib.py
"""
import re, sys, unicodedata, urllib.request
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parent.parent
pubs = yaml.safe_load((ROOT / '_data/pubs.yml').read_text())
pubs.sort(key=lambda p: str(p.get('sort_key', '')), reverse=True)

def fetch(doi):
    req = urllib.request.Request('https://doi.org/' + doi,
                                 headers={'Accept': 'application/x-bibtex; charset=utf-8',
                                          'User-Agent': 'publications-bib-builder'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8').strip()

def split_fields(body):
    """Split 'a={..}, b=Apr, c={..}' at top-level commas."""
    out, depth, cur = [], 0, ''
    for ch in body:
        if ch == '{': depth += 1
        elif ch == '}': depth -= 1
        if ch == ',' and depth == 0:
            out.append(cur); cur = ''
        else:
            cur += ch
    if cur.strip(): out.append(cur)
    fields = []
    for f in out:
        if '=' not in f: continue
        k, v = f.split('=', 1)
        v = v.strip()
        if v.startswith('{') and v.endswith('}'): v = v[1:-1]
        fields.append((k.strip().lower(), v.strip()))
    return fields

def parse(bib):
    m = re.match(r'\s*@(\w+)\s*\{\s*[^,]*,(.*)\}\s*$', bib, re.S)
    return m.group(1).lower(), split_fields(m.group(2))

def names(authors):
    """'A. Tan, Jeannie Lee, and Kyrin Liong' -> 'Tan, A. and Lee, Jeannie and Liong, Kyrin'"""
    parts = [a.strip() for a in re.split(r',\s*(?:and\s+)?|\s+and\s+', authors) if a.strip()]
    out = []
    for a in parts:
        bits = a.split()
        out.append(bits[-1] + ', ' + ' '.join(bits[:-1]) if len(bits) > 1 else a)
    return ' and '.join(out)

def ascii_word(s):
    return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()

STOP = {'a', 'an', 'the', 'of', 'in', 'on', 'for', 'to', 'and', 'with'}
used_keys = set()

def make_key(first_author_last, year, title):
    words = [w for w in re.findall(r"[A-Za-z]+", ascii_word(title)) if w not in STOP]
    key = f"{ascii_word(first_author_last)}{year}{words[0] if words else ''}"
    base, n = key, 1
    while key in used_keys:
        key = f"{base}{'bcdefgh'[n - 1]}"; n += 1
    used_keys.add(key)
    return key

ORDER = ['author', 'title', 'booktitle', 'series', 'publisher', 'address', 'year', 'month',
         'pages', 'isbn', 'issn', 'doi', 'url', 'note']

def render(kind, key, fields):
    d = dict(fields)
    d.pop('collection', None)
    if 'pages' in d: d['pages'] = d['pages'].replace('–', '--')
    if 'url' in d and 'doi' in d: d['url'] = 'https://doi.org/' + d['doi']
    keys = [k for k in ORDER if k in d] + [k for k in d if k not in ORDER]
    lines = []
    for k in keys:
        v = d[k]
        if k == 'month' and re.fullmatch(r'[a-z]{3,9}', v, re.I):
            lines.append(f'  {k} = {v[:3].lower()}')
        elif k == 'title':
            lines.append(f'  {k} = {{{{{v}}}}}')   # double braces keep capitals
        else:
            lines.append(f'  {k} = {{{v}}}')
    return f'@{kind}{{{key},\n' + ',\n'.join(lines) + '\n}'

# Publisher records that get a name wrong, fixed here so a rebuild never brings the error back.
# IEEE's record for the ISMAR 2023 paper swaps Shengdong Zhao's given and family names (Crossref has it too).
AUTHOR_FIXES = {'Shengdong, Zhao': 'Zhao, Shengdong'}

def fix_authors(fields):
    out = []
    for k, v in fields:
        if k == 'author':
            for wrong, right in AUTHOR_FIXES.items():
                v = v.replace(wrong, right)
        out.append((k, v))
    return out

entries = []
for p in pubs:
    doi = (p.get('doi') or '').strip()
    if doi:
        kind, fields = parse(fetch(doi))
        fields = [(k, v) for k, v in fields if k != 'doi'] + [('doi', doi)]
        fields = fix_authors(fields)
        if p.get('status') and p['status'] != 'published':
            fields.append(('note', p['status'].capitalize()))
    else:
        kind = 'inproceedings'
        fields = [('author', names(p['authors'])), ('title', p['title']),
                  ('booktitle', p['venue']), ('year', str(p['year']))]
        if p.get('location'): fields.append(('address', p['location']))
        note = (p.get('status') or '').capitalize()
        if p.get('status_note'): note = f"{note} ({p['status_note']})" if note else p['status_note']
        if note: fields.append(('note', note))
    first_last = dict(fields)['author'].split(' and ')[0].split(',')[0]
    entries.append(render(kind, make_key(first_last, p['year'], p['title']), fields))
    print(f"  {'doi.org' if doi else 'pubs.yml'}  {p['title'][:70]}", file=sys.stderr)

header = ("% Publications of Emran Poh, generated from the site's data by scripts/make-bib.py.\n"
          "% Entries with a DOI come from the publisher's record at doi.org.\n\n")
(ROOT / 'publications.bib').write_text(header + '\n\n'.join(entries) + '\n')
print(f'Wrote publications.bib with {len(entries)} entries', file=sys.stderr)
