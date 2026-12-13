import { useState } from 'react';
import { CircleCheck, CircleDashed, Columns3, List, Plus, Search } from 'lucide-react';
import { useStore } from '../store';
import { fitMeals, fmt, radar, uid, type Patient } from '../engine';
import { targetFor } from '../targets';
import { daysBetween, expandAppts, isoDay, STAGES, type Stage } from '../clinic';
import { Avatar, Empty, Modal, Spark, Toggle } from '../ui';
import { deliveries } from './PatientDetail';

const GOAL = { perda: 'Perda de gordura', ganho: 'Hipertrofia', manutencao: 'Manutenção' };
const PRODUCTS: [string, number, number][] = [['Mensal', 30, 290], ['Trimestral', 90, 750], ['Semestral', 180, 1350]];

export const nextVisit = (p: Patient) => {
  const a = expandAppts(p.appts, isoDay(0), isoDay(90)).find((x) => x.type === 'consulta' || x.type === 'retorno');
  if (!a) return p.nextVisit;
  const d = daysBetween(isoDay(0), a.date);
  return `${d === 0 ? 'Hoje' : d === 1 ? 'Amanhã' : a.date.split('-').reverse().slice(0, 2).join('/')}, ${a.time}`;
};

export default function Patients() {
  const { patients, go, update } = useStore();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'todos' | 'alto' | 'feedback' | 'renovacao'>('todos');
  const [mode, setMode] = useState<'lista' | 'etapas'>('lista');
  const [creating, setCreating] = useState(false);
  const list = patients
    .filter((p) => (p.name + p.tags.join(' ')).toLowerCase().includes(q.toLowerCase()))
    .filter((p) => filter === 'todos' || (filter === 'alto' ? radar(p).level === 'alto' : filter === 'feedback' ? p.feedbacks.some((f) => !f.reply) || p.feedbackPending : daysBetween(isoDay(0), p.planEnd) <= 15));

  const Deliv = ({ p }: { p: Patient }) => (
    <span className="row" style={{ gap: 3 }}>{deliveries(p).map((d) => <span key={d.k} title={`${d.k}: ${d.ok ? 'feito' : d.warn ? d.wl : 'pendente'}`} className={`deliv ${d.ok ? 'on' : d.warn ? 'warn' : ''}`}>{d.ok ? <CircleCheck size={13} /> : <CircleDashed size={13} />}</span>)}</span>
  );

  return (
    <>
      <div className="top">
        <div><div className="eyebrow">Consultório</div><h1>Pacientes</h1><p>{patients.length} em atendimento · {patients.filter((p) => p.gym.startsWith('World')).length} vinculados à World Gym · {patients.filter((p) => daysBetween(isoDay(0), p.planEnd) <= 15).length} renovações em 15 dias</p></div>
        <button className="btn btn-ink" onClick={() => setCreating(true)}><Plus size={15} /> Novo paciente</button>
      </div>
      <div className="row wrap between" style={{ marginBottom: 14, gap: 12 }}>
        <div className="row wrap" style={{ gap: 12 }}>
          <div className="row input" style={{ width: 280, gap: 8 }}><Search size={15} className="muted" /><input style={{ border: 0, outline: 0, flex: 1, background: 'transparent' }} placeholder="Buscar por nome ou etiqueta" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="seg">
            {([['todos', 'Todos'], ['alto', 'Precisam de atenção'], ['feedback', 'Feedback pendente'], ['renovacao', 'Renovação próxima']] as const).map(([f, l]) => (
              <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{l}</button>
            ))}
          </div>
        </div>
        <div className="seg"><button className={mode === 'lista' ? 'on' : ''} onClick={() => setMode('lista')}><List size={13} /> Lista</button><button className={mode === 'etapas' ? 'on' : ''} onClick={() => setMode('etapas')}><Columns3 size={13} /> Etapas</button></div>
      </div>

      {mode === 'lista' ? (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table className="t">
            <thead><tr><th>Paciente</th><th>Objetivo</th><th>Entregas</th><th>Adesão 14 dias</th><th className="r">Peso</th><th>Próxima consulta</th><th>Plano</th><th>Status</th></tr></thead>
            <tbody>
              {list.map((p) => {
                const r = radar(p), w = p.weights.length ? p.weights : [{ d: '', kg: p.weightKg }], dw = w[w.length - 1].kg - w[0].kg, left = daysBetween(isoDay(0), p.planEnd);
                return (
                  <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => go({ view: 'paciente', patientId: p.id })}>
                    <td><div className="row"><Avatar name={p.name} hue={p.hue} /><div><b>{p.name}</b><div className="tiny muted">{STAGES.find((s) => s.id === p.stage)!.label}{p.tags.length ? ` · ${p.tags.join(', ')}` : ''}</div></div></div></td>
                    <td><div className="strong small">{GOAL[p.goal]}</div><div className="tiny muted" style={{ maxWidth: 220 }}>{p.goalNote}</div></td>
                    <td><Deliv p={p} /></td>
                    <td><div className="row"><Spark data={p.adherence} w={80} h={26} color={r.a7 < 65 ? 'var(--coral)' : 'var(--sage-600)'} />{p.adherence.length > 0 && <b className="num">{fmt(r.a7)}%</b>}</div></td>
                    <td className="r num"><b>{w[w.length - 1].kg ? `${fmt(w[w.length - 1].kg, 1)} kg` : '—'}</b><div className={`tiny ${(p.goal === 'ganho' ? dw > 0 : dw < 0) ? 'up' : 'muted'}`}>{dw > 0 ? '+' : ''}{fmt(dw, 1)} kg</div></td>
                    <td className="small">{nextVisit(p)}</td>
                    <td><span className={`pill ${left <= 10 ? 'coral' : left <= 20 ? 'amber' : 'line'}`}>{p.product} · {left}d</span></td>
                    <td><span className={`pill ${r.level === 'alto' ? 'coral' : r.level === 'medio' ? 'amber' : ''}`}>{r.level === 'alto' ? 'Atenção' : r.level === 'medio' ? 'Acompanhar' : 'No trilho'}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!list.length && <div style={{ padding: 20 }}><Empty compact title="Nenhum paciente encontrado" why={q ? `Nada com “${q}” no nome ou nas tags. Confira a grafia ou limpe a busca e os filtros.` : 'Nenhum paciente neste filtro agora. Isso é bom sinal: ninguém nessa situação.'} action={<>{(q || filter !== 'todos') && <button className="btn btn-line btn-sm" onClick={() => { setQ(''); setFilter('todos'); }}>Limpar busca e filtros</button>}<button className="btn btn-ink btn-sm" onClick={() => setCreating(true)}>Novo paciente</button></>} /></div>}
        </div>
      ) : (
        <div className="kanban">
          {STAGES.map((s) => {
            const col = list.filter((p) => p.stage === s.id);
            return (
              <div key={s.id} className="kcol" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData('text/plain'); if (id) update(id, (d) => { d.stage = s.id as Stage; }); }}>
                <div className="row between" style={{ padding: '2px 4px' }}><b className="small">{s.label}</b><span className="pill line">{col.length}</span></div>
                <div className="tiny muted" style={{ padding: '0 4px' }}>{s.hint}</div>
                {col.map((p) => {
                  const r = radar(p), left = daysBetween(isoDay(0), p.planEnd);
                  return (
                    <div key={p.id} className="kcard" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', p.id)} onClick={() => go({ view: 'paciente', patientId: p.id })}>
                      <div className="row" style={{ gap: 8 }}><Avatar name={p.name} hue={p.hue} /><div style={{ minWidth: 0 }}><b className="small">{p.name}</b><div className="tiny muted">{nextVisit(p)}</div></div></div>
                      <div className="row between"><Deliv p={p} /><span className={`pill ${r.level === 'alto' ? 'coral' : r.level === 'medio' ? 'amber' : ''}`}>{left}d</span></div>
                    </div>
                  );
                })}
                {col.length === 0 && <div className="tiny faint" style={{ padding: 10 }}>Arraste um paciente para cá</div>}
              </div>
            );
          })}
        </div>
      )}
      {creating && <NewPatient onClose={() => setCreating(false)} />}
    </>
  );
}

function NewPatient({ onClose }: { onClose: () => void }) {
  const { addPatient, go, lib, toast } = useStore();
  const [f, setF] = useState({ name: '', sex: 'F' as 'F' | 'M', age: 30, heightCm: 165, weightKg: 70, goal: 'perda' as Patient['goal'], goalNote: '', email: '', phone: '', product: 'Trimestral', template: lib.templates[0]?.id ?? '', sendAnamnese: true, gym: true });
  const set = (k: keyof typeof f, v: unknown) => setF({ ...f, [k]: v });
  const save = () => {
    if (f.name.trim().split(' ').length < 2) return toast('Informe nome e sobrenome.');
    const prod = PRODUCTS.find((x) => x[0] === f.product)!;
    const end = new Date(); end.setDate(end.getDate() + prod[1]);
    const kcal = f.goal === 'perda' ? 1600 : f.goal === 'ganho' ? 2400 : 2000;
    const tpl = lib.templates.find((t) => t.id === f.template);
    const id = `p${uid()}`;
    const p: Patient = {
      id, name: f.name.trim(), sex: f.sex, age: f.age, heightCm: f.heightCm, weightKg: f.weightKg, bodyFat: f.sex === 'F' ? 30 : 20, activity: 1.2, goal: f.goal,
      goalNote: f.goalNote || GOAL[f.goal], target: { kcal, ptnGkg: f.goal === 'ganho' ? 2 : 1.6, lipGkg: 0.8 },
      plan: {
        variants: tpl ? structuredClone(tpl.variants) : [{ id: 'treino', name: 'Plano diário', days: [0, 1, 2, 3, 4, 5, 6], meals: [] }],
        version: 0, publishedAt: '—', pending: tpl ? [{ at: isoDay(0), key: 'tpl', text: `Plano criado a partir do modelo “${tpl.name}”` }] : [], history: [], waterL: Math.round(f.weightKg * 0.35) / 10,
        notes: '', name: 'Plano alimentar', hidden: true, freeMeal: '', supplements: '', footer: '', mode: 'alimentos', portions: {},
      },
      rules: { kcalMargin: 10, macroMargin: 15, freeFoods: ['alface', 'tomate', 'pepino', 'cebola', 'alho', 'cafe'], freeOilG: 4, forbidden: [], forbiddenTags: [], swapGroups: ['cereais', 'proteinas', 'frutas', 'laticinios', 'leguminosas', 'gorduras', 'hortalicas'], recipes: true, maxMinutes: 60, recipeSwaps: true, outsideKcal: 50 },
      weights: [{ d: isoDay(0).split('-').reverse().slice(0, 2).join('/'), kg: f.weightKg }], adherence: [], lastCheckinDays: 0, nextVisit: 'A agendar', feedbackPending: false, unread: 0,
      hue: Math.floor(Math.random() * 360), since: new Date().toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', ''), gym: f.gym ? 'World Gym · Centro' : 'Consultório', plan$: prod[2],
      checks: {}, chat: [], stage: f.sendAnamnese ? 'aguardando' : 'pronto', planEnd: end.toISOString().slice(0, 10), tags: ['Novo'], email: f.email, phone: f.phone, product: f.product,
      anamneseRequested: f.sendAnamnese, assessments: [], photos: [], exams: [], feedbacks: [], appts: [], notes: [], water7: [], activities: [],
    };
    if (tpl) for (const v of p.plan.variants) v.meals = fitMeals(v.meals, targetFor(p, v.id), p.rules.freeFoods);
    addPatient(p);
    toast(f.sendAnamnese ? `${p.name.split(' ')[0]} cadastrado(a). Convite do app e anamnese enviados.` : `${p.name.split(' ')[0]} cadastrado(a).`);
    onClose();
    go({ view: 'paciente', patientId: id, tab: f.sendAnamnese ? 'geral' : 'anamnese' });
  };
  return (
    <Modal wide title="Novo paciente" sub="O plano nasce oculto no app até você publicar" onClose={onClose}
      foot={<><button className="btn btn-line" onClick={onClose}>Cancelar</button><button className="btn btn-ink" onClick={save}>Cadastrar paciente</button></>}>
      <div className="grid g2" style={{ gap: 12 }}>
        <div className="field"><label>Nome completo</label><input className="input" autoFocus value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div className="grid g2" style={{ gap: 12 }}>
          <div className="field"><label>E-mail</label><input className="input" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
          <div className="field"><label>WhatsApp</label><input className="input" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></div>
        </div>
      </div>
      <div className="fgrid">
        <div className="field"><label>Sexo</label><div className="seg"><button className={f.sex === 'F' ? 'on' : ''} onClick={() => set('sex', 'F')}>Feminino</button><button className={f.sex === 'M' ? 'on' : ''} onClick={() => set('sex', 'M')}>Masculino</button></div></div>
        <div className="field"><label>Idade</label><input className="input num" type="number" value={f.age} onChange={(e) => set('age', Number(e.target.value))} /></div>
        <div className="field"><label>Altura (cm)</label><input className="input num" type="number" value={f.heightCm} onChange={(e) => set('heightCm', Number(e.target.value))} /></div>
        <div className="field"><label>Peso (kg)</label><input className="input num" type="number" step="0.1" value={f.weightKg} onChange={(e) => set('weightKg', Number(e.target.value))} /></div>
      </div>
      <div className="grid g2" style={{ gap: 12 }}>
        <div className="field"><label>Objetivo</label><div className="seg">{(Object.keys(GOAL) as Patient['goal'][]).map((g) => <button key={g} className={f.goal === g ? 'on' : ''} onClick={() => set('goal', g)}>{GOAL[g]}</button>)}</div></div>
        <div className="field"><label>Produto contratado</label><select className="input" value={f.product} onChange={(e) => set('product', e.target.value)}>{PRODUCTS.map(([n, d, v]) => <option key={n} value={n}>{n} · {d} dias · R$ {v}</option>)}</select></div>
      </div>
      <div className="field"><label>Objetivo nas palavras do paciente (opcional)</label><input className="input" value={f.goalNote} onChange={(e) => set('goalNote', e.target.value)} /></div>
      <div className="field"><label>Começar o plano a partir de</label>
        <select className="input" value={f.template} onChange={(e) => set('template', e.target.value)}>
          <option value="">Plano em branco</option>{lib.templates.map((t) => <option key={t.id} value={t.id}>Modelo: {t.name} (ajustado à meta)</option>)}
        </select>
      </div>
      <div className="grid g2" style={{ gap: 10 }}>
        <Toggle on={f.sendAnamnese} onChange={(v) => set('sendAnamnese', v)} label="Enviar convite do app + anamnese" hint="O paciente responde antes da consulta" />
        <Toggle on={f.gym} onChange={(v) => set('gym', v)} label="Aluno da World Gym" hint="Aparece no painel da academia" />
      </div>
    </Modal>
  );
}
