"""Build English for Hisn al-Muslim, the daily dhikr list and the Home inspirations.

    python3 build_adhkar.py

Input: input/adhkar.json. Output: src/content-i18n/en/adhkar.json and report/adhkar.json.

Sacred text spec (never AI-translated):
  {"q": "2:255"}                         whole verse(s), Saheeh International
  {"q": "21:87", "qx": [[start, end]]}   part of a verse, cut verbatim from Saheeh
  {"h": "book:mirrorId", "hx": [[start, end], ...], "note": "..."}   published hadith English, cut verbatim
  {"empty": "reason", "qaf": {...}}     no published English; left empty (Arabic checked on Qaf)
Our own text: a string (may hold {{Q ..}} / {{H ..}} placeholders) or {"text", "note"}.
"""
import json
import os

import build as B

ROOT = os.path.dirname(os.path.abspath(__file__))
APP = os.path.normpath(os.path.join(ROOT, '..', '..'))


def hadith_field(spec, sec, key, field):
    book, num = spec['h'].split(':')
    h = next((h for h, _ in B.hadith_books()[book] if h['idInBook'] == int(num)), None)
    if not h:
        raise SystemExit(f'{key}.{field}: no hadith {spec["h"]}')
    text, _ = B.excerpt(B.hadith_english(h), spec['hx'], f'{key}.{field}')
    title, translator = B.TRANSLATORS[book]
    sn, sref, surl = B.hadith_cite_fields(book, h)
    note = f'Matched by hand to this narration in the sunnah.com text ({B.MIRROR}).'
    note += (f' English: {translator}, as published on sunnah.com, copied from the mirror; to be checked against sunnah.com.'
             if translator else ' English as published on sunnah.com, copied from the mirror; the translator is not named in the data and must be confirmed.')
    note += B.copy_note(h)
    if h.get('en_src') == 'fawaz':
        sec.report.append({'id': key, 'field': field, 'issue': 'second-copy', 'note': f'{title} {sn}'})
    if not translator:
        sec.report.append({'id': key, 'field': field, 'issue': 'translator', 'note': f'{title} {sn}: translator to confirm'})
    n = sec.cite(f'h:{book}:{num}', verifies=f'{title} {sn}', book=title, ref=sref, url=surl, note=note)
    f = {'kind': 'hadith', 'text': text, 'source': f'{title} {sn}', 'translation': translator or 'sunnah.com (translator to confirm)', 'cite': [n]}
    if spec.get('note'):
        f['note'] = spec['note']
        sec.report.append({'id': key, 'field': field, 'issue': 'english-note', 'note': spec['note']})
    return f


def quran_field(spec, sec, key, field):
    s, rest = spec['q'].split(':')
    a, _, e = rest.partition('-')
    s, a = int(s), int(a)
    e = int(e) if e else a
    full = B.saheeh(s, a, e)
    text = B.excerpt(full, spec['qx'], f'{key}.{field}')[0] if spec.get('qx') else full
    n = sec.cite(f'q{s}:{a}-{e}', verifies=f"Qur'an {s}:{a}" + (f'–{e}' if e > a else ''),
                 book='Saheeh International; Arabic from the Tanzil text', ref=B.ref_str(s, a, e),
                 url=f'https://quran.com/{s}/{a}' + (f'-{e}' if e > a else ''))
    return {'kind': 'quran', 'text': text, 'ref': B.ref_str(s, a, e), 'partOfVerse': bool(spec.get('qx')),
            'translation': B.SAHEEH, 'cite': [n]}


def field(spec, sec, key, name):
    if spec is None:
        return None
    if isinstance(spec, dict) and 'q' in spec:
        return quran_field(spec, sec, key, name)
    if isinstance(spec, dict) and 'h' in spec:
        return hadith_field(spec, sec, key, name)
    if isinstance(spec, dict) and 'empty' in spec:
        sec.report.append({'id': key, 'field': name, 'issue': 'not-found', 'note': spec['empty']})
        f = {'kind': spec.get('kind', 'hadith'), 'text': '', 'translation': None, 'note': spec['empty']}
        if spec.get('qaf'):  # the Arabic was checked on Qaf even though there is no published English
            q = spec['qaf']
            f['cite'] = [sec.cite(f'qaf:{q["url"]}', verifies='The Arabic and its source', book=q['book'], ref=q['ref'], url=q['url'], note=q.get('note'))]
        return f
    return B.our(spec, sec, key, name)


def main():
    inp = json.load(open(os.path.join(ROOT, 'input', 'adhkar.json')))
    sec = B.Section('adhkar')
    out = {
        'schemaVersion': 1, 'section': 'adhkar', 'lang': 'en', 'status': 'draft', 'reviewedBy': '', 'reviewDate': None,
        'translatedAt': inp.get('_date', ''),
        'notes': ('Hisn al-Muslim, the daily dhikr list and the Home inspirations. Arabic stays in src/data/. '
                  'The adhkar themselves are Saheeh International (Qur\'an) or a published hadith translation, cut verbatim; '
                  'titles, category text and virtue lines written as our own summaries are AI translation.'),
        'hisn': {'categories': {}, 'items': {}}, 'dhikr': [], 'inspirations': [],
    }
    for cid, c in inp['categories'].items():
        out['hisn']['categories'][cid] = {k: B.our(c[k], sec, cid, k) for k in ('title', 'subtitle', 'badge')}
    for iid, it in inp['items'].items():
        out['hisn']['items'][iid] = {'title': B.our(it['t'], sec, iid, 'title'), 'text': field(it['text'], sec, iid, 'text'),
                                     **({'virtue': field(it['v'], sec, iid, 'virtue')} if it.get('v') is not None else {})}
    for i, d in enumerate(inp['dhikr']):
        out['dhikr'].append({'text': field(d['text'], sec, f'dhikr{i}', 'text'),
                             **({'virtue': field(d['v'], sec, f'dhikr{i}', 'virtue')} if d.get('v') is not None else {})})
    for i, d in enumerate(inp['inspirations']):
        out['inspirations'].append({'text': field(d['text'], sec, f'inspiration{i}', 'text')})
    out['tips'] = {k: {'title': B.our(v['t'], sec, k, 'title'), 'content': B.our(v['c'], sec, k, 'content'),
                       'evidence': field(v['e'], sec, k, 'evidence')} for k, v in inp.get('tips', {}).items()}
    out['extra'] = {k: {'text': field(v['text'], sec, k, 'text')} for k, v in inp.get('extra', {}).items()}
    out['sources'] = sec.sources
    dst = os.path.join(APP, 'src', 'content-i18n', 'en', 'adhkar.json')
    json.dump(out, open(dst, 'w'), ensure_ascii=False, indent=1)
    json.dump(sec.report, open(os.path.join(ROOT, 'report', 'adhkar.json'), 'w'), ensure_ascii=False, indent=1)
    print('adhkar', len(out['hisn']['items']), len(out['dhikr']), len(out['inspirations']), len(sec.sources))


if __name__ == '__main__':
    main()
