"""Builds one English content-translation file per section of blessings.

    python3 scripts/content-i18n/build.py blessings/din-01 [more sections...]
    python3 scripts/content-i18n/build.py --all

Inputs
  scripts/content-i18n/sections.json            which blessing ids each section holds (plan.py)
  scripts/content-i18n/input/<section>.json     the hand-written English (see BRIEF.md)
  src/data/blessings_ar.json                    the reviewed Arabic (read only)
  $QURAN_DATA   folder of the npm package @faha1999/al-quran-database@2.2.0, dist/data
                (Saheeh International: ayah-editions/en.sahih.json; Tanzil Arabic: quran-simple-clean.json)
  $HADITH_DATA  folder of AhmedBaset/hadith-json v1.2.0 db/by_book/the_9_books (sunnah.com Arabic + English)
  $SAADI_DATA   folder of Tafsir al-Sa'di per verse, <surah>_<ayah>.json, from spa5k/tafsir_api ar-tafseer-al-saddi
  scripts/content-i18n/qaf.json                 Qaf passages found by hand for items the local checks could not confirm

Output
  src/content-i18n/en/<section>.json  (status "draft")
  scripts/content-i18n/report/<section>.json  what is missing or mismatched, for the batch report

Nothing here edits the Arabic. Verses and hadith are never translated: the English is copied
verbatim from Saheeh International and from the sunnah.com text, and the script refuses an
excerpt that is not found word for word in that text.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
QURAN_DATA = os.environ.get('QURAN_DATA', '/tmp/claude-0/aq/package/dist/data')
HADITH_DATA = os.environ.get('HADITH_DATA', '/tmp/claude-0/hj')
SAADI_DATA = os.environ.get('SAADI_DATA', '/tmp/claude-0/saadi')

AI_LABEL = 'AI translation. Not yet reviewed by a scholar.'
SAHEEH = 'Saheeh International'
TRANSLATORS = {
    'bukhari': ('Sahih al-Bukhari', 'Muhsin Khan'),
    'muslim': ('Sahih Muslim', 'Abdul Hamid Siddiqui'),
    'abudawud': ('Sunan Abi Dawud', 'Ahmad Hasan'),
    'tirmidhi': ("Jami' at-Tirmidhi", None),
    'nasai': ("Sunan an-Nasa'i", None),
    'ibnmajah': ('Sunan Ibn Majah', None),
    'ahmed': ('Musnad Ahmad', None),
}
SUNNAH_SLUG = {'bukhari': 'bukhari', 'muslim': 'muslim', 'abudawud': 'abudawud', 'tirmidhi': 'tirmidhi',
               'nasai': 'nasai', 'ibnmajah': 'ibnmajah', 'ahmed': 'ahmad'}
MIRROR = 'AhmedBaset/hadith-json v1.2.0 (a copy of sunnah.com)'
MIRROR2 = 'fawazahmed0/hadith-api (a second copy of sunnah.com)'


def copy_note(h):
    if h.get('en_src') == 'fawaz':
        return f' The English is copied from {MIRROR2}, because the first copy had dropped part of this text.'
    return ''

# ---------- Arabic normalisation ----------

def norm(t):
    t = re.sub(r'[ؐ-ًؚ-ٰٟۖ-ۭـ]', '', t)
    t = re.sub('[أإآٱ]', 'ا', t)
    t = t.replace('ى', 'ي').replace('ة', 'ه').replace('ؤ', 'و').replace('ئ', 'ي').replace('ء', '')
    t = re.sub(r'[^ء-ي ]', ' ', t)
    return ' '.join(t.split())

# ---------- Qur'an ----------

SURAHS = json.load(open(os.path.join(QURAN_DATA, 'surahs.json')))
AYAHS_PER = {}
_clean = {e['ayah_id']: e['data'] for e in json.load(open(os.path.join(QURAN_DATA, 'ayah-editions/quran-simple-clean.json')))}
_sah = {e['ayah_id']: e['data'] for e in json.load(open(os.path.join(QURAN_DATA, 'ayah-editions/en.sahih.json')))}
_ayahs = json.load(open(os.path.join(QURAN_DATA, 'ayahs.json')))
_gid = {}
for a in _ayahs:
    s, n = a.get('surah_id') or a.get('surah'), a.get('number_in_surah') or a.get('numberInSurah')
    _gid[(s, n)] = a['id']
    AYAHS_PER[s] = max(AYAHS_PER.get(s, 0), n)
SURAH_EN = {s['number']: s['name_en'] for s in SURAHS}
SURAH_BY_AR = {norm(s['name_ar'].replace('سورة', '')): s['number'] for s in SURAHS}
BASM = 'بسم الله الرحمن الرحيم'


def gid(s, a):
    return _gid[(s, a)]


def verse_ar(s, a):
    t = norm(_clean[gid(s, a)])
    if a == 1 and s not in (1, 9) and t.startswith(BASM + ' '):
        t = t[len(BASM) + 1:]
    return t


def saheeh(s, a, e):
    return ' '.join(_sah[gid(s, x)] for x in range(a, e + 1))


def classify_verse(text, s, a):
    """('full'|'partial'|'mismatch', last ayah) for app text cited at s:a."""
    t = norm(text)
    for k in range(0, 10):
        if a + k > AYAHS_PER[s]:
            break
        v = ' '.join(verse_ar(s, x) for x in range(a, a + k + 1))
        if t == v:
            return 'full', a + k
        if t in v and (k == 0 or t not in ' '.join(verse_ar(s, x) for x in range(a, a + k))):
            return 'partial', a + k
    return 'mismatch', a


def ref_str(s, a, e):
    return f"{SURAH_EN[s]} {s}:{a}" + (f"–{e}" if e > a else '')


def excerpt(full, spec, what):
    """Cut verbatim pieces out of `full`. spec: 'all' or [[start, end], ...]; pieces joined with ' … '."""
    if spec in (None, 'all'):
        return full, False
    pieces = []
    for start, end in spec:
        i = full.find(start)
        if i < 0:
            raise SystemExit(f'{what}: start not found verbatim: {start!r}')
        j = full.find(end, i)
        if j < 0:
            raise SystemExit(f'{what}: end not found verbatim after start: {end!r}')
        pieces.append(full[i:j + len(end)].rstrip(',;: '))
    out = ' … '.join(pieces)
    return out, out != full

# ---------- hadith ----------

_hadith = {}


def hadith_books():
    if not _hadith:
        for b in TRANSLATORS:
            p = os.path.join(HADITH_DATA, f'{b}.json')
            if os.path.exists(p):
                _hadith[b] = [(dict(h, _book=b), norm(h['arabic'])) for h in json.load(open(p))['hadiths']]
    return _hadith


def books_for(src):
    order = []
    if 'متفق' in src:
        order += ['bukhari', 'muslim']
    for k, v in [('البخاري', 'bukhari'), ('مسلم', 'muslim'), ('أبي داود', 'abudawud'), ('أبو داود', 'abudawud'),
                 ('الترمذي', 'tirmidhi'), ('النسائي', 'nasai'), ('ابن ماجه', 'ibnmajah'), ('أحمد', 'ahmed')]:
        if k in src and v not in order:
            order.append(v)
    return order


def find_hadith(text, src, prefer_num=None):
    t = norm(text)
    named = books_for(src)
    others = [b for b in TRANSLATORS if b not in named]
    for b in named + others:
        hits = [h for h, a in hadith_books().get(b, []) if t in a]
        if hits:
            if prefer_num:
                for h in hits:
                    if re.sub(r'[a-z]$', '', str(snum(b, h) or '')) == re.sub(r'[^0-9]', '', str(prefer_num)):
                        return b, h, 'full'
            return b, hits[0], 'full'
    words = t.split()
    for L in (8, 6):
        for b in named:
            for i in range(0, max(1, len(words) - L + 1), max(1, L // 2)):
                w = ' '.join(words[i:i + L])
                hits = [h for h, a in hadith_books().get(b, []) if w in a]
                if hits:
                    return b, hits[0], f'part{L}'
    return None, None, 'none'


def snum(book, h):
    """sunnah.com number of a mirror hadith (the mirror's idInBook is only a running index)."""
    import sunnahnum
    if 'snum' not in h:
        h['snum'], h['sref'] = sunnahnum.sunnah_number(book, mirror_english(h), h['idInBook'])
    return h['snum']


def hadith_cite_fields(book, h):
    n = snum(book, h)
    slug = SUNNAH_SLUG[book]
    if not n and book == 'ahmed':
        n = str(h['idInBook'])
        return n, f'no. {n} as numbered in the mirror (to confirm on sunnah.com)', f'https://sunnah.com/{slug}:{n}'
    if n:
        return n, f'no. {n} (sunnah.com)' + (f'; {h["sref"]}' if h.get('sref') else ''), f'https://sunnah.com/{slug}:{n}'
    return None, f'sunnah.com number not resolved (item {h["idInBook"]} in the mirror)', f'https://sunnah.com/{slug}'


def mirror_english(h):
    e = h['english']
    return ' '.join(' '.join(x for x in [e.get('narrator', '').strip(), e.get('text', '').strip()] if x).split())


def hadith_english(h, book=None):
    """Published English as on sunnah.com. The mirror drops some passages (often text in square brackets);
    when the fawazahmed0 copy of the same hadith is longer, that copy is used instead (h['en_src'] = 'fawaz')."""
    if 'en' in h:
        return h['en']
    en = mirror_english(h)
    h['en_src'] = 'mirror'
    book = book or h.get('_book')
    if book:
        import sunnahnum
        f = sunnahnum.sunnah_entry(book, en, h['idInBook'])
        if f:
            k = lambda t: re.sub(r'[^a-z]', '', t.lower())
            if len(k(f['text'])) - len(k(en)) > 3:
                en = ' '.join(re.sub(r'^(Narrated [^:]{1,80}):(?=\S)', r'\1: ', f['text']).split())
                h['en_src'] = 'fawaz'
    h['en'] = en
    return en

# ---------- al-Sa'di ----------

def saadi_text(s, a):
    p = os.path.join(SAADI_DATA, f'{s}_{a}.json')
    try:
        return norm(json.load(open(p))['text'])
    except Exception:
        return ''


def saadi_found(quote, s, a, e):
    blob = ' '.join(saadi_text(s, x) for x in range(max(1, a - 3), min(AYAHS_PER[s], e + 3) + 1))
    t = norm(quote)
    if t and t in blob:
        for x in range(max(1, a - 3), min(AYAHS_PER[s], e + 3) + 1):
            if t in saadi_text(s, x):
                return x
        return a
    return None

# ---------- building ----------

QAF = json.load(open(os.path.join(HERE, 'qaf.json'))) if os.path.exists(os.path.join(HERE, 'qaf.json')) else {}


class Section:
    def __init__(self, name):
        self.name = name
        self.sources = []
        self.keys = {}
        self.report = []

    def cite(self, key, **src):
        if key not in self.keys:
            n = len(self.sources) + 1
            self.keys[key] = n
            self.sources.append({'n': n, **{k: v for k, v in src.items() if v}})
        return self.keys[key]


H_PLACEHOLDER = re.compile(r'\{\{H (\w+):(\d+)\|([^|}]*)\|([^|}]*)\}\}')
Q_PLACEHOLDER = re.compile(r'\{\{Q (\d+):(\d+)(?:-(\d+))?(?:\|([^|}]*)\|([^|}]*))?\}\}')


def quoted(seg):
    return seg if seg[:1] in '"“' else f'“{seg}”'


def our(text, sec, bid, field):
    """Our own text. {{Q s:a[-e][|start|end]}} inserts Saheeh International verbatim, cited."""
    if text is None:
        return None
    if isinstance(text, dict) and 'pending' in text:
        sec.report.append({'id': bid, 'field': field, 'issue': 'pending', 'note': text['pending']})
        return {'kind': 'ours', 'text': '', 'translation': None, 'note': text['pending'], **({'cite': text['cite']} if text.get('cite') else {})}
    note = None
    if isinstance(text, dict):
        note = text.get('note')
        text = text['text']
    cites = []

    def hrep(m):
        book, num = m.group(1), int(m.group(2))
        h = next((h for h, _ in hadith_books()[book] if h['idInBook'] == num), None)
        if not h:
            raise SystemExit(f'{bid}.{field}: no hadith {book}:{num}')
        seg = excerpt(hadith_english(h), [[m.group(3), m.group(4)]], f'{bid}.{field} {book}:{num}')[0]
        title, translator = TRANSLATORS[book]
        sn, sref, surl = hadith_cite_fields(book, h)
        if not sn:
            sec.report.append({'id': bid, 'field': field, 'issue': 'number', 'note': f'{title}: {sref}'})
        n = sec.cite(f'h:{book}:{num}', verifies='Hadith wording quoted in our text', book=title, ref=sref, url=surl,
                     note=(f'English: {translator}' if translator else 'English as published on sunnah.com; translator to confirm') + f', copied from {MIRROR}.' + copy_note(h))
        cites.append(n)
        return quoted(seg)

    def rep(m):
        s, a = int(m.group(1)), int(m.group(2))
        e = int(m.group(3)) if m.group(3) else a
        full = saheeh(s, a, e)
        seg = full if not m.group(4) else excerpt(full, [[m.group(4), m.group(5)]], f'{bid}.{field} {s}:{a}')[0]
        n = sec.cite(f'q{s}:{a}-{e}', verifies=f"Qur'an {s}:{a}" + (f'–{e}' if e > a else '') + ' (quoted in our text)',
                     book='Saheeh International; Arabic from the Tanzil text', ref=ref_str(s, a, e),
                     url=f'https://quran.com/{s}/{a}' + (f'-{e}' if e > a else ''))
        cites.append(n)
        return quoted(seg)
    out = H_PLACEHOLDER.sub(hrep, Q_PLACEHOLDER.sub(rep, text))
    if '{{' in out:
        raise SystemExit(f'{bid}.{field}: malformed placeholder in {out!r}')
    f = {'kind': 'ours', 'text': out, 'translation': 'AI'}
    if cites:
        f['cite'] = sorted(set(cites))
    if note:
        f['note'] = note
        sec.report.append({'id': bid, 'field': field, 'issue': 'adapted', 'note': note})
    return f


def build_blessing(b, tr, sec):
    bid = b['id']
    o = {}
    for k_in, k_out in [('t', 'title'), ('st', 'shortTitle'), ('o', 'openingLine'), ('td', 'tadabbur'), ('du', 'duaa'), ('jp', 'journalPrompt')]:
        if k_in in tr:
            o[k_out] = our(tr[k_in], sec, bid, k_out)
    if 's' in tr:
        if len(tr['s']) != len(b.get('istisharSteps') or []):
            raise SystemExit(f'{bid}: {len(tr["s"])} steps, Arabic has {len(b.get("istisharSteps") or [])}')
        o['istisharSteps'] = [our(x, sec, bid, f'step{i + 1}') for i, x in enumerate(tr['s'])]

    # Qur'an
    Q = b['quran']
    s, a = Q['surahNumber'], Q['ayahNumber']
    kind, e = classify_verse(Q['textUthmani'], s, a)
    note = 'Arabic checked word for word against the Tanzil Qur\'an text.'
    if kind == 'mismatch':
        n = sec.cite(f'q{s}:{a}', verifies=f"Qur'an {s}:{a}", book='Tanzil Qur\'an text', ref=ref_str(s, a, a),
                     url=f'https://quran.com/{s}/{a}', note='Mismatch: the app\'s Arabic does not match this verse. English left empty.')
        o['quran'] = {'kind': 'quran', 'text': '', 'translation': None, 'ref': ref_str(s, a, a), 'cite': [n],
                      'note': 'The Arabic does not match the cited verse; needs review.'}
        sec.report.append({'id': bid, 'field': 'quran', 'issue': 'mismatch', 'note': f'{s}:{a}'})
    else:
        full = saheeh(s, a, e)
        if kind == 'partial':
            if 'qx' not in tr:
                raise SystemExit(f'{bid}: partial verse {s}:{a}-{e} needs "qx" (the matching Saheeh words). Full: {full}')
            text, _ = excerpt(full, tr['qx'], f'{bid}.quran')
        else:
            text = full
        if e > a:
            note += f' The app cites {s}:{a} but quotes {s}:{a}–{e}.'
            sec.report.append({'id': bid, 'field': 'quran', 'issue': 'reference', 'note': f'cites {s}:{a}, quotes {s}:{a}-{e}'})
        n = sec.cite(f'q{s}:{a}-{e}', verifies=f"Qur'an {s}:{a}" + (f'–{e}' if e > a else ''),
                     book='Saheeh International; Arabic from the Tanzil text', ref=ref_str(s, a, e),
                     url=f'https://quran.com/{s}/{a}' + (f'-{e}' if e > a else ''), note=note)
        o['quran'] = {'kind': 'quran', 'text': text, 'ref': ref_str(s, a, e), 'partOfVerse': kind == 'partial',
                      'translation': SAHEEH, 'cite': [n]}

    # Hadith
    H = b.get('hadith') or {}
    if H.get('text'):
        o['hadith'] = build_hadith(H['text'], H.get('source', ''), tr.get('hprefer') or H.get('number'), tr.get('hx'), sec, bid, 'hadith', tr.get('hnote'), tr.get('hmatch'))

    # Sourced dua
    DS = b.get('duaaSourced')
    if DS and DS.get('text'):
        if DS.get('source') == 'القرآن الكريم':
            m = re.match(r'(.+?)\s+(\d+)(?:[–-](\d+))?$', DS['reference'].strip())
            sn = SURAH_BY_AR.get(norm(m.group(1))) if m else None
            if not sn:
                raise SystemExit(f'{bid}: unknown surah in duaaSourced {DS["reference"]}')
            da, de = int(m.group(2)), int(m.group(3) or m.group(2))
            k, de2 = classify_verse(DS['text'], sn, da)
            if k == 'mismatch':
                o['duaaSourced'] = {'kind': 'quran', 'text': '', 'translation': None, 'note': 'Arabic does not match the cited verse.'}
                sec.report.append({'id': bid, 'field': 'duaaSourced', 'issue': 'mismatch', 'note': DS['reference']})
            else:
                full = saheeh(sn, da, max(de, de2))
                text = full if k == 'full' else excerpt(full, tr.get('dsx') or _missing(bid, 'dsx', full), f'{bid}.duaaSourced')[0]
                n = sec.cite(f'q{sn}:{da}-{max(de, de2)}', verifies=f"Qur'an {sn}:{da}" + (f'–{max(de, de2)}' if max(de, de2) > da else ''),
                             book='Saheeh International; Arabic from the Tanzil text', ref=ref_str(sn, da, max(de, de2)),
                             url=f'https://quran.com/{sn}/{da}' + (f'-{max(de, de2)}' if max(de, de2) > da else ''),
                             note='Arabic checked word for word against the Tanzil Qur\'an text.')
                o['duaaSourced'] = {'kind': 'quran', 'text': text, 'ref': ref_str(sn, da, max(de, de2)), 'partOfVerse': k == 'partial',
                                    'translation': SAHEEH, 'cite': [n]}
        else:
            o['duaaSourced'] = build_hadith(DS['text'], DS.get('source', ''), tr.get('dsprefer') or DS.get('reference'), tr.get('dsx'), sec, bid, 'duaaSourced', tr.get('dsnote'), tr.get('dsmatch'))

    # Scholar
    S = b.get('scholarQuote') or {}
    if S.get('text'):
        o['scholarQuote'] = build_scholar(b, S, tr, sec, s, a, e if kind != 'mismatch' else a)
    return o


def _missing(bid, key, full):
    raise SystemExit(f'{bid}: needs "{key}" excerpt. Full text: {full}')


def build_hadith(text, src, number, spec, sec, bid, field, xnote=None, match=None):
    qaf = QAF.get(f'{bid}.{field}')
    if match:
        mb, mn = match.split(':')
        book, h, how = mb, next(h for h, _ in hadith_books()[mb] if h['idInBook'] == int(mn)), 'manual'
    else:
        book, h, how = find_hadith(text, src, number)
    if not h:
        if qaf:
            n = sec.cite(f'qaf:{qaf["url"]}', verifies=f'Hadith «{" ".join(text.split()[:5])}…»', book=qaf['book'], ref=qaf['ref'], url=qaf['url'], note=qaf.get('note'))
            sec.report.append({'id': bid, 'field': field, 'issue': 'no-english', 'note': 'Found on Qaf, but not in the sunnah.com copy; no published English to quote.'})
            return {'kind': 'hadith', 'text': '', 'source': qaf['book'], 'translation': None, 'cite': [n],
                    'note': 'No published English translation was found for this wording. Not AI-translated.'}
        sec.report.append({'id': bid, 'field': field, 'issue': 'not-found', 'note': src})
        return {'kind': 'hadith', 'text': '', 'source': src, 'translation': None,
                'note': 'Not found in the sunnah.com text or on Qaf. Not AI-translated.'}
    title, translator = TRANSLATORS[book]
    sn, sref, surl = hadith_cite_fields(book, h)
    num = sn or f'(mirror item {h["idInBook"]})'
    if not sn:
        sec.report.append({'id': bid, 'field': field, 'issue': 'number', 'note': f'{title}: {sref}'})
    full = hadith_english(h)
    if spec == 'none':
        en_text = ''
    else:
        if spec is None and len(full) > 600:
            raise SystemExit(f'{bid}.{field}: English is long ({len(full)} chars); give "{"hx" if field == "hadith" else "dsx"}". Arabic: {text}\nEnglish: {full}')
        en_text, _ = excerpt(full, spec, f'{bid}.{field}')
    named = books_for(src)
    note = f'Arabic matched word for word in the sunnah.com text ({MIRROR}).'
    if how != 'full':
        note = (f'The app gives this hadith in its own wording (by meaning); matched by hand to this narration in the sunnah.com text ({MIRROR}).'
                if how == 'manual' else f'Arabic matched in part in the sunnah.com text ({MIRROR}); the app\'s wording differs.')
        sec.report.append({'id': bid, 'field': field, 'issue': 'manual' if how == 'manual' else 'wording',
                           'note': f'{title} {num}: ' + ('matched by hand' if how == 'manual' else 'matched in part only')})
    if named and book not in named:
        note += f' The app names {src}; found in {title}.'
        sec.report.append({'id': bid, 'field': field, 'issue': 'source', 'note': f'app: {src}; found: {title} {num}'})
    if translator:
        note += f' English: {translator}, as published on sunnah.com, copied from the mirror; to be checked against sunnah.com.'
    else:
        note += ' English as published on sunnah.com, copied from the mirror; the translator is not named in the data and must be confirmed.'
    note += copy_note(h)
    if h.get('en_src') == 'fawaz':
        sec.report.append({'id': bid, 'field': field, 'issue': 'second-copy', 'note': f'{title} {num}: English from {MIRROR2}'})
        sec.report.append({'id': bid, 'field': field, 'issue': 'translator', 'note': f'{title} {num}: translator to confirm'})
    n = sec.cite(f'h:{book}:{h["idInBook"]}', verifies=f'Hadith «{" ".join(text.split()[:5])}…»', book=title,
                 ref=sref, url=surl, note=note)
    cites = [n]
    if qaf:
        cites.append(sec.cite(f'qaf:{qaf["url"]}', verifies='Same hadith on Qaf', book=qaf['book'], ref=qaf['ref'], url=qaf['url'], note=qaf.get('note')))
    f = {'kind': 'hadith', 'text': en_text, 'source': f'{title} {num}', 'translation': translator or 'sunnah.com (translator to confirm)', 'cite': cites}
    if xnote:
        f['note'] = xnote
        sec.report.append({'id': bid, 'field': field, 'issue': 'english-note', 'note': f'{title} {num}: {xnote}'})
    if spec == 'none':
        f['translation'] = None
        f['note'] = 'The published English could not be matched to the app\'s excerpt; left empty.'
        sec.report.append({'id': bid, 'field': field, 'issue': 'excerpt', 'note': f'{title} {num}: English excerpt not identifiable'})
    return f


def build_scholar(b, S, tr, sec, s, a, e):
    bid = b['id']
    who = S.get('scholar', '')
    text_en = tr.get('sq')
    attribution = tr.get('sqa') or auto_attribution(S)
    if text_en is None:
        raise SystemExit(f'{bid}: missing "sq" (scholar saying in English)')
    paraphrase = S.get('attributionType') != 'verbatim'
    cites = []
    note = None
    if 'السعدي' in who:
        x = saadi_found(S['text'], s, a, e)
        if x:
            cites.append(sec.cite(f'saadi:{s}:{x}', verifies="al-Sa'di's words", book="Tafsir al-Sa'di (Taysir al-Karim al-Rahman)",
                                  ref=f'on {s}:{x}', url=f'https://quran.com/{s}:{x}/tafsirs/ar-tafseer-al-saddi',
                                  note='Arabic found word for word in the tafsir text (spa5k/tafsir_api copy). A published English translation of this tafsir exists but was not available here.'))
        elif f'{bid}.scholarQuote' not in QAF:
            sec.report.append({'id': bid, 'field': 'scholarQuote', 'issue': 'not-found', 'note': "not found in al-Sa'di's tafsir of the verse"})
    qaf = QAF.get(f'{bid}.scholarQuote')
    if qaf:
        cites.append(sec.cite(f'qaf:{qaf["url"]}', verifies=qaf.get('verifies', 'Saying'), book=qaf['book'], ref=qaf['ref'], url=qaf['url'], note=qaf.get('note')))
        if qaf.get('issue'):
            sec.report.append({'id': bid, 'field': 'scholarQuote', 'issue': 'mismatch', 'note': qaf['issue']})
    elif 'السعدي' not in who and not unattributed(who):
        sec.report.append({'id': bid, 'field': 'scholarQuote', 'issue': 'unchecked', 'note': who})
    if unattributed(who):
        note = 'Not attributed to a named scholar, so there is no source to check.'
    f = {'kind': 'scholar', 'text': text_en, 'attribution': attribution, 'paraphrase': paraphrase,
         'translation': 'AI', 'label': AI_LABEL}
    if cites:
        f['cite'] = cites
    if note:
        f['note'] = note
    return f


WHO_EN = {
    'عبد الرحمن السعدي': "al-Sa'di", 'ابن القيم': 'Ibn al-Qayyim', 'ابن رجب': 'Ibn Rajab', 'ابن تيمية': 'Ibn Taymiyya',
    'ابن الجوزي': 'Ibn al-Jawzi', 'الغزالي': 'al-Ghazali', 'ابن عطاء الله': "Ibn 'Ata' Allah", 'ابن تيمية وابن القيم': 'Ibn Taymiyya and Ibn al-Qayyim',
    'مستفاد من كلام أهل العلم': 'Drawn from the words of the scholars', 'مستفاد من كلام المفسرين': 'Drawn from the words of the exegetes',
    'نخبة من العلماء': 'A selection of scholars', 'إشارة إلى الحديث المتفق عليه': 'An allusion to an agreed-upon hadith',
    'مأثور عن السلف': 'Reported from the early generations', 'مأثور عن أهل العلم': 'Reported from the scholars',
    'مستفاد من شرح الحديث': 'Drawn from an explanation of the hadith', 'مستفاد من شروح الحديث': 'Drawn from explanations of the hadith',
    'إشارة إلى الحديث الصحيح': 'An allusion to an authentic hadith', 'إشارة إلى الحديث': 'An allusion to a hadith',
    'مأثور في فضل العلم': 'A saying on the virtue of knowledge', 'مأثور عن أهل الحكمة': 'Reported from people of wisdom',
    'إشارة إلى أثرٍ عن السلف': 'An allusion to a report from the early generations', 'إشارة إلى كلام بعض العارفين': 'An allusion to the words of some of the knowers of Allah',
}


WORK_EN = {
    'الجواب الكافي': '{}, al-Jawab al-Kafi', 'إحياء علوم الدين': "{}, Ihya' 'Ulum al-Din", 'زاد المعاد': "{}, Zad al-Ma'ad",
    'أسرار الصلاة': '{}, Asrar al-Salah', 'لطائف المعارف': "{}, Lata'if al-Ma'arif", 'درء تعارض العقل والنقل': "{}, Dar' Ta'arud al-'Aql wa al-Naql",
    'بالمعنى': '{}, in meaning', 'مدارج السالكين': '{}, Madarij al-Salikin', 'الداء والدواء': "{}, al-Da' wa al-Dawa'",
    'صيد الخاطر': '{}, Sayd al-Khatir', 'جامع العلوم والحكم': "{}, Jami' al-'Ulum wa al-Hikam",
    'نقله عنه ابن القيم في الوابل الصيب': '{}, quoted by Ibn al-Qayyim in al-Wabil al-Sayyib', 'الحكم': '{}, al-Hikam',
    'بالمعنى من كلامه في الجنة': '{}, in meaning, from his words on Paradise',
}


def auto_attribution(S):
    who = S.get('scholar', '')
    en = WHO_EN.get(who)
    if en is None:
        raise SystemExit(f'no English attribution for {who!r}; give "sqa"')
    work = (S.get('work') or '').strip()
    if who == 'عبد الرحمن السعدي':
        en += ', Taysir al-Karim al-Rahman'
    elif 'التفسير الميسر' in work:
        en += ', al-Tafsir al-Muyassar'
    elif work:
        if work not in WORK_EN:
            raise SystemExit(f'no English for work {work!r}; give "sqa"')
        en = WORK_EN[work].format(en)
    return en + ('' if S.get('attributionType') == 'verbatim' else ' (paraphrase)')


def unattributed(who):
    return any(k in who for k in ['مستفاد', 'نخبة', 'إشارة', 'مأثور'])


def build(section_name, plan, blessings):
    sec = Section(section_name)
    spec = next(s for s in plan['sections'] if s['section'] == section_name)
    inp_path = os.path.join(HERE, 'input', section_name + '.json')
    inp = json.load(open(inp_path))
    out = {}
    for bid in spec['ids']:
        if bid not in inp:
            raise SystemExit(f'{section_name}: no English for {bid}')
        out[bid] = build_blessing(blessings[bid], inp[bid], sec)
    doc = {
        'schemaVersion': 1, 'section': section_name, 'lang': 'en', 'status': 'draft', 'reviewedBy': '', 'reviewDate': None,
        'translatedAt': inp.get('_date', ''),
        'blessings': out, 'sources': sec.sources,
    }
    dst = os.path.join(ROOT, 'src/content-i18n/en', section_name + '.json')
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    json.dump(doc, open(dst, 'w'), ensure_ascii=False, indent=1)
    rp = os.path.join(HERE, 'report', section_name + '.json')
    os.makedirs(os.path.dirname(rp), exist_ok=True)
    json.dump(sec.report, open(rp, 'w'), ensure_ascii=False, indent=1)
    return len(out), len(sec.report)


if __name__ == '__main__':
    plan = json.load(open(os.path.join(HERE, 'sections.json')))
    blessings = {b['id']: b for b in json.load(open(os.path.join(ROOT, 'src/data/blessings_ar.json')))['blessings']}
    names = [s['section'] for s in plan['sections']] if sys.argv[1:] == ['--all'] else sys.argv[1:]
    for nm in names:
        if not os.path.exists(os.path.join(HERE, 'input', nm + '.json')):
            print(nm, 'no input yet'); continue
        print(nm, *build(nm, plan, blessings))
