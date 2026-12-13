import { useState } from 'react';
import { AlertTriangle, FlaskConical, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../store';
import { toTrash } from '../trash';
import { fmt, uid, type ExamOrder, type Patient } from '../engine';
import { brDate, EXAM, EXAMS, examFlag, homa, isoDay, rangeLabel, shortDate, type Exam } from '../clinic';
import { Empty, LineChart, Modal, Section } from '../ui';
import ExamOrders from './ExamOrders';

export const EXAM_GROUPS: [string, string[]][] = [
  ['Glicemia e insulina', ['glicemia', 'hba1c', 'insulina']],
  ['Perfil lipídico', ['ct', 'hdl', 'ldl', 'tg']],
  ['Tireoide', ['tsh', 't4l']],
  ['Hematológico e micronutrientes', ['hb', 'ferritina', 'vitd', 'b12']],
  ['Função renal e hepática', ['creatinina', 'tgo', 'tgp', 'acurico', 'pcr']],
];

export default function ExamsTab({ p }: { p: Patient }) {
  const { update, toast } = useStore();
  const [form, setForm] = useState<Exam | null>(null);
  const [view, setView] = useState<'resultados' | 'pedidos'>('resultados');
  const [order, setOrder] = useState<ExamOrder | null>(null);
  const pend = (p.examOrders ?? []).filter((o) => o.status === 'pendente').length;
  const GROUPS = order ? EXAM_GROUPS.map(([g, ids]) => [g, ids.filter((id) => order.items.includes(id))] as [string, string[]]).filter(([, ids]) => ids.length) : EXAM_GROUPS;
  const list = [...p.exams].sort((a, b) => a.date.localeCompare(b.date));
  const markers = EXAMS.map((e) => e.id).filter((id) => list.some((x) => x.values[id] != null));
  const [mk, setMk] = useState(markers[0] ?? 'glicemia');
  const last = list[list.length - 1];
  const alerts = last ? Object.entries(last.values).filter(([id, v]) => examFlag(id, v, p.sex) !== 'ok') : [];
  const h = last ? homa(last) : null;

  return (
    <div className="grid" style={{ gap: 18 }}>
      <div className="seg" style={{ justifySelf: 'start' }}>
        <button className={view === 'resultados' ? 'on' : ''} onClick={() => setView('resultados')}>Resultados · {list.length}</button>
        <button className={view === 'pedidos' ? 'on' : ''} onClick={() => setView('pedidos')}>Pedidos{pend ? ` · ${pend} aguardando` : ''}</button>
      </div>
      {view === 'pedidos' ? <ExamOrders p={p} onRegister={(o) => { setOrder(o); setForm({ id: `ex${uid()}`, date: isoDay(0), lab: '', values: {} }); }} /> : (<>
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn btn-ink" onClick={() => { setOrder(null); setForm({ id: `ex${uid()}`, date: isoDay(0), lab: '', values: {} }); }}><Plus size={15} /> Registrar exames</button>
        <span className="small muted">Referências gerais para adultos. A referência do laboratório e o contexto clínico prevalecem.</span>
      </div>
      {list.length === 0 ? <div className="card pad"><Empty icon={<FlaskConical size={22} />} eyebrow="Primeiro exame" title="Nenhum exame registrado" why="Registre os valores do último laudo com a data da coleta. Os que saem da referência aparecem em destaque, e a próxima coleta já vem comparada." action={<button className="btn btn-ink btn-sm" onClick={() => setForm({ id: `ex${uid()}`, date: isoDay(0), lab: '', values: {} })}><Plus size={13} /> Registrar exames</button>} /></div> : (
        <div className="grid g-main">
          <div className="card" style={{ overflowX: 'auto' }}>
            <table className="t">
              <thead><tr><th>Exame</th><th>Referência</th>{list.map((x) => <th key={x.id} className="r">{brDate(x.date)}<button className="icon-btn" style={{ width: 22, height: 22 }} title="Excluir" onClick={() => { update(p.id, (d) => { toTrash(d, 'exame', `Exames de ${brDate(x.date)}`, x); d.exams = d.exams.filter((y) => y.id !== x.id); }); toast('Exames movidos para a lixeira (30 dias).'); }}><Trash2 size={11} /></button></th>)}</tr></thead>
              <tbody>
                {markers.map((id) => (
                  <tr key={id} style={{ cursor: 'pointer', background: mk === id ? 'var(--sage-50)' : undefined }} onClick={() => setMk(id)}>
                    <td><b className="small">{EXAM[id].name}</b> <span className="tiny faint">{EXAM[id].unit}</span></td>
                    <td className="tiny muted">{rangeLabel(EXAM[id], p.sex)}</td>
                    {list.map((x) => { const v = x.values[id]; const f = v == null ? 'ok' : examFlag(id, v, p.sex); return <td key={x.id} className={`r num ${f !== 'ok' ? `flag-${f}` : ''}`}>{v == null ? '—' : `${fmt(v, v < 10 ? 1 : 0)}${f === 'alto' ? ' ↑' : f === 'baixo' ? ' ↓' : ''}`}</td>; })}
                  </tr>
                ))}
                {list.some((x) => homa(x) != null) && (
                  <tr><td><b className="small">HOMA-IR</b> <span className="tiny faint">calculado</span></td><td className="tiny muted">&lt; 2,7</td>
                    {list.map((x) => { const v = homa(x); return <td key={x.id} className={`r num ${v != null && v >= 2.7 ? 'flag-alto' : ''}`}>{v == null ? '—' : fmt(v, 2)}</td>; })}</tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="grid" style={{ alignContent: 'start' }}>
            <Section title="Pontos de atenção" sub={last ? `Exames de ${brDate(last.date)}` : ''}>
              {alerts.length === 0 && (h == null || h < 2.7) ? <div className="small muted">Nenhum valor fora da referência no exame mais recente.</div> : (
                <div className="grid" style={{ gap: 8 }}>
                  {alerts.map(([id, v]) => <div key={id} className="row small" style={{ gap: 8 }}><AlertTriangle size={14} color={examFlag(id, v, p.sex) === 'alto' ? 'var(--coral)' : 'var(--amber)'} /><span><b>{EXAM[id].name}</b> {fmt(v, 1)} {EXAM[id].unit} ({examFlag(id, v, p.sex)}; ref. {rangeLabel(EXAM[id], p.sex)}){EXAM[id].note ? <span className="tiny muted"> · {EXAM[id].note}</span> : null}</span></div>)}
                  {h != null && h >= 2.7 && <div className="row small" style={{ gap: 8 }}><AlertTriangle size={14} color="var(--coral)" /><span><b>HOMA-IR {fmt(h, 2)}</b>: sugere resistência à insulina.</span></div>}
                </div>
              )}
            </Section>
            {list.filter((x) => x.values[mk] != null).length > 1 && (
              <Section title={EXAM[mk].name} sub={`Evolução · ${EXAM[mk].unit} · ref. ${rangeLabel(EXAM[mk], p.sex)}`}>
                <LineChart points={list.filter((x) => x.values[mk] != null).map((x) => ({ x: shortDate(x.date), y: x.values[mk] }))} unit={EXAM[mk].unit} h={170} />
              </Section>
            )}
          </div>
        </div>
      )}

      </>)}
      {form && (
        <Modal wide title="Registrar exames" sub={order ? `Pedido de ${brDate(order.date)}: só os exames pedidos` : 'Preencha só o que veio no laudo'} onClose={() => { setForm(null); setOrder(null); }}
          foot={<><button className="btn btn-line" onClick={() => setForm(null)}>Cancelar</button><button className="btn btn-ink" onClick={() => {
            if (!Object.keys(form.values).length) return toast('Preencha pelo menos um valor.');
            update(p.id, (d) => { d.exams.push(form); if (order) d.examOrders = (d.examOrders ?? []).map((o) => (o.id === order.id ? { ...o, status: 'recebido' as const, resultId: form.id } : o)); });
            setForm(null); if (order) { setOrder(null); setView('resultados'); } toast(order ? 'Resultados lançados e pedido concluído.' : 'Exames registrados.');
          }}><FlaskConical size={14} /> Salvar exames</button></>}>
          <div className="fgrid">
            <div className="field"><label>Data da coleta</label><input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            <div className="field" style={{ gridColumn: 'span 2' }}><label>Laboratório (opcional)</label><input className="input" value={form.lab} onChange={(e) => setForm({ ...form, lab: e.target.value })} /></div>
          </div>
          {GROUPS.map(([g, ids]) => (
            <div key={g}>
              <div className="tiny strong muted" style={{ marginBottom: 6 }}>{g.toUpperCase()}</div>
              <div className="fgrid">
                {ids.map((id) => {
                  const v = form.values[id];
                  const f = v == null ? 'ok' : examFlag(id, v, p.sex);
                  return (
                    <div className="field" key={id}><label>{EXAM[id].name} <span className="faint">({EXAM[id].unit})</span></label>
                      <input className="input num" type="number" step="0.01" value={v ?? ''} style={f !== 'ok' ? { borderColor: 'var(--coral)' } : undefined}
                        onChange={(e) => { const vals = { ...form.values }; if (e.target.value === '') delete vals[id]; else vals[id] = Number(e.target.value); setForm({ ...form, values: vals }); }} />
                      <span className="tiny faint">ref. {rangeLabel(EXAM[id], p.sex)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </Modal>
      )}
    </div>
  );
}
