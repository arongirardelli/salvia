import type { Macros, Patient, Plan } from './engine';
import { nowLabel } from './engine';

// Metas do dia. O dia de descanso reduz ~12% da energia, tirando de carboidrato.
// Peso de referência: com IMC ≥ 30 usa o peso ajustado (ideal + 25% do excesso),
// para não superestimar proteína e gordura pelo peso total.
export function refWeight(p: Pick<Patient, 'weightKg' | 'heightCm'>) {
  const h = p.heightCm / 100, bmi = p.weightKg / (h * h);
  if (bmi < 30) return { kg: p.weightKg, adjusted: false, bmi };
  const ideal = 24.9 * h * h;
  return { kg: ideal + 0.25 * (p.weightKg - ideal), adjusted: true, bmi };
}
export function targetFor(p: Patient, variantId: string): Macros {
  const kcal = variantId === 'descanso' ? p.target.kcal * 0.88 : p.target.kcal;
  const w = refWeight(p).kg;
  const ptn = p.target.ptnGkg * w;
  const lip = p.target.lipGkg * w;
  const cho = Math.max(0, (kcal - ptn * 4 - lip * 9) / 4);
  return { kcal, cho, ptn, lip, fib: 25 };
}

// Registra uma alteração pendente, juntando ajustes sucessivos do mesmo alimento
export function logChange(plan: Plan, key: string, label: string, from: number | null, to: number | null) {
  const i = plan.pending.findIndex((c) => c.key === key);
  const orig = i >= 0 ? plan.pending[i].from ?? null : from;
  const fmtG = (g: number | null) => (g == null ? '—' : `${g} g`);
  const text = orig == null ? `${label}: incluído (${fmtG(to)})` : to == null ? `${label}: removido` : `${label}: ${fmtG(orig)} → ${fmtG(to)}`;
  const entry = { at: nowLabel(), key, from: orig ?? undefined, text };
  if (i >= 0) {
    if (orig != null && orig === to) plan.pending.splice(i, 1);
    else plan.pending[i] = entry;
  } else plan.pending.push(entry);
}

// Registra uma alteração "de texto" (sem gramas), substituindo a anterior com a mesma chave
export const pend = (plan: Plan, key: string, text: string) => {
  const i = plan.pending.findIndex((c) => c.key === key);
  const e = { at: nowLabel(), key, text };
  if (i >= 0) plan.pending[i] = e; else plan.pending.push(e);
};

