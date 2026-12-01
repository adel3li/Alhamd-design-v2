import sys, build as B
for a in sys.argv[1:]:
    b, n = a.split(':')
    h = next(h for h, _ in B.hadith_books()[b] if h['idInBook'] == int(n))
    print('==', a, B.hadith_cite_fields(b, h)[1]); print(B.hadith_english(h)); print()
