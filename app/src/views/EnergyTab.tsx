import { useState } from 'react';
import { Activity as ActIcon, Calculator, Check, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../store';
import { energy, fmt, variantTotals, type Patient } from '../engine';
import { refWeight, targetFor } from '../targets';
import { activityKcal, METS, weightGoal } from '../clinic';

const ACT = [
  { v: 1, l: 'Só a TMB (atividades por MET)' }, { v: 1.2, l: 'Sedentário' }, { v: 1.375, l: 'Leve (1–3x/sem)' }, { v: 1.55, l: 'Moderado (3–5x/sem)' },
  { v: 1.725, l: 'Intenso (6–7x/sem)' }, { v: 1.9, l: 'Atleta / 2x ao dia' },
];

export default function EnergyTab({ p }: { p: Patient }) {
  const { update, toast } = useStore();
  // Cunningham só faz sentido para quem treina pesado; para os demais, Mifflin-St Jeor
  const [eqId, setEq] = useState((p.activity >= 1.725 || p.activities.reduce((s, a) => s + activityKcal(a, p.weightKg), 0) >= 350) && p.bodyFat < 25 ? 'cunningham' : 'mifflin');
  const [adj, setAdj] = useState(p.goal === 'perda' ? -20 : p.goal === 'ganho' ? 12 : 0);
  const [ptn, setPtn] = useState(p.target.ptnGkg);
  const [lip, setLip] = useState(p.target.lipGkg);
  const e = energy(p);
  const chosen = e.eq.find((x) => x.id === eqId)!;
  const [goal, setGoal] = useState<{ dir: -1 | 1; kg: number; days: number }>({ dir: p.goal === 'ganho' ? 1 : -1, kg: 0, days: 0 });
  const actK = p.activities.reduce((s, a) => s + activityKcal(a, p.weightKg), 0);
  const getTotal = chosen.get + actK;
  const kcal = Math.round((getTotal * (1 + adj / 100)) / 10) * 10;
  const wg = weightGoal(goal.kg, goal.days, p.weightKg);
  const setAct = (i: number, k: 'id' | 'min' | 'days', v: string | number) => update(p.id, (d) => {
    const a = d.activities[i];
    if (k === 'id') { a.id = String(v); a.met = METS.find((m) => m.id === v)?.met ?? a.met; } else a[k] = Number(v);
  });
  const rw = refWeight(p);
  const ptnG = ptn * rw.kg, lipG = lip * rw.kg, choG = (kcal - ptnG * 4 - lipG * 9) / 4;
  const planNow = variantTotals(p.plan.variants[0]);
  const setField = (k: 'weightKg' | 'heightCm' | 'age' | 'bodyFat', v: number) => update(p.id, (d) => { d[k] = v; });

  return (
    <div className="grid g-main">
      <div className="grid">
        <div className="card pad">
          <div className="row" style={{ gap: 10, marginBottom: 14 }}><Calculator size={18} color="var(--gold)" /><h3 style={{ fontSize: 19 }}>Dados da avaliação</h3></div>
          <div className="grid g4">
            {([['weightKg', 'Peso (kg)', 0.1], ['heightCm', 'Altura (cm)', 1], ['age', 'Idade', 1], ['bodyFat', '% gordura', 0.5]] as const).map(([k, l, s]) => (
              <div className="field" key={k}><label>{l}</label><input className="input num" type="number" step={s} value={p[k]} onChange={(ev) => setField(k, Number(ev.target.value))} /></div>
            ))}
          </div>
          <div className="field" style={{ marginTop: 14 }}>
            <label>Nível de atividade (o app de treino da academia pode preencher isso automaticamente)</label>
            <div className="row wrap" style={{ gap: 8 }}>
              {ACT.map((a) => <button key={a.v} className={`chip ${p.activity === a.v ? 'on' : ''}`} onClick={() => update(p.id, (d) => { d.activity = a.v; })}>{a.l} · {a.v}</button>)}
            </div>
          </div>
          <div className="row wrap small muted" style={{ marginTop: 12, gap: 16 }}>
            <span>Massa magra estimada: <b className="num" style={{ color: 'var(--text)' }}>{fmt(e.lbm, 1)} kg</b></span>
            <span>IMC: <b className="num" style={{ color: 'var(--text)' }}>{fmt(rw.bmi, 1)}</b></span>
            {rw.adjusted && <span className="pill amber">IMC ≥ 30: proteína e gordura calculadas pelo peso ajustado ({fmt(rw.kg, 1)} kg)</span>}
          </div>
        </div>

        <div className="card">
          <div className="card-h"><h3>Equações lado a lado</h3><span className="sub">Escolha a que faz sentido clínico</span></div>
          <table className="t" style={{ marginTop: 8 }}>
            <thead><tr><th /><th>Equação</th><th className="r">TMB</th><th className="r">GET</th><th>Quando usar</th></tr></thead>
            <tbody>
              {e.eq.map((x) => (
                <tr key={x.id} style={{ cursor: 'pointer', background: eqId === x.id ? 'var(--sage-50)' : undefined }} onClick={() => setEq(x.id)}>
                  <td style={{ width: 36 }}><span className={`check ${eqId === x.id ? 'on' : ''}`} style={{ width: 20, height: 20 }}>{eqId === x.id && <Check size={12} />}</span></td>
                  <td><b>{x.name}</b></td>
                  <td className="r num">{fmt(x.tmb)} kcal</td>
                  <td className="r num strong">{fmt(x.get)} kcal</td>
                  <td className="small muted">{x.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card pad">
          <div className="row between" style={{ marginBottom: 10 }}>
            <div className="row" style={{ gap: 10 }}><ActIcon size={18} color="var(--gold)" /><div><h3 style={{ fontSize: 19 }}>Atividades físicas (METs)</h3><div className="small muted">Gasto = (MET − 1) × peso × horas × dias ÷ 7, somado ao GET como média diária</div></div></div>
            <button className="btn btn-line btn-sm" onClick={() => update(p.id, (d) => { d.activities.push({ id: 'musculacao', met: 5, min: 60, days: 3 }); })}><Plus size={13} /> Atividade</button>
          </div>
          {p.activities.length === 0 && <div className="small muted">Nenhuma atividade cadastrada. O fator de atividade sozinho estima o gasto.</div>}
          {p.activities.map((a, i) => (
            <div key={i} className="row wrap" style={{ gap: 8, padding: '8px 0', borderTop: '1px solid var(--line-2)' }}>
              <select className="input" style={{ flex: 2, minWidth: 200 }} value={a.id} onChange={(e) => setAct(i, 'id', e.target.value)}>{METS.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.met} MET</option>)}</select>
              <label className="row tiny muted" style={{ gap: 4 }}><input className="input num" style={{ width: 70 }} type="number" value={a.min} onChange={(e) => setAct(i, 'min', e.target.value)} /> min</label>
              <label className="row tiny muted" style={{ gap: 4 }}><input className="input num" style={{ width: 60 }} type="number" min={1} max={7} value={a.days} onChange={(e) => setAct(i, 'days', e.target.value)} /> dias/sem</label>
              <b className="num small" style={{ width: 90, textAlign: 'right' }}>+{fmt(activityKcal(a, p.weightKg))} kcal/dia</b>
              <button className="icon-btn" onClick={() => update(p.id, (d) => { d.activities.splice(i, 1); })}><Trash2 size={13} /></button>
            </div>
          ))}
          {actK > 0 && p.activity > 1.2 && <div className="pill amber" style={{ marginTop: 8 }}>Com atividades por MET, use fator “Só a TMB” ou “Sedentário” para não contar o treino duas vezes.</div>}
        </div>

        <div className="card pad">
          <h3 style={{ fontSize: 19 }}>Meta de peso</h3>
          <div className="small muted">Estima o ajuste diário (≈ 7.700 kcal por kg). Revise a cada 2 a 4 semanas: o corpo se adapta.</div>
          <div className="row wrap" style={{ gap: 10, marginTop: 12, alignItems: 'flex-end' }}>
            <div className="seg"><button className={goal.dir === -1 ? 'on' : ''} onClick={() => setGoal({ ...goal, dir: -1 })}>Perder peso</button><button className={goal.dir === 1 ? 'on' : ''} onClick={() => setGoal({ ...goal, dir: 1 })}>Ganhar peso</button></div>
            <div className="field"><label>Quantos kg</label><input className="input num" style={{ width: 100 }} type="number" step="0.5" value={goal.kg || ''} onChange={(e) => setGoal({ ...goal, kg: Number(e.target.value) })} /></div>
            <div className="field"><label>Em quantos dias</label><input className="input num" style={{ width: 110 }} type="number" value={goal.days || ''} onChange={(e) => setGoal({ ...goal, days: Number(e.target.value) })} /></div>
            {wg && <button className="btn btn-ink btn-sm" onClick={() => setAdj(Math.max(-30, Math.min(25, Math.round(((goal.dir * wg.perDay) / getTotal) * 100))))}>Aplicar ao ajuste ({goal.dir > 0 ? '+' : '−'}{fmt(wg.perDay)} kcal/dia)</button>}
          </div>
          {wg && <div className="small" style={{ marginTop: 10 }}>{fmt(goal.kg, 1)} kg em {goal.days} dias = <b>{fmt(wg.perDay)} kcal/dia</b> de {goal.dir < 0 ? 'déficit' : 'superávit'} · {fmt(wg.perWeekPct, 2)}% do peso por semana. {wg.warn && <span className="pill amber">{wg.warn}</span>}</div>}
        </div>
      </div>

      <div className="card pad" style={{ alignSelf: 'start', position: 'sticky', top: 20 }}>
        <h3 style={{ fontSize: 19 }}>Meta proposta</h3>
        <div className="field" style={{ marginTop: 14 }}><label>Ajuste para o objetivo: {adj > 0 ? '+' : ''}{adj}%</label><input type="range" min={-30} max={25} value={adj} onChange={(ev) => setAdj(+ev.target.value)} /></div>
        <div className="small muted">TMB {fmt(chosen.tmb)} × {fmt(p.activity, 3)} = {fmt(chosen.get)} kcal{actK > 0 ? ` + atividades ${fmt(actK)} kcal` : ''} = <b>GET {fmt(getTotal)} kcal</b></div>
        {kcal < chosen.tmb && <div className="pill coral" style={{ marginTop: 6 }}>Meta abaixo da TMB ({fmt(chosen.tmb)} kcal)</div>}
        <div style={{ fontFamily: 'var(--serif)', fontSize: 44, margin: '6px 0' }} className="num">{fmt(kcal)} <span style={{ fontSize: 15, fontFamily: 'var(--sans)' }} className="muted">kcal/dia</span></div>
        <div className="grid g2" style={{ gap: 12 }}>
          <div className="field"><label>Proteína: {fmt(ptn, 1)} g/kg{rw.adjusted ? ' ajustado' : ''}</label><input type="range" min={0.8} max={2.6} step={0.1} value={ptn} onChange={(ev) => setPtn(+ev.target.value)} /></div>
          <div className="field"><label>Gordura: {fmt(lip, 1)} g/kg</label><input type="range" min={0.5} max={1.5} step={0.1} value={lip} onChange={(ev) => setLip(+ev.target.value)} /></div>
        </div>
        <table className="t" style={{ marginTop: 10 }}>
          <tbody>
            <tr><td><span className="legend"><span><i style={{ background: 'var(--ptn)' }} />Proteína</span></span></td><td className="r num strong">{fmt(ptnG)} g</td><td className="r num muted">{fmt((ptnG * 4 / kcal) * 100)}%</td></tr>
            <tr><td><span className="legend"><span><i style={{ background: 'var(--lip)' }} />Gordura</span></span></td><td className="r num strong">{fmt(lipG)} g</td><td className="r num muted">{fmt((lipG * 9 / kcal) * 100)}%</td></tr>
            <tr><td><span className="legend"><span><i style={{ background: 'var(--cho)' }} />Carboidrato</span></span></td><td className="r num strong">{fmt(choG)} g</td><td className="r num muted">{fmt((choG * 4 / kcal) * 100)}%</td></tr>
          </tbody>
        </table>
        {choG < 80 && <div className="pill coral" style={{ marginTop: 8 }}>Carboidrato abaixo de 80 g/dia</div>}
        <div className="sep" />
        <div className="small muted">Plano atual (dia de treino): <b className="num" style={{ color: 'var(--text)' }}>{fmt(planNow.kcal)} kcal</b> · meta vigente {fmt(targetFor(p, 'treino').kcal)} kcal</div>
        <button className="btn btn-ink" style={{ width: '100%', justifyContent: 'center', marginTop: 14 }}
          onClick={() => { update(p.id, (d) => { d.target = { kcal, ptnGkg: ptn, lipGkg: lip }; }); toast('Nova meta aplicada ao paciente'); }}>
          Aplicar como meta do paciente
        </button>
      </div>
    </div>
  );
}
