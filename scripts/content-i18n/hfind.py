"""Find an Arabic hadith phrase in the sunnah.com copy and print its published English.
python3 hfind.py "يا مقلب القلوب ثبت قلبي على دينك" [maxchars]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B
q = B.norm(sys.argv[1]); mx = int(sys.argv[2]) if len(sys.argv) > 2 else 500
n = 0
for b in ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah', 'ahmed']:
    for h, a in B.hadith_books().get(b, []):
        if q in a:
            print(f"{b}:{h['idInBook']} (sunnah.com {B.snum(b, h)}) |", B.hadith_english(h)[:mx])
            n += 1
            if n >= 3: sys.exit()
if not n: print('NOT FOUND')
