"""Print Saheeh International for refs: python3 sah.py 2:255 3:8-9"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B
for r in sys.argv[1:]:
    s, a = r.split(':'); a, e = (a.split('-') + [a])[:2]
    print(r, '|', B.saheeh(int(s), int(a), int(e)))
