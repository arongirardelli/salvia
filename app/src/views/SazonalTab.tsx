import { Fragment, useMemo, useState } from 'react';
import { ChefHat, Clock, Lock, Send, ShoppingBasket, Sparkles, Zap } from 'lucide-react';
import { useStore } from '../store';
import { FOOD } from '../data/foods';
import { buyQty, fmt, household, matchRecipes, shoppingList, sumItems, WEEK, weeklyMenu, type Match, type Patient } from '../engine';
import { Drawer, Empty, MacroBar } from '../ui';

export function RecipeCard({ m, onOpen }: { m: Match; onOpen: () => void }) {
  const r = m.recipe;
  return (
    <button className="recipe" onClick={onOpen} style={{ textAlign: 'left', opacity: m.blocked ? 0.55 : 1 }}>
      <div className="recipe-art" style={{ background: `radial-gradient(circle at 30% 20%, hsl(${r.hue} 60% 96%), hsl(${r.hue} 40% 86%))` }}>
        <span className="recipe-emoji">{r.emoji}</span>
        {m.blocked ? <span className="pill coral"><Lock size={11} /> {m.blocked}</span> : <span className={`pill ${m.status === 'ok' ? '' : 'amber'}`} style={{ background: m.status === 'ok' ? '#fff' : undefined }}>{m.status === 'ok' ? '✓ Dentro das regras' : 'Ajuste sugerido'}</span>}
      </div>
      <div className="recipe-b">
        <h4>{r.name}</h4>
        <div className="row tiny muted" style={{ gap: 10 }}><span className="row" style={{ gap: 4 }}><Clock size={12} /> {r.minutes} min</span><span>{fmt(m.portion, 2)} porção</span><span className="num">{fmt(m.macros.kcal)} kcal</span></div>
        <MacroBar m={m.macros} />
        <div className="tiny num muted">C {fmt(m.macros.cho)} · P {fmt(m.macros.ptn)} · G {fmt(m.macros.lip)} g</div>
        {!m.blocked && <div className="tiny muted">{m.optionIdx > 0 && <b>{m.optionName} · </b>}{m.anchor}</div>}
        {!m.blocked && m.swaps.length > 0 && <div className="tiny" style={{ color: 'var(--sage-600)', fontWeight: 600 }}>Troca liberada: {m.swaps.join(', ')}</div>}
        {!m.blocked && m.outside.length > 0 && <div className="tiny muted">Fora do plano: {m.outside.map((o) => `${o.name} (${fmt(o.kcal)} kcal)`).join(', ')}</div>}
        {m.tip && !m.blocked && <div className="tiny" style={{ color: '#8d6517', fontWeight: 600 }}>{m.tip}</div>}
      </div>
    </button>
  );
}

export function RecipeDrawer({ m, onClose }: { m: Match; onClose: () => void }) {
  const r = m.recipe;
  return (
    <Drawer title={r.name} sub={`${r.minutes} min · rende ${r.servings} ${r.servings > 1 ? 'porções' : 'porção'} · sua porção: ${fmt(m.portion, 2)}`} onClose={onClose}>
      <div className="grid g4" style={{ gap: 8, marginBottom: 16 }}>
        {([['kcal', m.macros.kcal, m.dev.kcal], ['CHO', m.macros.cho, m.dev.cho], ['PTN', m.macros.ptn, m.dev.ptn], ['LIP', m.macros.lip, m.dev.lip]] as const).map(([l, v, d]) => (
          <div key={l} className="card" style={{ padding: 10, boxShadow: 'none' }}>
            <div className="tiny muted">{l}</div><b className="num">{fmt(v)}{l !== 'kcal' ? ' g' : ''}</b>
            <div className={`tiny num ${Math.abs(d) <= 15 ? 'up' : 'down'}`}>{d > 0 ? '+' : ''}{fmt(d)}% vs plano</div>
          </div>
        ))}
      </div>
      <div className="small" style={{ padding: '10px 12px', background: 'var(--sage-50)', borderRadius: 12, marginBottom: 16 }}>
        <b>Por que esta porção:</b> {m.anchor}{m.optionIdx > 0 ? ` (baseada na ${m.optionName.toLowerCase()} da refeição)` : ''}.
        {m.swaps.length > 0 && <> Usa troca liberada pelo nutri: {m.swaps.join(', ').toLowerCase()}.</>}
        {m.outside.length > 0 && <> Fora do plano, dentro da franquia: {m.outside.map((o) => `${o.name.toLowerCase()} (${fmt(o.kcal)} kcal)`).join(', ')}.</>}
      </div>
      <h3 style={{ fontSize: 17, marginBottom: 8 }}>Ingredientes da sua porção</h3>
      {r.ingredients.map((ing) => {
        const g = Math.round((ing.g / r.servings) * m.portion);
        // Escala de cozinha (como no Sazonal): ovo é inteiro, com nota do arredondamento
        const egg = ing.foodId === 'ovo' ? Math.max(1, Math.round(g / 50)) : 0;
        return (
          <div key={ing.foodId} className="row between small" style={{ padding: '7px 0', borderTop: '1px solid var(--line-2)' }}>
            <span>{FOOD[ing.foodId].name}{egg > 0 && Math.abs(egg * 50 - g) > 8 && <span className="tiny faint"> · arredondado para ovo inteiro</span>}</span>
            <span className="num muted">{egg ? `${egg} ${egg > 1 ? 'ovos' : 'ovo'} (${egg * 50} g)` : `${g} ${FOOD[ing.foodId].unit} · ${household({ foodId: ing.foodId, g })}`}</span>
          </div>
        );
      })}
      <h3 style={{ fontSize: 17, margin: '18px 0 8px' }}>Modo de preparo</h3>
      <ol className="small" style={{ paddingLeft: 18, margin: 0, display: 'grid', gap: 6 }}>{r.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      {m.complements.length > 0 && (
        <>
          <h3 style={{ fontSize: 17, margin: '18px 0 8px' }}>Complete com (do seu plano)</h3>
          {m.complements.map((c) => <div key={c.foodId} className="row between small" style={{ padding: '7px 0', borderTop: '1px solid var(--line-2)' }}><span>{FOOD[c.foodId].name}</span><span className="num muted">{c.g} {FOOD[c.foodId].unit} · {household(c)}</span></div>)}
        </>
      )}
    </Drawer>
  );
}

export default function SazonalTab({ p }: { p: Patient }) {
  const { toast } = useStore();
  const [sec, setSec] = useState<'receitas' | 'semana' | 'compras'>('receitas');
  const meals = p.plan.variants[0].meals;
  const [mealId, setMealId] = useState(meals[2]?.id ?? meals[0].id);
  const [open, setOpen] = useState<Match | null>(null);
  const meal = meals.find((m) => m.id === mealId)!;
  const matches = useMemo(() => matchRecipes(meal, p, true), [meal, p]);
  const menu = useMemo(() => weeklyMenu(p), [p]);
  const shop = useMemo(() => shoppingList(menu), [menu]);
  const recipeCount = menu.flat().filter((s) => s.match).length;

  return (
    <>
      <div className="hero-band" style={{ marginBottom: 18 }}>
        <div className="row between wrap" style={{ position: 'relative', zIndex: 1 }}>
          <div>
            <div className="eyebrow" style={{ color: 'var(--sage)' }}>Integração Sazonal Chef</div>
            <h2 style={{ margin: '4px 0 6px' }}>Plano de {p.name.split(' ')[0]} → {recipeCount} refeições com receita nesta semana</h2>
            <div className="row wrap small" style={{ gap: 16, opacity: .85 }}>
              <span className="row" style={{ gap: 6 }}><Zap size={14} /> Dieta já estruturada: sem leitura de PDF, custo de IA zero</span>
              <span className="row" style={{ gap: 6 }}><Sparkles size={14} /> Porções escaladas para bater os macros</span>
            </div>
          </div>
          <button className="btn btn-gold" onClick={() => toast(`Cardápio e lista de compras enviados ao app de ${p.name.split(' ')[0]}`)}><Send size={15} /> Enviar ao app do paciente</button>
        </div>
      </div>

      <div className="seg" style={{ marginBottom: 16 }}>
        <button className={sec === 'receitas' ? 'on' : ''} onClick={() => setSec('receitas')}><ChefHat size={13} style={{ verticalAlign: -2 }} /> Receitas por refeição</button>
        <button className={sec === 'semana' ? 'on' : ''} onClick={() => setSec('semana')}>Cardápio da semana</button>
        <button className={sec === 'compras' ? 'on' : ''} onClick={() => setSec('compras')}><ShoppingBasket size={13} style={{ verticalAlign: -2 }} /> Lista de compras</button>
      </div>

      {sec === 'receitas' && (
        <>
          <div className="row wrap" style={{ gap: 8, marginBottom: 14 }}>
            {meals.map((m) => {
              const t = sumItems(m.items);
              return <button key={m.id} className={`chip ${m.id === mealId ? 'on' : ''}`} onClick={() => setMealId(m.id)}>{m.time} · {m.name} <span style={{ opacity: .6 }} className="num">{fmt(t.kcal)} kcal</span></button>;
            })}
          </div>
          <div className="small muted" style={{ marginBottom: 12 }}>
            Alvo da refeição: <b className="num" style={{ color: 'var(--text)' }}>{fmt(sumItems(meal.items).kcal)} kcal · C {fmt(sumItems(meal.items).cho)} · P {fmt(sumItems(meal.items).ptn)} · G {fmt(sumItems(meal.items).lip)} g</b>, com tolerância de ±{p.rules.kcalMargin}% de energia e ±{p.rules.macroMargin}% de macros.
          </div>
          <div className="grid g4">
            {matches.map((m) => <RecipeCard key={m.recipe.id} m={m} onOpen={() => setOpen(m)} />)}
          </div>
          {!matches.length && <div className="card pad"><Empty icon={<ChefHat size={22} />} title="Nenhuma receita cabe nesta refeição" why="As regras do paciente bloqueiam todas as opções ou a margem está apertada. Afrouxe a margem na seção Regras ou escolha outra refeição." /></div>}
        </>
      )}

      {sec === 'semana' && (
        <div className="card pad" style={{ overflowX: 'auto' }}>
          <div className="week">
            <div />
            {WEEK.map((d, i) => <div key={d} className="head small">{d}<div className="tiny faint">{p.plan.variants.find((v) => v.days.includes(i))?.name.replace('Dia de ', '')}</div></div>)}
            {menu[0].map((_, mi) => (
              <Fragment key={mi}>
                <div className="rowlabel">{menu[0][mi].meal.name}<div className="tiny faint num">{menu[0][mi].meal.time}</div></div>
                {menu.map((day, di) => {
                  const s = day[mi];
                  if (!s) return <div key={`${di}-${mi}`} />;
                  return s.match ? (
                    <button key={`${di}-${mi}`} className="cell" style={{ textAlign: 'left' }} onClick={() => setOpen(s.match!)}>
                      <div style={{ fontSize: 18 }}>{s.match.recipe.emoji}</div>
                      <div className="strong" style={{ lineHeight: 1.25 }}>{s.match.recipe.name}</div>
                      {s.leftover && <div className="tiny" style={{ color: 'var(--sage-600)', fontWeight: 700 }}>🍱 sobra do jantar</div>}
                      <div className="tiny muted num">{fmt(s.match.macros.kcal)} kcal</div>
                    </button>
                  ) : (
                    <div key={`${di}-${mi}`} className="cell plan">
                      <div className="tiny strong" style={{ marginBottom: 2 }}>Do plano</div>
                      {s.meal.items.slice(0, 3).map((it) => FOOD[it.foodId].name.split(' ')[0]).join(', ')}
                    </div>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      )}

      {sec === 'compras' && (
        <div className="grid g3">
          {Object.entries(shop).map(([aisle, lines]) => (
            <div key={aisle} className="card">
              <div className="card-h"><h3>{aisle}</h3><span className="pill line">{lines.length} itens</span></div>
              <div style={{ padding: '8px 22px 16px' }}>
                {lines.map((l) => (
                  <label key={l.food.id} className="row between small" style={{ padding: '7px 0', borderTop: '1px solid var(--line-2)', cursor: 'pointer' }}>
                    <span className="row" style={{ gap: 8 }}><input type="checkbox" style={{ accentColor: 'var(--ink)' }} />{l.food.name.replace(/ (cozid[oa]|grelhad[oa]|assad[oa]|refogad[oa])$/, '')}</span>
                    <b className="num">{buyQty(l)}</b>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {open && <RecipeDrawer m={open} onClose={() => setOpen(null)} />}
    </>
  );
}
