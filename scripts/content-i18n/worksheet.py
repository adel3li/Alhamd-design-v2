"""Prints what a translator needs for one section: the Arabic fields, and the published English
(Saheeh, sunnah.com) where an excerpt has to be chosen.  python3 worksheet.py blessings/din-01"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B
plan = json.load(open(os.path.join(B.HERE, 'sections.json')))
bl = {b['id']: b for b in json.load(open(os.path.join(B.ROOT, 'src/data/blessings_ar.json')))['blessings']}
for nm in sys.argv[1:]:
    spec = next(s for s in plan['sections'] if s['section'] == nm)
    for bid in spec['ids']:
        b = bl[bid]
        print(f'##### {bid} | {b["title"]} | {b["shortTitle"]}')
        print('O:', b['openingLine'])
        for i, st in enumerate(b.get('istisharSteps') or []):
            print(f'S{i+1}:', st['text'])
        print('TD:', b['tadabbur'])
        print('DU:', b['duaa'])
        print('JP:', b['journalPrompt'])
        Q = b['quran']; s, a = Q['surahNumber'], Q['ayahNumber']
        k, e = B.classify_verse(Q['textUthmani'], s, a)
        if k != 'full':
            print(f'Q {k} {s}:{a}-{e}:', Q['textUthmani'], '|| SAHEEH:', B.saheeh(s, a, e))
        H = b.get('hadith') or {}
        if H.get('text'):
            bk, h, how = B.find_hadith(H['text'], H.get('source', ''), H.get('number'))
            en = B.hadith_english(h) if h else ''
            if not h or how != 'full' or len(en) > 600:
                print(f'H [{H.get("source")}] {how} {bk} {h["idInBook"] if h else ""} len={len(en)}:', H['text'])
                if en: print('   EN:', en)
        DS = b.get('duaaSourced')
        if DS and DS.get('text'):
            if DS['source'] != 'القرآن الكريم':
                bk, h, how = B.find_hadith(DS['text'], DS['source'], DS.get('reference'))
                en = B.hadith_english(h) if h else ''
                print(f'DS hadith [{DS["source"]} {DS["reference"]}] {how} {bk} {h["idInBook"] if h else ""} len={len(en)}:', DS['text'])
                if en: print('   EN:', en)
            else:
                import re
                m = re.match(r'(.+?)\s+(\d+)(?:[–-](\d+))?$', DS['reference'].strip())
                sn = B.SURAH_BY_AR.get(B.norm(m.group(1)))
                k2, e2 = B.classify_verse(DS['text'], sn, int(m.group(2)))
                if k2 != 'full': print(f'DS quran {k2} {sn}:{m.group(2)}-{e2}:', DS['text'], '|| SAHEEH:', B.saheeh(sn, int(m.group(2)), e2))
        S = b['scholarQuote']
        print(f'SQ [{S["scholar"]} | {S.get("work","")} | {S["attributionType"]}]:', S['text'])
