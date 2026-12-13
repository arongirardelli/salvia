// Pacientes fictícios da demo. Nenhum dado real.
import type { Item, Meal, Patient, Plan, Rules, Variant } from '../engine';
import { fitMeals, round5, sumItems } from '../engine';
import { targetFor } from '../targets';
import { feedbackScore, isoDay, silhouette, type Anamnese, type Assessment, type Exam, type Feedback, type Photo, type Pose } from '../clinic';

const I = (foodId: string, g: number): Item => ({ foodId, g });
let n = 0;
const M = (time: string, name: string, kind: Meal['kind'], items: Item[], options: Item[][] = [], note?: string): Meal => ({
  id: `m${++n}`, time, name, kind, items, note,
  options: options.map((o, i) => ({ id: `o${n}-${i}`, name: `Opção ${i + 2}`, items: o })),
});

function treino(): Meal[] {
  return [
    M('07:00', 'Café da manhã', 'cafe', [I('pao-int', 50), I('ovo', 100), I('mamao', 150), I('cafe', 100)],
      [[I('tapioca', 40), I('ovo', 100), I('laranja', 140), I('cafe', 100)]], 'Ovos mexidos ou cozidos, sem óleo.'),
    M('10:00', 'Lanche da manhã', 'lanche', [I('iogurte-grego', 160), I('morango', 100), I('aveia', 15)]),
    M('12:30', 'Almoço', 'principal', [I('arroz', 120), I('feijao', 86), I('frango', 120), I('brocolis', 60), I('alface', 40), I('azeite', 4)],
      [[I('batata-doce', 200), I('patinho', 110), I('abobrinha', 90), I('alface', 40), I('azeite', 4)]], 'Salada à vontade antes do prato quente.'),
    M('16:30', 'Pré-treino', 'lanche', [I('banana', 70), I('pasta-amendoim', 15), I('pao-int', 25)]),
    M('19:30', 'Jantar', 'principal', [I('batata-doce', 150), I('tilapia', 140), I('abobrinha', 90), I('azeite', 4)],
      [[I('arroz-int', 120), I('ovo', 100), I('espinafre', 75), I('tomate', 100)]]),
  ];
}
function descanso(): Meal[] {
  return [
    M('07:30', 'Café da manhã', 'cafe', [I('pao-int', 25), I('ovo', 100), I('mamao', 150), I('cafe', 100)]),
    M('10:30', 'Lanche da manhã', 'lanche', [I('iogurte-grego', 160), I('castanha', 8)]),
    M('12:30', 'Almoço', 'principal', [I('arroz', 90), I('feijao', 86), I('patinho', 110), I('cenoura', 40), I('alface', 40), I('azeite', 4)]),
    M('16:00', 'Lanche da tarde', 'lanche', [I('maca', 130), I('cottage', 50)]),
    M('19:30', 'Jantar', 'principal', [I('ovo', 100), I('espinafre', 75), I('tomate', 100), I('arroz-int', 80)]),
  ];
}

function plan(factor = 1, swap: Record<string, string> = {}): Plan {
  const fix = (meals: Meal[]) => meals.map((m) => ({
    ...m,
    items: m.items.map((it) => ({ foodId: swap[it.foodId] ?? it.foodId, g: ['cafe', 'alface', 'azeite'].includes(it.foodId) ? it.g : round5(it.g * factor) })),
    options: m.options.map((o) => ({ ...o, items: o.items.map((it) => ({ foodId: swap[it.foodId] ?? it.foodId, g: round5(it.g * factor) })) })),
  }));
  const variants: Variant[] = [
    { id: 'treino', name: 'Dia de treino', days: [0, 2, 4, 5], meals: fix(treino()) },
    { id: 'descanso', name: 'Dia de descanso', days: [1, 3, 6], meals: fix(descanso()) },
  ];
  return {
    variants, version: 3, publishedAt: '24 nov., 18:40', pending: [], waterL: 2.8,
    notes: 'Priorize alimentos in natura. Tempere com ervas, limão e especiarias à vontade. Mastigue devagar e faça as refeições sem tela.',
    name: 'Plano alimentar · ciclo 2', hidden: false, mode: 'alimentos', portions: {},
    freeMeal: '1 refeição livre por semana (sugestão: sábado no jantar). Coma com calma e volte ao plano na refeição seguinte, sem compensar.',
    supplements: '', footer: 'Constância vale mais que perfeição. Qualquer dúvida, me chama pelo app.',
    history: [
      { at: '24 nov., 18:40', text: 'v3 · Jantar: batata-doce 120 g → 150 g' },
      { at: '10 nov., 09:12', text: 'v2 · Criada variação "Dia de descanso"' },
      { at: '27 out., 15:03', text: 'v1 · Plano inicial publicado' },
    ],
  };
}

const rules = (o: Partial<Rules> = {}): Rules => ({
  kcalMargin: 10, macroMargin: 15, freeFoods: ['alface', 'tomate', 'pepino', 'cebola', 'alho', 'cafe'], freeOilG: 4,
  forbidden: [], forbiddenTags: [], swapGroups: ['cereais', 'proteinas', 'frutas', 'laticinios', 'leguminosas', 'gorduras', 'hortalicas'],
  recipes: true, maxMinutes: 60, recipeSwaps: true, outsideKcal: 50, ...o,
});

const adh = (start: number, end: number, noise = 6) =>
  Array.from({ length: 14 }, (_, i) => Math.max(10, Math.min(100, Math.round(start + ((end - start) * i) / 13 + Math.sin(i * 1.7) * noise))));
const wts = (kg: number[]) => kg.map((v, i) => ({ d: ['22/set', '06/out', '20/out', '03/nov', '17/nov', '01/dez'][i], kg: v }));

const base = (o: Partial<Patient> & Pick<Patient, 'id' | 'name'>): Patient => ({
  sex: 'F', age: 30, heightCm: 165, weightKg: 68, bodyFat: 28, activity: 1.2, goal: 'perda', goalNote: '',
  target: { kcal: 1650, ptnGkg: 1.8, lipGkg: 0.8 }, plan: plan(), rules: rules(),
  weights: wts([72, 71.1, 70.4, 69.6, 68.9, 68.2]), adherence: adh(78, 84), lastCheckinDays: 0,
  nextVisit: '—', feedbackPending: false, unread: 0, hue: 150, since: 'set. 2026', gym: 'World Gym · Centro', plan$: 290,
  checks: {}, chat: [], stage: 'acompanhamento', planEnd: isoDay(48), tags: [], email: '', phone: '', product: 'Trimestral',
  assessments: [], photos: [], exams: [], feedbacks: [], appts: [], notes: [], water7: [2.4, 2.1, 2.6, 1.8, 2.5, 2.2, 2.0],
  activities: [{ id: 'musculacao', met: 5, min: 60, days: 4 }], ...o,
});

// ─── Dados clínicos fictícios ──────────────────────────────────────────────────
const anam = (o: Partial<Anamnese>): Anamnese => ({
  date: isoDay(-70), objective: '', history: 'Sem doenças diagnosticadas.', meds: 'Nenhum.', allergies: 'Nenhuma conhecida.', intolerances: [], aversions: [],
  preferences: '', wake: '06:30', sleep: '23:00', trainTime: '18:00', trainDays: 4, sleepH: 7, bowel: 'Regular, diário', waterL: 2, alcohol: 'Socialmente, fins de semana',
  supplements: 'Nenhum', cycle: '', notes: '', ...o,
});
let k = 0;
const id = () => `x${++k}`;
const fb = (days: number, o: Partial<Feedback>): Feedback => {
  const f = { id: id(), date: isoDay(-days), score: 0, hunger: 2, energy: 4, sleepH: 7, bowel: 'Regular', adherence: 85, comment: '', photos: 0, seen: true, ...o };
  return { ...f, score: feedbackScore(f) };
};
const photoSet = (date: string, shape: { waist: number; hip: number; belly: number }, hue: number): Photo[] =>
  (['frente', 'direita', 'esquerda', 'costas'] as Pose[]).map((pose) => ({ id: id(), date, pose, src: silhouette(pose, shape, hue), demo: true }));
const ass = (days: number, o: Partial<Assessment>): Assessment => ({ id: id(), date: isoDay(-days), weightKg: 0, protocol: 'pollock3', folds: {}, circ: {}, ...o });
const exam = (days: number, values: Exam['values'], lab = 'Laboratório parceiro'): Exam => ({ id: id(), date: isoDay(-days), lab, values });

export function seedPatients(): Patient[] {
  n = 0; k = 0;
  const ps = fitAll([
    base({
      id: 'p1', name: 'Marina Costa', age: 31, weightKg: 68.2, goalNote: 'Perder 5 kg de gordura até março, mantendo força no treino',
      feedbackPending: true, unread: 1, nextVisit: 'Hoje, 14:00', hue: 152, email: 'marina.demo@exemplo.com', phone: '(11) 90000-0001', tags: ['World Gym', 'Retorno quinzenal'],
      chat: [{ from: 'pac', text: 'Oi! Posso trocar a tilápia do jantar por frango hoje?', at: '08:12' }],
      anamnese: anam({ objective: 'Emagrecimento com preservação de massa magra', preferences: 'Gosta de doce à tarde; prefere preparos rápidos no jantar.', aversions: ['lentilha'], cycle: 'Regular, 28 dias', trainTime: '17:00', supplements: 'Whey pós-treino' }),
      assessments: [
        ass(70, { weightKg: 72, protocol: 'pollock3', folds: { triceps: 24, suprailiaca: 26, coxa: 33 }, circ: { pescoco: 33, cintura: 79, abdomen: 88, quadril: 106, braco: 30, coxa: 60 } }),
        ass(35, { weightKg: 69.6, protocol: 'pollock3', folds: { triceps: 22, suprailiaca: 22, coxa: 30 }, circ: { pescoco: 32.5, cintura: 76, abdomen: 85, quadril: 104, braco: 29.5, coxa: 58.5 } }),
        ass(1, { weightKg: 68.2, protocol: 'pollock3', folds: { triceps: 20, suprailiaca: 19, coxa: 28 }, circ: { pescoco: 32.5, cintura: 73.5, abdomen: 82, quadril: 102.5, braco: 29.5, coxa: 57.5 } }),
      ],
      photos: [...photoSet(isoDay(-70), { waist: 40, hip: 52, belly: 14 }, 152), ...photoSet(isoDay(-35), { waist: 37, hip: 50, belly: 10 }, 152), ...photoSet(isoDay(-1), { waist: 34, hip: 48, belly: 6 }, 152)],
      exams: [exam(72, { glicemia: 94, insulina: 9, hba1c: 5.3, ct: 196, hdl: 52, ldl: 121, tg: 118, tsh: 2.1, ferritina: 18, vitd: 22, b12: 310, hb: 12.4 }), exam(8, { glicemia: 88, insulina: 6.5, ct: 181, hdl: 56, ldl: 108, tg: 92, ferritina: 34, vitd: 31, hb: 13.1 })],
      feedbacks: [
        fb(2, { hunger: 3, energy: 4, sleepH: 7, adherence: 82, comment: 'Senti falta de uma opção doce no lanche da tarde. Nos dias de descanso o jantar ficou pequeno.', photos: 4, seen: false, weightKg: 68.2 }),
        fb(9, { hunger: 2, energy: 4, adherence: 90, comment: 'Semana boa, consegui seguir quase tudo.', weightKg: 68.7, reply: 'Ótimo, Marina! Mantém o ritmo.' }),
        fb(16, { hunger: 3, energy: 3, sleepH: 6, adherence: 74, comment: 'Viagem a trabalho, difícil manter o almoço.', weightKg: 69.1, reply: 'Normal. Usa as trocas liberadas quando estiver fora.' }),
      ],
      appts: [
        { id: 'a1', date: isoDay(0), time: '14:00', type: 'retorno', title: 'Retorno quinzenal + avaliação', patientId: 'p1' },
        { id: 'a2', date: isoDay(5), time: '08:00', type: 'feedback', title: 'Feedback semanal', patientId: 'p1', repeat: 'semanal', until: isoDay(48) },
      ],
      notes: [{ at: isoDay(-35), text: 'Ferritina baixa no 1º exame: priorizar feijão + fonte de vitamina C no almoço. Reavaliar em 60 dias.' }],
    }),
    base({
      id: 'p2', name: 'Rafael Lima', sex: 'M', age: 27, heightCm: 178, weightKg: 74.5, bodyFat: 15, activity: 1.2, goal: 'ganho',
      goalNote: 'Hipertrofia: +4 kg de massa magra', target: { kcal: 2900, ptnGkg: 2, lipGkg: 1 }, plan: plan(1.6),
      weights: wts([72.2, 72.8, 73.5, 74.1, 74.4, 74.5]), adherence: adh(88, 52, 5), lastCheckinDays: 4, unread: 2,
      nextVisit: 'Sex, 10:00', hue: 210, since: 'ago. 2026', plan$: 320, stage: 'atendimento', planEnd: isoDay(6), product: 'Mensal', tags: ['World Gym'],
      activities: [{ id: 'musculacao', met: 5, min: 75, days: 5 }, { id: 'futebol', met: 7, min: 90, days: 1 }],
      anamnese: anam({ objective: 'Hipertrofia', trainDays: 5, trainTime: '06:30', wake: '05:40', supplements: 'Whey, creatina 5 g', preferences: 'Pouco tempo para cozinhar; marmitas no domingo.' }),
      assessments: [
        ass(60, { weightKg: 72.8, protocol: 'pollock7', folds: { peitoral: 8, axilar: 10, triceps: 9, subescapular: 12, abdominal: 16, suprailiaca: 12, coxa: 12 }, circ: { pescoco: 38, braco: 34, bracoC: 36.5, cintura: 79, abdomen: 81, quadril: 95, coxa: 56 } }),
        ass(4, { weightKg: 74.5, protocol: 'pollock7', folds: { peitoral: 8, axilar: 9, triceps: 9, subescapular: 12, abdominal: 15, suprailiaca: 12, coxa: 11 }, circ: { pescoco: 38.5, braco: 35, bracoC: 37.5, cintura: 79.5, abdomen: 81, quadril: 96, coxa: 57.5 } }),
      ],
      photos: [...photoSet(isoDay(-60), { waist: 38, hip: 42, belly: 6 }, 210), ...photoSet(isoDay(-4), { waist: 38, hip: 43, belly: 5 }, 210)],
      feedbacks: [fb(4, { hunger: 2, energy: 2, sleepH: 5.5, adherence: 55, comment: 'Semana corrida, pulei o café e o lanche da tarde em vários dias. Cansado no treino.', weightKg: 74.5, seen: false })],
      appts: [{ id: 'a3', date: isoDay(3), time: '10:00', type: 'consulta', title: 'Ajuste de plano (renovação)', patientId: 'p2', online: true }],
    }),
    base({
      id: 'p3', name: 'Juliana Prado', age: 42, heightCm: 160, weightKg: 79.8, bodyFat: 36, activity: 1.2,
      goalNote: 'Reduzir 8 kg e melhorar glicemia', target: { kcal: 1500, ptnGkg: 1.6, lipGkg: 0.8 }, plan: plan(0.9),
      weights: wts([83.4, 82.1, 80.9, 80.0, 79.9, 79.8]), adherence: adh(80, 74), feedbackPending: true,
      nextVisit: 'Amanhã, 09:30', hue: 330, since: 'jul. 2026', tags: ['Pré-diabetes'],
      activities: [{ id: 'caminhada', met: 3.5, min: 40, days: 3 }],
      anamnese: anam({ date: isoDay(-140), objective: 'Emagrecimento e controle glicêmico', history: 'Pré-diabetes (2025). Mãe com DM2.', meds: 'Metformina 500 mg no jantar', sleepH: 6, bowel: 'Constipação leve', cycle: 'Irregular (perimenopausa)' }),
      assessments: [
        ass(120, { weightKg: 83.4, protocol: 'durnin', folds: { biceps: 18, triceps: 30, subescapular: 32, suprailiaca: 30 }, circ: { pescoco: 35, cintura: 98, abdomen: 106, quadril: 114 } }),
        ass(12, { weightKg: 79.9, protocol: 'durnin', folds: { biceps: 16, triceps: 28, subescapular: 29, suprailiaca: 27 }, circ: { pescoco: 34.5, cintura: 94, abdomen: 102, quadril: 112 } }),
      ],
      exams: [exam(130, { glicemia: 112, insulina: 16, hba1c: 6.1, ct: 214, hdl: 44, ldl: 138, tg: 172, tsh: 3.2 }), exam(10, { glicemia: 104, insulina: 12, hba1c: 5.8, ct: 198, hdl: 47, ldl: 124, tg: 141 })],
      feedbacks: [fb(1, { hunger: 4, energy: 3, sleepH: 6, adherence: 78, comment: 'Fome forte entre 16h e 18h. Pensei em liberar uma fruta a mais?', seen: false, weightKg: 79.8 })],
      appts: [{ id: 'a4', date: isoDay(1), time: '09:30', type: 'retorno', title: 'Retorno + leitura dos exames', patientId: 'p3' }],
    }),
    base({
      id: 'p4', name: 'Bruno Teixeira', sex: 'M', age: 35, heightCm: 182, weightKg: 84, bodyFat: 18, activity: 1.2, goal: 'manutencao',
      goalNote: 'Manter peso e performance na corrida (intolerante à lactose)', target: { kcal: 2600, ptnGkg: 1.6, lipGkg: 0.9 },
      plan: plan(1.4, { 'iogurte-grego': 'tofu', cottage: 'pasta-amendoim' }), rules: rules({ forbiddenTags: ['lactose'] }),
      weights: wts([84.3, 84.1, 83.8, 84.2, 84.0, 84.0]), adherence: adh(90, 93, 3), nextVisit: '12 dez, 18:00', hue: 30, tags: ['Corredor'],
      activities: [{ id: 'corrida10', met: 9.8, min: 50, days: 4 }, { id: 'musculacao', met: 5, min: 45, days: 2 }],
      anamnese: anam({ objective: 'Performance (meia maratona em abril)', intolerances: ['lactose'], allergies: 'Nenhuma', trainTime: '06:00', supplements: 'Gel de carboidrato nos longos' }),
      assessments: [ass(30, { weightKg: 84.1, protocol: 'faulkner', folds: { triceps: 9, subescapular: 13, suprailiaca: 14, abdominal: 18 }, circ: { pescoco: 39, cintura: 84, abdomen: 86, quadril: 98 } })],
      appts: [{ id: 'a5', date: isoDay(0), time: '09:00', type: 'retorno', title: 'Retorno · composição corporal', patientId: 'p4' }, { id: 'a6', date: isoDay(11), time: '18:00', type: 'consulta', title: 'Planejamento de prova', patientId: 'p4' }],
    }),
    base({
      id: 'p5', name: 'Camila Rocha', age: 24, heightCm: 168, weightKg: 61, bodyFat: 24, goal: 'manutencao',
      goalNote: 'Vegetariana: recompor e ganhar definição', target: { kcal: 1900, ptnGkg: 1.6, lipGkg: 0.9 },
      plan: plan(1.1, { frango: 'tofu', tilapia: 'ovo', patinho: 'lentilha' }),
      rules: rules({ forbidden: ['frango', 'patinho', 'carne-moida', 'lombo', 'atum', 'salmao', 'tilapia'], forbiddenTags: ['suino', 'peixe'], maxMinutes: 30 }),
      weights: wts([61.4, 61.2, 61.5, 61.1, 61.3, 61.0]), adherence: adh(66, 54, 8), lastCheckinDays: 2, unread: 1,
      nextVisit: 'Seg, 16:00', hue: 280, since: 'out. 2026', tags: ['Vegetariana'],
      anamnese: anam({ date: isoDay(-50), objective: 'Recomposição corporal', preferences: 'Ovolactovegetariana há 6 anos. Pouco tempo: até 30 min por preparo.', aversions: ['beterraba'] }),
      exams: [exam(45, { hb: 11.6, ferritina: 12, b12: 190, vitd: 24 })],
      appts: [{ id: 'a7', date: isoDay(6), time: '16:00', type: 'retorno', title: 'Retorno + exames de ferro e B12', patientId: 'p5' }],
    }),
    base({
      id: 'p6', name: 'Diego Martins', sex: 'M', age: 46, heightCm: 175, weightKg: 96.3, bodyFat: 31, activity: 1.2,
      goalNote: 'Perder 12 kg; hipertensão controlada', target: { kcal: 2000, ptnGkg: 1.5, lipGkg: 0.8 }, plan: plan(1.2),
      weights: wts([101.2, 99.8, 98.5, 97.4, 96.6, 96.3]), adherence: adh(76, 62, 7), lastCheckinDays: 6,
      nextVisit: 'Atrasado (retorno 25 nov)', hue: 12, since: 'jun. 2026', tags: ['Hipertensão'], activities: [{ id: 'caminhada', met: 3.5, min: 45, days: 3 }],
      anamnese: anam({ date: isoDay(-170), objective: 'Emagrecimento', history: 'Hipertensão arterial (2022). Esteatose hepática grau 1 no ultrassom.', meds: 'Losartana 50 mg', alcohol: '4–6 latas de cerveja no fim de semana', sleepH: 6 }),
      assessments: [
        ass(160, { weightKg: 101.2, protocol: 'navy', circ: { pescoco: 42, cintura: 108, abdomen: 112, quadril: 110 } }),
        ass(20, { weightKg: 96.6, protocol: 'navy', circ: { pescoco: 41, cintura: 103, abdomen: 106, quadril: 107 } }),
      ],
      photos: [...photoSet(isoDay(-160), { waist: 50, hip: 50, belly: 26 }, 12), ...photoSet(isoDay(-20), { waist: 46, hip: 48, belly: 20 }, 12)],
      exams: [exam(165, { glicemia: 101, ct: 228, hdl: 38, ldl: 152, tg: 210, tgo: 38, tgp: 56, acurico: 7.6, pcr: 4.1 }), exam(25, { glicemia: 96, ct: 205, hdl: 41, ldl: 134, tg: 168, tgo: 31, tgp: 44, acurico: 7.1, pcr: 2.6 })],
      feedbacks: [fb(13, { hunger: 3, energy: 3, adherence: 64, comment: 'Fim de semana com churrasco de aniversário.', weightKg: 96.6, reply: 'Tudo bem. Vamos combinar estratégia para eventos.' })],
      appts: [{ id: 'a8', date: isoDay(2), time: '19:00', type: 'consulta', title: 'Retorno atrasado (remarcado)', patientId: 'p6', online: true }],
    }),
    base({
      id: 'p7', name: 'Larissa Mendes', age: 29, heightCm: 170, weightKg: 58.4, bodyFat: 22, activity: 1.2, goal: 'ganho',
      goalNote: 'Ganho de massa para competição de crossfit', target: { kcal: 2300, ptnGkg: 2, lipGkg: 1 }, plan: plan(1.3),
      weights: wts([56.1, 56.6, 57.0, 57.6, 58.0, 58.4]), adherence: adh(84, 91, 4), nextVisit: '15 dez, 08:00', hue: 190, tags: ['Atleta'],
      activities: [{ id: 'crossfit', met: 8, min: 75, days: 5 }],
      assessments: [ass(40, { weightKg: 57.2, protocol: 'bio', bioFat: 23.4, circ: { cintura: 66, quadril: 94, braco: 27 } }), ass(3, { weightKg: 58.4, protocol: 'bio', bioFat: 22.1, circ: { cintura: 66, quadril: 95, braco: 28 } })],
      feedbacks: [fb(3, { hunger: 2, energy: 5, sleepH: 8, adherence: 95, comment: 'Batendo as metas! Sobrou comida no café, dá pra reduzir?', weightKg: 58.4, reply: 'Reduzi a tapioca. Confere no app.' })],
      appts: [{ id: 'a9', date: isoDay(0), time: '17:30', type: 'consulta', title: 'Ajuste pré-competição', patientId: 'p7', online: true }],
    }),
    base({
      id: 'p8', name: 'Beatriz Nogueira', age: 38, heightCm: 163, weightKg: 70.5, bodyFat: 32, activity: 1.375, goalNote: 'Primeira consulta: emagrecimento e mais energia',
      target: { kcal: 1700, ptnGkg: 1.6, lipGkg: 0.8 }, plan: { ...plan(1), hidden: true, name: 'Rascunho · aguardando anamnese', version: 0, publishedAt: '—', history: [] },
      weights: [{ d: '01/dez', kg: 70.5 }], adherence: [], nextVisit: 'Hoje, 11:30', hue: 40, since: 'dez. 2026', stage: 'aguardando', planEnd: isoDay(90),
      anamneseRequested: true, water7: [], tags: ['Novo'], activities: [],
      appts: [{ id: 'a10', date: isoDay(0), time: '11:30', type: 'consulta', title: 'Primeira consulta · anamnese', patientId: 'p8' }],
    }),
  ]);
  return ps;
}

// Cada plano de exemplo "fecha a conta" com a meta calculada do paciente (como o nutri faria)
function fitAll(ps: Patient[]): Patient[] {
  for (const p of ps) for (const v of p.plan.variants) {
    v.meals = fitMeals(v.meals, targetFor(p, v.id), p.rules.freeFoods);
    for (const m of v.meals) {
      const k = sumItems(m.items).kcal;
      for (const o of m.options) {
        const f = k / Math.max(1, sumItems(o.items).kcal);
        o.items = o.items.map((it) => ({ ...it, g: p.rules.freeFoods.includes(it.foodId) || it.foodId === 'azeite' ? it.g : round5(it.g * f) }));
      }
    }
  }
  return ps;
}

// Variações base usadas no modelo de cardápio da biblioteca
export const templateVariants = () => plan(1).variants;
// Modelos extras da biblioteca (ajustam à meta de quem recebe ao aplicar)
export const extraTemplateVariants = () => ({
  hipertrofia: plan(1.6).variants,
  vegetariano: plan(1.1, { frango: 'tofu', tilapia: 'ovo', patinho: 'lentilha' }).variants,
  semLactose: plan(1.2, { 'iogurte-grego': 'tofu', cottage: 'pasta-amendoim' }).variants,
  glicemia: plan(0.9).variants,
});
