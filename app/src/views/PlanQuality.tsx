import { Check, Droplets, Gauge, Leaf } from 'lucide-react';
import { MICRO_KEYS, MICRO_LABEL, densityClass, dri, sumMicros } from '../data/micros';
import { fmt, type Patient, type Variant } from '../engine';

// Qualidade do cardápio: densidade, kcal não proteica/gN, micronutrientes contra a DRI e checklist de finalização.
export default function PlanQuality({ p, v, tot }: { p: Patient; v: Variant; tot: { kcal: number; ptn: number; fib: number } }) {
  const items = v.meals.flatMap((m) => m.items);
  const grams = items.reduce((s, it) => s + it.g, 0);
  const dens = grams ? tot.kcal / grams : 0;
  const dc = densityClass(dens);
  const gN = tot.ptn / 6.25;
  const npc = gN ? (tot.kcal - tot.ptn * 4) / gN : 0;
  const mic = sumMicros(items);
  const ref = dri(p.sex);
  const waterGoal = Math.round((p.weightKg * 35) / 100) / 10;

  const rows = [
    ...MICRO_KEYS.map((k) => ({ k, label: MICRO_LABEL[k].label, unit: MICRO_LABEL[k].unit, val: mic[k], ref: ref[k], limit: k === 'na' })),
    { k: 'fib', label: 'Fibras', unit: 'g', val: tot.fib, ref: ref.fib, limit: false },
  ];

  const checks = [
    { ok: p.plan.waterL >= waterGoal * 0.9, label: `Água: ${fmt(p.plan.waterL, 1)} L (meta pelo peso: ${fmt(waterGoal, 1)} L)` },
    { ok: !!p.plan.notes.trim(), label: 'Orientações gerais escritas' },
    { ok: !!p.plan.supplements.trim(), label: 'Suplementação definida (ou “não usa”)' },
    { ok: !!p.plan.freeMeal.trim(), label: 'Refeição livre combinada' },
    { ok: v.meals.some((m) => m.options.length > 0), label: 'Pelo menos uma refeição com opção substituta' },
    { ok: v.meals.every((m) => m.time), label: 'Todas as refeições com horário' },
  ];
  const done = checks.filter((c) => c.ok).length;
  const pct = Math.round((done / checks.length) * 100);

  return (
    <div className="card pad quality">
      <div className="row between"><h3 style={{ fontSize: 18 }}>Qualidade do cardápio</h3><span className="pill line">{v.name}</span></div>

      <div className="grid g2" style={{ gap: 10, marginTop: 12 }}>
        <div className="kv"><span className="tiny row" style={{ gap: 5 }}><Gauge size={12} /> Densidade calórica</span><b className="num">{fmt(dens, 2)} kcal/g</b><span className={`tiny tone-${dc.tone}`}>{dc.label}</span></div>
        <div className="kv"><span className="tiny">Kcal não proteica / gN</span><b className="num">{fmt(npc)}</b><span className="tiny muted">{npc > 200 ? 'alta' : npc < 100 ? 'baixa (hiperproteico)' : 'adequada'}</span></div>
      </div>

      <div className="row between" style={{ marginTop: 16 }}>
        <span className="small strong row" style={{ gap: 6 }}><Leaf size={14} /> Micronutrientes × DRI</span>
        <span className="tiny muted">{p.sex === 'M' ? 'homem' : 'mulher'}, 19–50 anos</span>
      </div>
      <div className="micro-list">
        {rows.map((r) => {
          const ratio = r.ref ? r.val / r.ref : 0;
          const ok = r.limit ? ratio <= 1 : ratio >= 0.8;
          const tone = r.limit ? (ratio <= 1 ? 'sage' : 'coral') : ratio >= 0.8 ? 'sage' : ratio >= 0.5 ? 'gold' : 'coral';
          return (
            <div key={r.k} className="micro-row" title={r.limit ? 'Limite diário: quanto menos, melhor' : 'Adequado a partir de 80% da DRI'}>
              <span className="small">{r.label}</span>
              <div className="micro-bar"><i className={`tone-bg-${tone}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} /><em style={{ left: r.limit ? '100%' : '80%' }} /></div>
              <span className="tiny num" style={{ textAlign: 'right' }}>{fmt(r.val, r.val < 10 ? 1 : 0)} / {fmt(r.ref, r.ref < 10 ? 1 : 0)} {r.unit}{!ok && <b className={`tone-${tone}`}> !</b>}</span>
            </div>
          );
        })}
      </div>
      <div className="tiny faint" style={{ marginTop: 6 }}>Base aproximada TACO/USDA. O sódio não inclui o sal de adição. {mic.known < mic.total && `${mic.total - mic.known} alimento(s) sem dado de micronutriente.`}</div>

      <div className="sep" />
      <div className="row between"><span className="small strong row" style={{ gap: 6 }}><Droplets size={14} /> Finalização do plano</span><span className="pill">{pct}% pronto</span></div>
      <div className="prog"><i style={{ width: `${pct}%` }} /></div>
      <div style={{ display: 'grid', gap: 6, marginTop: 10 }}>
        {checks.map((c) => (
          <div key={c.label} className={`check-row ${c.ok ? 'ok' : ''}`}><span className="ck">{c.ok && <Check size={11} strokeWidth={3} />}</span>{c.label}</div>
        ))}
      </div>
    </div>
  );
}
