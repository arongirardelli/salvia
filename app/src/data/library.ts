// Biblioteca do nutricionista: alimentos próprios, refeições predefinidas, fórmulas e modelos de cardápio.
import type { Food } from './foods';
import { FOOD, FOODS } from './foods';
import type { Item, Variant } from '../engine';
import type { Appt } from '../clinic';
import { isoDay } from '../clinic';

export type Preset = { id: string; name: string; kind: 'refeicao' | 'receita'; fav: boolean; note: string; items: Item[]; servings?: number; steps?: string };
export type Formula = { id: string; name: string; category: 'suplemento' | 'manipulado' | 'fitoterapico'; text: string };
export type Template = { id: string; name: string; desc: string; variants: Variant[]; createdAt: string };
export type Brand = { color: string; name: string; reg: string; contact: string; footer: string; signature: string; pageBreak: boolean };
export const DEFAULT_BRAND: Brand = { color: '#4c7d53', name: 'Aron Girardelli · Nutricionista', reg: 'CRN-3 00000', contact: 'contato@salvia.app · @salvia.nutri', footer: 'Atendimento presencial na World Gym · Unidade Centro e online.', signature: 'Aron Girardelli', pageBreak: false };
// Modelos de conduta reaproveitáveis: textos de orientação e listas de exames
export type TextModel = { id: string; name: string; text: string };
export type ExamList = { id: string; name: string; items: string[] };
export type Library = { customFoods: Food[]; presets: Preset[]; formulas: Formula[]; templates: Template[]; events: Appt[]; brand?: Brand; textModels?: TextModel[]; examLists?: ExamList[] };
export const SEED_TEXT_MODELS: TextModel[] = [
  { id: 'tm-rotina', name: 'Rotina e hidratação', text: 'Mantenha os horários das refeições, mesmo com pouca fome. Leve uma garrafa de água e beba aos poucos ao longo do dia. Prefira temperos naturais (alho, cebola, ervas) ao sal pronto.' },
  { id: 'tm-fora', name: 'Comer fora de casa', text: 'No restaurante por quilo, monte o prato com metade de salada e legumes, um quarto de proteína e um quarto de arroz, feijão ou tubérculo. Evite frituras e molhos cremosos no dia a dia.' },
  { id: 'tm-livre', name: 'Refeição livre sem compensar', text: '1x na semana, em uma refeição social. Coma com atenção e sem culpa, e retome o plano na refeição seguinte, sem compensar no dia seguinte.' },
];
export const SEED_EXAM_LISTS: ExamList[] = [
  { id: 'el-metabolico', name: 'Check-up metabólico', items: ['glicemia', 'hba1c', 'insulina', 'ct', 'hdl', 'ldl', 'tg', 'tgo', 'tgp', 'creatinina', 'acurico', 'pcr'] },
  { id: 'el-micros', name: 'Ferro, vitaminas e tireoide', items: ['hb', 'ferritina', 'vitd', 'b12', 'tsh', 't4l'] },
];

// Alimentos criados pelo nutri entram na mesma base usada pelo motor
export function registerFoods(list: Food[]) {
  for (const f of list) {
    if (!FOOD[f.id]) FOODS.push(f);
    else Object.assign(FOOD[f.id], f);
    FOOD[f.id] = FOODS.find((x) => x.id === f.id)!;
  }
}

const I = (foodId: string, g: number, label?: string): Item => ({ foodId, g, ...(label ? { label } : {}) });

export function seedLibrary(templateVariants: Variant[], extra?: Record<'hipertrofia' | 'vegetariano' | 'semLactose' | 'glicemia', Variant[]>): Library {
  return {
    customFoods: [
      { id: 'u-pao-queijo-fit', name: 'Pão de queijo de tapioca (receita do consultório)', group: 'cereais', kcal: 246, cho: 34, ptn: 9.5, lip: 8, fib: 0.6, unit: 'g', measures: [{ label: 'unidade', g: 30 }], aisle: 'Padaria', tags: ['lactose', 'animal'] },
      { id: 'u-granola-casa', name: 'Granola caseira sem açúcar', group: 'cereais', kcal: 430, cho: 52, ptn: 12, lip: 19, fib: 9, unit: 'g', measures: [{ label: 'colher de sopa', g: 10 }], aisle: 'Mercearia', tags: ['oleaginosa'] },
    ],
    presets: [
      { id: 'pr1', name: 'Café proteico rápido', kind: 'refeicao', fav: true, note: 'Ovos mexidos sem óleo. Pode trocar o pão por tapioca (40 g).', items: [I('ovo', 100), I('pao-int', 50), I('mamao', 100), I('cafe', 100)] },
      { id: 'pr2', name: 'Pré-treino de bolso', kind: 'refeicao', fav: true, note: '30 a 60 min antes do treino.', items: [I('banana', 80), I('pasta-amendoim', 15), I('aveia', 15)] },
      { id: 'pr3', name: 'Lanche doce equilibrado', kind: 'refeicao', fav: false, note: 'Opção para quem sente falta de doce à tarde.', items: [I('iogurte-grego', 160), I('morango', 100), I('mel', 8), I('chia', 5)] },
      { id: 'pr4', name: 'Prato base almoço (frango)', kind: 'refeicao', fav: false, note: 'Salada à vontade antes do prato quente.', items: [I('arroz', 120), I('feijao', 86), I('frango', 120), I('brocolis', 60), I('azeite', 4)] },
    ],
    formulas: [
      { id: 'f1', name: 'Whey protein pós-treino', category: 'suplemento', text: 'Whey protein concentrado: 1 scoop (30 g) diluído em 200 ml de água, logo após o treino.' },
      { id: 'f2', name: 'Creatina monoidratada', category: 'suplemento', text: 'Creatina monoidratada: 3 a 5 g ao dia, todos os dias (inclusive sem treino), junto de uma refeição.' },
      { id: 'f3', name: 'Ômega 3 (EPA + DHA)', category: 'suplemento', text: 'Ômega 3 (concentrado, ≥ 60% EPA+DHA): 2 cápsulas de 1 g ao dia, após almoço e jantar.' },
      { id: 'f4', name: 'Vitamina D3 manipulada', category: 'manipulado', text: 'Colecalciferol (vitamina D3) 2.000 UI ______ 30 cápsulas.\nTomar 1 cápsula ao dia, junto do almoço. Reavaliar 25(OH)D em 90 dias.' },
      { id: 'f5', name: 'Magnésio dimalato', category: 'manipulado', text: 'Magnésio dimalato 300 mg ______ 60 cápsulas.\nTomar 1 cápsula à noite, 1 hora antes de dormir.' },
      { id: 'f6', name: 'Ferro quelato + vitamina C', category: 'manipulado', text: 'Ferro bisglicinato quelato 30 mg + vitamina C 200 mg ______ 60 cápsulas.\nTomar 1 cápsula em jejum ou longe de laticínios e café. Reavaliar ferritina em 60 dias.' },
    ],
    templates: [
      { id: 't1', name: 'Emagrecimento · treino e descanso', desc: '5 refeições, dia de treino e dia de descanso (−12% no descanso, de carboidrato). Ajusta à meta do paciente ao aplicar.', variants: templateVariants, createdAt: isoDay(-30) },
      ...(extra ? [
        { id: 't2', name: 'Hipertrofia · alto aporte proteico', desc: 'Proteína distribuída em 5 refeições, carboidrato concentrado perto do treino.', variants: extra.hipertrofia, createdAt: isoDay(-28) },
        { id: 't3', name: 'Vegetariano (ovolacto)', desc: 'Tofu, ovos e leguminosas no lugar das carnes, sem perder proteína por refeição.', variants: extra.vegetariano, createdAt: isoDay(-25) },
        { id: 't4', name: 'Sem lactose', desc: 'Laticínios trocados por tofu e pasta de amendoim, com atenção ao cálcio.', variants: extra.semLactose, createdAt: isoDay(-20) },
        { id: 't5', name: 'Controle glicêmico', desc: 'Carboidrato fracionado com fibras e proteína em todas as refeições.', variants: extra.glicemia, createdAt: isoDay(-14) },
      ] : []),
    ],
    brand: DEFAULT_BRAND,
    events: [
      { id: 'e1', date: isoDay(5), time: '19:00', type: 'evento', title: 'Palestra na World Gym: proteína no dia a dia', seats: 30 },
      { id: 'e2', date: isoDay(1), time: '12:00', type: 'compromisso', title: 'Bloqueio: almoço + estudo de casos' },
    ],
  };
}
