# uso: python _dev/shoot.py 01-hook 16271d 0.3 1.2 3.2 3.9
import sys, os
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
fr, bg, ts = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs("_check", exist_ok=True); outs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1920,"height":1080})
    for t in ts:
        pg.goto(f"http://127.0.0.1:8765/_dev/harness.html?frame={fr}&t={t}&bg={bg}"); pg.wait_for_function("document.title.length>0",timeout=15000); pg.wait_for_timeout(500)
        o=f"_check/{fr}-t{t}.png"; pg.screenshot(path=o); outs.append((t,o))
        if not pg.title().startswith("OK"): print("!!", pg.title())
    b.close()
ims=[]
for t,o in outs:
    im=Image.open(o).convert("RGB").resize((960,540)); d=ImageDraw.Draw(im); d.rectangle([0,0,110,30],fill="black"); d.text((8,8),f"{t}s",fill="yellow"); ims.append(im)
cols=2; rows=(len(ims)+1)//2; S=Image.new("RGB",(960*cols,540*rows),"black")
for i,im in enumerate(ims): S.paste(im,((i%2)*960,(i//2)*540))
S.save(f"_check/{fr}-folha.jpg",quality=82); print(f"_check/{fr}-folha.jpg")
