import { createPortal } from 'react-dom';
import { useState } from 'react';
import { ArrowLeftRight, BookmarkPlus, ChevronDown, ChevronRight, ChevronsUpDown, Copy, Droplets, Eye, EyeOff, FileDown, FlaskConical, History, Minus, Pencil, Plus, Search, Send, Smartphone, Trash2, Utensils, Wand2, X } from 'lucide-react';
import { useStore } from '../store';
import { FOOD, FOODS, GROUP_LABEL, type Group } from '../data/foods';
import { equivalents, fitMeals, fmt, household, itemMacros, nowLabel, sumItems, uid, variantTotals, type Item, type Meal, type Patient, type Plan } from '../engine';
import { logChange, pend, targetFor } from '../targets';
import { portionsTotals } from '../clinic';
import { Drawer, Empty, MacroBar, MacroLegend, Modal, TargetBar, Toggle } from '../ui';
import FoodForm from './FoodForm';
import EquivEditor from './EquivEditor';
import PlanPrint from './PlanPrint';
import QuickAccess from './QuickAccess';
import { SEED_TEXT_MODELS } from '../data/library';
import PlanQuality from './PlanQuality';
import { densityClass } from '../data/micros';

type Sel = { mealId: string; opt: number; idx: number };
const DAY = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const DAYL = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export default function PlanEditor({ p }: { p: Patient }) {
  const { update, toast, go, lib, updateLib } = useStore();
  const [vid, setVid] = useState(p.plan.variants[0].id);
  const [view, setView] = useState<'alimentos' | 'equivalentes'>(p.plan.mode);
  const [open, setOpen] = useState<Record<string, boolean>>({ [p.plan.variants[0].meals[2]?.id]: true });
  const [opt, setOpt] = useState<Record<string, number>>({});
  const [sel, setSel] = useState<Sel | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [grp, setGrp] = useState<Group | 'todos'>('todos');
  const [labelEdit, setLabelEdit] = useState<string | null>(null);
  const [newMeal, setNewMeal] = useState<{ name: string; time: string } | null>(null);
  const [presets, setPresets] = useState<{ mealId?: string } | null>(null);
  const [foodForm, setFoodForm] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  const [showCfg, setShowCfg] = useState(false);

  const v = p.plan.variants.find((x) => x.id === vid) ?? p.plan.variants[0];
  const portionsOf = (mid: string) => p.plan.portions[v.id]?.[mid] ?? {};
  const tot = view === 'equivalentes' ? v.meals.reduce((s, m) => { const t = portionsTotals(portionsOf(m.id), m.items.map((i) => i.foodId)); return { kcal: s.kcal + t.kcal, cho: s.cho + t.cho, ptn: s.ptn + t.ptn, lip: s.lip + t.lip, fib: s.fib + t.fib }; }, { kcal: 0, cho: 0, ptn: 0, lip: 0, fib: 0 }) : variantTotals(v);
  const tgt = targetFor(p, v.id);
  const listOf = (m: Meal, o: number) => (o === 0 ? m.items : m.options[o - 1]?.items ?? m.items);
  const first = p.name.split(' ')[0];

  // Edita a variação ativa dentro de uma cópia do paciente
  const edit = (fn: (d: Patient, dv: Plan['variants'][number]) => void) => update(p.id, (d) => fn(d, d.plan.variants.find((x) => x.id === v.id)!));
  const mealOf = (dv: Plan['variants'][number], id: string) => dv.meals.find((x) => x.id === id)!;
  const itemLabel = (m: Meal, foodId: string) => `${v.name} · ${m.name} · ${FOOD[foodId]?.name ?? foodId}`;

  const setQty = (mealId: string, o: number, idx: number, g: number) => edit((d, dv) => {
    const m = mealOf(dv, mealId); const it = listOf(m, o)[idx]; const to = Math.max(0, Math.round(g));
    logChange(d.plan, `${dv.id}:${m.id}:${o}:${it.foodId}`, itemLabel(m, it.foodId), it.g, to); it.g = to;
  });
  const remove = (mealId: string, o: number, idx: number) => edit((d, dv) => {
    const m = mealOf(dv, mealId); const list = listOf(m, o); const it = list[idx];
    logChange(d.plan, `${dv.id}:${m.id}:${o}:${it.foodId}`, itemLabel(m, it.foodId), it.g, null); list.splice(idx, 1);
  });
  const addFood = (mealId: string, o: number, foodId: string) => {
    const g = FOOD[foodId].measures[0].g;
    edit((d, dv) => { const m = mealOf(dv, mealId); listOf(m, o).push({ foodId, g }); logChange(d.plan, `${dv.id}:${m.id}:${o}:${foodId}`, itemLabel(m, foodId), null, g); });
    setAdding(null); setQ('');
  };
  const setLabel = (mealId: string, o: number, idx: number, label: string) => edit((d, dv) => {
    const m = mealOf(dv, mealId); const it = listOf(m, o)[idx];
    if (label.trim()) it.label = label; else delete it.label;
    pend(d.plan, `${dv.id}:${m.id}:${o}:${it.foodId}:label`, `${dv.name} · ${m.name}: descrição de ${FOOD[it.foodId].name} → “${label.trim() || 'padrão'}”`);
  });
  const swap = (s: Sel, foodId: string, g: number) => {
    edit((d, dv) => {
      const m = mealOf(dv, s.mealId); const list = listOf(m, s.opt); const old = list[s.idx];
      d.plan.pending.push({ at: nowLabel(), text: `${dv.name} · ${m.name}: ${FOOD[old.foodId].name} ${old.g} g ⇄ ${FOOD[foodId].name} ${g} g` });
      list[s.idx] = { foodId, g };
    });
    setSel(null); toast('Troca aplicada. Os macros da refeição foram preservados.');
  };
  const addOption = (mealId: string) => edit((d, dv) => {
    const m = mealOf(dv, mealId);
    m.options.push({ id: `${m.id}-o${uid()}`, name: `Opção ${m.options.length + 2}`, items: structuredClone(m.items) });
    pend(d.plan, `${dv.id}:${m.id}:opt${m.options.length}`, `${dv.name} · ${m.name}: nova refeição substituta (opção ${m.options.length + 1})`);
  });
  const removeOption = (mealId: string, o: number) => {
    edit((d, dv) => { const m = mealOf(dv, mealId); m.options.splice(o - 1, 1); pend(d.plan, `${dv.id}:${m.id}:delopt${o}`, `${dv.name} · ${m.name}: opção ${o + 1} removida`); });
    setOpt({ ...opt, [mealId]: 0 });
  };
  const setMeal = (mealId: string, k: 'name' | 'time' | 'note', val: string) => {
    if (k === 'time' && v.meals.some((m) => m.id !== mealId && m.time === val)) return toast('Já existe uma refeição nesse horário.');
    edit((d, dv) => {
      const m = mealOf(dv, mealId); (m as Record<string, unknown>)[k] = val;
      if (k === 'time') dv.meals.sort((a, b) => a.time.localeCompare(b.time));
      pend(d.plan, `${dv.id}:${m.id}:${k}`, `${dv.name} · ${m.name}: ${k === 'note' ? 'observação da refeição atualizada' : k === 'time' ? `horário → ${val}` : `nome → ${val}`}`);
    });
  };
  const addMeal = (name: string, time: string, items: Item[] = [], note?: string) => {
    if (!name.trim() || !time) return toast('Informe nome e horário.');
    if (v.meals.some((m) => m.time === time)) return toast('Esse horário já tem uma refeição. Escolha outro.');
    const id = `m${uid()}`;
    edit((d, dv) => {
      dv.meals.push({ id, name: name.trim(), time, kind: time < '10:00' ? 'cafe' : (time >= '11:30' && time <= '14:00') || time >= '19:00' ? 'principal' : 'lanche', items: structuredClone(items), options: [], note });
      dv.meals.sort((a, b) => a.time.localeCompare(b.time));
      pend(d.plan, `${dv.id}:${id}:new`, `${dv.name}: nova refeição “${name.trim()}” às ${time}`);
    });
    setOpen({ ...open, [id]: true }); setNewMeal(null);
  };
  const delMeal = (m: Meal) => {
    if (!window.confirm(`Excluir a refeição “${m.name}” de ${v.name}?`)) return;
    edit((d, dv) => { dv.meals = dv.meals.filter((x) => x.id !== m.id); pend(d.plan, `${dv.id}:${m.id}:del`, `${dv.name}: refeição “${m.name}” removida`); });
  };
  const dupMeal = (m: Meal) => {
    let [h, mm] = m.time.split(':').map(Number);
    let t = m.time;
    for (let i = 0; i < 12 && v.meals.some((x) => x.time === t); i++) { mm += 30; if (mm >= 60) { h = (h + 1) % 24; mm -= 60; } t = `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; }
    addMeal(`${m.name} (cópia)`, t, m.items, m.note);
  };
  const savePreset = (m: Meal, o: number) => {
    updateLib((l) => l.presets.unshift({ id: `pr${uid()}`, name: m.name, kind: 'refeicao', fav: false, note: m.note ?? '', items: structuredClone(listOf(m, o)) }));
    toast(`“${m.name}” salva em Refeições predefinidas.`);
  };
  const usePreset = (items: Item[], name: string, note: string, mealId?: string) => {
    if (mealId) {
      const o = opt[mealId] ?? 0;
      edit((d, dv) => { const m = mealOf(dv, mealId); const list = listOf(m, o); list.splice(0, list.length, ...structuredClone(items)); if (note && !m.note) m.note = note; pend(d.plan, `${dv.id}:${m.id}:preset`, `${dv.name} · ${m.name}: alimentos substituídos pela refeição predefinida “${name}”`); });
      toast(`“${name}” aplicada em ${mealOf(v, mealId).name}. Use “Fechar a conta” se precisar ajustar à meta.`);
    } else {
      const used = new Set(v.meals.map((m) => m.time));
      const t = ['10:00', '15:30', '16:00', '21:00', '09:30', '22:00'].find((x) => !used.has(x)) ?? '23:00';
      addMeal(name, t, items, note);
    }
    setPresets(null);
  };
  const setPlan = <K extends keyof Plan>(k: K, val: Plan[K], text: string) => update(p.id, (d) => { d.plan[k] = val; pend(d.plan, `plan:${String(k)}`, text); });
  const setDays = (day: number) => edit((d, dv) => {
    const other = d.plan.variants.find((x) => x.id !== dv.id && x.days.includes(day));
    if (dv.days.includes(day)) dv.days = dv.days.filter((x) => x !== day);
    else { dv.days = [...dv.days, day].sort(); if (other) other.days = other.days.filter((x) => x !== day); }
    pend(d.plan, `${dv.id}:days`, `${dv.name}: dias → ${dv.days.map((x) => DAYL[x]).join(', ') || 'nenhum'}`);
  });
  const addVariant = () => {
    const id = `v${uid()}`;
    update(p.id, (d) => { d.plan.variants.push({ ...structuredClone(v), id, name: 'Nova variação', days: [] }); pend(d.plan, `${id}:new`, `Nova variação criada a partir de “${v.name}”`); });
    setVid(id); setShowCfg(true);
  };
  const delVariant = () => {
    if (p.plan.variants.length < 2) return toast('O plano precisa de pelo menos uma variação.');
    if (!window.confirm(`Excluir a variação “${v.name}”? Os dias dela ficam sem plano até você reatribuir.`)) return;
    update(p.id, (d) => { d.plan.variants = d.plan.variants.filter((x) => x.id !== v.id); pend(d.plan, `${v.id}:del`, `Variação “${v.name}” removida`); });
    setVid(p.plan.variants.find((x) => x.id !== v.id)!.id);
  };
  const publish = () => {
    const uncovered = [0, 1, 2, 3, 4, 5, 6].filter((day) => !p.plan.variants.some((x) => x.days.includes(day)));
    if (uncovered.length && !window.confirm(`Atenção: ${uncovered.map((x) => DAYL[x]).join(', ')} sem variação atribuída (o app usa a primeira). Publicar mesmo assim?`)) return;
    update(p.id, (d) => {
      d.plan.version += 1; d.plan.publishedAt = nowLabel();
      d.plan.history.unshift({ at: d.plan.publishedAt, text: `v${d.plan.version} · ${d.plan.pending.map((c) => c.text.split(' · ').slice(1).join(' · ') || c.text).join('; ')}` });
      d.plan.pending = [];
      if (d.stage === 'pronto' || d.stage === 'atendimento') d.stage = 'acompanhamento';
    });
    toast(`Plano v${p.plan.version + 1} publicado${p.plan.hidden ? ' (oculto no app até você liberar)' : `. ${first} recebeu a notificação`}.`);
  };
  const fit = () => {
    const pre = fitMeals(v.meals, tgt, p.rules.freeFoods);
    const n = v.meals.reduce((c, m, mi) => c + m.items.filter((it, ii) => pre[mi].items[ii].g !== it.g).length, 0);
    edit((d, dv) => {
      const fitted = fitMeals(dv.meals, tgt, d.rules.freeFoods);
      dv.meals.forEach((m, mi) => m.items.forEach((it, ii) => {
        const g = fitted[mi].items[ii].g;
        if (g !== it.g) { logChange(d.plan, `${dv.id}:${m.id}:0:${it.foodId}`, `${dv.name} · ${m.name} · ${FOOD[it.foodId].name}`, it.g, g); it.g = g; }
      }));
    });
    toast(n ? 'Porções ajustadas à meta. Revise as alterações antes de publicar.' : 'O plano já está dentro da meta.');
  };
  const print = () => { setPrinting(true); };

  const selItem = sel ? listOf(mealOf(v, sel.mealId), sel.opt)[sel.idx] : null;
  const results = q.length > 1 || grp !== 'todos' ? FOODS.filter((f) => (grp === 'todos' || f.group === grp) && f.name.toLowerCase().includes(q.toLowerCase())).slice(0, 8) : [];
  const allOpen = v.meals.every((m) => open[m.id]);

  const off = (val: number, t: number, m: number) => t > 0 && Math.abs(val - t) / t > m / 100;
  return (
    <div className="grid g-main">
      {/* Totais sempre à vista enquanto monta o plano (com g/kg do peso atual) */}
      {createPortal(<div className="macro-pill" role="status" aria-label={`Totais de ${v.name}`}>
        <div className={`mp-k ${off(tot.kcal, tgt.kcal, p.rules.kcalMargin) ? 'off' : ''}`}><b className="num">{fmt(tot.kcal)}</b><span>kcal · {fmt((tot.kcal / Math.max(1, tgt.kcal)) * 100)}% da meta</span></div>
        {([['P', tot.ptn, tgt.ptn, 'var(--ptn)'], ['C', tot.cho, tgt.cho, 'var(--cho)'], ['G', tot.lip, tgt.lip, 'var(--lip)']] as const).map(([l, g, t, c]) => (
          <div key={l} className={`mp-m ${off(g, t, p.rules.macroMargin) ? 'off' : ''}`}><b className="num"><i style={{ background: c }} />{l} {fmt(g)} g</b><span className="num">{fmt(g / p.weightKg, 1)} g/kg</span></div>
        ))}
      </div>, document.body)}
      <div className="grid" style={{ alignContent: 'start', gap: 14 }}>
        {/* Variações e modo */}
        <div className="row between wrap">
          <div className="row wrap" style={{ gap: 8 }}>
            <div className="seg">
              {p.plan.variants.map((x) => (
                <button key={x.id} className={vid === x.id ? 'on' : ''} onClick={() => setVid(x.id)}>{x.name} <span className="faint tiny">· {x.days.map((d) => DAY[d]).join(' ') || 'sem dias'}</span></button>
              ))}
            </div>
            <button className="btn btn-ghost btn-sm" onClick={addVariant} title="Duplica a variação atual"><Plus size={13} /> Variação</button>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <div className="seg">
              <button className={view === 'alimentos' ? 'on' : ''} onClick={() => setView('alimentos')}>Por alimentos{p.plan.mode === 'alimentos' && <span className="pill" style={{ marginLeft: 6, padding: '0 6px' }}>em uso</span>}</button>
              <button className={view === 'equivalentes' ? 'on' : ''} onClick={() => setView('equivalentes')}>Por equivalentes{p.plan.mode === 'equivalentes' && <span className="pill" style={{ marginLeft: 6, padding: '0 6px' }}>em uso</span>}</button>
            </div>
          </div>
        </div>

        {/* Configurações do plano */}
        <div className="card">
          <button className="row between" style={{ width: '100%', padding: '14px 18px' }} onClick={() => setShowCfg(!showCfg)}>
            <span className="row" style={{ gap: 10 }}>{showCfg ? <ChevronDown size={16} /> : <ChevronRight size={16} />}<b>{p.plan.name}</b>
              {p.plan.hidden ? <span className="pill amber"><EyeOff size={11} /> Oculto no app</span> : <span className="pill"><Eye size={11} /> Visível no app</span>}
              {p.plan.showFrom && <span className="pill line">a partir de {p.plan.showFrom.split('-').reverse().join('/')}</span>}
            </span>
            <span className="small muted">Configurações e dias da semana</span>
          </button>
          {showCfg && (
            <div className="grid" style={{ padding: '0 18px 18px', gap: 12 }}>
              <div className="grid g2" style={{ gap: 12 }}>
                <div className="field"><label>Nome do plano (aparece no app)</label><input className="input" value={p.plan.name} onChange={(e) => setPlan('name', e.target.value, `Nome do plano → “${e.target.value}”`)} /></div>
                <div className="field"><label>Exibir a partir de (opcional)</label><input className="input" type="date" value={p.plan.showFrom ?? ''} onChange={(e) => setPlan('showFrom', e.target.value || undefined, e.target.value ? `Plano agendado para ${e.target.value.split('-').reverse().join('/')}` : 'Agendamento de exibição removido')} /></div>
              </div>
              <Toggle on={p.plan.hidden} onChange={(h) => setPlan('hidden', h, h ? 'Plano ocultado no app' : 'Plano liberado no app')} label="Ocultar plano no app" hint="Útil enquanto monta o plano. O paciente vê “seu nutri está preparando seu plano”." />
              <div className="field">
                <label>Dias de “{v.name}” (cada dia pertence a uma variação)</label>
                <div className="row wrap" style={{ gap: 6 }}>
                  {DAYL.map((l, i) => <button key={l} className={`chip ${v.days.includes(i) ? 'on' : ''}`} onClick={() => setDays(i)}>{l}</button>)}
                  <input className="input" style={{ width: 200, marginLeft: 'auto' }} value={v.name} onChange={(e) => edit((d, dv) => { dv.name = e.target.value; pend(d.plan, `${dv.id}:name`, `Variação renomeada → ${e.target.value}`); })} />
                  <button className="btn btn-ghost btn-sm" onClick={delVariant}><Trash2 size={13} /> Excluir variação</button>
                </div>
              </div>
            </div>
          )}
        </div>

        {view === 'equivalentes' ? (
          <EquivEditor p={p} vid={v.id} />
        ) : (
          <>
            <div className="row between wrap">
              <div className="row small muted" style={{ gap: 6 }}><Droplets size={15} /> Água: <b className="num" style={{ color: 'var(--text)' }}>{fmt(p.plan.waterL, 1)} L/dia</b> <span className="tiny faint">(35 ml/kg = {fmt(p.weightKg * 0.035, 1)} L)</span></div>
              <div className="row" style={{ gap: 6 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setOpen(Object.fromEntries(v.meals.map((m) => [m.id, !allOpen])))}><ChevronsUpDown size={14} /> {allOpen ? 'Recolher' : 'Expandir'} todas</button>
                <button className="btn btn-line btn-sm" title="Ajusta as porções por grupo até o dia bater a meta" onClick={fit}><Wand2 size={14} /> Fechar a conta</button>
              </div>
            </div>

            {v.meals.length === 0 && <div className="card pad"><Empty icon={<Utensils size={22} />} eyebrow="Primeira refeição" title={`${v.name} ainda não tem refeições`} why="Adicione uma refeição abaixo, aplique um modelo da Biblioteca ou use uma refeição salva. Depois, “Fechar a conta” ajusta as porções até o dia bater a meta." /></div>}
            {v.meals.map((m) => {
              const o = Math.min(opt[m.id] ?? 0, m.options.length);
              const list = listOf(m, o);
              const mt = sumItems(list);
              const isOpen = open[m.id];
              return (
                <div className="meal" key={m.id}>
                  <div className="meal-h" onClick={() => setOpen({ ...open, [m.id]: !isOpen })}>
                    {isOpen ? <ChevronDown size={16} className="muted" /> : <ChevronRight size={16} className="muted" />}
                    <div className="meal-time num">{m.time}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="row" style={{ gap: 8 }}><span className="meal-name">{m.name}</span>{m.options.length > 0 && <span className="pill line">{m.options.length + 1} opções</span>}{m.note && <span className="pill line">📝 obs.</span>}</div>
                      <div style={{ maxWidth: 260, marginTop: 6 }}><MacroBar m={mt} /></div>
                    </div>
                    <div className="num small" style={{ textAlign: 'right' }}>
                      <b style={{ fontSize: 15 }}>{fmt(mt.kcal)}</b> <span className="muted">kcal</span>
                      <div className="tiny muted">C {fmt(mt.cho)} · P {fmt(mt.ptn)} · G {fmt(mt.lip)}</div>
                    </div>
                  </div>
                  {isOpen && (
                    <div className="meal-body">
                      <div className="row wrap" style={{ padding: '10px 16px', gap: 8, background: '#fbf9f3' }}>
                        <input className="input num" type="time" value={m.time} style={{ width: 104 }} onChange={(e) => setMeal(m.id, 'time', e.target.value)} />
                        <input className="input" value={m.name} style={{ width: 200 }} onChange={(e) => setMeal(m.id, 'name', e.target.value)} />
                        <span style={{ flex: 1 }} />
                        <button className="icon-btn" title="Duplicar refeição" onClick={() => dupMeal(m)}><Copy size={14} /></button>
                        <button className="icon-btn" title="Salvar como refeição predefinida" onClick={() => savePreset(m, o)}><BookmarkPlus size={15} /></button>
                        <button className="icon-btn" title="Usar uma refeição predefinida aqui" onClick={() => setPresets({ mealId: m.id })}><Utensils size={14} /></button>
                        <button className="icon-btn" title="Excluir refeição" onClick={() => delMeal(m)}><Trash2 size={14} /></button>
                      </div>
                      <div className="row wrap" style={{ padding: '8px 16px', gap: 6 }}>
                        {[m.items, ...m.options.map((x) => x.items)].map((_, i) => (
                          <button key={i} className={`chip ${o === i ? 'on' : ''}`} onClick={() => setOpt({ ...opt, [m.id]: i })}>{i === 0 ? 'Principal' : `Opção ${i + 1}`}</button>
                        ))}
                        {o > 0 && <button className="btn btn-ghost btn-sm" onClick={() => removeOption(m.id, o)}><X size={13} /> Remover opção {o + 1}</button>}
                        <button className="btn btn-ghost btn-sm" onClick={() => addOption(m.id)}><Plus size={13} /> Refeição substituta</button>
                      </div>
                      <div className="food-row head"><span>Alimento</span><span>Quantidade</span><span>Medida caseira</span><span className="r">CHO</span><span className="r">PTN</span><span className="r">LIP</span><span className="r">kcal</span><span /></div>
                      {list.map((it, idx) => {
                        const mm = itemMacros(it);
                        const free = p.rules.freeFoods.includes(it.foodId);
                        const step = FOOD[it.foodId].measures[0].g >= 40 ? 10 : 5;
                        const lk = `${m.id}:${o}:${idx}`;
                        return (
                          <div key={it.foodId + idx}>
                            <div className="food-row">
                              <span style={{ minWidth: 0 }}>
                                <span className="strong">{it.label || FOOD[it.foodId].name}</span>{free && <span className="free-tag">LIVRE</span>}
                                {it.label && <div className="tiny faint">cálculo: {FOOD[it.foodId].name}</div>}
                              </span>
                              <span className="qty">
                                <button onClick={() => setQty(m.id, o, idx, it.g - step)} aria-label="Diminuir"><Minus size={12} /></button>
                                <input value={it.g} onChange={(e) => setQty(m.id, o, idx, Number(e.target.value.replace(/\D/g, '')) || 0)} />
                                <button onClick={() => setQty(m.id, o, idx, it.g + step)} aria-label="Aumentar"><Plus size={12} /></button>
                              </span>
                              <span className="muted small">{household(it)}</span>
                              <span className="r num">{fmt(mm.cho, 1)}</span><span className="r num">{fmt(mm.ptn, 1)}</span><span className="r num">{fmt(mm.lip, 1)}</span><span className="r num strong">{fmt(mm.kcal)}</span>
                              <span className="row" style={{ gap: 0, justifyContent: 'flex-end' }}>
                                <button className="icon-btn" title="Descrição personalizada (o cálculo continua pelo alimento)" onClick={() => setLabelEdit(labelEdit === lk ? null : lk)}><Pencil size={13} /></button>
                                <button className="icon-btn" title="Equivalentes calculados" onClick={() => setSel({ mealId: m.id, opt: o, idx })}><ArrowLeftRight size={14} /></button>
                                <button className="icon-btn" title="Remover" onClick={() => remove(m.id, o, idx)}><Trash2 size={13} /></button>
                              </span>
                            </div>
                            {labelEdit === lk && (
                              <div className="row" style={{ padding: '0 16px 10px', gap: 8 }}>
                                <input className="input" autoFocus placeholder="Ex.: Pão francês ou 2 fatias de pão de forma ou 40 g de tapioca" defaultValue={it.label ?? ''} onBlur={(e) => setLabel(m.id, o, idx, e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { setLabel(m.id, o, idx, (e.target as HTMLInputElement).value); setLabelEdit(null); } }} />
                                <span className="tiny muted" style={{ maxWidth: 260 }}>O paciente vê este texto. Macros e trocas seguem calculados por “{FOOD[it.foodId].name}”.</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      <div className="row between small" style={{ padding: '8px 16px', background: '#fbf9f3', borderTop: '1px solid var(--line-2)' }}>
                        <b>Total da {o === 0 ? 'refeição' : `opção ${o + 1}`}</b>
                        <span className="num">C {fmt(mt.cho)} g · P {fmt(mt.ptn)} g · G {fmt(mt.lip)} g · <b>{fmt(mt.kcal)} kcal</b> · fibras {fmt(mt.fib)} g{(() => { const g = list.reduce((t, i) => t + i.g, 0); if (!g) return null; const d = mt.kcal / g; const c = densityClass(d); return <> · <span className={`tone-${c.tone}`} title="Densidade calórica da refeição (kcal/g)">{fmt(d, 2)} kcal/g, {c.label}</span></>; })()}</span>
                      </div>
                      <div style={{ padding: '10px 16px', borderTop: '1px solid var(--line-2)' }}>
                        {adding === m.id ? (
                          <div style={{ position: 'relative' }}>
                            <div className="row" style={{ gap: 8 }}>
                              <div className="row input" style={{ gap: 8, flex: 1 }}><Search size={14} className="muted" /><input autoFocus style={{ border: 0, outline: 0, flex: 1, background: 'transparent' }} placeholder="Buscar na TACO e em Meus alimentos (mín. 2 letras)" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setAdding(null); if (e.key === 'Enter' && results[0]) addFood(m.id, o, results[0].id); }} /></div>
                              <button className="btn btn-line btn-sm" onClick={() => setFoodForm(m.id)}><FlaskConical size={13} /> Criar alimento</button>
                              <button className="icon-btn" onClick={() => setAdding(null)}><X size={15} /></button>
                            </div>
                            <div className="row wrap" style={{ gap: 5, marginTop: 8 }}>
                              <button className={`chip ${grp === 'todos' ? 'on' : ''}`} onClick={() => setGrp('todos')}>Todos os grupos</button>
                              {(Object.keys(GROUP_LABEL) as Group[]).map((g) => <button key={g} className={`chip ${grp === g ? 'on' : ''}`} onClick={() => setGrp(g)}>{GROUP_LABEL[g].split(',')[0]}</button>)}
                            </div>
                            {results.length > 0 && (
                              <div className="card" style={{ marginTop: 8, padding: 6 }}>
                                {results.map((f) => {
                                  const blocked = p.rules.forbidden.includes(f.id) || (f.tags ?? []).some((t) => p.rules.forbiddenTags.includes(t));
                                  return (
                                    <button key={f.id} className="row between" style={{ width: '100%', padding: '8px 10px', borderRadius: 8, opacity: blocked ? 0.55 : 1 }} onClick={() => addFood(m.id, o, f.id)}
                                      onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--sage-50)')} onMouseLeave={(e) => (e.currentTarget.style.background = '')}>
                                      <span className="strong">{f.name} {f.id.startsWith('u-') && <span className="pill gold">meu</span>} {blocked && <span className="pill coral">restrito para {first}</span>}</span>
                                      <span className="tiny muted num">{f.kcal} kcal · C {f.cho} · P {f.ptn} · G {f.lip} /100 {f.unit}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                            {q.length > 1 && results.length === 0 && <div className="small muted" style={{ marginTop: 8 }}>Nada encontrado. <button className="btn btn-ghost btn-sm" onClick={() => setFoodForm(m.id)}>Criar “{q}”</button></div>}
                          </div>
                        ) : (
                          <button className="btn btn-ghost btn-sm" onClick={() => { setAdding(m.id); setQ(''); setGrp('todos'); }}><Plus size={14} /> Adicionar alimento</button>
                        )}
                        <div className="field" style={{ marginTop: 10 }}>
                          <label>Observações da refeição (o paciente vê)</label>
                          <textarea className="input" rows={2} placeholder="Ex.: Se optar por ricota/cottage, use 20 g (1 colher de sopa cheia)." defaultValue={m.note ?? ''} key={m.id + (m.note ?? '')} onBlur={(e) => e.target.value !== (m.note ?? '') && setMeal(m.id, 'note', e.target.value)} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <div className="row" style={{ gap: 8 }}>
              <button className="btn btn-line" onClick={() => setNewMeal({ name: '', time: '' })}><Plus size={14} /> Adicionar refeição</button>
              <button className="btn btn-line" onClick={() => setPresets({})}><Utensils size={14} /> Refeição predefinida</button>
            </div>
            {Distribution()}
          </>
        )}
        {Orientations()}
      </div>

      {/* Coluna direita */}
      <div className="grid" style={{ alignContent: 'start' }}>
        <div className="card pad">
          <div className="row between"><h3 style={{ fontSize: 18 }}>Total do dia</h3><span className="pill line">{view === 'equivalentes' ? 'estimado por porções' : `margem ±${p.rules.macroMargin}%`}</span></div>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 40, margin: '8px 0 2px' }} className="num">{fmt(tot.kcal)} <span style={{ fontSize: 15, fontFamily: 'var(--sans)' }} className="muted">kcal</span></div>
          <MacroBar m={tot} />
          <div style={{ margin: '10px 0 16px' }}><MacroLegend m={tot} /></div>
          <div className="grid" style={{ gap: 14 }}>
            <TargetBar label="Energia" value={tot.kcal} target={tgt.kcal} unit="kcal" color="var(--ink)" margin={p.rules.kcalMargin} />
            <TargetBar label="Proteína" value={tot.ptn} target={tgt.ptn} unit="g" color="var(--ptn)" margin={p.rules.macroMargin} />
            <TargetBar label="Carboidrato" value={tot.cho} target={tgt.cho} unit="g" color="var(--cho)" margin={p.rules.macroMargin} />
            <TargetBar label="Gordura" value={tot.lip} target={tgt.lip} unit="g" color="var(--lip)" margin={p.rules.macroMargin} />
          </div>
          <div className="sep" />
          <div className="grid g3" style={{ gap: 8 }}>
            {([['PTN', tot.ptn, 4], ['CHO', tot.cho, 4], ['LIP', tot.lip, 9]] as const).map(([l, g, f]) => (
              <div key={l} className="kv"><span className="tiny">{l}</span><b className="num">{fmt(g / p.weightKg, 2)} g/kg</b><span className="tiny">{fmt(((g * f) / Math.max(1, tot.kcal)) * 100)}% do VET</span></div>
            ))}
          </div>
          <div className="row between small" style={{ marginTop: 10 }}><span className="muted">Fibras</span><b className="num">{fmt(tot.fib)} g {tot.fib < 25 && <span className="pill amber">abaixo de 25 g</span>}</b></div>
        </div>

        <QuickAccess p={p} tgt={tgt} />
        {view === 'alimentos' && <PlanQuality p={p} v={v} tot={tot} />}

        <div className="card pad">
          <div className="row between"><h3 style={{ fontSize: 18 }}>Alterações</h3><span className="pill gold">{p.plan.version ? `v${p.plan.version} · ${p.plan.publishedAt}` : 'nunca publicado'}</span></div>
          {p.plan.pending.length === 0 ? (
            <p className="small muted" style={{ marginBottom: 0 }}>Nenhuma alteração pendente. O paciente só recebe quando você publicar, com um resumo do que mudou.</p>
          ) : (
            <>
              <div style={{ display: 'grid', gap: 6, margin: '12px 0', maxHeight: 220, overflow: 'auto' }}>
                {p.plan.pending.map((c, i) => <div key={i} className="small" style={{ padding: '7px 10px', background: 'var(--gold-soft)', borderRadius: 9 }}>{c.text}</div>)}
              </div>
              <button className="btn btn-ink" style={{ width: '100%', justifyContent: 'center' }} onClick={publish}><Send size={14} /> Publicar v{p.plan.version + 1} para {first}</button>
            </>
          )}
          <div className="row" style={{ gap: 8, marginTop: 12 }}>
            <button className="btn btn-line btn-sm" style={{ flex: 1, justifyContent: 'center' }} onClick={print}><FileDown size={14} /> Exportar PDF</button>
            <button className="btn btn-line btn-sm" style={{ flex: 1, justifyContent: 'center' }} onClick={() => go({ view: 'app', patientId: p.id })}><Smartphone size={14} /> Prévia no app</button>
          </div>
          <div className="sep" />
          <div className="row small muted" style={{ gap: 6, marginBottom: 6 }}><History size={14} /> Histórico de versões</div>
          {p.plan.history.length === 0 && <div className="tiny muted">Ainda sem versões publicadas.</div>}
          {p.plan.history.slice(0, 5).map((h, i) => <div key={i} className="tiny" style={{ padding: '4px 0' }}><b>{h.at}</b> <span className="muted">· {h.text}</span></div>)}
        </div>
      </div>

      {sel && selItem && (
        <Drawer title="Equivalentes calculados" sub={<>Substituir <b>{FOOD[selItem.foodId].name}</b> ({selItem.g} g) mantendo o {({ cho: 'carboidrato', ptn: 'proteína', lip: 'gordura', kcal: 'valor energético' })[equivalents(selItem)[0]?.anchor ?? 'kcal']} da refeição</>} onClose={() => setSel(null)}>
          <p className="small muted" style={{ marginTop: 0 }}>A gramatura é recalculada para preservar o macro principal do grupo, sem lista fixa. Só aparecem alimentos permitidos pelas regras deste paciente. No app, o paciente vê estas mesmas trocas.</p>
          {equivalents(selItem, p.rules, 10).map((e) => (
            <div key={e.food.id} className="row" style={{ padding: '12px 0', borderTop: '1px solid var(--line-2)' }}>
              <div style={{ flex: 1 }}>
                <b>{e.food.name}</b>
                <div className="small muted num">{e.g} g · {household({ foodId: e.food.id, g: e.g })}</div>
                <div className="tiny num" style={{ marginTop: 3 }}>
                  {(['kcal', 'cho', 'ptn', 'lip'] as const).map((k) => (
                    <span key={k} style={{ marginRight: 10, color: Math.abs(e.delta[k]) < (k === 'kcal' ? 25 : 4) ? 'var(--sage-600)' : 'var(--amber)' }}>
                      {k === 'kcal' ? 'kcal' : k.toUpperCase()} {e.delta[k] > 0 ? '+' : ''}{fmt(e.delta[k], k === 'kcal' ? 0 : 1)}
                    </span>
                  ))}
                </div>
              </div>
              <button className="btn btn-line btn-sm" onClick={() => swap(sel, e.food.id, e.g)}>Trocar</button>
            </div>
          ))}
        </Drawer>
      )}

      {newMeal && (
        <Modal title="Adicionar refeição" sub={`Em “${v.name}”. O horário não pode repetir o de outra refeição.`} onClose={() => setNewMeal(null)}
          foot={<><button className="btn btn-line" onClick={() => setNewMeal(null)}>Cancelar</button><button className="btn btn-ink" onClick={() => addMeal(newMeal.name, newMeal.time)}>Adicionar refeição</button></>}>
          <div className="field"><label>Nome da refeição</label><input className="input" autoFocus placeholder="Ex.: Ceia, Pós-treino" value={newMeal.name} onChange={(e) => setNewMeal({ ...newMeal, name: e.target.value })} /></div>
          <div className="field"><label>Horário</label><input className="input" type="time" value={newMeal.time} onChange={(e) => setNewMeal({ ...newMeal, time: e.target.value })} /></div>
          {newMeal.time && v.meals.some((m) => m.time === newMeal.time) && <div className="pill coral">Já existe refeição às {newMeal.time}</div>}
        </Modal>
      )}

      {presets && (
        <Drawer title="Refeições predefinidas" sub={presets.mealId ? `Substitui os alimentos de ${mealOf(v, presets.mealId).name} (${(opt[presets.mealId] ?? 0) === 0 ? 'principal' : `opção ${(opt[presets.mealId] ?? 0) + 1}`})` : `Entra como nova refeição em ${v.name}`} onClose={() => setPresets(null)}>
          {lib.presets.length === 0 && <div className="small muted">Nenhuma refeição salva. Use o ícone de marcador em uma refeição para salvá-la aqui.</div>}
          {[...lib.presets].sort((a, b) => Number(b.fav) - Number(a.fav)).map((pr) => {
            const t = sumItems(pr.items);
            const blocked = pr.items.filter((it) => p.rules.forbidden.includes(it.foodId) || (FOOD[it.foodId]?.tags ?? []).some((x) => p.rules.forbiddenTags.includes(x)));
            return (
              <div key={pr.id} style={{ padding: '12px 0', borderTop: '1px solid var(--line-2)' }}>
                <div className="row between"><b>{pr.fav ? '★ ' : ''}{pr.name}</b><span className="tiny muted num">{fmt(t.kcal)} kcal · P {fmt(t.ptn)} g</span></div>
                <div className="small muted">{pr.items.map((it) => `${FOOD[it.foodId]?.name ?? it.foodId} ${it.g} g`).join(' · ')}</div>
                {blocked.length > 0 && <div className="pill coral" style={{ marginTop: 6 }}>Contém item restrito para {first}: {blocked.map((it) => FOOD[it.foodId].name).join(', ')}</div>}
                <button className="btn btn-line btn-sm" style={{ marginTop: 8 }} onClick={() => usePreset(pr.items, pr.name, pr.note, presets.mealId)}>{presets.mealId ? 'Usar nesta refeição' : 'Adicionar como nova refeição'}</button>
              </div>
            );
          })}
        </Drawer>
      )}

      {foodForm && <FoodForm onClose={() => setFoodForm(null)} presetName={q} onCreated={(f) => addFood(foodForm, opt[foodForm] ?? 0, f.id)} />}
      {printing && <PlanPrint p={p} onDone={() => setPrinting(false)} />}
    </div>
  );

  function Distribution() {
    const rows = v.meals.map((m) => ({ m, t: sumItems(m.items) }));
    const day = rows.reduce((s, r) => s + r.t.kcal, 0) || 1;
    const ptnMeals = rows.filter((r) => r.t.ptn >= 20).length;
    return (
      <div className="card">
        <div className="card-h"><div><h3>Análise nutricional</h3><div className="sub">Distribuição da energia e da proteína ao longo do dia ({v.name})</div></div>
          <span className={`pill ${ptnMeals >= 3 ? '' : 'amber'}`}>{ptnMeals} refeições com ≥ 20 g de proteína</span></div>
        <table className="t" style={{ marginTop: 8 }}>
          <thead><tr><th>Refeição</th><th className="r">kcal</th><th style={{ width: 160 }}>% do dia</th><th className="r">CHO</th><th className="r">PTN</th><th className="r">LIP</th><th className="r">Fibras</th></tr></thead>
          <tbody>
            {rows.map(({ m, t }) => {
              const pct = (t.kcal / day) * 100;
              return (
                <tr key={m.id}>
                  <td><span className="num" style={{ color: 'var(--gold)', fontWeight: 700 }}>{m.time}</span> {m.name}</td>
                  <td className="r num strong">{fmt(t.kcal)}</td>
                  <td><div className="row" style={{ gap: 8 }}><div className="mbar" style={{ flex: 1 }}><span style={{ width: `${pct}%`, background: pct > 35 ? 'var(--amber)' : 'var(--sage-600)' }} /></div><span className="tiny num">{fmt(pct)}%</span></div></td>
                  <td className="r num">{fmt(t.cho)}</td><td className="r num">{fmt(t.ptn)}</td><td className="r num">{fmt(t.lip)}</td><td className="r num">{fmt(t.fib)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.some((r) => (r.t.kcal / day) * 100 > 35) && <div className="small" style={{ padding: '0 22px 16px', color: '#8d6517' }}>Uma refeição concentra mais de 35% da energia do dia. Confira se faz sentido para a rotina de {first}.</div>}
      </div>
    );
  }

  function Orientations() {
    const models = lib.textModels ?? SEED_TEXT_MODELS;
    const saveModel = (k: 'notes' | 'freeMeal' | 'supplements' | 'footer', label: string) => {
      const text = p.plan[k].trim();
      if (!text) return toast('Escreva o texto antes de salvar como modelo.');
      const name = window.prompt('Nome do modelo', label);
      if (!name?.trim()) return;
      if (k === 'supplements') updateLib((l) => { l.formulas.push({ id: `f${uid()}`, name: name.trim(), category: 'suplemento', text }); });
      else updateLib((l) => { l.textModels = [...(l.textModels ?? SEED_TEXT_MODELS), { id: `tm${uid()}`, name: name.trim(), text }]; });
      toast(`Modelo “${name.trim()}” salvo na Biblioteca.`);
    };
    const area = (k: 'notes' | 'freeMeal' | 'supplements' | 'footer', label: string, hint: string, rows = 3) => (
      <div className="field">
        <div className="row between" style={{ gap: 6, marginBottom: 4 }}><label style={{ margin: 0 }}>{label}</label>
          <span className="row" style={{ gap: 4 }}>
            {(k === 'notes' || k === 'freeMeal') && models.length > 0 && (
              <select className="input mini-sel" value="" aria-label={`Usar modelo em ${label}`} onChange={(e) => { const m = models.find((x) => x.id === e.target.value); if (m) setPlan(k, (p.plan[k] ? `${p.plan[k]}\n\n` : '') + m.text, `Orientações: modelo “${m.name}” aplicado`); }}>
                <option value="">Usar modelo…</option>{models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            )}
            {k !== 'footer' && <button type="button" className="btn btn-ghost btn-sm mini" title="Salvar este texto na Biblioteca para usar com outros pacientes" onClick={() => saveModel(k, label)}><BookmarkPlus size={12} /> Salvar como modelo</button>}
          </span>
        </div>
        <textarea className="input" rows={rows} placeholder={hint} defaultValue={p.plan[k]} key={k + p.plan[k]} onBlur={(e) => e.target.value !== p.plan[k] && setPlan(k, e.target.value, `Orientações: ${label.toLowerCase()} atualizada`)} />
      </div>
    );
    return (
      <div className="card pad">
        <div className="row between wrap" style={{ marginBottom: 12 }}>
          <div><h3 style={{ fontSize: 18 }}>Orientações do plano</h3><div className="small muted">Aparecem no app e no PDF, acima e abaixo das refeições</div></div>
          <button className={`app-sw ${p.appVis?.orientacoes !== false ? 'on' : ''}`} role="switch" aria-checked={p.appVis?.orientacoes !== false}
            onClick={() => { const on = p.appVis?.orientacoes !== false; update(p.id, (d) => { d.appVis = { ...(d.appVis ?? {}), orientacoes: !on }; }); toast(`Orientações ${on ? 'ocultas no app (continuam no PDF)' : 'visíveis no app'}.`); }}>
            <i /> No app
          </button>
        </div>
        <div className="grid g2" style={{ gap: 14 }}>
          <div className="field">
            <label>Ingestão hídrica (L/dia)</label>
            <div className="row" style={{ gap: 8 }}>
              <input className="input num" type="number" step="0.1" min={0.5} max={6} style={{ width: 110 }} value={p.plan.waterL} onChange={(e) => setPlan('waterL', Number(e.target.value), `Água → ${e.target.value} L/dia`)} />
              <button className="btn btn-ghost btn-sm" onClick={() => setPlan('waterL', Math.round(p.weightKg * 0.35) / 10, `Água → ${fmt(p.weightKg * 0.035, 1)} L/dia (35 ml/kg)`)}>Usar 35 ml/kg ({fmt(p.weightKg * 0.035, 1)} L)</button>
            </div>
          </div>
          {area('freeMeal', 'Refeição livre', 'Ex.: 1x na semana, sábado à noite. Sem compensar no dia seguinte.', 2)}
          {area('notes', 'Observações gerais', 'Orientações para o dia a dia: preparo, temperos, horários, comer fora…', 4)}
          <div className="field">
            <label className="row between"><span>Suplementos e manipulados</span>
              <select className="input" style={{ width: 'auto', padding: '3px 8px', fontSize: 12 }} value="" onChange={(e) => { const f = lib.formulas.find((x) => x.id === e.target.value); if (f) setPlan('supplements', (p.plan.supplements ? `${p.plan.supplements}\n\n` : '') + f.text, `Prescrição: “${f.name}” incluída`); }}>
                <option value="">+ Inserir fórmula predefinida</option>
                {lib.formulas.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </label>
            <textarea className="input" rows={4} placeholder="Ex.: Creatina 3–5 g/dia…" defaultValue={p.plan.supplements} key={'sup' + p.plan.supplements} onBlur={(e) => e.target.value !== p.plan.supplements && setPlan('supplements', e.target.value, 'Prescrição de suplementos atualizada')} />
          </div>
        </div>
        <div style={{ marginTop: 14 }}>{area('footer', 'Informações adicionais (rodapé do plano)', 'Mensagem final, contatos, lembretes…', 2)}</div>
      </div>
    );
  }
}
