"""Map a hadith in the AhmedBaset/hadith-json copy (sequential idInBook) to its sunnah.com number,
by matching its English against the fawazahmed0/hadith-api copy, whose `arabicnumber` is the sunnah.com
number (Muslim 918.01 -> 918a) and whose `reference` is the sunnah.com in-book reference."""
import json, os, re, string

FAWAZ = os.environ.get('FAWAZ_DATA', '/tmp/claude-0/hj')
_maps = {}


def _key(t, n=90):
    t = re.sub(r'\(?\s*p\.?\s*b\.?\s*u\.?\s*h\.?\s*\)?', '', t.lower())
    return re.sub(r'[^a-z]', '', t)[:n]


def _num(book, x):
    s = str(x)
    if book == 'muslim' and '.' in s:
        a, b = s.split('.')
        return a + string.ascii_lowercase[int(b) - 1]
    return s.split('.')[0] if s.endswith('.0') else s


def _load(book, n):
    if (book, n) not in _maps:
        p = os.path.join(FAWAZ, f'fz-eng-{book}.json')
        m = {}
        if os.path.exists(p):
            for h in json.load(open(p))['hadiths']:
                k = _key(h['text'], n)
                if len(k) >= min(n, 40):
                    m.setdefault(k, []).append(h)
                m.setdefault('__all__', []).append(h)
        _maps[(book, n)] = m
    return _maps[(book, n)]


def _similar(a, b):
    import difflib
    a, b = _key(a, 600), _key(b, 600)
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()


def sunnah_entry(book, english, approx=None):
    """The fawazahmed0 entry for this hadith: the one whose English starts the same (90 letters) and,
    when several do, is closest in number; for shorter prefixes, only one that is at least 85% similar."""
    for n in (90, 50, 30):
        c = _load(book, n).get(_key(english, n))
        if not c:
            continue
        if len(c) == 1 and n == 90:
            return c[0]
        best = max(c, key=lambda h: (round(_similar(english, h['text']), 2), -abs(h['hadithnumber'] - (approx or 0))))
        if n == 90 or _similar(english, best['text']) >= 0.85:
            return best
    # Last resort: small typos in one copy (e.g. "Allah' Apostle") break the prefix key. Compare the
    # whole text with nearby entries and accept only a near-identical one.
    if approx:
        near = [h for h in _load(book, 90).get('__all__', []) if abs(h['hadithnumber'] - approx) <= 400]
        if near:
            best = max(near, key=lambda h: _similar(english, h['text']))
            if _similar(english, best['text']) >= 0.9:
                return best
    return None


def sunnah_number(book, english, approx=None):
    """Return (number, in_book_ref) or (None, None)."""
    h = sunnah_entry(book, english, approx)
    if not h:
        return None, None
    r = h.get('reference') or {}
    return _num(book, h.get('arabicnumber', h['hadithnumber'])), (f"Book {r['book']}, Hadith {r['hadith']}" if r else None)
