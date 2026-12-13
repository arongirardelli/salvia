// Cálculos clínicos da Sálvia: avaliação antropométrica, exames, equivalentes por porção,
// METs e meta de peso. Tudo determinístico e com a fonte da fórmula comentada.
import { FOOD, FOODS, GROUP_ANCHOR, GROUP_LABEL, type Food, type Group } from './data/foods';
import { fmt, household, itemMacros, round5, type Item, type Macros, type Meal, type Patient, type Rules } from './engine';
import type { MealKind } from './data/recipes';

// ─── Datas ──────────────────────────────────────────────────────────────────────
export const isoDay = (offset = 0) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };
export const brDate = (iso: string) => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
const MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const shortDate = (iso: string) => { const [, m, d] = iso.split('-'); return `${d}/${MON[Number(m) - 1]}`; };
export const daysBetween = (a: string, b: string) => Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / 86400000);

// ─── Avaliação antropométrica ──────────────────────────────────────────────────
export const FOLDS = {
  triceps: 'Tríceps', biceps: 'Bíceps', subescapular: 'Subescapular', peitoral: 'Peitoral', axilar: 'Axilar média',
  suprailiaca: 'Supra-ilíaca', abdominal: 'Abdominal', coxa: 'Coxa', panturrilha: 'Panturrilha',
} as const;
export type Fold = keyof typeof FOLDS;
export const CIRC = {
  pescoco: 'Pescoço', ombro: 'Ombro', torax: 'Tórax', braco: 'Braço relaxado', bracoC: 'Braço contraído', antebraco: 'Antebraço',
  cintura: 'Cintura', abdomen: 'Abdômen (umbigo)', quadril: 'Quadril', coxa: 'Coxa medial', panturrilha: 'Panturrilha',
} as const;
export type Circ = keyof typeof CIRC;

export type ProtocolId = 'pollock3' | 'pollock7' | 'durnin' | 'faulkner' | 'navy' | 'bio';
type Sex = 'F' | 'M';
export const PROTOCOLS: Record<ProtocolId, { name: string; note: string; folds: (s: Sex) => Fold[]; circ?: (s: Sex) => Circ[] }> = {
  pollock3: { name: 'Jackson & Pollock · 3 dobras', note: 'Adultos ativos. Densidade → % gordura por Siri.', folds: (s) => (s === 'M' ? ['peitoral', 'abdominal', 'coxa'] : ['triceps', 'suprailiaca', 'coxa']) },
  pollock7: { name: 'Jackson & Pollock · 7 dobras', note: 'Mais estável que 3 dobras; boa para atletas.', folds: () => ['peitoral', 'axilar', 'triceps', 'subescapular', 'abdominal', 'suprailiaca', 'coxa'] },
  durnin: { name: 'Durnin & Womersley · 4 dobras', note: 'Tabela por sexo e idade; boa para população geral.', folds: () => ['biceps', 'triceps', 'subescapular', 'suprailiaca'] },
  faulkner: { name: 'Faulkner · 4 dobras', note: 'Muito usada em atletas e nadadores.', folds: () => ['triceps', 'subescapular', 'suprailiaca', 'abdominal'] },
  navy: { name: 'Marinha dos EUA (circunferências)', note: 'Sem adipômetro: pescoço, cintura/abdômen, quadril e altura.', folds: () => [], circ: (s) => (s === 'M' ? ['pescoco', 'abdomen'] : ['pescoco', 'cintura', 'quadril']) },
  bio: { name: 'Bioimpedância (valor do aparelho)', note: 'Informe o % de gordura do laudo. Padronize hidratação e horário.', folds: () => [] },
};

export type Assessment = {
  id: string; date: string; weightKg: number; protocol: ProtocolId;
  folds: Partial<Record<Fold, number>>; circ: Partial<Record<Circ, number>>; bioFat?: number; note?: string; attachment?: string;
};

const DURNIN: Record<Sex, [number, number, number][]> = { // [idade até, c, m]
  M: [[19, 1.162, 0.063], [29, 1.1631, 0.0632], [39, 1.1422, 0.0544], [49, 1.162, 0.07], [200, 1.1715, 0.0779]],
  F: [[19, 1.1549, 0.0678], [29, 1.1599, 0.0717], [39, 1.1423, 0.0632], [49, 1.1333, 0.0612], [200, 1.1339, 0.0645]],
};
const siri = (d: number) => 495 / d - 450;

// % de gordura pelo protocolo. Retorna null se faltar medida.
export function bodyFatOf(a: Assessment, p: Pick<Patient, 'sex' | 'age' | 'heightCm'>): number | null {
  const pr = PROTOCOLS[a.protocol];
  const need = pr.folds(p.sex);
  if (need.some((f) => !a.folds[f])) { if (a.protocol !== 'navy' && a.protocol !== 'bio') return null; }
  const S = need.reduce((s, f) => s + (a.folds[f] ?? 0), 0);
  const age = p.age;
  let bf: number;
  switch (a.protocol) {
    case 'pollock3': bf = siri(p.sex === 'M' ? 1.10938 - 0.0008267 * S + 0.0000016 * S * S - 0.0002574 * age : 1.0994921 - 0.0009929 * S + 0.0000023 * S * S - 0.0001392 * age); break;
    case 'pollock7': bf = siri(p.sex === 'M' ? 1.112 - 0.00043499 * S + 0.00000055 * S * S - 0.00028826 * age : 1.097 - 0.00046971 * S + 0.00000056 * S * S - 0.00012828 * age); break;
    case 'durnin': { const [, c, m] = DURNIN[p.sex].find(([lim]) => age <= lim)!; bf = siri(c - m * Math.log10(S)); break; }
    case 'faulkner': bf = 0.153 * S + 5.783; break;
    case 'navy': {
      const c = a.circ, h = p.heightCm;
      if (p.sex === 'M') { if (!c.pescoco || !c.abdomen) return null; bf = 86.01 * Math.log10(c.abdomen - c.pescoco) - 70.041 * Math.log10(h) + 36.76; }
      else { if (!c.pescoco || !c.cintura || !c.quadril) return null; bf = 163.205 * Math.log10(c.cintura + c.quadril - c.pescoco) - 97.684 * Math.log10(h) - 78.387; }
      break;
    }
    case 'bio': if (a.bioFat == null) return null; bf = a.bioFat; break;
  }
  return Math.max(3, Math.min(60, bf));
}

// Classificação de % de gordura (faixas usuais de Lohman / ACSM, adultos)
export function fatClass(bf: number, sex: Sex) {
  const t = sex === 'M' ? [6, 14, 18, 25] : [14, 21, 25, 32];
  return bf < t[0] ? { l: 'Muito baixo', c: 'amber' } : bf < t[1] ? { l: 'Atlético', c: '' } : bf < t[2] ? { l: 'Adequado', c: '' } : bf < t[3] ? { l: 'Acima do ideal', c: 'amber' } : { l: 'Elevado', c: 'coral' };
}

// Indicadores de risco por circunferência (OMS; RCE de Ashwell)
export function riskIndicators(a: Assessment, p: Pick<Patient, 'sex' | 'heightCm'>) {
  const out: { k: string; v: string; l: string; c: string }[] = [];
  const { cintura, quadril } = a.circ;
  if (cintura) {
    const [lo, hi] = p.sex === 'M' ? [94, 102] : [80, 88];
    out.push({ k: 'Cintura', v: `${fmt(cintura, 1)} cm`, l: cintura >= hi ? 'Risco muito aumentado' : cintura >= lo ? 'Risco aumentado' : 'Sem risco aumentado', c: cintura >= hi ? 'coral' : cintura >= lo ? 'amber' : '' });
    const rce = cintura / p.heightCm;
    out.push({ k: 'Cintura/estatura', v: fmt(rce, 2), l: rce >= 0.6 ? 'Risco alto' : rce >= 0.5 ? 'Risco aumentado' : 'Adequado', c: rce >= 0.6 ? 'coral' : rce >= 0.5 ? 'amber' : '' });
  }
  if (cintura && quadril) {
    const rcq = cintura / quadril, lim = p.sex === 'M' ? 0.9 : 0.85;
    out.push({ k: 'Cintura/quadril', v: fmt(rcq, 2), l: rcq >= lim ? 'Risco aumentado' : 'Adequado', c: rcq >= lim ? 'amber' : '' });
  }
  return out;
}

// ─── Exames laboratoriais ──────────────────────────────────────────────────────
export type ExamDef = { id: string; name: string; unit: string; min?: number; max?: number; minF?: number; maxF?: number; minM?: number; maxM?: number; note?: string };
export const EXAMS: ExamDef[] = [
  { id: 'glicemia', name: 'Glicemia de jejum', unit: 'mg/dL', min: 70, max: 99 },
  { id: 'hba1c', name: 'Hemoglobina glicada (HbA1c)', unit: '%', max: 5.6 },
  { id: 'insulina', name: 'Insulina de jejum', unit: 'µUI/mL', min: 2.6, max: 24.9 },
  { id: 'ct', name: 'Colesterol total', unit: 'mg/dL', max: 189 },
  { id: 'hdl', name: 'HDL', unit: 'mg/dL', min: 40 },
  { id: 'ldl', name: 'LDL', unit: 'mg/dL', max: 129, note: 'Meta depende do risco cardiovascular' },
  { id: 'tg', name: 'Triglicerídeos', unit: 'mg/dL', max: 149 },
  { id: 'tsh', name: 'TSH', unit: 'mUI/L', min: 0.4, max: 4.5 },
  { id: 't4l', name: 'T4 livre', unit: 'ng/dL', min: 0.7, max: 1.8 },
  { id: 'ferritina', name: 'Ferritina', unit: 'ng/mL', minF: 15, maxF: 200, minM: 30, maxM: 400 },
  { id: 'hb', name: 'Hemoglobina', unit: 'g/dL', minF: 12, maxF: 16, minM: 13.5, maxM: 17.5 },
  { id: 'vitd', name: '25(OH) vitamina D', unit: 'ng/mL', min: 20, max: 100, note: 'SBPC/ML: >20 população geral; 30–60 em grupos de risco' },
  { id: 'b12', name: 'Vitamina B12', unit: 'pg/mL', min: 200, max: 900 },
  { id: 'creatinina', name: 'Creatinina', unit: 'mg/dL', minF: 0.5, maxF: 1.1, minM: 0.7, maxM: 1.3 },
  { id: 'tgo', name: 'TGO (AST)', unit: 'U/L', max: 40 },
  { id: 'tgp', name: 'TGP (ALT)', unit: 'U/L', max: 41 },
  { id: 'acurico', name: 'Ácido úrico', unit: 'mg/dL', minF: 2.4, maxF: 6, minM: 3.4, maxM: 7 },
  { id: 'pcr', name: 'PCR ultrassensível', unit: 'mg/L', max: 3, note: '<1 baixo risco · 1–3 moderado · >3 alto' },
];
export const EXAM: Record<string, ExamDef> = Object.fromEntries(EXAMS.map((e) => [e.id, e]));
export type Exam = { id: string; date: string; lab?: string; values: Record<string, number> };
export function examRange(e: ExamDef, sex: Sex) {
  return { min: sex === 'F' ? e.minF ?? e.min : e.minM ?? e.min, max: sex === 'F' ? e.maxF ?? e.max : e.maxM ?? e.max };
}
export function examFlag(id: string, v: number, sex: Sex): 'baixo' | 'alto' | 'ok' {
  if (id === 'homa') return v >= 2.7 ? 'alto' : 'ok';
  const r = examRange(EXAM[id], sex);
  if (r.min != null && v < r.min) return 'baixo';
  if (r.max != null && v > r.max) return 'alto';
  return 'ok';
}
export const rangeLabel = (e: ExamDef, sex: Sex) => { const r = examRange(e, sex); return r.min != null && r.max != null ? `${fmt(r.min, 1)}–${fmt(r.max, 1)}` : r.min != null ? `≥ ${fmt(r.min, 1)}` : `≤ ${fmt(r.max ?? 0, 1)}`; };
// HOMA-IR = glicemia (mg/dL) × insulina (µUI/mL) / 405
export const homa = (x: Exam) => (x.values.glicemia && x.values.insulina ? (x.values.glicemia * x.values.insulina) / 405 : null);

// ─── Equivalentes por porção (modo "por equivalentes") ─────────────────────────
// 1 porção é definida pelo macro-âncora do grupo, o mesmo usado nas trocas calculadas.
export const PORTION: Partial<Record<Group, { anchor: 'cho' | 'ptn' | 'lip' | 'kcal'; amount: number; hint: string }>> = {
  cereais: { anchor: 'cho', amount: 30, hint: '30 g de carboidrato' },
  leguminosas: { anchor: 'kcal', amount: 70, hint: '70 kcal' },
  proteinas: { anchor: 'ptn', amount: 25, hint: '25 g de proteína' },
  laticinios: { anchor: 'ptn', amount: 8, hint: '8 g de proteína' },
  frutas: { anchor: 'cho', amount: 15, hint: '15 g de carboidrato' },
  hortalicas: { anchor: 'kcal', amount: 20, hint: '20 kcal (à vontade se liberado)' },
  gorduras: { anchor: 'lip', amount: 8, hint: '8 g de gordura' },
  outros: { anchor: 'kcal', amount: 100, hint: '100 kcal' },
  suplementos: { anchor: 'ptn', amount: 24, hint: '24 g de proteína' },
};
export const PORTION_GROUPS = Object.keys(PORTION) as Group[];
export type Portions = Partial<Record<Group, number>>;

// Gramas de um alimento que equivalem a n porções do seu grupo
export function portionGrams(f: Food, n: number) {
  const p = PORTION[f.group]!;
  const per100 = p.anchor === 'kcal' ? f.kcal : f[p.anchor];
  if (per100 <= 0) return 0;
  const g = (n * p.amount * 100) / per100;
  const m0 = f.measures[0];
  if (/^unidade/.test(m0.label) && m0.g <= 60) return Math.max(1, Math.round(g / m0.g)) * m0.g; // ovo, castanha: sempre inteiros
  return g < 20 ? Math.max(1, Math.round(g)) : round5(g);
}
// Macros de 1 porção do grupo. Usa os alimentos já prescritos na refeição (prefer) quando houver;
// senão, a mediana do grupo (a média seria puxada por itens extremos, como salmão ou granola).
export function portionMacros(group: Group, prefer: string[] = []): Macros {
  const mine = FOODS.filter((f) => f.group === group && prefer.includes(f.id));
  const list = mine.length ? mine : FOODS.filter((f) => f.group === group && f.id !== 'cafe' && !f.id.startsWith('u-'));
  const ms = list.map((f) => itemMacros({ foodId: f.id, g: portionGrams(f, 1) })).sort((a, b) => a.kcal - b.kcal);
  if (!ms.length) return { kcal: 0, cho: 0, ptn: 0, lip: 0, fib: 0 };
  if (mine.length) { const n = ms.length; return ms.reduce((s, m) => ({ kcal: s.kcal + m.kcal / n, cho: s.cho + m.cho / n, ptn: s.ptn + m.ptn / n, lip: s.lip + m.lip / n, fib: s.fib + m.fib / n }), { kcal: 0, cho: 0, ptn: 0, lip: 0, fib: 0 }); }
  return ms[Math.floor(ms.length / 2)];
}
export function portionsTotals(por: Portions, prefer: string[] = []): Macros {
  const t = { kcal: 0, cho: 0, ptn: 0, lip: 0, fib: 0 };
  for (const g of PORTION_GROUPS) { const n = por[g] ?? 0; if (!n) continue; const m = portionMacros(g, prefer); t.kcal += m.kcal * n; t.cho += m.cho * n; t.ptn += m.ptn * n; t.lip += m.lip * n; t.fib += m.fib * n; }
  return t;
}
// Converte a refeição prescrita por alimentos em porções por grupo (arredonda para ½ porção)
export function mealToPortions(m: Meal, freeFoods: string[] = []): Portions {
  const out: Portions = {};
  for (const it of m.items) {
    const f = FOOD[it.foodId];
    if (!f || !PORTION[f.group] || freeFoods.includes(f.id) || f.id === 'cafe') continue;
    const pdef = PORTION[f.group]!;
    const v = (itemMacros(it) as Record<string, number>)[pdef.anchor] / pdef.amount;
    out[f.group] = (out[f.group] ?? 0) + v;
  }
  for (const g of Object.keys(out) as Group[]) { const r = Math.round(out[g]! * 2) / 2; if (r <= 0) delete out[g]; else out[g] = r; }
  return out;
}
// Exemplos que o paciente pode escolher dentro do grupo (respeitando as regras)
// Coerência com o horário: arroz, feijão e carnes não aparecem como exemplo no café/lanche; aveia e granola não aparecem no almoço/jantar
const HEAVY = ['arroz', 'arroz-int', 'macarrao', 'mandioca', 'batata', 'inhame', 'quinoa', 'feijao', 'feijao-preto', 'lentilha', 'grao-de-bico', 'patinho', 'carne-moida', 'tilapia', 'salmao', 'lombo'];
const BREAKFASTY = ['aveia', 'granola'];
export function portionExamples(group: Group, n: number, rules: Rules, prefer: string[] = [], limit = 4, kind?: MealKind) {
  const fits = (f: Food) => prefer.includes(f.id) || !kind || (kind === 'principal' ? !BREAKFASTY.includes(f.id) : !HEAVY.includes(f.id));
  const ok = (f: Food) => f.group === group && !rules.forbidden.includes(f.id) && !(f.tags ?? []).some((t) => rules.forbiddenTags.includes(t)) && f.id !== 'cafe' && fits(f);
  const list = FOODS.filter(ok).sort((a, b) => Number(prefer.includes(b.id)) - Number(prefer.includes(a.id)));
  return list.slice(0, limit).map((f) => { const g = portionGrams(f, n); return { food: f, g, hh: household({ foodId: f.id, g }) }; }).filter((x) => x.g > 0 && x.g <= 600);
}
export const groupLabel = (g: Group) => GROUP_LABEL[g];
export const anchorOf = (g: Group) => GROUP_ANCHOR[g];

// ─── Gasto com atividades (METs) e meta de peso ────────────────────────────────
// Compêndio de Atividades Físicas (Ainsworth, 2011), valores aproximados
export const METS: { id: string; name: string; met: number }[] = [
  { id: 'musculacao', name: 'Musculação (moderada a vigorosa)', met: 5.0 },
  { id: 'corrida8', name: 'Corrida 8 km/h', met: 8.3 },
  { id: 'corrida10', name: 'Corrida 10 km/h', met: 9.8 },
  { id: 'caminhada', name: 'Caminhada 5 km/h', met: 3.5 },
  { id: 'bike', name: 'Ciclismo / bike moderada', met: 6.8 },
  { id: 'spinning', name: 'Spinning', met: 8.5 },
  { id: 'natacao', name: 'Natação moderada', met: 5.8 },
  { id: 'crossfit', name: 'Crossfit / HIIT', met: 8.0 },
  { id: 'funcional', name: 'Treino funcional', met: 6.0 },
  { id: 'futebol', name: 'Futebol recreativo', met: 7.0 },
  { id: 'luta', name: 'Lutas (jiu-jitsu, muay thai)', met: 10.3 },
  { id: 'pilates', name: 'Pilates', met: 3.0 },
  { id: 'yoga', name: 'Yoga', met: 2.5 },
  { id: 'danca', name: 'Dança', met: 5.0 },
];
export type Activity = { id: string; met: number; min: number; days: number };
// kcal/dia médios: MET × peso × horas por sessão × dias / 7 (descontando 1 MET de repouso, já contido na TMB)
export const activityKcal = (a: Activity, kg: number) => ((a.met - 1) * kg * (a.min / 60) * a.days) / 7;

// Meta de peso: ~7.700 kcal por kg de tecido (aproximação clássica; o corpo adapta, revise a cada 2–4 semanas)
export function weightGoal(kg: number, days: number, currentKg: number) {
  if (!kg || !days) return null;
  const perDay = (kg * 7700) / days;
  const perWeekPct = ((kg / days) * 7 * 100) / currentKg;
  return { perDay, perWeekPct, warn: perWeekPct > 1 ? 'Acima de 1% do peso por semana: risco de perder massa magra e de abandono.' : perDay > 1000 ? 'Déficit acima de 1.000 kcal/dia.' : null };
}

// ─── Fotos ──────────────────────────────────────────────────────────────────────
export type Pose = 'frente' | 'direita' | 'esquerda' | 'costas';
export const POSES: { id: Pose; label: string }[] = [
  { id: 'frente', label: 'Frente' }, { id: 'direita', label: 'Lado direito' }, { id: 'esquerda', label: 'Lado esquerdo' }, { id: 'costas', label: 'Costas' },
];
export type Photo = { id: string; date: string; pose: Pose; src: string; demo?: boolean };

// Silhueta ilustrativa para a demo (nenhuma foto real de paciente)
export function silhouette(pose: Pose, shape: { waist: number; hip: number; belly: number }, hue = 150): string {
  const side = pose === 'direita' || pose === 'esquerda';
  const flip = pose === 'esquerda' ? -1 : 1;
  const cx = 150, sh = side ? 34 : 58, w = side ? shape.waist * 0.55 : shape.waist, h = side ? shape.hip * 0.62 : shape.hip;
  const belly = side ? shape.belly : 0;
  const L = (x: number) => cx - x, R = (x: number) => cx + x;
  const torso = side
    ? `M${cx - 14 * flip},92 C${cx - 30 * flip},120 ${cx - 26 * flip},170 ${cx - 22 * flip},200 C${cx - 26 * flip},230 ${cx - 30 * flip},250 ${cx - 28 * flip},262 L${cx + 26 * flip},262 C${cx + 34 * flip},240 ${cx + (24 + belly) * flip},215 ${cx + (20 + belly) * flip},195 C${cx + 22 * flip},160 ${cx + 26 * flip},120 ${cx + 14 * flip},92 Z`
    : `M${L(14)},90 C${L(sh)},96 ${L(sh)},104 ${L(sh - 4)},125 C${L(w + 6)},160 ${L(w)},190 ${L(w)},200 C${L(h)},228 ${L(h)},250 ${L(h - 6)},262 L${R(h - 6)},262 C${R(h)},250 ${R(h)},228 ${R(w)},200 C${R(w)},190 ${R(w + 6)},160 ${R(sh - 4)},125 C${R(sh)},104 ${R(sh)},96 ${R(14)},90 Z`;
  const legs = side
    ? `M${cx - 26 * flip},258 L${cx - 22 * flip},380 L${cx - 4 * flip},380 L${cx + 2 * flip},300 L${cx + 6 * flip},380 L${cx + 22 * flip},380 L${cx + 26 * flip},258 Z`
    : `M${L(h - 6)},258 C${L(h - 4)},300 ${L(30)},340 ${L(26)},380 L${L(8)},380 L${cx},290 L${R(8)},380 L${R(26)},380 C${R(30)},340 ${R(h - 4)},300 ${R(h - 6)},258 Z`;
  const arms = side ? '' : `<path d="M${L(sh - 2)},100 C${L(sh + 10)},150 ${L(sh + 12)},200 ${L(sh + 8)},240 L${L(sh - 2)},240 C${L(sh - 2)},200 ${L(sh - 6)},150 ${L(sh - 10)},118 Z M${R(sh - 2)},100 C${R(sh + 10)},150 ${R(sh + 12)},200 ${R(sh + 8)},240 L${R(sh - 2)},240 C${R(sh - 2)},200 ${R(sh - 6)},150 ${R(sh - 10)},118 Z" fill="url(#b)"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue} 22% 93%)"/><stop offset="1" stop-color="hsl(${hue} 18% 84%)"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(${hue} 18% 52%)"/><stop offset="1" stop-color="hsl(${hue} 20% 40%)"/></linearGradient></defs><rect width="300" height="400" fill="url(#bg)"/><rect y="372" width="300" height="28" fill="hsl(${hue} 14% 78%)"/><ellipse cx="${cx}" cy="62" rx="22" ry="26" fill="url(#b)"/><rect x="${cx - 8}" y="82" width="16" height="14" fill="url(#b)"/>${arms}<path d="${torso}" fill="url(#b)"/><path d="${legs}" fill="url(#b)"/>${pose === 'costas' ? `<path d="M${cx},100 L${cx},240" stroke="hsl(${hue} 20% 34%)" stroke-width="2" opacity=".5"/>` : ''}<text x="150" y="391" font-family="Arial" font-size="10" fill="hsl(${hue} 15% 40%)" text-anchor="middle">foto ilustrativa · demo</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Reduz a foto enviada (máx. 900 px de altura, JPEG 82%) para caber no navegador
export function compressImage(file: File, maxH = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, maxH / img.height);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = reject;
    img.src = url;
  });
}
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

// Monta o comparativo (antes × depois) em PNG. format 'post' = 1080×1350 (4:5).
export async function composeComparison(a: Photo, b: Photo, opts: { format: 'post' | 'wide'; hideFace: boolean; caption: string }) {
  const [W, H] = opts.format === 'post' ? [1080, 1350] : [1600, 1000];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  x.fillStyle = '#14201a'; x.fillRect(0, 0, W, H);
  const pad = 40, top = 90, bottom = 110, cw = (W - pad * 3) / 2, ch = H - top - bottom;
  const imgs = await Promise.all([loadImg(a.src), loadImg(b.src)]);
  imgs.forEach((im, i) => {
    // Foto inteira (sem corte), centralizada no quadro; a tarja cobre o topo da própria foto
    const s = Math.min(cw / im.width, ch / im.height);
    const dw = im.width * s, dh = im.height * s, dx = pad + i * (cw + pad), dy = top;
    const ix = dx + (cw - dw) / 2, iy = dy + (ch - dh) / 2;
    x.save(); x.beginPath(); x.roundRect(ix, iy, dw, dh, 22); x.clip();
    x.drawImage(im, ix, iy, dw, dh);
    if (opts.hideFace) { x.fillStyle = 'rgba(20,32,26,.94)'; x.fillRect(ix, iy, dw, dh * 0.22); }
    x.restore();
    x.fillStyle = '#fff'; x.font = '600 30px Manrope, Arial'; x.textAlign = 'center';
    x.fillText(`${i ? 'Depois' : 'Antes'} · ${brDate(i ? b.date : a.date)}`, dx + cw / 2, top - 30);
  });
  x.fillStyle = '#b08a4e'; x.font = '500 40px Fraunces, Georgia, serif'; x.textAlign = 'left';
  x.fillText('Sálvia', pad, H - 45);
  x.fillStyle = '#cfd8cc'; x.font = '500 24px Manrope, Arial'; x.textAlign = 'right';
  x.fillText(opts.caption, W - pad, H - 52);
  return c.toDataURL('image/png');
}
export function download(dataUrl: string, name: string) {
  const a = document.createElement('a'); a.href = dataUrl; a.download = name; a.click();
}

// ─── Outros tipos da ficha ─────────────────────────────────────────────────────
export type Anamnese = {
  date: string; objective: string; history: string; meds: string; allergies: string; intolerances: string[];
  aversions: string[]; preferences: string; wake: string; sleep: string; trainTime: string; trainDays: number;
  sleepH: number; bowel: string; waterL: number; alcohol: string; supplements: string; cycle: string; notes: string;
};
export type Feedback = {
  id: string; date: string; score: number; weightKg?: number; hunger: number; energy: number; sleepH: number;
  bowel: string; adherence: number; comment: string; photos: number; reply?: string; seen: boolean;
};
export type ApptType = 'consulta' | 'retorno' | 'feedback' | 'compromisso' | 'evento';
export const APPT: Record<ApptType, { label: string; color: string; desc: string }> = {
  consulta: { label: 'Consulta', color: 'var(--ink)', desc: 'Atendimento com dia e hora, com paciente da casa ou alguém novo' },
  retorno: { label: 'Retorno', color: 'var(--sage-600)', desc: 'Reavaliação de paciente em acompanhamento' },
  feedback: { label: 'Feedback', color: 'var(--gold)', desc: 'Formulário de acompanhamento enviado ao app do paciente' },
  compromisso: { label: 'Compromisso', color: 'var(--muted)', desc: 'Bloqueio de agenda ou compromisso pessoal, sem paciente' },
  evento: { label: 'Evento', color: 'var(--coral)', desc: 'Encontro em grupo (palestra na academia, workshop) com vagas' },
};
export type Appt = { id: string; date: string; time: string; type: ApptType; title: string; patientId?: string; online?: boolean; repeat?: 'semanal' | 'quinzenal'; until?: string; seats?: number; status?: Record<string, ApptStatus>; note?: string };
// Status por ocorrência (chave = data), para funcionar também em séries recorrentes
export type ApptStatus = 'agendado' | 'confirmado' | 'realizado' | 'cancelado';
export const STATUS: Record<ApptStatus, { label: string; color: string }> = {
  agendado: { label: 'Agendado', color: 'var(--muted)' },
  confirmado: { label: 'Confirmado', color: 'var(--accent)' },
  realizado: { label: 'Realizado', color: 'var(--ink)' },
  cancelado: { label: 'Cancelado', color: 'var(--coral)' },
};
export const apptStatus = (a: Appt, today: string): ApptStatus => a.status?.[a.date] ?? (a.date < today ? 'realizado' : 'agendado');
// Expande recorrências para listar a agenda
export function expandAppts(list: Appt[], from: string, to: string): Appt[] {
  const out: Appt[] = [];
  for (const a of list) {
    if (!a.repeat) { if (a.date >= from && a.date <= to) out.push(a); continue; }
    const step = a.repeat === 'semanal' ? 7 : 14;
    for (let d = a.date, i = 0; d <= (a.until ?? to) && d <= to && i < 60; i++) {
      if (d >= from) out.push({ ...a, date: d, id: `${a.id}-${i}` });
      const n = new Date(`${d}T12:00:00`); n.setDate(n.getDate() + step); d = n.toISOString().slice(0, 10);
    }
  }
  return out.sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));
}
export type Stage = 'aguardando' | 'pronto' | 'atendimento' | 'acompanhamento';
export const STAGES: { id: Stage; label: string; hint: string }[] = [
  { id: 'aguardando', label: 'Aguardando paciente', hint: 'Anamnese ou avaliação enviada, falta o paciente responder' },
  { id: 'pronto', label: 'Pronto para atender', hint: 'Dados recebidos: hora de montar o plano' },
  { id: 'atendimento', label: 'Em atendimento', hint: 'Plano em construção ou em ajuste' },
  { id: 'acompanhamento', label: 'Em acompanhamento', hint: 'Plano publicado, acompanhando adesão e feedbacks' },
];

// Fórmula de score do feedback (0–100): adesão pesa mais; fome e energia completam
export const feedbackScore = (f: Pick<Feedback, 'adherence' | 'hunger' | 'energy' | 'sleepH'>) =>
  Math.round(f.adherence * 0.6 + ((5 - f.hunger) / 4) * 15 + ((f.energy - 1) / 4) * 15 + Math.min(1, f.sleepH / 7) * 10);

export const describeItem = (it: Item) => it.label?.trim() || FOOD[it.foodId]?.name || it.foodId;
