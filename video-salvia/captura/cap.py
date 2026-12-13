import sys, json
from playwright.sync_api import sync_playwright
URL="https://salvia-nutri.arongirardelli.workers.dev/"
OUT=sys.argv[1]
def shot(page,name,full=False):
    page.wait_for_timeout(1400); page.screenshot(path=f"{OUT}/{name}.png", full_page=full); print(name, flush=True)
def nav(page,label):
    page.click(f'nav.topnav button[aria-label="{label}"]')
def tab(page,label):
    page.click(f'[aria-label="{label}"]')
def to_marina(page,tabname=None):
    page.evaluate("""()=>{localStorage.setItem('salvia-guide',JSON.stringify({hidden:false,seen:[]}));window.dispatchEvent(new Event('salvia-guide'))}""")
    page.wait_for_timeout(300)
    page.click('.guide-chip'); page.wait_for_timeout(300)
    page.click('.guide-step:nth-of-type(%d)'%1)  # placeholder
with sync_playwright() as p:
    b=p.chromium.launch()
    for vw,vh,dpr,tag in [(1920,1080,2,"d")]:
        ctx=b.new_context(viewport={"width":vw,"height":vh},device_scale_factor=dpr,locale="pt-BR")
        page=ctx.new_page()
        page.goto(URL); page.evaluate("localStorage.clear(); localStorage.setItem('salvia-guide', JSON.stringify({hidden:true,seen:[]}))"); page.reload(); page.wait_for_timeout(2500)
        shot(page,"hoje"); shot(page,"hoje-full",True)
        for lab,n in [("Pacientes","pacientes"),("Agenda","agenda"),("Feedbacks","feedbacks"),("Biblioteca","biblioteca"),("Painel da academia","academia"),("App do paciente","app")]:
            nav(page,lab); shot(page,n); shot(page,n+"-full",True)
        # Marina: open from pacientes list
        nav(page,"Pacientes"); page.wait_for_timeout(800)
        page.get_by_text("Marina Costa").first.click(); page.wait_for_timeout(1500)
        shot(page,"ficha"); shot(page,"ficha-full",True)
        labels=page.eval_on_selector_all('.pd-item','els=>els.map(e=>e.getAttribute("aria-label"))')
        print(labels)
        for lab in labels:
            if not lab: continue
            page.click(f'.pd-item[aria-label="{lab}"]'); 
            slug=lab.lower().replace(" ","-")
            shot(page,"t-"+slug); shot(page,"t-"+slug+"-full",True)
        page.click('button[aria-label="Sálvia, início"]'); 
        page.click('.orb-btn'); shot(page,"orb")
        page.keyboard.press("Escape")
        ctx.close()
    b.close()
