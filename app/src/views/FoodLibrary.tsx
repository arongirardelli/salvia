import { useState } from 'react';
import { BookCopy, ChefHat, FileText, FlaskConical, Pencil, Plus, Search, Star, Trash2, Utensils, X } from 'lucide-react';
import { useStore } from '../store';
import { FOOD, FOODS, GROUP_LABEL, type Food, type Group } from '../data/foods';
import { RECIPES } from '../data/recipes';
import { DEFAULT_BRAND, SEED_EXAM_LISTS, SEED_TEXT_MODELS, type Brand, type Formula, type Preset } from '../data/library';
import { fitMeals, fmt, household, sumItems, uid, variantTotals, type Item } from '../engine';
import { targetFor } from '../targets';
import { brDate, EXAM, isoDay } from '../clinic';
import { Modal } from '../ui';
import FoodForm from './FoodForm';

type Tab = 'alimentos' | 'refeicoes' | 'formulas' | 'modelos' | 'conduta' | 'receitas' | 'pdf';

export default function FoodLibrary() {
  const { lib, updateLib, patients, update, toast, go } = useStore();
  const [tab, setTab] = useState<Tab>('alimentos');
  const [q, setQ] = useState('');
  const [g, setG] = useState<Group | 'todos'>('todos');
  const [base, setBase] = useState<'todas' | 'meus'>('todas');
  const [foodForm, setFoodForm] = useState<Food | null | undefined>(undefined);
  const [preset, setPreset] = useState<Preset | null>(null);
  const [formula, setFormula] = useState<Formula | null>(null);
  const [apply, setApply] = useState<string | null>(null);
  const [saveTpl, setSaveTpl] = useState(false);
  const foods = FOODS.filter((f) => (base === 'todas' || f.id.startsWith('u-')) && (g === 'todos' || f.group === g) && f.name.toLowerCase().includes(q.toLowerCase()));
  const TABS: [Tab, string, typeof Utensils, number][] = [
    ['alimentos', 'Alimentos', Utensils, FOODS.length], ['refeicoes', 'Refeições predefinidas', BookCopy, lib.presets.length],
    ['formulas', 'Fórmulas', FlaskConical, lib.formulas.length], ['modelos', 'Modelos de cardápio', BookCopy, lib.templates.length], ['conduta', 'Modelos de conduta', FileText, (lib.textModels ?? SEED_TEXT_MODELS).length + (lib.examLists ?? SEED_EXAM_LISTS).length], ['receitas', 'Receitas Sazonal', ChefHat, RECIPES.length], ['pdf', 'Personalização do PDF', FileText, 0],
  ];

  return (
    <>
      <div className="top">
        <div><div className="eyebrow">Biblioteca</div><h1>Sua biblioteca</h1><p>Tudo que você reaproveita entre pacientes: alimentos próprios, refeições, fórmulas e modelos de cardápio.</p></div>
        <div className="row" style={{ gap: 8 }}>
          {tab === 'alimentos' && <button className="btn btn-ink" onClick={() => setFoodForm(null)}><Plus size={15} /> Criar alimento</button>}
          {tab === 'refeicoes' && <button className="btn btn-ink" onClick={() => setPreset({ id: `pr${uid()}`, name: '', kind: 'refeicao', fav: false, note: '', items: [] })}><Plus size={15} /> Nova refeição</button>}
          {tab === 'formulas' && <button className="btn btn-ink" onClick={() => setFormula({ id: `f${uid()}`, name: '', category: 'suplemento', text: '' })}><Plus size={15} /> Nova fórmula</button>}
          {tab === 'modelos' && <button className="btn btn-ink" onClick={() => setSaveTpl(true)}><Plus size={15} /> Salvar plano como modelo</button>}
        </div>
      </div>
      <div className="tabs">{TABS.map(([id, l, Icon, n]) => <button key={id} className={`tab ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}><Icon size={15} /> {l} {n > 0 && <span className="pill line" style={{ padding: '0 6px' }}>{n}</span>}</button>)}</div>

      {tab === 'alimentos' && (
        <>
          <div className="row wrap" style={{ gap: 10, marginBottom: 14 }}>
            <div className="seg"><button className={base === 'todas' ? 'on' : ''} onClick={() => setBase('todas')}>TACO + meus</button><button className={base === 'meus' ? 'on' : ''} onClick={() => setBase('meus')}>Meus alimentos · {lib.customFoods.length}</button></div>
            <div className="row input" style={{ width: 260, gap: 8 }}><Search size={15} className="muted" /><input style={{ border: 0, outline: 0, flex: 1, background: 'transparent' }} placeholder="Buscar alimento" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="row wrap" style={{ gap: 6 }}>
              <button className={`chip ${g === 'todos' ? 'on' : ''}`} onClick={() => setG('todos')}>Todos</button>
              {(Object.keys(GROUP_LABEL) as Group[]).map((k) => <button key={k} className={`chip ${g === k ? 'on' : ''}`} onClick={() => setG(k)}>{GROUP_LABEL[k].split(',')[0]}</button>)}
            </div>
          </div>
          <div className="card" style={{ overflowX: 'auto' }}>
            <table className="t">
              <thead><tr><th>Alimento</th><th>Grupo</th><th className="r">kcal</th><th className="r">CHO</th><th className="r">PTN</th><th className="r">LIP</th><th className="r">Fibras</th><th>Medidas caseiras</th><th /></tr></thead>
              <tbody>
                {foods.map((f) => {
                  const mine = f.id.startsWith('u-');
                  return (
                    <tr key={f.id}>
                      <td><b>{f.name}</b> {mine ? <span className="pill gold">meu</span> : <span className="tiny faint">TACO/USDA</span>} <span className="tiny faint">/100 {f.unit}</span></td>
                      <td className="small muted">{GROUP_LABEL[f.group]}</td>
                      <td className="r num strong">{fmt(f.kcal)}</td><td className="r num">{fmt(f.cho, 1)}</td><td className="r num">{fmt(f.ptn, 1)}</td><td className="r num">{fmt(f.lip, 1)}</td><td className="r num">{fmt(f.fib, 1)}</td>
                      <td className="small muted">{f.measures.map((m) => `${m.label} (${m.g} ${f.unit})`).join(' · ')}</td>
                      <td className="r">{mine && <><button className="icon-btn" onClick={() => setFoodForm(f)}><Pencil size={13} /></button>
                        <button className="icon-btn" onClick={() => {
                          const used = patients.filter((p) => p.plan.variants.some((v) => v.meals.some((m) => [m.items, ...m.options.map((o) => o.items)].flat().some((i) => i.foodId === f.id))));
                          if (used.length) return toast(`Em uso no plano de ${used.map((p) => p.name.split(' ')[0]).join(', ')}. Remova do plano antes.`);
                          if (window.confirm(`Excluir “${f.name}”?`)) updateLib((l) => { l.customFoods = l.customFoods.filter((x) => x.id !== f.id); });
                        }}><Trash2 size={13} /></button></>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {foods.length === 0 && <div className="empty">Nada encontrado.</div>}
          </div>
        </>
      )}

      {tab === 'refeicoes' && (
        <div className="grid g3">
          {[...lib.presets].sort((a, b) => Number(b.fav) - Number(a.fav)).map((pr) => {
            const t = sumItems(pr.items);
            return (
              <div key={pr.id} className="card pad">
                <div className="row between"><b>{pr.name}</b><button className="icon-btn" onClick={() => updateLib((l) => { const x = l.presets.find((y) => y.id === pr.id)!; x.fav = !x.fav; })}><Star size={15} fill={pr.fav ? 'var(--gold)' : 'none'} color="var(--gold)" /></button></div>
                <div className="tiny muted num">{fmt(t.kcal)} kcal · C {fmt(t.cho)} · P {fmt(t.ptn)} · G {fmt(t.lip)} g</div>
                <ul className="small" style={{ paddingLeft: 16, margin: '8px 0' }}>{pr.items.map((it, i) => <li key={i}>{FOOD[it.foodId]?.name ?? it.foodId} · {household(it)} ({it.g} g)</li>)}</ul>
                {pr.note && <div className="tiny muted">📝 {pr.note}</div>}
                <div className="row" style={{ gap: 6, marginTop: 10 }}>
                  <button className="btn btn-line btn-sm" onClick={() => setPreset(structuredClone(pr))}><Pencil size={12} /> Editar</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => window.confirm('Excluir esta refeição?') && updateLib((l) => { l.presets = l.presets.filter((x) => x.id !== pr.id); })}><Trash2 size={12} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'formulas' && (
        <div className="grid g2">
          {lib.formulas.map((f) => (
            <div key={f.id} className="card pad">
              <div className="row between"><b>{f.name}</b><span className="pill line">{f.category}</span></div>
              <p className="small muted" style={{ whiteSpace: 'pre-line' }}>{f.text}</p>
              <div className="row" style={{ gap: 6 }}>
                <button className="btn btn-line btn-sm" onClick={() => setFormula(structuredClone(f))}><Pencil size={12} /> Editar</button>
                <button className="btn btn-ghost btn-sm" onClick={() => window.confirm('Excluir esta fórmula?') && updateLib((l) => { l.formulas = l.formulas.filter((x) => x.id !== f.id); })}><Trash2 size={12} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'pdf' && BrandEditor()}
      {tab === 'modelos' && (
        <div className="grid g2">
          {lib.templates.map((t) => (
            <div key={t.id} className="card pad">
              <div className="row between"><b style={{ fontSize: 16 }}>{t.name}</b><span className="tiny muted">criado em {brDate(t.createdAt)}</span></div>
              <p className="small muted">{t.desc}</p>
              {t.variants.map((v) => <div key={v.id} className="small">• {v.name}: {v.meals.length} refeições · {fmt(variantTotals(v).kcal)} kcal no modelo</div>)}
              <div className="row" style={{ gap: 6, marginTop: 12 }}>
                <button className="btn btn-ink btn-sm" onClick={() => setApply(t.id)}>Aplicar a um paciente</button>
                <button className="btn btn-ghost btn-sm" onClick={() => window.confirm('Excluir este modelo?') && updateLib((l) => { l.templates = l.templates.filter((x) => x.id !== t.id); })}><Trash2 size={12} /></button>
              </div>
            </div>
          ))}
          <div className="card pad" style={{ background: 'var(--sage-50)' }}>
            <b>Como funciona</b>
            <p className="small muted" style={{ marginBottom: 0 }}>Ao aplicar um modelo, a Sálvia ajusta as porções à meta calculada do paciente (“Fechar a conta”) e deixa tudo como alteração pendente. Nada chega ao app antes de você revisar e publicar.</p>
          </div>
        </div>
      )}

      {tab === 'conduta' && (
        <div className="grid g2">
          <div className="card pad" style={{ alignSelf: 'start' }}>
            <h3 style={{ fontSize: 18 }}>Orientações</h3>
            <p className="small muted" style={{ marginTop: 4 }}>No plano, use “Salvar como modelo” em Observações gerais ou Refeição livre. Aqui você reaproveita com qualquer paciente pelo “Usar modelo…”.</p>
            {(lib.textModels ?? SEED_TEXT_MODELS).map((m) => (
              <div key={m.id} className="row between" style={{ padding: '10px 0', borderTop: '1px solid var(--line-2)', gap: 10, alignItems: 'flex-start' }}>
                <div><b className="small">{m.name}</b><div className="tiny muted" style={{ marginTop: 2 }}>{m.text}</div></div>
                <button className="icon-btn" title="Excluir modelo" onClick={() => window.confirm(`Excluir o modelo “${m.name}”?`) && updateLib((l) => { l.textModels = (l.textModels ?? SEED_TEXT_MODELS).filter((x) => x.id !== m.id); })}><Trash2 size={12} /></button>
              </div>
            ))}
          </div>
          <div className="card pad" style={{ alignSelf: 'start' }}>
            <h3 style={{ fontSize: 18 }}>Listas de exames</h3>
            <p className="small muted" style={{ marginTop: 4 }}>Pedidos que você repete. Crie a partir de um pedido na aba Exames da ficha (“Salvar como lista modelo”).</p>
            {(lib.examLists ?? SEED_EXAM_LISTS).map((x) => (
              <div key={x.id} className="row between" style={{ padding: '10px 0', borderTop: '1px solid var(--line-2)', gap: 10, alignItems: 'flex-start' }}>
                <div><b className="small">{x.name}</b> <span className="tiny muted">· {x.items.length} exames</span><div className="tiny muted" style={{ marginTop: 2 }}>{x.items.map((id) => EXAM[id]?.name ?? id).join(', ')}</div></div>
                <button className="icon-btn" title="Excluir lista" onClick={() => window.confirm(`Excluir a lista “${x.name}”?`) && updateLib((l) => { l.examLists = (l.examLists ?? SEED_EXAM_LISTS).filter((y) => y.id !== x.id); })}><Trash2 size={12} /></button>
              </div>
            ))}
          </div>
        </div>
      )}
      {tab === 'receitas' && (
        <div className="grid g3">
          {RECIPES.map((r) => (
            <div key={r.id} className="recipe">
              <div className="recipe-art" style={{ background: `radial-gradient(circle at 30% 20%, hsl(${r.hue} 60% 96%), hsl(${r.hue} 40% 86%))` }}><span className="recipe-emoji">{r.emoji}</span><span className="pill">{r.minutes} min</span></div>
              <div className="recipe-b"><h4>{r.name}</h4><div className="tiny muted">{r.servings} porção(ões) · {r.ingredients.map((i) => FOOD[i.foodId]?.name.split(' ')[0]).join(', ')}</div></div>
            </div>
          ))}
        </div>
      )}

      {foodForm !== undefined && <FoodForm onClose={() => setFoodForm(undefined)} initial={foodForm ?? undefined} />}
      {preset && <PresetForm pr={preset} setPr={setPreset} onClose={() => setPreset(null)} onSave={() => {
        if (!preset.name.trim() || !preset.items.length) return toast('Dê um nome e inclua pelo menos um alimento.');
        updateLib((l) => { const i = l.presets.findIndex((x) => x.id === preset.id); if (i >= 0) l.presets[i] = preset; else l.presets.unshift(preset); });
        setPreset(null); toast('Refeição salva.');
      }} />}
      {formula && (
        <Modal title={formula.name ? 'Editar fórmula' : 'Nova fórmula'} sub="Texto de prescrição reaproveitável (entra no plano com um clique)" onClose={() => setFormula(null)}
          foot={<><button className="btn btn-line" onClick={() => setFormula(null)}>Cancelar</button><button className="btn btn-ink" onClick={() => {
            if (!formula.name.trim() || !formula.text.trim()) return toast('Preencha nome e texto.');
            updateLib((l) => { const i = l.formulas.findIndex((x) => x.id === formula.id); if (i >= 0) l.formulas[i] = formula; else l.formulas.push(formula); });
            setFormula(null); toast('Fórmula salva.');
          }}>Salvar</button></>}>
          <div className="field"><label>Nome</label><input className="input" value={formula.name} onChange={(e) => setFormula({ ...formula, name: e.target.value })} /></div>
          <div className="field"><label>Categoria</label><div className="seg">{(['suplemento', 'manipulado', 'fitoterapico'] as const).map((c) => <button key={c} className={formula.category === c ? 'on' : ''} onClick={() => setFormula({ ...formula, category: c })}>{c}</button>)}</div></div>
          <div className="field"><label>Texto da prescrição</label><textarea className="input" rows={6} value={formula.text} onChange={(e) => setFormula({ ...formula, text: e.target.value })} placeholder="Ativo, dose, posologia, quantidade e orientação de uso" /></div>
        </Modal>
      )}
      {apply && (() => {
        const t = lib.templates.find((x) => x.id === apply)!;
        return (
          <Modal title={`Aplicar “${t.name}”`} sub="Substitui o plano atual do paciente (rascunho, ainda não publicado)" onClose={() => setApply(null)}>
            {patients.map((p) => (
              <button key={p.id} className="toggle-row" onClick={() => {
                if (p.plan.version > 0 && !window.confirm(`${p.name} já tem plano v${p.plan.version}. Substituir pelo modelo? (o atual fica no histórico de versões)`)) return;
                update(p.id, (d) => {
                  d.plan.variants = structuredClone(t.variants).map((v) => ({ ...v, meals: fitMeals(v.meals, targetFor(d, v.id), d.rules.freeFoods) }));
                  d.plan.portions = {};
                  d.plan.pending.push({ at: isoDay(0), key: 'tpl', text: `Plano substituído pelo modelo “${t.name}”, ajustado à meta de ${fmt(d.target.kcal)} kcal` });
                });
                setApply(null); toast(`Modelo aplicado a ${p.name.split(' ')[0]}. Revise e publique.`);
                go({ view: 'paciente', patientId: p.id, tab: 'plano' });
              }}><span><b>{p.name}</b><span className="tiny muted" style={{ display: 'block' }}>meta {fmt(p.target.kcal)} kcal · plano atual v{p.plan.version}</span></span><span className="muted">›</span></button>
            ))}
          </Modal>
        );
      })()}
      {saveTpl && (
        <Modal title="Salvar plano como modelo" sub="Escolha o plano que vira modelo reaproveitável" onClose={() => setSaveTpl(false)}>
          {patients.map((p) => (
            <button key={p.id} className="toggle-row" onClick={() => {
              const name = window.prompt('Nome do modelo', `${p.plan.variants.length > 1 ? 'Treino e descanso' : 'Plano'} · ${fmt(p.target.kcal)} kcal`);
              if (!name) return;
              updateLib((l) => { l.templates.push({ id: `t${uid()}`, name, desc: `Baseado no plano de ${p.name.split(' ')[0]} (dados do paciente não são copiados).`, variants: structuredClone(p.plan.variants), createdAt: isoDay(0) }); });
              setSaveTpl(false); toast('Modelo salvo.');
            }}><span><b>{p.name}</b><span className="tiny muted" style={{ display: 'block' }}>{p.plan.variants.map((v) => v.name).join(' · ')}</span></span><span className="muted">›</span></button>
          ))}
        </Modal>
      )}
    </>
  );
  function BrandEditor() {
    const b = lib.brand ?? DEFAULT_BRAND;
    const set = (k: keyof Brand, v: string | boolean) => updateLib((l) => { l.brand = { ...(l.brand ?? DEFAULT_BRAND), [k]: v }; });
    const COLORS = ['#4c7d53', '#2f5d3b', '#7a9e6f', '#a98446', '#5a6e8c', '#8a5a7a', '#16271d'];
    return (
      <div className="grid g2">
        <div className="card pad" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <h3 style={{ fontSize: 18 }}>Sua marca em todo PDF</h3>
          <p className="small muted" style={{ margin: 0 }}>Configure uma vez: plano alimentar, relatório de progresso e orientações saem com a sua identidade.</p>
          <div className="field"><label>Cor da barra das refeições</label>
            <div className="row" style={{ gap: 8 }}>{COLORS.map((c) => <button key={c} onClick={() => set('color', c)} aria-label={`Cor ${c}`} style={{ width: 30, height: 30, borderRadius: 99, background: c, boxShadow: b.color === c ? `0 0 0 3px #fff, 0 0 0 5px ${c}` : 'none' }} />)}</div>
          </div>
          <div className="field"><label>Nome profissional</label><input className="input" defaultValue={b.name} onBlur={(e) => set('name', e.target.value)} /></div>
          <div className="fgrid">
            <div className="field"><label>Registro (CRN)</label><input className="input" defaultValue={b.reg} onBlur={(e) => set('reg', e.target.value)} /></div>
            <div className="field"><label>Assinatura</label><input className="input" defaultValue={b.signature} onBlur={(e) => set('signature', e.target.value)} /></div>
          </div>
          <div className="field"><label>Contato e redes</label><input className="input" defaultValue={b.contact} onBlur={(e) => set('contact', e.target.value)} /></div>
          <div className="field"><label>Rodapé</label><textarea className="input" rows={2} defaultValue={b.footer} onBlur={(e) => set('footer', e.target.value)} /></div>
          <button className="toggle-row" onClick={() => set('pageBreak', !b.pageBreak)}><span><b className="small">Cada variação em página nova</b><div className="tiny muted">O PDF fica com mais páginas, mas cada dia começa no topo da folha.</div></span><span className={`switch ${b.pageBreak ? 'on' : ''}`}><i /></span></button>
        </div>
        <div className="card pad">
          <div className="eyebrow">Prévia ao vivo</div>
          <div className="pdf-preview">
            <div className="pp-head" style={{ borderColor: b.color }}><b>Plano alimentar</b><span>{b.name}<br />{b.reg}</span></div>
            {[['07:00', 'Café da manhã', 318], ['12:30', 'Almoço', 467], ['19:30', 'Jantar', 352]].map(([t, n, k]) => (
              <div key={String(n)} className="pp-meal" style={{ borderColor: b.color }}><b>{t} · {n}</b><span>{k} kcal</span><i /><i style={{ width: '70%' }} /></div>
            ))}
            <div className="pp-foot" style={{ borderColor: b.color }}><span>{b.contact}<br />{b.footer}</span><em>{b.signature}</em></div>
          </div>
          <p className="tiny muted" style={{ marginBottom: 0 }}>Conteúdo demonstrativo. Vale para todo PDF gerado pela Sálvia.</p>
        </div>
      </div>
    );
  }

}

function PresetForm({ pr, setPr, onClose, onSave }: { pr: Preset; setPr: (p: Preset) => void; onClose: () => void; onSave: () => void }) {
  const [q, setQ] = useState('');
  const res = q.length > 1 ? FOODS.filter((f) => f.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  const t = sumItems(pr.items);
  const setItem = (i: number, it: Item | null) => { const items = [...pr.items]; if (it) items[i] = it; else items.splice(i, 1); setPr({ ...pr, items }); };
  return (
    <Modal wide title={pr.name ? 'Editar refeição predefinida' : 'Nova refeição predefinida'} sub={`${fmt(t.kcal)} kcal · C ${fmt(t.cho)} g · P ${fmt(t.ptn)} g · G ${fmt(t.lip)} g`} onClose={onClose}
      foot={<><button className="btn btn-line" onClick={onClose}>Cancelar</button><button className="btn btn-ink" onClick={onSave}>Salvar</button></>}>
      <div className="grid g2" style={{ gap: 12 }}>
        <div className="field"><label>Nome</label><input className="input" value={pr.name} onChange={(e) => setPr({ ...pr, name: e.target.value })} placeholder="Ex.: Café da manhã proteico" /></div>
        <div className="field"><label>Tipo</label><div className="seg"><button className={pr.kind === 'refeicao' ? 'on' : ''} onClick={() => setPr({ ...pr, kind: 'refeicao' })}>Refeição</button><button className={pr.kind === 'receita' ? 'on' : ''} onClick={() => setPr({ ...pr, kind: 'receita' })}>Receita</button></div></div>
      </div>
      {pr.items.map((it, i) => (
        <div key={i} className="row" style={{ gap: 8 }}>
          <span style={{ flex: 1 }}><b className="small">{FOOD[it.foodId]?.name}</b> <span className="tiny muted">{household(it)}</span></span>
          <input className="input num" style={{ width: 90 }} type="number" value={it.g} onChange={(e) => setItem(i, { ...it, g: Number(e.target.value) })} /><span className="tiny muted">g</span>
          <button className="icon-btn" onClick={() => setItem(i, null)}><X size={14} /></button>
        </div>
      ))}
      <div>
        <input className="input" placeholder="+ Adicionar alimento (buscar)" value={q} onChange={(e) => setQ(e.target.value)} />
        {res.map((f) => <button key={f.id} className="row" style={{ padding: '6px 4px', width: '100%' }} onClick={() => { setPr({ ...pr, items: [...pr.items, { foodId: f.id, g: f.measures[0].g }] }); setQ(''); }}>+ {f.name}</button>)}
      </div>
      {pr.kind === 'receita' && <div className="field"><label>Modo de preparo</label><textarea className="input" rows={3} value={pr.steps ?? ''} onChange={(e) => setPr({ ...pr, steps: e.target.value })} /></div>}
      <div className="field"><label>Observação (vai junto para a dieta)</label><textarea className="input" rows={2} value={pr.note} onChange={(e) => setPr({ ...pr, note: e.target.value })} /></div>
    </Modal>
  );
}
