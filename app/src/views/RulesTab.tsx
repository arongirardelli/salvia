import { useState } from 'react';
import { Ban, Feather, Info, Plus, ShieldCheck, X } from 'lucide-react';
import { useStore } from '../store';
import { FOOD, FOODS, GROUP_LABEL, type Group } from '../data/foods';
import { RECIPES } from '../data/recipes';
import { dietProfile, fmt, matchRecipes, recipeBlock, TAG_LABEL, type Patient, type Rules } from '../engine';

const FREE_CANDIDATES = ['alface', 'tomate', 'pepino', 'cebola', 'alho', 'cafe', 'cenoura', 'abobrinha', 'brocolis', 'pimentao'];
const TAGS = ['lactose', 'gluten', 'animal', 'peixe', 'suino', 'oleaginosa'];

export default function RulesTab({ p }: { p: Patient }) {
  const { update } = useStore();
  const [q, setQ] = useState('');
  const r = p.rules;
  const set = (fn: (r: Rules) => void) => update(p.id, (d) => fn(d.rules));
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const allMeals = p.plan.variants[0].meals;
  const perMeal = allMeals.map((m) => ({ m, ok: matchRecipes(m, p).filter((x) => x.status === 'ok').length, adj: matchRecipes(m, p).filter((x) => x.status === 'ajuste').length }));
  const blocked = RECIPES.filter((rc) => recipeBlock(rc, r, dietProfile(p.plan))).length;
  const results = q.length > 1 ? FOODS.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()) && !r.forbidden.includes(f.id)).slice(0, 6) : [];

  return (
    <div className="grid g-main">
      <div className="grid">
        <div className="card pad">
          <div className="row" style={{ gap: 10, marginBottom: 4 }}><ShieldCheck size={18} color="var(--gold)" /><h3 style={{ fontSize: 19 }}>Margens de tolerância</h3></div>
          <p className="small muted" style={{ marginTop: 0 }}>Quanto o dia ou uma refeição podem se afastar da prescrição quando o paciente troca alimentos ou usa receitas do Sazonal Chef.</p>
          <div className="grid g2">
            <div className="field"><label>Energia por refeição: ±{r.kcalMargin}%</label><input type="range" min={3} max={25} value={r.kcalMargin} onChange={(e) => set((x) => { x.kcalMargin = +e.target.value; })} /></div>
            <div className="field"><label>Macronutrientes: ±{r.macroMargin}%</label><input type="range" min={5} max={40} value={r.macroMargin} onChange={(e) => set((x) => { x.macroMargin = +e.target.value; })} /></div>
            <div className="field"><label>Azeite livre por refeição: {r.freeOilG} ml</label><input type="range" min={0} max={10} value={r.freeOilG} onChange={(e) => set((x) => { x.freeOilG = +e.target.value; })} /></div>
            <div className="field"><label>Tempo máximo de preparo: {r.maxMinutes} min</label><input type="range" min={10} max={90} step={5} value={r.maxMinutes} onChange={(e) => set((x) => { x.maxMinutes = +e.target.value; })} /></div>
          </div>
        </div>

        <div className="card pad">
          <div className="row" style={{ gap: 10, marginBottom: 4 }}><Feather size={18} color="var(--sage-600)" /><h3 style={{ fontSize: 19 }}>Ingredientes livres</h3></div>
          <p className="small muted" style={{ marginTop: 0 }}>Não entram na conta de macros. O paciente usa à vontade, e as receitas que levam esses itens não são penalizadas.</p>
          <div className="row wrap" style={{ gap: 8 }}>
            {FREE_CANDIDATES.map((id) => (
              <button key={id} className={`chip ${r.freeFoods.includes(id) ? 'on' : ''}`} onClick={() => set((x) => { x.freeFoods = toggle(x.freeFoods, id); })}>{FOOD[id].name.replace(/ (crua|cozid[oa]|coado sem açúcar)/, '')}</button>
            ))}
          </div>
        </div>

        <div className="card pad">
          <div className="row" style={{ gap: 10, marginBottom: 4 }}><Ban size={18} color="var(--coral)" /><h3 style={{ fontSize: 19 }}>Restrições</h3></div>
          <p className="small muted" style={{ marginTop: 0 }}>Alergias, intolerâncias, preferências e escolhas clínicas. Bloqueiam trocas e receitas que contenham esses itens.</p>
          <div className="small strong" style={{ marginBottom: 8 }}>Categorias</div>
          <div className="row wrap" style={{ gap: 8 }}>
            {TAGS.map((t) => (
              <button key={t} className={`chip ${r.forbiddenTags.includes(t) ? 'no' : ''}`} onClick={() => set((x) => { x.forbiddenTags = toggle(x.forbiddenTags, t); })}>Sem {TAG_LABEL[t]}</button>
            ))}
          </div>
          <div className="small strong" style={{ margin: '16px 0 8px' }}>Alimentos específicos</div>
          <div className="row wrap" style={{ gap: 8 }}>
            {r.forbidden.map((id) => (
              <span key={id} className="chip no">{FOOD[id].name}<button onClick={() => set((x) => { x.forbidden = x.forbidden.filter((y) => y !== id); })} aria-label="Remover"><X size={12} /></button></span>
            ))}
            <div style={{ position: 'relative' }}>
              <div className="row input" style={{ width: 220, padding: '5px 10px', gap: 6 }}><Plus size={13} className="muted" /><input style={{ border: 0, outline: 0, flex: 1 }} placeholder="Adicionar alimento" value={q} onChange={(e) => setQ(e.target.value)} /></div>
              {results.length > 0 && (
                <div className="card" style={{ position: 'absolute', top: 38, left: 0, width: 280, zIndex: 5, padding: 6 }}>
                  {results.map((f) => <button key={f.id} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '7px 9px', borderRadius: 8 }} onClick={() => { set((x) => { x.forbidden.push(f.id); }); setQ(''); }}>{f.name}</button>)}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="card pad">
          <h3 style={{ fontSize: 19, marginBottom: 4 }}>Trocas que o paciente pode fazer sozinho</h3>
          <p className="small muted" style={{ marginTop: 0 }}>Grupos em que o app oferece equivalentes calculados. Grupos desligados ficam fixos como você prescreveu.</p>
          <div className="row wrap" style={{ gap: 8 }}>
            {(Object.keys(GROUP_LABEL) as Group[]).filter((g) => g !== 'suplementos' && g !== 'outros').map((g) => (
              <button key={g} className={`chip ${r.swapGroups.includes(g) ? 'on' : ''}`} onClick={() => set((x) => { x.swapGroups = toggle(x.swapGroups, g) as Group[]; })}>{GROUP_LABEL[g]}</button>
            ))}
          </div>
          <div className="sep" />
          <label className="row between" style={{ cursor: 'pointer' }}>
            <span><b>Liberar receitas do Sazonal Chef</b><div className="small muted">O paciente recebe receitas, cardápio semanal e lista de compras compatíveis com o plano.</div></span>
            <input type="checkbox" checked={r.recipes} onChange={(e) => set((x) => { x.recipes = e.target.checked; })} style={{ width: 20, height: 20, accentColor: 'var(--ink)' }} />
          </label>
          {r.recipes && (
            <div className="grid" style={{ gap: 14, marginTop: 14, paddingLeft: 12, borderLeft: '2px solid var(--line)' }}>
              <div className="seg" style={{ width: 'fit-content' }}>
                <button className={!r.recipeSwaps ? 'on' : ''} onClick={() => set((x) => { x.recipeSwaps = false; })}>Contenção estrita</button>
                <button className={r.recipeSwaps ? 'on' : ''} onClick={() => set((x) => { x.recipeSwaps = true; })}>Aceitar trocas liberadas</button>
              </div>
              <div className="small muted" style={{ marginTop: -6 }}>{r.recipeSwaps ? 'A receita pode usar alimentos dos grupos que você liberou acima (ex.: arroz integral no lugar de arroz branco).' : 'A receita só pode usar exatamente os alimentos que você prescreveu naquela opção da refeição.'}</div>
              <div className="field"><label>Franquia fora do plano por refeição: {r.outsideKcal} kcal</label><input type="range" min={0} max={150} step={10} value={r.outsideKcal} onChange={(e) => set((x) => { x.outsideKcal = +e.target.value; })} /></div>
              <div className="small" style={{ padding: 12, background: 'var(--gold-soft)', borderRadius: 12 }}>
                <b>Regras fixas, iguais às do Sazonal Chef:</b> a receita precisa trazer a proteína prescrita; cada opção da refeição é avaliada sozinha; a porção é calculada pela proteína prescrita; o carboidrato e o azeite que faltarem viram "complete com" usando alimentos do próprio plano; perfil do plano detectado: <b>{dietProfile(p.plan)}</b>.
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid" style={{ alignContent: 'start', position: 'sticky', top: 20 }}>
        <div className="card pad">
          <h3 style={{ fontSize: 18 }}>Impacto em tempo real</h3>
          <p className="small muted" style={{ marginTop: 4 }}>Receitas do acervo Sazonal compatíveis com cada refeição do dia de treino.</p>
          {perMeal.map(({ m, ok, adj }) => (
            <div key={m.id} className="row between" style={{ padding: '9px 0', borderTop: '1px solid var(--line-2)' }}>
              <span><b className="small">{m.name}</b> <span className="tiny muted">{m.time}</span></span>
              <span className="row" style={{ gap: 6 }}>
                <span className="pill">{ok} dentro</span>
                {adj > 0 && <span className="pill amber">{adj} com ajuste</span>}
              </span>
            </div>
          ))}
          <div className="sep" />
          <div className="row between small"><span className="muted">Receitas bloqueadas pelas restrições</span><b className="num">{blocked} de {RECIPES.length}</b></div>
          <div className="row small muted" style={{ gap: 8, marginTop: 14, padding: 12, background: 'var(--sage-50)', borderRadius: 12, alignItems: 'flex-start' }}>
            <Info size={16} style={{ flex: 'none', marginTop: 2 }} />
            <span>As regras ficam no paciente e valem para o app, para as trocas e para o Sazonal. Margem atual: ±{r.kcalMargin}% de energia e ±{r.macroMargin}% de macros{r.freeOilG ? `, com ${fmt(r.freeOilG)} ml de azeite livre` : ''}.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
