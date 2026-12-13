import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Droplets, FileDown, MessageSquare, Plus, Scale, Target, TrendingUp } from 'lucide-react';
import { useStore } from '../store';
import { energy, fmt, radar, type Patient } from '../engine';
import { bodyFatOf, brDate, isoDay, shortDate } from '../clinic';
import { Bars, LineChart, Logo, Ring, Section } from '../ui';

const DAYS14 = Array.from({ length: 14 }, (_, i) => shortDate(isoDay(i - 13)).split('/')[0]);
const DAYS7 = Array.from({ length: 7 }, (_, i) => ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][new Date(`${isoDay(i - 6)}T12:00:00`).getDay()]);

export default function ProgressTab({ p }: { p: Patient }) {
  const { update, toast } = useStore();
  const [kg, setKg] = useState('');
  const [range, setRange] = useState<'tudo' | 'ult4'>('tudo');
  const [printing, setPrinting] = useState(false);
  const w = p.weights.length ? p.weights : [{ d: '—', kg: p.weightKg }];
  const pts = (range === 'tudo' ? w : w.slice(-4)).map((x) => ({ x: x.d, y: x.kg }));
  const goalW = p.goal === 'perda' ? w[0].kg - 5 : p.goal === 'ganho' ? w[0].kg + 4 : w[0].kg;
  const r = radar(p);
  const water = p.water7.length ? p.water7.reduce((a, b) => a + b, 0) / p.water7.length : 0;
  const full = p.water7.filter((x) => x >= p.plan.waterL).length;
  const as = [...p.assessments].sort((a, b) => a.date.localeCompare(b.date));
  const e = energy(p);
  const add = () => {
    const v = Number(kg.replace(',', '.'));
    if (!v || v < 25 || v > 300) return toast('Informe um peso válido.');
    update(p.id, (d) => { d.weights.push({ d: shortDate(isoDay(0)), kg: v }); d.weightKg = v; });
    setKg(''); toast('Pesagem registrada. Metas recalculadas com o novo peso.');
  };

  return (
    <div className="grid" style={{ gap: 18 }}>
      <div className="row between wrap">
        <div className="small muted">Peso, adesão, hidratação e composição corporal ao longo do acompanhamento</div>
        <button className="btn btn-ink" onClick={() => setPrinting(true)}><FileDown size={14} /> Relatório em PDF</button>
      </div>
      <div className="grid g4">
        <div className="card kpi"><div className="label"><TrendingUp size={14} /> Adesão (7 dias)</div><div className="value num">{p.adherence.length ? fmt(r.a7) : '—'}<small>%</small></div><div className="delta muted">refeições marcadas no app</div></div>
        <div className="card kpi"><div className="label"><Scale size={14} /> Peso atual</div><div className="value num">{fmt(w[w.length - 1].kg, 1)}<small>kg</small></div><div className={`delta ${(w[w.length - 1].kg - w[0].kg) * (p.goal === 'ganho' ? 1 : -1) > 0 ? 'up' : 'muted'}`}>{w[w.length - 1].kg - w[0].kg > 0 ? '+' : ''}{fmt(w[w.length - 1].kg - w[0].kg, 1)} kg desde {w[0].d}</div></div>
        <div className="card kpi"><div className="label"><Droplets size={14} /> Água (média 7 dias)</div><div className="value num">{fmt(water, 1)}<small>L</small></div><div className="delta muted">{full} de 7 dias na meta de {fmt(p.plan.waterL, 1)} L</div></div>
        <div className="card kpi"><div className="label"><MessageSquare size={14} /> Feedbacks</div><div className="value num">{p.feedbacks.length}</div><div className="delta muted">{p.feedbacks[0] ? `último score ${p.feedbacks[0].score}` : 'nenhum ainda'}</div></div>
      </div>

      <div className="grid g-main">
        <Section title="Evolução do peso" sub={`Meta: ${fmt(goalW, 1)} kg`} right={<div className="row" style={{ gap: 8 }}>
          <div className="seg"><button className={range === 'tudo' ? 'on' : ''} onClick={() => setRange('tudo')}>Tudo</button><button className={range === 'ult4' ? 'on' : ''} onClick={() => setRange('ult4')}>Últimas 4</button></div>
          <input className="input num" style={{ width: 90 }} placeholder="kg" value={kg} onChange={(ev) => setKg(ev.target.value)} onKeyDown={(ev) => ev.key === 'Enter' && add()} />
          <button className="btn btn-line btn-sm" onClick={add}><Plus size={13} /> Pesagem</button></div>}>
          <LineChart points={pts} unit="kg" h={220} goal={goalW} />
        </Section>
        <Section title="Composição corporal" sub={as.length ? `Última avaliação: ${brDate(as[as.length - 1].date)}` : 'Estimativa pelo cadastro'}>
          <div className="row" style={{ gap: 16 }}>
            <Ring value={100 - p.bodyFat} size={84} color="var(--ptn)">{fmt(100 - p.bodyFat)}%</Ring>
            <table className="t"><tbody>
              <tr><td>% gordura</td><td className="r num strong">{fmt(p.bodyFat, 1)}%</td></tr>
              <tr><td>Massa magra</td><td className="r num strong">{fmt(e.lbm, 1)} kg</td></tr>
              <tr><td>Massa gorda</td><td className="r num strong">{fmt(p.weightKg - e.lbm, 1)} kg</td></tr>
              <tr><td>IMC</td><td className="r num strong">{fmt(p.weightKg / (p.heightCm / 100) ** 2, 1)}</td></tr>
            </tbody></table>
          </div>
          {as.length > 1 && (() => {
            const a0 = as[0], a1 = as[as.length - 1], b0 = bodyFatOf(a0, p), b1 = bodyFatOf(a1, p);
            return <div className="small" style={{ marginTop: 10, padding: 10, background: 'var(--sage-50)', borderRadius: 10 }}>
              Desde {brDate(a0.date)}: peso {a1.weightKg - a0.weightKg > 0 ? '+' : ''}{fmt(a1.weightKg - a0.weightKg, 1)} kg
              {b0 != null && b1 != null && <> · gordura {b1 - b0 > 0 ? '+' : ''}{fmt(b1 - b0, 1)} p.p. · massa magra {fmt(a1.weightKg * (1 - b1 / 100) - a0.weightKg * (1 - b0 / 100), 1)} kg</>}
              {a0.circ.cintura && a1.circ.cintura && <> · cintura {fmt(a1.circ.cintura - a0.circ.cintura, 1)} cm</>}
            </div>;
          })()}
        </Section>
      </div>

      <div className="grid g2">
        <Section title="Adesão diária" sub="% das refeições do dia marcadas no app · últimos 14 dias">
          {p.adherence.length ? <Bars data={p.adherence} h={120} labels={DAYS14} /> : <div className="small muted">Sem dados: o paciente ainda não começou a usar o app.</div>}
        </Section>
        <Section title="Hidratação" sub={`Litros por dia · meta ${fmt(p.plan.waterL, 1)} L`} right={<Target size={16} className="muted" />}>
          {p.water7.length ? <Bars data={p.water7.map((x) => Math.min(100, Math.round((x / p.plan.waterL) * 100)))} h={120} labels={DAYS7} /> : <div className="small muted">Sem registros de água ainda.</div>}
        </Section>
      </div>
      {printing && <ProgressPrint p={p} onDone={() => setPrinting(false)} />}
    </div>
  );
}

function ProgressPrint({ p, onDone }: { p: Patient; onDone: () => void }) {
  useEffect(() => {
    window.addEventListener('afterprint', onDone);
    const t = window.setTimeout(() => window.print(), 150);
    return () => { window.clearTimeout(t); window.removeEventListener('afterprint', onDone); };
  }, [onDone]);
  const w = p.weights.length ? p.weights : [{ d: '—', kg: p.weightKg }], as = [...p.assessments].sort((a, b) => a.date.localeCompare(b.date));
  const r = radar(p);
  return createPortal(
    <div className="print-doc">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #b08a4e', paddingBottom: 8 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Logo size={34} /><div><h1 style={{ margin: 0 }}>Relatório de progresso</h1><div>{p.name} · acompanhamento desde {p.since}</div></div></div>
        <div style={{ textAlign: 'right' }}>Aron Girardelli · Nutricionista<br />{new Date().toLocaleDateString('pt-BR')}</div>
      </div>
      <h2>Resumo</h2>
      <p>Objetivo: {p.goalNote}. Peso inicial {fmt(w[0].kg, 1)} kg → atual {fmt(w[w.length - 1].kg, 1)} kg ({w[w.length - 1].kg - w[0].kg > 0 ? '+' : ''}{fmt(w[w.length - 1].kg - w[0].kg, 1)} kg). Adesão média nos últimos 7 dias: {fmt(r.a7)}%.</p>
      <h2>Pesagens</h2>
      <table><tbody><tr>{w.map((x, i) => <td key={i}><b>{x.d}</b><br />{fmt(x.kg, 1)} kg</td>)}</tr></tbody></table>
      {as.length > 0 && <>
        <h2>Avaliações</h2>
        <table><thead><tr><th>Data</th><th>Peso</th><th>% gordura</th><th>Cintura</th><th>Quadril</th></tr></thead>
          <tbody>{as.map((a) => { const bf = bodyFatOf(a, p); return <tr key={a.id}><td>{brDate(a.date)}</td><td>{fmt(a.weightKg, 1)} kg</td><td>{bf == null ? '—' : `${fmt(bf, 1)}%`}</td><td>{a.circ.cintura ?? '—'}</td><td>{a.circ.quadril ?? '—'}</td></tr>; })}</tbody></table>
      </>}
      {p.feedbacks.length > 0 && <>
        <h2>Feedbacks recentes</h2>
        {p.feedbacks.slice(0, 4).map((f) => <p key={f.id}><b>{brDate(f.date)} · score {f.score}</b> — {f.comment}{f.reply ? ` (Resposta: ${f.reply})` : ''}</p>)}
      </>}
      <p style={{ marginTop: 20, fontSize: 10, color: '#666' }}>Documento individual. Gerado pela Sálvia.</p>
    </div>,
    document.body,
  );
}
