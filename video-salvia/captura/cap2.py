import sys
from playwright.sync_api import sync_playwright
URL="https://salvia-nutri.arongirardelli.workers.dev/"; OUT="captura/cards"
JS="""([sel,txt])=>{const els=[...document.querySelectorAll(sel)].filter(e=>e.innerText.toLowerCase().includes(txt.toLowerCase()));
if(!els.length) return null; els.sort((a,b)=>a.getBoundingClientRect().width*a.getBoundingClientRect().height-b.getBoundingClientRect().width*b.getBoundingClientRect().height);
const e=els[0]; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return [r.x,r.y,r.width,r.height];}"""
def card(page,txt,name,sel='.card',pad=0):
    r=page.evaluate(JS,[sel,txt]); 
    if not r: print("MISS",name,txt); return
    page.wait_for_timeout(700); r=page.evaluate(JS,[sel,txt])
    x,y,w,h=r; page.screenshot(path=f"{OUT}/{name}.png",clip={"x":x-pad,"y":y-pad,"width":w+2*pad,"height":h+2*pad},omit_background=True); print(name,int(w),int(h),flush=True)
def nav(page,label): page.click(f'nav.topnav button[aria-label="{label}"]'); page.wait_for_timeout(1200)
def tab(page,label): page.click(f'.pd-item[aria-label="{label}"]'); page.wait_for_timeout(1200)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":1920,"height":1080},device_scale_factor=3,locale="pt-BR"); page=ctx.new_page()
    page.goto(URL); page.evaluate("localStorage.clear(); localStorage.setItem('salvia-guide', JSON.stringify({hidden:true,seen:[]}))"); page.reload(); page.wait_for_timeout(2500)
    page.add_style_tag(content=".deco,.orb-btn,.toast{display:none!important} *{animation-duration:0s!important;transition:none!important}")
    card(page,"Radar de atenção","radar"); card(page,"Sua prescrição chega","prescricao",".hero-band"); card(page,"Agenda de hoje","agenda-hoje")
    for i,t in enumerate(["Pacientes ativos","Adesão média","Feedbacks e mensagens","Refeições do Sazonal"]): card(page,t,f"kpi{i}",'.kpi')
    nav(page,"App do paciente"); card(page,"Olá","phone-hoje",'.phone')
    for i,l in enumerate(['hoje','receitas','compras','evolucao','nutri']):
        page.click(f'.app-tabbar button:nth-child({i+1})'); page.wait_for_timeout(900); card(page,"","phone-"+l,'.phone')
    page.click('.app-tabbar button:nth-child(1)')
    card(page,"Como o paciente usa","como-usa")
    nav(page,"Painel da academia")
    for i,t in enumerate(["Alunos com nutricionista","Adesão média ao plano","Resultado acumulado","Receita de nutrição"]): card(page,t,f"gym-kpi{i}",'.kpi')
    card(page,"Retenção de alunos","gym-retencao"); card(page,"Adesão da semana","gym-adesao"); card(page,"Profissionais da unidade","gym-prof")
    nav(page,"Feedbacks"); card(page,"Quem mais respondeu","fb-ranking"); 
    nav(page,"Pacientes"); card(page,"Marina Costa","pac-lista",'.card'); 
    page.get_by_text("Marina Costa").first.click(); page.wait_for_timeout(1500)
    card(page,"Risco de abandono","risco"); card(page,"Entregas do atendimento","entregas"); card(page,"Adesão diária","adesao-diaria"); card(page,"Objetivo","objetivo")
    tab(page,"Plano alimentar"); card(page,"Qualidade do cardápio","qualidade"); card(page,"Total do dia","total-dia"); card(page,"Café da manhã","refeicao")
    r=page.evaluate("()=>{const e=document.querySelector('.macro-pill');const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}")
    page.screenshot(path=f"{OUT}/macro-pill.png",clip=dict(x=r[0]-4,y=r[1]-4,width=r[2]+8,height=r[3]+8)); print("macro",r)
    tab(page,"Sazonal Chef"); card(page,"com receita nesta semana","sazonal")
    tab(page,"Avaliações"); card(page,"Comparar","comparar"); card(page,"Indicadores de risco","risco-ind"); card(page,"Evolução","aval-evol")
    tab(page,"Fotos"); page.screenshot(path=f"{OUT}/fotos-tela.png")
    try:
        page.click('button:has-text("Comparar")'); page.wait_for_timeout(1500); page.screenshot(path=f"{OUT}/fotos-comparar.png"); print("fotos ok")
    except Exception as e: print("fotos",e)
    tab(page,"Exames"); card(page,"Glicemia de jejum","exames"); card(page,"Pontos de atenção","exames-pontos")
    tab(page,"Progresso"); card(page,"Evolução do peso","peso"); card(page,"Composição corporal","composicao")
    tab(page,"Regras"); card(page,"Margens de tolerância","regras"); card(page,"Impacto em tempo real","regras-impacto")
    tab(page,"Energia e metas"); card(page,"Meta proposta","meta"); card(page,"Equações lado a lado","equacoes")
    tab(page,"Acompanhamento"); card(page,"Feedbacks","acomp-fb")
    b.close()
