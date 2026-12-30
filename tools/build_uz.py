#!/usr/bin/env python3
"""O'zbekcha (lotin) namuna do'kon: asosiy kod -> uz/ papkasi.
Ishlatish: python3 tools/build_uz.py   (asosiy fayllar o'zgarsa qayta ishga tushiring)
Ichkarida 'tg' tili o'zbekcha matn bilan almashtiriladi, ruscha qoladi.
Serversiz (faqat telefon xotirasida), narxlar so'mda, +992 raqam yo'q."""
import re, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from uz_tr import TR
from uz_extra import EXTRA
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "uz")
TJ = re.compile("[ӣӯҳқҷғӢӮҲҚҶҒ]")
RATE = 1150  # 1 somoni ~ 1150 so'm

def tr_literals(s, tg_range=None):
    for key in sorted(TR, key=len, reverse=True):
        for q in '"`':
            pat = q + key + q; i = 0; out = []
            while True:
                j = s.find(pat, i)
                if j < 0: out.append(s[i:]); break
                if TJ.search(key): ok = True
                elif tg_range is not None: ok = tg_range[0] <= j < tg_range[1]
                else: ok = bool(re.search(r'(tg:\s*|A\(\s*|\?\s*)$', s[max(0, j - 40):j]))
                out.append(s[i:j]); out.append(q + TR[key] + q if ok else pat); i = j + len(pat)
            s2 = "".join(out)
            if tg_range is not None and s2 != s: tg_range = (tg_range[0], tg_range[1] + len(s2) - len(s))
            s = s2
    return s

def build(name):
    s = open(os.path.join(ROOT, name), encoding="utf-8").read()
    rng = None
    if name == "i18n.js":
        a = s.index("tg: {"); rng = (a, s.index("\n  ru: {"))
    s = tr_literals(s, rng)
    for a, b in EXTRA.get(name, []) + EXTRA.get("*", []):
        if a not in s: print("  !! topilmadi:", name, a[:60]); continue
        s = s.replace(a, b)
    s = s.replace('"ln_', '"lnuz_').replace("'ln_", "'lnuz_")
    if name == "products.js":
        s = re.sub(r'\b(price|old): (\d+)', lambda m: f"{m.group(1)}: {round(int(m.group(2)) * RATE, -4)}", s)
    left = [l.strip()[:90] for l in s.splitlines() if TJ.search(l)]
    if left: print(f"  {name}: {len(left)} qatorda tojikcha qoldi"); [print("   ", x) for x in left[:15]]
    open(os.path.join(OUT, name), "w", encoding="utf-8").write(s)

os.makedirs(OUT, exist_ok=True)
for f in ["i18n.js", "products.js", "app.js", "admin.js", "media.js", "db.js"]: build(f)
cfg = open(os.path.join(ROOT, "config.js"), encoding="utf-8").read()
cfg = tr_literals(cfg)
for a, b in EXTRA["config.js"]:
    cfg2 = re.sub(a, b, cfg)
    if cfg2 == cfg: print("  !! config:", a)
    cfg = cfg2
open(os.path.join(OUT, "config.js"), "w", encoding="utf-8").write(cfg)
h = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
h = h.replace('<html lang="tg">', '<html lang="uz">').replace("<title>Либоси Нав</title>", "<title>Libosi Nav</title>").replace("<head>", '<head>\n<base href="../">', 1)
for f in ["config", "i18n", "products", "db", "media", "app", "admin"]:
    h = re.sub(rf'src="{f}\.js', f'src="uz/{f}.js', h)
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(h)
print("tayyor:", OUT)
