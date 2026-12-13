// Motor nutricional da Sálvia: cálculos determinísticos, sem chamada de IA.
import { FOOD, FOODS, GROUP_ANCHOR, type Food, type Group } from './data/foods';
import { RECIPES, type MealKind, type Recipe } from './data/recipes';
import type { Activity, Anamnese, Appt, Assessment, Exam, Feedback, Photo, Portions, Stage } from './clinic';

export type Macros = { kcal: number; cho: number; ptn: number; lip: number; fib: number };
export type Item = { foodId: string; g: number; label?: string };
export type Meal = { id: string; time: string; name: string; kind: MealKind; items: Item[]; options: { id: string; name: string; items: Item[] }[]; note?: string };
export type Variant = { id: string; name: string; days: number[]; meals: Meal[] };
export type Rules = {
  kcalMargin: number; macroMargin: number; freeFoods: string[]; freeOilG: number;
  forbidden: string[]; forbiddenTags: string[]; swapGroups: Group[]; recipes: boolean; maxMinutes: number; recipeSwaps: boolean; outsideKcal: number;
};
export type Change = { at: string; text: string; key?: string; from?: number };
export type Plan = {
  variants: Variant[]; version: number; publishedAt: string; pending: Change[]; history: Change[]; waterL: number; notes: string;
  name: string; hidden: boolean; showFrom?: string; freeMeal: string; supplements: string; footer: string;
  mode: 'alimentos' | 'equivalentes'; portions: Record<string, Record<string, Portions>>;
};
export type Patient = {
  id: string; name: string; sex: 'F' | 'M'; age: number; heightCm: number; weightKg: number; bodyFat: number;
  activity: number; goal: 'perda' | 'manutencao' | 'ganho'; goalNote: string;
  target: { kcal: number; ptnGkg: number; lipGkg: number };
  plan: Plan; rules: Rules;
  weights: { d: string; kg: number }[]; adherence: number[]; lastCheckinDays: number;
  nextVisit: string; feedbackPending: boolean; unread: number; hue: number; since: string; gym: string; plan$: number;
  checks: Record<string, boolean>; chat: { from: 'nutri' | 'pac'; text: string; at: string }[];
  stage: Stage; planEnd: string; tags: string[]; email: string; phone: string; product: string;
  anamnese?: Anamnese; anamneseRequested?: boolean; assessmentRequested?: boolean;
  assessments: Assessment[]; photos: Photo[]; exams: Exam[]; feedbacks: Feedback[]; appts: Appt[];
  notes: { at: string; text: string }[]; privateNote?: string; cpf?: string; birth?: string;
  appVis?: AppVis; examOrders?: ExamOrder[]; trash?: TrashItem[]; water7: number[]; activities: Activity[]; tmbEq?: string;
};

// Pedido de exames (fecha o ciclo pedido → resultado) e lixeira por paciente (30 dias)
export type ExamOrder = { id: string; date: string; items: string[]; note: string; status: 'pendente' | 'recebido'; resultId?: string };
export type TrashKind = 'avaliacao' | 'exame' | 'foto' | 'nota' | 'agendamento' | 'pedido';
export type TrashItem = { id: string; kind: TrashKind; label: string; at: string; data: unknown };

// O que aparece no app do paciente além do plano (ausente = visível)
export type AppVis = { orientacoes?: boolean; receitas?: boolean; evolucao?: boolean };
export const visible = (p: Pick<Patient, 'appVis'>, k: keyof AppVis) => p.appVis?.[k] !== false;

export const ZERO: Macros = { kcal: 0, cho: 0, ptn: 0, lip: 0, fib: 0 };
export const add = (a: Macros, b: Macros): Macros => ({ kcal: a.kcal + b.kcal, cho: a.cho + b.cho, ptn: a.ptn + b.ptn, lip: a.lip + b.lip, fib: a.fib + b.fib });
export const scale = (a: Macros, s: number): Macros => ({ kcal: a.kcal * s, cho: a.cho * s, ptn: a.ptn * s, lip: a.lip * s, fib: a.fib * s });

export function itemMacros(it: Item): Macros {
  const fd = FOOD[it.foodId];
  if (!fd) return ZERO;
  return scale({ kcal: fd.kcal, cho: fd.cho, ptn: fd.ptn, lip: fd.lip, fib: fd.fib }, it.g / 100);
}
export const sumItems = (items: Item[]) => items.reduce((acc, it) => add(acc, itemMacros(it)), ZERO);
export const variantTotals = (v: Variant) => v.meals.reduce((acc, m) => add(acc, sumItems(m.items)), ZERO);

// Medida caseira mais legível para uma gramatura
export function household(it: Item): string {
  const fd = FOOD[it.foodId];
  if (!fd) return '';
  // Prefere a maior medida que represente bem a quantidade (1 escumadeira > 4 colheres)
  const errOf = (m: { g: number }) => { const q = it.g / m.g; return Math.abs(q - Math.round(q * 2) / 2) / Math.max(q, 0.5) + (q < 0.5 ? 1 : 0); };
  const bySize = [...fd.measures].sort((a, b) => b.g - a.g);
  let best = bySize.find((m) => it.g / m.g >= 0.5 && errOf(m) <= 0.15) ?? bySize[0];
  for (const m of fd.measures) if (errOf(m) < errOf(best) - 0.15) best = m;
  const q = Math.round((it.g / best.g) * 2) / 2;
  if (q === 0) return `menos de ½ ${best.label}`;
  const qs = q === 0.5 ? '½' : Number.isInteger(q) ? String(q) : `${Math.floor(q)}½`;
  return `${qs} ${q >= 2 ? plural(best.label) : best.label}`;
}

// "colher de sopa cheia" → "colheres de sopa cheias"; "unidade média" → "unidades médias"
const IRREG: Record<string, string> = { colher: 'colheres', pão: 'pães', 'filé': 'filés' };
const pw = (w: string) => IRREG[w] ?? (/[aeiouáéíóúâêô]$/i.test(w) ? `${w}s` : /[rz]$/i.test(w) ? `${w}es` : w);
export function plural(label: string): string {
  const [head, ...rest] = label.split(' de ');
  const h = head.split(' ').map(pw).join(' ');
  if (!rest.length) return h;
  const tail = rest.join(' de ').split(' ');
  return `${h} de ${[tail[0], ...tail.slice(1).map(pw)].join(' ')}`;
}

// Nome curto para frases: "Filé de tilápia grelhado" → "filé de tilápia"
export const shortName = (id: string) => FOOD[id].name.replace(/ \(.*\)/, '').replace(/ (cozid[oa]|grelhad[oa]|assad[oa]|refogad[oa]|crua?|coado sem açúcar|extravirgem)$/i, '').toLowerCase();
export const round5 = (g: number) => Math.max(5, Math.round(g / 5) * 5);
export const fmt = (n: number, d = 0) => n.toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d });

// Equivalentes calculados: mesma função na refeição, gramatura recalculada pelo macro-âncora do grupo
export type Equivalent = { food: Food; g: number; delta: Macros; anchor: string };
export function equivalents(it: Item, rules?: Rules, limit = 8): Equivalent[] {
  const src = FOOD[it.foodId];
  if (!src) return [];
  const anchor = GROUP_ANCHOR[src.group];
  const target = itemMacros(it);
  const groups: Group[] = [src.group];
  if (src.group === 'proteinas' && (!rules || rules.swapGroups.includes('leguminosas'))) groups.push('leguminosas');
  return FOODS
    .filter((x) => x.id !== src.id && groups.includes(x.group))
    .filter((x) => !rules || (!rules.forbidden.includes(x.id) && !(x.tags ?? []).some((t) => rules.forbiddenTags.includes(t))))
    .filter((x) => (x[anchor] as number) > 0.5)
    .map((x) => {
      const g = round5(((target[anchor] as number) / (x[anchor] as number)) * 100);
      const m = itemMacros({ foodId: x.id, g });
      return { food: x, g, anchor, delta: { kcal: m.kcal - target.kcal, cho: m.cho - target.cho, ptn: m.ptn - target.ptn, lip: m.lip - target.lip, fib: m.fib - target.fib } };
    })
    .filter((e) => e.g <= 600)
    .sort((a, b) => Math.abs(a.delta.kcal) - Math.abs(b.delta.kcal))
    .slice(0, limit);
}

// Gasto energético: equações lado a lado
export function energy(p: Pick<Patient, 'sex' | 'age' | 'heightCm' | 'weightKg' | 'bodyFat' | 'activity'>) {
  const { sex, age, heightCm: h, weightKg: w, bodyFat, activity } = p;
  const lbm = w * (1 - bodyFat / 100);
  const eq = [
    { id: 'mifflin', name: 'Mifflin-St Jeor', tmb: 10 * w + 6.25 * h - 5 * age + (sex === 'M' ? 5 : -161), note: 'Referência para adultos em geral' },
    { id: 'harris', name: 'Harris-Benedict (revisada)', tmb: sex === 'M' ? 88.362 + 13.397 * w + 4.799 * h - 5.677 * age : 447.593 + 9.247 * w + 3.098 * h - 4.33 * age, note: 'Clássica; tende a superestimar' },
    { id: 'cunningham', name: 'Cunningham', tmb: 500 + 22 * lbm, note: 'Atletas e praticantes, usa massa magra' },
    { id: 'katch', name: 'Katch-McArdle', tmb: 370 + 21.6 * lbm, note: 'Boa com % de gordura confiável' },
  ];
  return { lbm, eq: eq.map((e) => ({ ...e, get: e.tmb * activity })) };
}

// ─── Sazonal Chef v2 dentro da Sálvia ──────────────────────────────────────────
// Mesmas regras que o Sazonal adotou após o teste do nutricionista Lucas (30/11/2026):
//  1. Proteína obrigatória: se a opção prescreve proteína, a receita precisa trazê-la.
//  2. Opção por opção: "Principal / Opção 2" são alternativas, nunca misturadas.
//  3. Contenção: a receita usa os alimentos prescritos (ou trocas que o nutri liberou),
//     com franquia de kcal para itens fora do plano (padrão 50 kcal).
//  4. Porção ancorada na proteína prescrita (passos de 0,05, de 0,25 a 6 porções).
//  5. Perfil da dieta inteira: sem carne/peixe = vegetariano; sem ovo/laticínio = vegano.
//  6. Carboidrato não reprova: vira "complete com X g de <carboidrato do plano>".
//  7. Tempo de preparo e coerência de horário (tipo de refeição).
export type Match = {
  recipe: Recipe; portion: number; macros: Macros; status: 'ok' | 'ajuste';
  dev: { kcal: number; cho: number; ptn: number; lip: number };
  tip?: string; blocked?: string;
  optionIdx: number; optionName: string; anchor: string;
  swaps: string[]; outside: { name: string; kcal: number }[]; complements: Item[];
};

const PROTEIN_EXTRA = ['iogurte-grego', 'cottage', 'whey'];
export const isProtein = (id: string) => FOOD[id]?.group === 'proteinas' || PROTEIN_EXTRA.includes(id);
const isMeat = (id: string) => FOOD[id]?.group === 'proteinas' && (FOOD[id].tags ?? []).includes('animal') && !['ovo', 'clara'].includes(id);
const isAnimal = (id: string) => (FOOD[id]?.tags ?? []).includes('animal') || id === 'mel';

export type Profile = 'onivoro' | 'vegetariano' | 'vegano';
export function dietProfile(plan: Plan): Profile {
  const ids = plan.variants.flatMap((v) => v.meals.flatMap((m) => [m.items, ...m.options.map((o) => o.items)].flat().map((i) => i.foodId)));
  if (ids.some(isMeat)) return 'onivoro';
  return ids.some(isAnimal) ? 'vegetariano' : 'vegano';
}

export function recipeBlock(r: Recipe, rules: Rules, profile: Profile = 'onivoro'): string | undefined {
  for (const ing of r.ingredients) {
    const fd = FOOD[ing.foodId];
    if (rules.forbidden.includes(ing.foodId)) return `contém ${fd.name.toLowerCase()}`;
    const t = (fd.tags ?? []).find((tg) => rules.forbiddenTags.includes(tg));
    if (t) return `contém ${TAG_LABEL[t] ?? t}`;
    if (profile !== 'onivoro' && isMeat(ing.foodId)) return `plano vegetariano: leva ${fd.name.toLowerCase()}`;
    if (profile === 'vegano' && isAnimal(ing.foodId)) return `plano vegano: leva ${fd.name.toLowerCase()}`;
  }
  if (r.minutes > rules.maxMinutes) return `preparo de ${r.minutes} min`;
  return undefined;
}
export const TAG_LABEL: Record<string, string> = { lactose: 'lactose', gluten: 'glúten', animal: 'origem animal', peixe: 'peixe', oleaginosa: 'oleaginosas', suino: 'carne suína' };

const rel = (a: number, b: number) => (b < 5 ? (Math.abs(a - b) <= 4 ? 0 : ((a - b) / Math.max(b, 1)) * 100) : ((a - b) / b) * 100);
const step05 = (x: number) => Math.min(6, Math.max(0.25, Math.round(x * 20) / 20));

function matchOption(r: Recipe, items: Item[], rules: Rules): Omit<Match, 'optionIdx' | 'optionName' | 'blocked'> | string {
  const t = sumItems(items);
  const prescribed = new Set(items.map((i) => i.foodId));
  const groupsInOption = new Set(items.map((i) => FOOD[i.foodId].group));
  const per = (ing: { foodId: string; g: number }) => ing.g / r.servings;
  // Ingrediente coberto: prescrito, ou troca liberada do mesmo grupo (se o nutri permitir)
  const cover = (id: string): 'prescrito' | 'troca' | null => {
    if (prescribed.has(id)) return 'prescrito';
    const g = FOOD[id].group;
    if (rules.recipeSwaps && rules.swapGroups.includes(g) && groupsInOption.has(g)) {
      // Proteína nunca é trocada pela receita: o nutri escolheu aquela fonte (regra do Sazonal)
      if (isProtein(id)) return null;
      return 'troca';
    }
    return null;
  };

  // 1. Proteína obrigatória + âncora da porção
  const pItems = items.filter((i) => isProtein(i.foodId));
  let portion: number; let anchor: string;
  if (pItems.length) {
    const cands = r.ingredients.filter((ing) => isProtein(ing.foodId) && cover(ing.foodId));
    if (!cands.length) return 'não traz a proteína prescrita';
    const same = cands.find((c) => prescribed.has(c.foodId));
    const c = same ?? cands[0];
    const ref = same ? pItems.find((i) => i.foodId === c.foodId)! : pItems[0];
    const targetPtn = itemMacros(ref).ptn;
    const perPtn = itemMacros({ foodId: c.foodId, g: per(c) }).ptn;
    portion = step05(targetPtn / perPtn);
    anchor = same ? `porção para ${ref.g} g de ${shortName(ref.foodId)} prescritos`
      : `${FOOD[c.foodId].name.toLowerCase()} no lugar de ${FOOD[ref.foodId].name.toLowerCase()} (mesma proteína)`;
  } else {
    const cho = r.ingredients.filter((ing) => prescribed.has(ing.foodId) && FOOD[ing.foodId].cho > 10);
    if (cho.length) {
      const ref = items.find((i) => i.foodId === cho[0].foodId)!;
      portion = step05(ref.g / per(cho[0]));
      anchor = `porção para ${ref.g} g de ${shortName(ref.foodId)} prescritos`;
    } else {
      let k = 0; for (const ing of r.ingredients) k += itemMacros({ foodId: ing.foodId, g: per(ing) }).kcal;
      portion = step05(t.kcal / k);
      anchor = 'porção pela energia da refeição';
    }
  }

  // Receita individual não vira "0,3 de um bowl" nem "2,5 sanduíches"
  if (r.servings === 1 && portion < 0.5) return 'porção pequena demais para a receita';
  if (r.servings === 1 && portion > 2) return 'porção grande demais para a receita';

  // 2. Contenção com franquia de kcal fora do plano
  let m = ZERO; const swaps: string[] = []; const outside: { name: string; kcal: number }[] = [];
  for (const ing of r.ingredients) {
    let g = per(ing) * portion;
    if (rules.freeFoods.includes(ing.foodId)) continue;
    if (ing.foodId === 'azeite' && !prescribed.has('azeite')) g = Math.max(0, g - rules.freeOilG);
    if (g <= 0) continue;
    const mm = itemMacros({ foodId: ing.foodId, g });
    m = add(m, mm);
    const cv = cover(ing.foodId);
    if (cv === 'troca') swaps.push(shortName(ing.foodId));
    else if (!cv) outside.push({ name: shortName(ing.foodId), kcal: mm.kcal });
  }
  const outKcal = outside.reduce((s, o) => s + o.kcal, 0);
  if (outKcal > rules.outsideKcal) return `${fmt(outKcal)} kcal fora do plano (${outside.map((o) => o.name.split(' ')[0].toLowerCase()).join(', ')})`;

  // 3. Carboidrato e gordura não reprovam: viram complemento com o alimento do próprio plano
  //    (ex.: "+ 90 g de arroz" ou "+ 6 ml de azeite para o preparo"), nunca com algo de fora.
  const complements: Item[] = [];
  const inRecipe = (id: string) => r.ingredients.filter((x) => x.foodId === id).reduce((s, x) => s + (x.g / r.servings) * portion, 0);
  const choGap = t.cho - m.cho;
  if (choGap > Math.max(8, (t.cho * rules.macroMargin) / 100)) {
    // usa o carboidrato prescrito que a receita não cobre (ou cobre só em parte)
    const carb = items
      .filter((i) => FOOD[i.foodId].cho >= 10 && !isProtein(i.foodId) && FOOD[i.foodId].group !== 'gorduras')
      .map((i) => ({ i, room: i.g - inRecipe(i.foodId) }))
      .find((x) => x.room >= 20);
    if (carb) {
      const c = { foodId: carb.i.foodId, g: Math.min(round5(carb.room), round5((choGap / FOOD[carb.i.foodId].cho) * 100)) };
      complements.push(c); m = add(m, itemMacros(c));
    }
  }
  const lipGap = t.lip - m.lip;
  if (lipGap > 4) {
    const fat = items.find((i) => FOOD[i.foodId].group === 'gorduras' && FOOD[i.foodId].lip > 40);
    if (fat) {
      const already = r.ingredients.find((x) => x.foodId === fat.foodId);
      const room = fat.g - (already ? (already.g / r.servings) * portion : 0);
      const g = Math.round(Math.min(room, (lipGap / FOOD[fat.foodId].lip) * 100));
      if (g >= 2) { const c = { foodId: fat.foodId, g }; complements.push(c); m = add(m, itemMacros(c)); }
    }
  }
  const dev = { kcal: rel(m.kcal, t.kcal), cho: rel(m.cho, t.cho), ptn: rel(m.ptn, t.ptn), lip: rel(m.lip, t.lip) };
  const within = (k: number) => Math.abs(dev.kcal) <= k * rules.kcalMargin && Math.abs(dev.ptn) <= k * rules.macroMargin
    && (Math.abs(dev.lip) <= k * rules.macroMargin * 1.5 || Math.abs(m.lip - t.lip) <= 5 * k);
  const status = within(1) ? 'ok' : within(2) ? 'ajuste' : null;
  if (!status) return `fora da margem (${dev.kcal > 0 ? '+' : ''}${fmt(dev.kcal)}% kcal)`;
  let tip: string | undefined;
  if (complements.length) tip = `Complete com ${complements.map((c) => `${c.g} ${FOOD[c.foodId].unit} de ${shortName(c.foodId)}`).join(' e ')} (do seu plano)`;
  else if (m.lip - t.lip > 5) tip = 'Prepare com menos gordura (sem azeite extra)';
  else if (status === 'ajuste') tip = dev.kcal < 0 ? 'Fica um pouco abaixo da refeição prescrita' : 'Fica um pouco acima da refeição prescrita';
  return { recipe: r, portion, macros: m, status, dev, tip, anchor, swaps, outside, complements };
}

type PatientLike = Pick<Patient, 'rules' | 'plan'>;
export function matchRecipes(meal: Meal, p: PatientLike, includeBlocked = false): Match[] {
  const profile = dietProfile(p.plan);
  const opts = [{ name: 'Principal', items: meal.items }, ...meal.options.map((o) => ({ name: o.name, items: o.items }))];
  const out: Match[] = [];
  for (const r of RECIPES) {
    if (!r.kinds.includes(meal.kind)) continue;
    const block = recipeBlock(r, p.rules, profile);
    let best: Match | null = null; let reason = block;
    if (!block) {
      opts.forEach((o, i) => {
        if (sumItems(o.items).kcal < 50) return;
        const res = matchOption(r, o.items, p.rules);
        if (typeof res === 'string') { reason ??= res; return; }
        const cand: Match = { ...res, optionIdx: i, optionName: o.name };
        if (!best || score(cand) < score(best)) best = cand;
      });
    }
    if (best) out.push(best);
    else if (includeBlocked) out.push({ recipe: r, portion: 1, macros: ZERO, status: 'ajuste', dev: { kcal: 0, cho: 0, ptn: 0, lip: 0 }, blocked: reason ?? 'incompatível', optionIdx: 0, optionName: '', anchor: '', swaps: [], outside: [], complements: [] });
  }
  return out.sort((a, b) => score(a) - score(b));
}
const score = (x: Match) => (x.blocked ? 1000 : 0) + (x.status === 'ok' ? 0 : 50) + Math.abs(x.dev.kcal) + Math.abs(x.dev.ptn) * 1.5 + Math.abs(x.dev.cho) * 0.5 + Math.abs(x.dev.lip) + x.swaps.length * 4 + x.outside.length * 3 + x.complements.length * 5;

// ─── Cardápio semanal + lista de compras ───────────────────────────────────────
export const WEEK = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export type MenuSlot = { meal: Meal; match?: Match; leftover?: boolean };
export function variantForDay(plan: Plan, day: number) {
  return plan.variants.find((v) => v.days.includes(day)) ?? plan.variants[0];
}
// Cozinha uma vez, come duas: o jantar vira a marmita do almoço seguinte quando cabe no plano
export function weeklyMenu(p: Patient): MenuSlot[][] {
  const days: MenuSlot[][] = [];
  const used: Record<string, number> = {};
  let carry: Match | null = null;
  for (let d = 0; d < 7; d++) {
    const v = variantForDay(p.plan, d);
    const today = new Set<string>();
    const slots: MenuSlot[] = v.meals.map((meal, mi) => {
      if (!p.rules.recipes) return { meal };
      if (meal.kind === 'lanche' && mi % 2 === 1) return { meal };
      const ok = matchRecipes(meal, p).filter((x) => x.status === 'ok');
      if (meal.kind === 'principal' && carry && !today.has(carry.recipe.id)) {
        const again = ok.find((x) => x.recipe.id === carry!.recipe.id);
        carry = null;
        if (again) { today.add(again.recipe.id); return { meal, match: again, leftover: true }; }
      }
      const pool = ok.filter((x) => !today.has(x.recipe.id));
      if (!pool.length) return { meal };
      const pick = pool.map((x, i) => ({ x, s: i + (used[x.recipe.id] ?? 0) * 4 })).sort((a, b) => a.s - b.s)[0].x;
      used[pick.recipe.id] = (used[pick.recipe.id] ?? 0) + 1;
      today.add(pick.recipe.id);
      return { meal, match: pick };
    });
    // Trava do dia: somadas, as receitas não podem tirar o dia da meta (proteína nunca abaixo da margem)
    const ref = variantTotals(v);
    for (let guard = 0; guard < slots.length; guard++) {
      const day = slots.reduce((acc, s) => add(acc, s.match ? s.match.macros : sumItems(s.meal.items)), ZERO);
      const ptnLow = (day.ptn - ref.ptn) / ref.ptn * 100 < -p.rules.macroMargin * 0.6;
      const kcalOff = Math.abs((day.kcal - ref.kcal) / ref.kcal * 100) > p.rules.kcalMargin * 0.6;
      if (!ptnLow && !kcalOff) break;
      const worst = slots.filter((s) => s.match).sort((a, b) => (ptnLow ? a.match!.dev.ptn - b.match!.dev.ptn : Math.abs(b.match!.dev.kcal) - Math.abs(a.match!.dev.kcal)))[0];
      if (!worst) break;
      worst.match = undefined; worst.leftover = false;
    }
    const dinner = [...slots].reverse().find((s) => s.meal.kind === 'principal' && s.match && !s.leftover);
    carry = dinner?.match ?? null;
    days.push(slots);
  }
  return days;
}

export type ShopLine = { food: Food; g: number };
export function shoppingList(menu: MenuSlot[][]): Record<string, ShopLine[]> {
  const acc: Record<string, number> = {};
  const put = (id: string, g: number) => { acc[id] = (acc[id] ?? 0) + g; };
  for (const day of menu) for (const slot of day) {
    if (slot.match) {
      const r = slot.match.recipe;
      for (const ing of r.ingredients) put(ing.foodId, (ing.g / r.servings) * slot.match.portion);
      for (const c of slot.match.complements) put(c.foodId, c.g);
    } else for (const it of slot.meal.items) put(it.foodId, it.g);
  }
  const out: Record<string, ShopLine[]> = {};
  for (const [id, g] of Object.entries(acc)) {
    const food = FOOD[id];
    (out[food.aisle] ??= []).push({ food, g });
  }
  for (const k of Object.keys(out)) out[k].sort((a, b) => b.g - a.g);
  return out;
}
// Fator de cocção (peso cozido / peso cru), mesmos valores do Sazonal (USDA Cooking Yields)
const COOK: Record<string, number> = {
  arroz: 2.5, 'arroz-int': 2.5, macarrao: 2.5, lentilha: 2.5, quinoa: 3, feijao: 2.4, 'feijao-preto': 2.4, 'grao-de-bico': 2.2, cuscuz: 2.2,
  frango: 0.75, lombo: 0.75, patinho: 0.7, 'carne-moida': 0.7,
};
export function buyQty(l: ShopLine): string {
  const fd = l.food;
  if (fd.id === 'cafe') return `${Math.max(50, Math.ceil((l.g * 0.08) / 50) * 50)} g de pó`;
  const raw = l.g / (COOK[fd.id] ?? 1);
  const cru = COOK[fd.id] ? ' cru' : '';
  if (fd.id === 'ovo' || fd.id === 'clara') {
    const n = Math.ceil(raw / (fd.id === 'ovo' ? 50 : 33));
    return n >= 12 ? `${fmt(Math.ceil(n / 6) / 2, 1).replace(',0', '')} dúzia(s) (${n} ovos)` : `${n} ovos`;
  }
  const unit = fd.measures.find((m) => /^unidade/.test(m.label) && m.g >= 50);
  if (unit && (fd.group === 'frutas' || ['tomate', 'cebola', 'pepino', 'pimentao', 'batata', 'batata-doce'].includes(fd.id))) {
    const n = Math.max(1, Math.ceil(raw / unit.g));
    return `${n} un. (~${fmt(Math.ceil(raw / 50) * 50)} g)`;
  }
  const u = fd.unit === 'ml' ? ['ml', 'L'] : ['g', 'kg'];
  if (raw >= 1000) return `${fmt(Math.ceil(raw / 100) / 10, 1)} ${u[1]}${cru}`;
  return `${Math.max(50, Math.ceil(raw / 50) * 50)} ${u[0]}${cru}`;
}

// Radar de atenção: quem precisa do nutri hoje e por quê
export function radar(p: Patient) {
  const last7 = p.adherence.slice(-7);
  const prev7 = p.adherence.slice(-14, -7);
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const a7 = avg(last7);
  const drop = avg(prev7) - a7;
  const w = p.weights;
  const plateau = w.length >= 3 && Math.abs(w[w.length - 1].kg - w[w.length - 3].kg) < 0.3 && p.goal !== 'manutencao';
  const reasons: { text: string; weight: number; action: string }[] = [];
  const fresh = p.adherence.length === 0; // paciente novo: ainda sem dados de adesão
  const toEnd = Math.round((new Date(`${p.planEnd}T12:00:00`).getTime() - Date.now()) / 86400000);
  if (toEnd >= 0 && toEnd <= 10) reasons.push({ text: `Plano vence em ${toEnd} dia${toEnd === 1 ? '' : 's'}`, weight: 12 + (10 - toEnd), action: 'Propor renovação' });
  const lastFb = p.feedbacks[0];
  if (lastFb && lastFb.score < 65 && !lastFb.reply && !p.feedbackPending) reasons.push({ text: `Último feedback com score ${lastFb.score}`, weight: 16, action: 'Responder feedback' });
  if (fresh) return { score: Math.round(Math.min(100, reasons.reduce((s, r) => s + r.weight, 0))), a7: 0, reasons, level: 'baixo' as 'alto' | 'medio' | 'baixo' };
  if (p.lastCheckinDays >= 3) reasons.push({ text: `Sem registrar há ${p.lastCheckinDays} dias`, weight: 30 + p.lastCheckinDays * 4, action: 'Enviar mensagem de reengajamento' });
  if (drop >= 12) reasons.push({ text: `Adesão caiu ${fmt(drop)} p.p. na semana`, weight: 25 + drop, action: 'Revisar plano e flexibilizar' });
  if (a7 < 60) reasons.push({ text: `Adesão média de ${fmt(a7)}%`, weight: 20 + (60 - a7), action: 'Ligar ou agendar retorno' });
  if (plateau) reasons.push({ text: 'Peso estável há 3 pesagens', weight: 18, action: 'Reavaliar gasto energético' });
  if (p.feedbackPending) reasons.push({ text: 'Feedback semanal aguardando resposta', weight: 15, action: 'Responder feedback' });
  if (p.unread) reasons.push({ text: `${p.unread} mensagem(ns) não lida(s)`, weight: 10 + p.unread * 2, action: 'Abrir conversa' });
  const score = Math.round(Math.min(100, reasons.reduce((s, r) => s + r.weight, 0)));
  return { score, a7, reasons: reasons.sort((x, y) => y.weight - x.weight), level: score >= 50 ? 'alto' : score >= 30 ? 'medio' : 'baixo' as 'alto' | 'medio' | 'baixo' };
}

export const uid = () => Math.random().toString(36).slice(2, 9);
export const nowLabel = () => new Date().toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

// "Fechar a conta": ajusta as porções por grupo até o dia bater a meta.
// Proteína → fontes proteicas; carboidrato → cereais, frutas e leguminosas; gordura → óleos e oleaginosas.
// Hortaliças e itens livres não mudam. Arredonda para 5 g (1 g abaixo de 20 g).
export function fitMeals(meals: Meal[], target: Macros, freeFoods: string[] = []): Meal[] {
  const out: Meal[] = structuredClone(meals);
  const role = (id: string): 'P' | 'C' | 'F' | null => {
    if (freeFoods.includes(id) || id === 'cafe') return null;
    const fd = FOOD[id];
    if (isProtein(id) || fd.group === 'laticinios') return 'P';
    if (fd.group === 'gorduras') return 'F';
    if (['cereais', 'frutas', 'leguminosas'].includes(fd.group)) return 'C';
    return null;
  };
  const items = () => out.flatMap((m) => m.items);
  for (let it = 0; it < 8; it++) {
    for (const [r, k] of [['P', 'ptn'], ['C', 'cho'], ['F', 'lip']] as const) {
      const mine = items().filter((i) => role(i.foodId) === r);
      const fromMine = mine.reduce((s, i) => s + itemMacros(i)[k], 0);
      const total = items().reduce((s, i) => s + itemMacros(i)[k], 0);
      if (fromMine < 1) continue;
      const f = Math.min(1.8, Math.max(0.55, (target[k] - (total - fromMine)) / fromMine));
      for (const i of mine) i.g = i.g * f;
    }
  }
  for (const m of out) for (const i of m.items) {
    const fd = FOOD[i.foodId];
    const min = role(i.foodId) ? Math.min(fd.measures[0].g, 25) : 0; // nada de "9 g de pão"
    if (i.foodId === 'azeite') i.g = Math.min(i.g, 8);
    i.g = Math.max(i.g, min);
    i.g = i.g < 20 ? Math.max(1, Math.round(i.g)) : round5(i.g);
    // Ninguém come 2½ ovos: alimentos contados por unidade ficam inteiros
    if (['ovo', 'clara'].includes(i.foodId)) { const u = fd.measures[0].g; i.g = Math.max(1, Math.round(i.g / u)) * u; }
  }
  return out;
}
