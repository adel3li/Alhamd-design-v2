"""Splits the 400 blessings into translation sections of about 10, by category and order.

Run: python3 scripts/content-i18n/plan.py  -> writes scripts/content-i18n/sections.json
The 7 blessings of the pilot (journey stage_ibadah) live in that pilot file and are skipped here.
"""
import json, os, collections
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PILOT = {'islam', 'blessing_002', 'blessing_003', 'blessing_005', 'blessing_006', 'blessing_007', 'blessing_009'}
SIZE = 10
d = json.load(open(os.path.join(ROOT, 'src/data/blessings_ar.json')))['blessings']
by = collections.OrderedDict()
for b in sorted(d, key=lambda b: b['order']):
    if b['id'] in PILOT:
        continue
    by.setdefault(b['category'], []).append(b['id'])
sections = []
for cat, ids in by.items():
    n = max(1, round(len(ids) / SIZE))
    per = -(-len(ids) // n)
    for i in range(n):
        chunk = ids[i * per:(i + 1) * per]
        if chunk:
            sections.append({'section': f'blessings/{cat}-{i + 1:02d}', 'category': cat, 'ids': chunk})
batches = []
cur = []
for s in sections:
    cur.append(s['section'])
    if len(cur) == 10:
        batches.append(cur); cur = []
if cur:
    batches.append(cur)
json.dump({'sections': sections, 'batches': batches}, open(os.path.join(ROOT, 'scripts/content-i18n/sections.json'), 'w'), ensure_ascii=False, indent=1)
print(len(sections), 'sections;', [len(b) for b in batches], 'per batch')
