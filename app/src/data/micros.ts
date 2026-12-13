// Micronutrientes por 100 g (aprox. TACO 4ª ed. / USDA FoodData Central), para a análise contra a DRI.
// Ordem: cálcio mg, ferro mg, sódio mg, potássio mg, magnésio mg, vitamina C mg, vitamina A µg RAE, vitamina B12 µg.
// Protótipo: na versão real, cada valor vem da TACO/TBCA com a fonte registrada.
type Sex = 'F' | 'M';

export type MicroKey = 'ca' | 'fe' | 'na' | 'k' | 'mg' | 'vc' | 'va' | 'b12';
export type Micros = Record<MicroKey, number>;

export const MICRO_LABEL: Record<MicroKey, { label: string; unit: string }> = {
  ca: { label: 'Cálcio', unit: 'mg' }, fe: { label: 'Ferro', unit: 'mg' }, na: { label: 'Sódio', unit: 'mg' },
  k: { label: 'Potássio', unit: 'mg' }, mg: { label: 'Magnésio', unit: 'mg' }, vc: { label: 'Vitamina C', unit: 'mg' },
  va: { label: 'Vitamina A', unit: 'µg' }, b12: { label: 'Vitamina B12', unit: 'µg' },
};
export const MICRO_KEYS = Object.keys(MICRO_LABEL) as MicroKey[];

const T: Record<string, number[]> = {
  arroz: [4, 0.1, 1, 15, 2, 0, 0, 0], 'arroz-int': [5, 0.3, 1, 75, 59, 0, 0, 0], 'batata-doce': [17, 0.2, 9, 148, 11, 23, 709, 0],
  batata: [4, 0.2, 2, 161, 10, 4, 0, 0], mandioca: [19, 0.1, 1, 100, 27, 11, 1, 0], macarrao: [15, 1.1, 4, 44, 30, 0, 0, 0],
  'pao-frances': [16, 1.0, 648, 142, 26, 0, 0, 0], 'pao-int': [132, 2.5, 506, 160, 58, 0, 0, 0], aveia: [48, 4.4, 5, 336, 119, 0, 0, 0],
  tapioca: [6, 1.2, 1, 7, 1, 0, 0, 0], cuscuz: [2, 0.2, 247, 32, 6, 0, 0, 0], granola: [60, 3.0, 20, 400, 110, 1, 1, 0],
  quinoa: [17, 1.5, 7, 172, 64, 0, 1, 0], inhame: [12, 0.4, 0, 568, 13, 6, 0, 0],
  feijao: [27, 1.3, 2, 255, 42, 0, 0, 0], 'feijao-preto': [29, 1.5, 2, 256, 40, 0, 0, 0], lentilha: [16, 1.5, 1, 220, 22, 2, 0, 0],
  'grao-de-bico': [49, 2.9, 7, 291, 48, 1, 1, 0],
  frango: [5, 0.3, 50, 256, 28, 0, 6, 0.3], patinho: [4, 2.9, 49, 335, 23, 0, 0, 2.6], 'carne-moida': [4, 2.4, 52, 310, 20, 0, 0, 2.4],
  tilapia: [10, 0.7, 56, 380, 34, 0, 0, 1.9], salmao: [9, 0.3, 59, 384, 30, 0, 50, 3.2], ovo: [49, 1.5, 146, 126, 10, 0, 149, 1.1],
  clara: [7, 0.1, 166, 163, 11, 0, 0, 0.1], lombo: [5, 0.8, 60, 380, 27, 0, 2, 0.7], atum: [11, 1.0, 247, 237, 27, 0, 6, 2.5],
  tofu: [350, 2.7, 10, 120, 58, 0, 0, 0],
  'leite-desn': [134, 0, 51, 166, 11, 0, 61, 0.5], 'leite-int': [123, 0, 64, 133, 10, 0, 46, 0.4], iogurte: [157, 0.1, 61, 234, 15, 1, 2, 0.6],
  'iogurte-grego': [110, 0.1, 40, 160, 11, 0, 2, 0.8], minas: [579, 0.9, 31, 105, 15, 0, 150, 1.1], cottage: [83, 0.1, 315, 104, 8, 0, 37, 0.4],
  requeijao: [300, 0.1, 450, 120, 10, 0, 90, 0.5],
  banana: [8, 0.4, 0, 358, 26, 22, 3, 0], maca: [2, 0.1, 0, 75, 2, 2, 3, 0], mamao: [22, 0.2, 2, 126, 22, 82, 47, 0],
  morango: [11, 0.3, 0, 184, 9, 64, 1, 0], laranja: [22, 0.1, 0, 163, 10, 54, 11, 0], manga: [8, 0.1, 0, 138, 7, 65, 54, 0],
  melancia: [8, 0.2, 0, 104, 10, 6, 28, 0], abacaxi: [22, 0.3, 0, 131, 18, 35, 3, 0], kiwi: [24, 0.3, 0, 269, 11, 71, 4, 0],
  uva: [7, 0.2, 1, 162, 5, 2, 3, 0], abacate: [8, 0.2, 0, 206, 15, 9, 7, 0],
  alface: [28, 0.4, 3, 267, 11, 16, 166, 0], tomate: [7, 0.2, 1, 222, 8, 21, 42, 0], brocolis: [51, 0.5, 2, 117, 15, 42, 77, 0],
  cenoura: [23, 0.2, 3, 315, 11, 5, 835, 0], abobrinha: [15, 0.2, 1, 170, 19, 6, 10, 0], abobora: [8, 0.3, 0, 351, 9, 7, 426, 0],
  espinafre: [112, 0.6, 33, 336, 71, 2, 469, 0], couve: [177, 0.5, 9, 315, 35, 76, 333, 0], pepino: [10, 0.1, 0, 154, 9, 5, 5, 0],
  pimentao: [9, 0.4, 0, 211, 12, 100, 18, 0], cebola: [14, 0.2, 1, 176, 12, 5, 0, 0], alho: [14, 0.8, 5, 535, 21, 2, 0, 0],
  azeite: [0, 0.4, 0, 0, 0, 0, 0, 0], 'pasta-amendoim': [41, 1.9, 17, 649, 168, 0, 0, 0], castanha: [146, 2.3, 1, 651, 365, 0, 0, 0],
  chia: [631, 7.7, 16, 407, 335, 2, 3, 0], 'leite-coco': [16, 1.6, 15, 263, 37, 1, 0, 0], mel: [10, 0.3, 6, 99, 6, 1, 0, 0],
  chocolate70: [56, 11.9, 20, 715, 228, 0, 2, 0.3], cafe: [3, 0, 1, 70, 6, 0, 0, 0], whey: [450, 1.0, 180, 550, 90, 0, 0, 1.5],
};

export function microsOf(foodId: string): Micros | null {
  const r = T[foodId];
  if (!r) return null;
  return { ca: r[0], fe: r[1], na: r[2], k: r[3], mg: r[4], vc: r[5], va: r[6], b12: r[7] };
}

// DRI (IOM) para adultos de 19 a 50 anos. Sódio: limite de 2.000 mg (OMS), avaliado ao contrário (quanto menos, melhor).
export function dri(sex: Sex): Micros & { fib: number } {
  const m = sex === 'M';
  return { ca: 1000, fe: m ? 8 : 18, na: 2000, k: m ? 3400 : 2600, mg: m ? 400 : 310, vc: m ? 90 : 75, va: m ? 900 : 700, b12: 2.4, fib: m ? 38 : 25 };
}

export function sumMicros(items: { foodId: string; g: number }[]): Micros & { known: number; total: number } {
  const s: Micros = { ca: 0, fe: 0, na: 0, k: 0, mg: 0, vc: 0, va: 0, b12: 0 };
  let known = 0;
  for (const it of items) {
    const m = microsOf(it.foodId);
    if (!m) continue;
    known++;
    for (const k of MICRO_KEYS) s[k] += (m[k] * it.g) / 100;
  }
  return { ...s, known, total: items.length };
}

// Densidade calórica (kcal/g), com a mesma faixa usada nos guias: muito baixa < 0,6; baixa < 1,5; média até 4; alta acima.
export function densityClass(d: number): { label: string; tone: 'sage' | 'gold' | 'coral' } {
  if (d < 0.6) return { label: 'muito baixa', tone: 'sage' };
  if (d < 1.5) return { label: 'baixa', tone: 'sage' };
  if (d <= 4) return { label: 'média', tone: 'gold' };
  return { label: 'alta', tone: 'coral' };
}
