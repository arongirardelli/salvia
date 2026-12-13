// Dieta em PDF → plano alimentar da Sálvia.
// Lê o PDF de plano do Prime Coach (e PDFs parecidos de outros sistemas): dias, água, refeição livre,
// resumo nutricional, orientações, refeições com horário, opções ("Ou"), alimentos com quantidade e macros.
// Cada alimento é ligado ao grupo equivalente da base da Sálvia e mantém exatamente os valores prescritos.
import { FOOD, FOODS, type Food, type Group, type Measure } from '../data/foods';
import type { MealKind } from '../data/recipes';
import { uid, type Item, type Meal, type Plan, type Variant } from '../engine';
import { isoDay } from '../clinic';
import { lines, type Tok } from './pdf';
import { norm } from './patients';

export type M4 = { cho: number; ptn: number; lip: number; kcal: number };
export type DietItem = { qty: number; unit: string; text: string; macros?: Partial<M4>; y: number; page: number };
export type DietMeal = { time: string; name: string; totals?: Partial<M4>; note: string; options: DietItem[][] };
export type DietDoc = {
  source: string; patientName: string; days: number[]; water: string; freeMeal: string;
  totals?: Partial<M4>; recommendations: string[]; extra: string[]; meals: DietMeal[];
};

/* ---------- leitura ---------- */
const WEEKDAYS: [RegExp, number][] = [[/^seg/, 0], [/^ter/, 1], [/^qua/, 2], [/^qui/, 3], [/^sex/, 4], [/^sab/, 5], [/^dom/, 6], [/^lun/, 0], [/^mar/, 1], [/^mie/, 2], [/^jue/, 3], [/^vie/, 4]];
const SECTIONS: [RegExp, string][] = [
  [/^plano alimentar$/, 'titulo'], [/^dias do cardapio/, 'dias'], [/^ingestao hidrica/, 'agua'], [/^refeicao livre/, 'livre'],
  [/^resumo nutricional/, 'resumo'], [/^instrucoes gerais/, 'instrucoes'], [/^recomendacoes gerais/, 'instrucoes'], [/^orientacoes( gerais)?$/, 'instrucoes'],
  [/^refeicoes$/, 'refeicoes'], [/^informacoes adicionais/, 'extra'], [/^suplementacao|^suplementos/, 'extra'],
];
const UNIT = String.raw`gramas?|grs?|g|kg|ml|mililitros?|l|litros?|un|und|unid|unidades?|fatias?|rodelas?|colher(?:es)?(?: de (?:sopa|cha|chá|sobremesa|cafe|café))?(?: cheias?| rasas?)?|xicaras?|xícaras?(?: de chá)?|copos?(?: americanos?| duplos?)?|conchas?|escumadeiras?|pedaços?|porç(?:ão|ões)|porcao|porcoes|scoops?|medidas?|pegadores?|punhados?|potes?|latas?|fil[eé]s?|bifes?|folhas?|pires|pratos?(?: rasos?| fundos?)?|cápsulas?|capsulas?|sachês?|doses?`;
const QTY = new RegExp(String.raw`^(\d+(?:[.,]\d+)?|½|¼|¾|\d+/\d+)\s*(${UNIT})\.?\s+(.+)$`, 'i');
const num = (s: string) => { const t = s.replace(/\s/g, ''); if (t === '½') return 0.5; if (t === '¼') return 0.25; if (t === '¾') return 0.75; if (/^\d+\/\d+$/.test(t)) { const [a, b] = t.split('/').map(Number); return a / b; } return Number(t.replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')); };
function macrosIn(text: string): Partial<M4> {
  const m: Partial<M4> = {};
  const g = (re: RegExp) => { const x = text.match(re); return x ? num(x[1]) : undefined; };
  const c = g(/\bC(?:HO|arb\w*)?\s*:\s*([\d.,]+)/i), p = g(/\bP(?:TN|rot\w*)?\s*:\s*([\d.,]+)/i), l = g(/\b(?:G|L|LIP|Gord\w*)\s*:\s*([\d.,]+)/i), k = g(/\bKcal\s*:?\s*([\d.,]+)/i);
  if (c !== undefined) m.cho = c; if (p !== undefined) m.ptn = p; if (l !== undefined) m.lip = l; if (k !== undefined) m.kcal = k;
  return m;
}

/** Reconhece um PDF de dieta. Devolve null se o PDF não for um plano alimentar. */
export function parseDiet(toks: Tok[]): DietDoc | null {
  const rows = lines(toks);
  const all = norm(rows.map((r) => r.map((c) => c.s).join(' ')).join(' '));
  const itemish = rows.filter((r) => QTY.test(r.map((c) => c.s).join(' '))).length;
  if (!/refeic|plano alimentar|cardapio|dieta/.test(all) || itemish < 2) return null;
  const right = Math.max(...toks.map((t) => t.x + t.w)) * 0.72;
  const doc: DietDoc = { source: /prime/.test(all) || (/dias do cardapio/.test(all) && /resumo nutricional/.test(all) && /refeicao livre/.test(all)) ? 'Prime Coach' : 'PDF', patientName: '', days: [], water: '', freeMeal: '', recommendations: [], extra: [], meals: [] };
  let section = '', meal: DietMeal | null = null, lastItem: DietItem | null = null, lastKind = '';
  const frags: { page: number; y: number; m: Partial<M4> }[] = [];
  let resumoLabels: { x: number; k: keyof M4 }[] = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], page = r[0].page, y = r[0].y;
    const leftCells = r.filter((c) => c.x < right), rightCells = r.filter((c) => c.x >= right);
    let left = leftCells.map((c) => c.s).join(' ').replace(/\s+/g, ' ').trim();
    const rtxt = rightCells.map((c) => c.s).join(' ');
    if (rtxt && /\b(C|P|G|Kcal)\s*:/i.test(rtxt)) frags.push({ page, y, m: macrosIn(rtxt) });
    if (!left) continue;
    const n = norm(left);
    const sec = SECTIONS.find(([re]) => re.test(n));
    if (sec) {
      section = sec[1]; lastKind = 'section'; lastItem = null;
      const rest = left.split(':').slice(1).join(':').trim();
      if (section === 'titulo' && rows[i + 1]) { const nx = rows[i + 1].map((c) => c.s).join(' ').trim(); if (!SECTIONS.some(([re]) => re.test(norm(nx)))) { doc.patientName = nx; i++; } }
      if (rest && section === 'agua') doc.water = rest;
      if (rest && section === 'livre') doc.freeMeal = rest;
      continue;
    }
    const pac = left.match(/^paciente\s*:\s*(.+)$/i); if (pac) { doc.patientName = pac[1].trim(); continue; }
    if (section === 'dias') { for (const c of r) { const d = WEEKDAYS.find(([re]) => re.test(norm(c.s))); if (d && !doc.days.includes(d[1])) doc.days.push(d[1]); } continue; }
    if (section === 'agua') { doc.water = doc.water ? `${doc.water} ${left}` : left; continue; }
    if (section === 'livre') { doc.freeMeal = doc.freeMeal ? `${doc.freeMeal} ${left}` : left; continue; }
    if (section === 'resumo') {
      const lab = r.map((c) => ({ x: c.x + c.w / 2, k: (/^carb/.test(norm(c.s)) ? 'cho' : /^prot/.test(norm(c.s)) ? 'ptn' : /^gord|^lip/.test(norm(c.s)) ? 'lip' : /^cal|^energ|^kcal/.test(norm(c.s)) ? 'kcal' : '') as keyof M4 | '' }));
      if (lab.filter((l) => l.k).length >= 3 && !/%/.test(left)) { resumoLabels = lab.filter((l) => l.k) as { x: number; k: keyof M4 }[]; continue; }
      if (resumoLabels.length && r.length >= 3 && r.every((c) => /^[\d.,]+\s*(g|kcal)$/i.test(c.s))) {
        doc.totals = {};
        for (const c of r) { const cx = c.x + c.w / 2; const best = resumoLabels.reduce((a, b) => (Math.abs(b.x - cx) < Math.abs(a.x - cx) ? b : a)); doc.totals[best.k] = num(c.s.replace(/[^\d.,]/g, '')); }
      }
      continue;
    }
    if (section === 'instrucoes') { left = left.replace(/^[-•–]\s*/, ''); if (!/^exemplo:/i.test(left) || !doc.recommendations.length) doc.recommendations.push(left); else doc.recommendations[doc.recommendations.length - 1] += ` ${left}`; continue; }
    if (section === 'extra') { doc.extra.push(left); continue; }

    // Refeições
    const head = left.match(/^(\d{1,2})[:h](\d{2})\s+(.+)$/);
    if (head) {
      meal = { time: `${head[1].padStart(2, '0')}:${head[2]}`, name: head[3].trim(), note: '', options: [[]] };
      doc.meals.push(meal); section = 'refeicoes'; lastItem = null; lastKind = 'meal';
      continue;
    }
    if (!meal) continue;
    if (/^c\s*:/i.test(left) && /kcal/i.test(left)) { meal.totals = macrosIn(left); lastKind = 'totals'; continue; }
    if (/^(ou|o|or|ou entao|ou então|opcao \d+|opção \d+)$/i.test(left.trim())) { meal.options.push([]); lastItem = null; lastKind = 'or'; continue; }
    const obs = left.match(/^observa[cç](?:ões|oes|ão|ao)\s*:\s*(.*)$/i);
    if (obs) { meal.note = obs[1].trim(); lastKind = 'note'; lastItem = null; continue; }
    const q = left.match(QTY);
    if (q) {
      const isMass = /^(g|gr|grs|gramas?|kg|ml|mililitros?|l|litros?)$/i.test(q[2]);
      lastItem = { qty: num(q[1]), unit: q[2].toLowerCase(), text: (isMass ? q[3] : q[3].replace(/^\d+\s+(?=\p{L})/u, '')).trim(), y, page };
      meal.options[meal.options.length - 1].push(lastItem); lastKind = 'item';
      continue;
    }
    // continuação: nome do alimento que quebrou de linha, ou a observação
    if (lastKind === 'item' && lastItem) lastItem.text = `${lastItem.text} ${left}`.replace(/\s+/g, ' ');
    else if (lastKind === 'note') meal.note = `${meal.note} ${left}`.trim();
  }
  // macros de cada alimento: o bloco "C: P: G:" e o "Kcal" mais próximos na mesma página
  const items = doc.meals.flatMap((m) => m.options.flat());
  for (const f of frags) {
    let best: DietItem | null = null, d = 22;
    for (const it of items) if (it.page === f.page && Math.abs(it.y - f.y) < d) { d = Math.abs(it.y - f.y); best = it; }
    if (best) best.macros = { ...best.macros, ...f.m };
  }
  for (const m of doc.meals) m.options = m.options.filter((o) => o.length);
  doc.meals = doc.meals.filter((m) => m.options.length);
  if (!doc.meals.length) return null;
  if (!doc.days.length) doc.days = [0, 1, 2, 3, 4, 5, 6];
  doc.days.sort();
  return doc;
}

/* ---------- ligação com a base da Sálvia ---------- */
// Português, espanhol e inglês → alimento-âncora da base (grupo, etiquetas e corredor do mercado)
const MATCH: [RegExp, string][] = [
  [/clara|egg white/, 'clara'], [/\bovos?\b|huevo|\begg/, 'ovo'],
  [/atum|atun|tuna/, 'atum'], [/salmao|salmon/, 'salmao'], [/tilapia|peixe|pescado|merluza|\bfish|bacalhau|sardinha|sardina/, 'tilapia'],
  [/carne moida|carne molida|patinho moido|ground beef/, 'carne-moida'],
  [/frango|pollo|pechuga|chicken|\bperu\b|pavo|turkey|sobrecoxa/, 'frango'],
  [/lombo|cerdo|porco|suino|pork|bondiola/, 'lombo'],
  [/patinho|carne|\bres\b|bovin|alcatra|file mignon|cuadril|nalga|maminha|fraldinha|picanha|lagarto|musculo|beef|bife|peceto|cuadrada/, 'patinho'],
  [/tofu/, 'tofu'],
  [/arroz integral|brown rice/, 'arroz-int'], [/arroz|\brice/, 'arroz'],
  [/batata doce|camote|boniato|sweet potato/, 'batata-doce'], [/batata|\bpapas?\b|potato/, 'batata'],
  [/mandioca|aipim|macaxeira|yuca/, 'mandioca'], [/macarrao|\bmassa\b|\bpasta\b|fideo|espaguete|spaghetti|talharim/, 'macarrao'],
  [/pao frances|pan frances|baguete/, 'pao-frances'], [/\bpao\b|\bpan\b|bread|torrada|tostada|rodaja/, 'pao-int'],
  [/aveia|avena|\boats?/, 'aveia'], [/tapioca/, 'tapioca'], [/cuscuz/, 'cuscuz'], [/granola/, 'granola'], [/quinoa/, 'quinoa'], [/inhame|\bname\b/, 'inhame'],
  [/feijao preto|frijol negro|black bean/, 'feijao-preto'], [/feijao|frijol|porotos?|\bbeans?/, 'feijao'], [/lentilha|lenteja|lentil/, 'lentilha'], [/grao de bico|garbanzo|chickpea/, 'grao-de-bico'],
  [/whey|proteina (em|en) po|proteina en polvo|protein powder/, 'whey'],
  [/leite desnatado|leche descremada|skim milk/, 'leite-desn'], [/\bleite\b|\bleche\b|\bmilk/, 'leite-int'],
  [/iogurte grego|yogur griego|greek yog|proteico/, 'iogurte-grego'], [/iogurte|yogur|yogurt/, 'iogurte'],
  [/cottage/, 'cottage'], [/requeijao|requeson|ricota|ricotta|cream cheese/, 'requeijao'], [/queijo|queso|cheese|mussarela|muzzarella/, 'minas'],
  [/banana|platano/, 'banana'], [/\bmaca\b|manzana|apple/, 'maca'], [/mamao|papaya|papaia/, 'mamao'], [/morango|fresa|frutilla|strawberr/, 'morango'],
  [/laranja|naranja|orange/, 'laranja'], [/manga\b|mango/, 'manga'], [/melancia|sandia|watermelon/, 'melancia'], [/abacaxi|pina|anana|pineapple/, 'abacaxi'],
  [/kiwi/, 'kiwi'], [/\buvas?\b|grape/, 'uva'], [/abacate|aguacate|palta|avocado/, 'abacate'],
  [/suco|jugo|juco|zumo|juice|fruta|frutas/, 'laranja'],
  [/tomate/, 'tomate'], [/cenoura|zanahoria|carrot/, 'cenoura'], [/brocolis|brocoli/, 'brocolis'], [/abobrinha|zucchini|calabacin/, 'abobrinha'],
  [/abobora|calabaza|zapallo|pumpkin/, 'abobora'], [/espinafre|espinaca|spinach/, 'espinafre'], [/couve|kale/, 'couve'], [/pepino|cucumber/, 'pepino'],
  [/pimentao|pimiento|morron/, 'pimentao'], [/cebola|cebolla|onion/, 'cebola'],
  [/alface|lechuga|lettuce|salada|ensalada|verdura|legume|vegeta|hortali|folhas/, 'alface'],
  [/azeite|aceite|olive oil|oleo/, 'azeite'], [/maionese|mayonesa|mayo/, 'azeite'], [/amendoim|mani\b|peanut/, 'pasta-amendoim'],
  [/castanha|nuez|nueces|almendra|amendoa|nozes|oleaginosa|\bnuts?\b/, 'castanha'], [/chia|linhaca|linaza/, 'chia'],
  [/\bmel\b|miel|honey/, 'mel'], [/chocolate|cacau|cacao/, 'chocolate70'], [/cafe|coffee|\bcha\b|\bte\b|infusao|infusion/, 'cafe'],
];
const UNIT_LABEL = (u: string) => {
  const n = norm(u);
  if (/^(g|gr|grs|grama|gramas)$/.test(n)) return 'g';
  if (/^(kg)$/.test(n)) return 'kg';
  if (/^(ml|mililitro|mililitros)$/.test(n)) return 'ml';
  if (/^(l|litro|litros)$/.test(n)) return 'l';
  if (/^(un|und|unid|unidade|unidades)$/.test(n)) return 'unidade';
  return n.replace(/s\b/g, '').replace(/oe\b/, 'ao').replace(/colhere/, 'colher');
};
export function anchorFor(text: string): Food | undefined {
  const n = norm(text), first = norm(text.split(/\s\/\s|\s+ou\s+|\s+o\s+|\s+or\s+/i)[0]);
  for (const t of [first, n]) for (const [re, id] of MATCH) if (re.test(t) && FOOD[id]) return FOOD[id];
  return undefined;
}
function groupByMacros(m: Partial<M4>, text: string): Group {
  const n = norm(text);
  if (/fruta|suco|jugo/.test(n)) return 'frutas';
  const c = m.cho ?? 0, p = m.ptn ?? 0, l = m.lip ?? 0;
  if (!(m.kcal ?? 0) && !c && !p && !l) return 'hortalicas';
  if (p * 4 >= Math.max(c * 4, l * 9)) return 'proteinas';
  if (l * 9 >= c * 4) return 'gorduras';
  return 'cereais';
}
const slug = (s: string) => norm(s).replace(/\s+/g, '-').slice(0, 36);

export type ImportedItem = { src: DietItem; food: Food; g: number; anchor?: Food; estimated: boolean; noMacros: boolean };
export type DietPlan = { variant: Variant; foods: Food[]; items: ImportedItem[]; check: { pdf?: number; calc: number; meals: { name: string; pdf?: number; calc: number }[] }; water?: number };

/** Monta o plano da Sálvia a partir do PDF, sem mudar nenhum valor prescrito */
export function dietToPlan(doc: DietDoc): DietPlan {
  const foods = new Map<string, Food>();
  const items: ImportedItem[] = [];
  const toItem = (it: DietItem): Item => {
    const anchor = anchorFor(it.text);
    const unit = UNIT_LABEL(it.unit);
    const has = it.macros && (it.macros.kcal !== undefined || it.macros.cho !== undefined);
    // gramatura: direta (g/ml), pela medida caseira da base, pela densidade calórica do alimento-âncora ou estimada
    let g: number, estimated = false;
    if (unit === 'g' || unit === 'ml') g = it.qty;
    else if (unit === 'kg' || unit === 'l') g = it.qty * 1000;
    else {
      const ms = anchor?.measures.find((m) => norm(m.label).startsWith(unit.split(' ')[0]));
      if (ms) g = it.qty * ms.g;
      else if (has && (it.macros!.kcal ?? 0) > 0 && anchor && anchor.kcal > 20) { g = Math.round(((it.macros!.kcal ?? 0) * 100) / anchor.kcal); estimated = true; }
      else if (anchor?.measures[0]) { g = it.qty * anchor.measures[0].g; estimated = true; }
      else { g = it.qty * 50; estimated = true; }
    }
    g = Math.max(1, Math.round(g));
    // sem macros no PDF e com âncora: usa o alimento da base direto
    if (!has && anchor) { items.push({ src: it, food: anchor, g, anchor, estimated, noMacros: false }); return { foodId: anchor.id, g, label: it.text }; }
    const m = it.macros ?? {};
    const per = (v?: number) => Math.round(((v ?? 0) * 100 / g) * 100) / 100;
    const kcal = m.kcal !== undefined ? per(m.kcal) : per((m.cho ?? 0) * 4 + (m.ptn ?? 0) * 4 + (m.lip ?? 0) * 9);
    const liquid = (unit === 'ml' || unit === 'l') && anchor?.unit !== 'ml';
    const measures: Measure[] = liquid ? [{ label: 'copo', g: 200 }] : unit === 'g' || unit === 'ml' || unit === 'kg' || unit === 'l' ? [...(anchor?.measures ?? [])] : [{ label: unit, g: Math.round((g / it.qty) * 10) / 10 }];
    const id = `imp-${slug(it.text)}-${Math.round(kcal)}`;
    const food: Food = {
      id, name: it.text, group: anchor?.group ?? groupByMacros(m, it.text), kcal, cho: per(m.cho), ptn: per(m.ptn), lip: per(m.lip),
      fib: anchor ? Math.round(anchor.fib * 10) / 10 : 0, unit: unit === 'ml' || unit === 'l' ? 'ml' : unit === 'g' || unit === 'kg' ? 'g' : anchor?.unit ?? 'g', measures: measures.length ? measures : [{ label: 'porção', g }],
      aisle: anchor?.aisle ?? 'Mercearia', tags: anchor?.tags ?? [],
    };
    foods.set(id, foods.get(id) ?? food);
    items.push({ src: it, food: foods.get(id)!, g, anchor, estimated, noMacros: !has });
    return { foodId: id, g };
  };
  const kindOf = (t: string): MealKind => (t >= '05:00' && t < '10:00' ? 'cafe' : (t >= '11:30' && t <= '14:30') || (t >= '19:00' && t <= '22:00') ? 'principal' : 'lanche');
  const meals: Meal[] = doc.meals.map((m) => {
    const id = `m${uid()}`;
    const [first, ...rest] = m.options;
    return {
      id, time: m.time, name: m.name, kind: kindOf(m.time), items: first.map(toItem),
      options: rest.map((o, k) => ({ id: `${id}-o${k + 2}`, name: `Opção ${k + 2}`, items: o.map(toItem) })), note: m.note || undefined,
    };
  });
  // conferência: a soma da 1ª opção de cada refeição deve bater com o PDF
  const kc = (its: Item[]) => its.reduce((s, it) => s + ((foods.get(it.foodId) ?? FOOD[it.foodId])?.kcal ?? 0) * it.g / 100, 0);
  const mealChecks = meals.map((m, i) => ({ name: m.name, pdf: doc.meals[i].totals?.kcal, calc: Math.round(kc(m.items)) }));
  const water = doc.water ? (() => { const ns = [...doc.water.matchAll(/(\d+(?:[.,]\d+)?)/g)].map((x) => num(x[1])); if (!ns.length) return undefined; const avg = ns.reduce((a, b) => a + b, 0) / ns.length; return /ml/i.test(doc.water) ? avg / 1000 : avg; })() : undefined;
  return {
    variant: { id: 'treino', name: doc.days.length === 7 ? 'Plano diário' : 'Plano importado', days: doc.days, meals },
    foods: [...foods.values()], items,
    check: { pdf: doc.totals?.kcal, calc: mealChecks.reduce((s, m) => s + m.calc, 0), meals: mealChecks }, water,
  };
}

export function applyDiet(plan: Plan, doc: DietDoc, dp: DietPlan, file: string) {
  plan.variants = [dp.variant];
  plan.name = 'Plano alimentar';
  if (dp.water) plan.waterL = Math.round(dp.water * 10) / 10;
  plan.freeMeal = doc.freeMeal;
  plan.notes = doc.recommendations.join('\n');
  plan.footer = doc.extra.join('\n');
  plan.mode = 'alimentos';
  plan.hidden = true;
  plan.pending = [{ at: isoDay(0), key: 'import', text: `Plano importado de ${file} (${doc.source}): ${dp.variant.meals.length} refeições, ${dp.items.length} alimentos` }];
}

export const isFoodKnown = (id: string) => FOODS.some((f) => f.id === id);
