// Auditoria com olhar de nutricionista: roda o motor sobre os pacientes da demo
// e aponta tudo que um nutri questionaria. Uso: npm run audit
import { seedPatients } from '../src/data/seed';
import { FOOD } from '../src/data/foods';
import {
  buyQty, dietProfile, equivalents, fmt, household, isProtein, matchRecipes, shoppingList,
  sumItems, variantForDay, variantTotals, weeklyMenu, ZERO, add, itemMacros,
} from '../src/engine';
import { targetFor } from '../src/targets';
import { activityKcal, bodyFatOf, examFlag, homa, mealToPortions, portionExamples, portionsTotals, riskIndicators } from '../src/clinic';

const problems: string[] = [];
const warn = (s: string) => problems.push(s);
const pct = (a: number, b: number) => ((a - b) / b) * 100;

for (const p of seedPatients()) {
  console.log(`\n══ ${p.name} · perfil ${dietProfile(p.plan)} · meta ${p.target.kcal} kcal`);
  for (const v of p.plan.variants) {
    const t = variantTotals(v), g = targetFor(p, v.id);
    const line = (['kcal', 'ptn', 'cho', 'lip'] as const).map((k) => `${k} ${fmt(t[k])}/${fmt(g[k])} (${fmt(pct(t[k], g[k]))}%)`).join(' · ');
    console.log(`  ${v.name}: ${line}`);
    if (Math.abs(pct(t.kcal, g.kcal)) > p.rules.kcalMargin) warn(`${p.name} / ${v.name}: plano fora da meta de energia (${fmt(pct(t.kcal, g.kcal))}%)`);
    if (Math.abs(pct(t.ptn, g.ptn)) > p.rules.macroMargin) warn(`${p.name} / ${v.name}: proteína fora da meta (${fmt(pct(t.ptn, g.ptn))}%)`);
    for (const m of v.meals) {
      const all = matchRecipes(m, p);
      const ok = all.filter((x) => x.status === 'ok');
      const hasP = [m.items, ...m.options.map((o) => o.items)].some((l) => l.some((i) => isProtein(i.foodId)));
      console.log(`    ${m.time} ${m.name.padEnd(16)} ${fmt(sumItems(m.items).kcal).padStart(4)} kcal → ${ok.length} ok, ${all.length - ok.length} ajuste | ${ok.slice(0, 3).map((x) => `${x.recipe.name} ×${fmt(x.portion, 2)} (${x.optionName}${x.complements.length ? ', +compl.' : ''})`).join('; ')}`);
      for (const x of all) {
        const opt = x.optionIdx === 0 ? m.items : m.options[x.optionIdx - 1].items;
        const optHasP = opt.some((i) => isProtein(i.foodId));
        if (optHasP && !x.recipe.ingredients.some((i) => isProtein(i.foodId))) warn(`${p.name} / ${m.name}: "${x.recipe.name}" sem proteína`);
        for (const ing of x.recipe.ingredients) {
          if (p.rules.forbidden.includes(ing.foodId)) warn(`${p.name}: "${x.recipe.name}" usa proibido ${ing.foodId}`);
          if ((FOOD[ing.foodId].tags ?? []).some((t) => p.rules.forbiddenTags.includes(t))) warn(`${p.name}: "${x.recipe.name}" fere restrição (${ing.foodId})`);
        }
        if (x.recipe.minutes > p.rules.maxMinutes) warn(`${p.name}: "${x.recipe.name}" acima do tempo máximo`);
        if (x.portion > 3 && x.recipe.servings === 1) warn(`${p.name} / ${m.name}: "${x.recipe.name}" pede ${fmt(x.portion, 2)} porções individuais`);
      }
      if (hasP && ok.length === 0 && m.kind !== 'lanche') warn(`${p.name} / ${v.name} / ${m.name}: nenhuma receita dentro das regras → ${matchRecipes(m, p, true).slice(0, 4).map((x) => `${x.recipe.name.split(' ').slice(0, 3).join(' ')}: ${x.blocked ?? `${x.status} kcal ${fmt(x.dev.kcal)}% ptn ${fmt(x.dev.ptn)}% lip ${fmt(x.dev.lip)}%`}`).join(' | ')} || ${m.items.map((i) => `${i.foodId} ${i.g}`).join(', ')}`);
    }
  }
  // Semana: o dia com receitas continua dentro da meta?
  const menu = weeklyMenu(p);
  menu.forEach((day, d) => {
    let tot = ZERO;
    for (const s of day) tot = add(tot, s.match ? s.match.macros : sumItems(s.meal.items));
    // livres e azeite da franquia não entram na conta, como no plano
    const v = variantForDay(p.plan, d), g = targetFor(p, v.id);
    const dk = pct(tot.kcal, g.kcal), dp = pct(tot.ptn, g.ptn);
    if (Math.abs(dk) > p.rules.kcalMargin * 1.5 || dp < -p.rules.macroMargin) warn(`${p.name} / dia ${d + 1}: cardápio com receitas fica ${fmt(dk)}% kcal e ${fmt(dp)}% proteína vs meta`);
  });
  const rec = menu.flat().filter((s) => s.match).length, left = menu.flat().filter((s) => s.leftover).length;
  console.log(`  Semana: ${rec} refeições com receita (${left} reaproveitando o jantar como marmita)`);
}

console.log('\n══ Lista de compras (Marina, 7 dias)');
const marina = seedPatients()[0];
for (const [aisle, lines] of Object.entries(shoppingList(weeklyMenu(marina)))) console.log(`  ${aisle}: ${lines.map((l) => `${l.food.name.split(' ').slice(0, 2).join(' ')} ${buyQty(l)}`).join(' | ')}`);

console.log('\n══ Equivalentes (amostra)');
for (const it of [{ foodId: 'frango', g: 120 }, { foodId: 'arroz', g: 120 }, { foodId: 'banana', g: 70 }, { foodId: 'pao-int', g: 50 }]) {
  console.log(`  ${FOOD[it.foodId].name} ${it.g} g → ${equivalents(it, marina.rules, 5).map((e) => `${e.food.name.split(' ').slice(0, 2).join(' ')} ${e.g} g (kcal ${e.delta.kcal > 0 ? '+' : ''}${fmt(e.delta.kcal)}, G ${e.delta.lip > 0 ? '+' : ''}${fmt(e.delta.lip, 1)})`).join(' · ')}`);
  for (const e of equivalents(it, marina.rules, 5)) if (Math.abs(e.delta.lip) > 8) warn(`Equivalente ${e.food.name} para ${FOOD[it.foodId].name}: gordura ${fmt(e.delta.lip, 1)} g diferente`);
}
console.log('\n══ Medidas caseiras');
for (const it of [{ foodId: 'arroz', g: 120 }, { foodId: 'ovo', g: 100 }, { foodId: 'azeite', g: 4 }, { foodId: 'aveia', g: 15 }, { foodId: 'feijao', g: 86 }, { foodId: 'mamao', g: 150 }, { foodId: 'castanha', g: 8 }]) console.log(`  ${it.g} g ${FOOD[it.foodId].name} = ${household(it)}`);
void itemMacros;

// ─── Ficha clínica: composição corporal, equivalentes por porção, exames, gasto com METs ───
console.log('\n══ Composição corporal (protocolos)');
for (const p of seedPatients()) for (const a of p.assessments) {
  const bf = bodyFatOf(a, p);
  const risk = riskIndicators(a, p).map((r) => `${r.k} ${r.v} (${r.l})`).join('; ');
  console.log(`  ${p.name.split(' ')[0]} ${a.date} ${a.protocol}: ${bf == null ? 'sem %G' : `${fmt(bf, 1)}% gordura · massa magra ${fmt(a.weightKg * (1 - bf / 100), 1)} kg`}${risk ? ` · ${risk}` : ''}`);
  if (bf == null) warn(`${p.name}: avaliação de ${a.date} (${a.protocol}) não calcula % de gordura`);
  else if (bf < (p.sex === 'M' ? 5 : 12) || bf > 50) warn(`${p.name}: % de gordura implausível (${fmt(bf, 1)}%) em ${a.date}`);
  else if (Math.abs(bf - p.bodyFat) > 8 && a === p.assessments[p.assessments.length - 1]) warn(`${p.name}: % de gordura da última avaliação (${fmt(bf, 1)}%) muito diferente do cadastro (${p.bodyFat}%)`);
}

console.log('\n══ Modo por equivalentes (porções geradas do plano)');
for (const p of seedPatients().slice(0, 4)) {
  const v = p.plan.variants[0];
  const food = variantTotals(v);
  const por = v.meals.reduce((s, m) => add(s, portionsTotals(mealToPortions(m, p.rules.freeFoods), m.items.map((i) => i.foodId))), ZERO);
  console.log(`  ${p.name.split(' ')[0]}: por alimentos ${fmt(food.kcal)} kcal / P ${fmt(food.ptn)} g → por porções ~${fmt(por.kcal)} kcal / P ${fmt(por.ptn)} g (${fmt(pct(por.kcal, food.kcal))}%)`);
  if (Math.abs(pct(por.kcal, food.kcal)) > 15) warn(`${p.name}: conversão para porções muda a energia do dia em ${fmt(pct(por.kcal, food.kcal))}%`);
  if (Math.abs(pct(por.ptn, food.ptn)) > 20) warn(`${p.name}: conversão para porções muda a proteína do dia em ${fmt(pct(por.ptn, food.ptn))}%`);
  const lunch = v.meals.find((m) => m.kind === 'principal')!;
  for (const [g, n] of Object.entries(mealToPortions(lunch, p.rules.freeFoods))) {
    const ex = portionExamples(g as never, n!, p.rules, lunch.items.map((i) => i.foodId), 3, lunch.kind);
    console.log(`    ${lunch.name}: ${n} porção(ões) de ${g} → ${ex.map((x) => `${x.food.name} ${x.g} g (${x.hh})`).join(' · ')}`);
    for (const x of ex) if ((x.food.tags ?? []).some((t) => p.rules.forbiddenTags.includes(t)) || p.rules.forbidden.includes(x.food.id)) warn(`${p.name}: exemplo de porção usa alimento restrito (${x.food.name})`);
  }
}

console.log('\n══ Exames (alertas do último laudo)');
for (const p of seedPatients()) {
  const last = [...p.exams].sort((a, b) => a.date.localeCompare(b.date)).pop();
  if (!last) continue;
  const flags = Object.entries(last.values).filter(([id, v]) => examFlag(id, v, p.sex) !== 'ok').map(([id, v]) => `${id} ${v} (${examFlag(id, v, p.sex)})`);
  const h = homa(last);
  console.log(`  ${p.name.split(' ')[0]}: ${flags.join(', ') || 'sem alertas'}${h ? ` · HOMA-IR ${fmt(h, 2)}` : ''}`);
}

console.log('\n══ Gasto com atividades (METs)');
for (const p of seedPatients()) if (p.activities.length) {
  const k = p.activities.reduce((s, a) => s + activityKcal(a, p.weightKg), 0);
  console.log(`  ${p.name.split(' ')[0]}: +${fmt(k)} kcal/dia (fator ${p.activity})`);
  if (k > 0 && p.activity > 1.2) warn(`${p.name}: atividades por MET com fator de atividade ${p.activity} (conta o treino duas vezes)`);
}

console.log(`\n══ ${problems.length} ponto(s) que um nutricionista questionaria:`);
for (const x of [...new Set(problems)]) console.log('  • ' + x);
