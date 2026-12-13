// Base de alimentos da demo. Valores por 100 g (ou 100 ml), baseados na TACO/USDA (aprox.).
// Antes de produção: importar a TACO 4ª ed. completa + TBCA com a fonte de cada valor.

export type Group =
  | 'cereais' | 'leguminosas' | 'proteinas' | 'laticinios'
  | 'frutas' | 'hortalicas' | 'gorduras' | 'outros' | 'suplementos';

export const GROUP_LABEL: Record<Group, string> = {
  cereais: 'Cereais, pães e tubérculos',
  leguminosas: 'Leguminosas',
  proteinas: 'Carnes, peixes e ovos',
  laticinios: 'Leite e derivados',
  frutas: 'Frutas',
  hortalicas: 'Hortaliças',
  gorduras: 'Óleos, gorduras e oleaginosas',
  outros: 'Açúcares e outros',
  suplementos: 'Suplementos',
};

// Macro "âncora" usado para calcular equivalentes dentro de cada grupo
export const GROUP_ANCHOR: Record<Group, 'cho' | 'ptn' | 'lip' | 'kcal'> = {
  cereais: 'cho', leguminosas: 'kcal', proteinas: 'ptn', laticinios: 'ptn',
  frutas: 'cho', hortalicas: 'kcal', gorduras: 'lip', outros: 'kcal', suplementos: 'ptn',
};

export type Measure = { label: string; g: number };
export type Food = {
  id: string; name: string; group: Group;
  kcal: number; cho: number; ptn: number; lip: number; fib: number;
  unit?: 'g' | 'ml';
  measures: Measure[];
  tags?: Array<'lactose' | 'gluten' | 'animal' | 'peixe' | 'oleaginosa' | 'suino'>;
  aisle: 'Hortifrúti' | 'Açougue e peixaria' | 'Laticínios e ovos' | 'Mercearia' | 'Padaria';
};

const f = (
  id: string, name: string, group: Group, kcal: number, cho: number, ptn: number, lip: number, fib: number,
  measures: Measure[], aisle: Food['aisle'], tags: Food['tags'] = [], unit: Food['unit'] = 'g',
): Food => ({ id, name, group, kcal, cho, ptn, lip, fib, measures, aisle, tags, unit });

export const FOODS: Food[] = [
  // Cereais, pães e tubérculos
  f('arroz', 'Arroz branco cozido', 'cereais', 128, 28.1, 2.5, 0.2, 1.6, [{ label: 'colher de sopa cheia', g: 25 }, { label: 'escumadeira', g: 90 }], 'Mercearia'),
  f('arroz-int', 'Arroz integral cozido', 'cereais', 124, 25.8, 2.6, 1.0, 2.7, [{ label: 'colher de sopa cheia', g: 25 }, { label: 'escumadeira', g: 90 }], 'Mercearia'),
  f('batata-doce', 'Batata-doce cozida', 'cereais', 77, 18.4, 0.6, 0.1, 2.2, [{ label: 'fatia média', g: 40 }, { label: 'unidade média', g: 150 }], 'Hortifrúti'),
  f('batata', 'Batata inglesa cozida', 'cereais', 52, 11.9, 1.2, 0.0, 1.3, [{ label: 'unidade média', g: 140 }], 'Hortifrúti'),
  f('mandioca', 'Mandioca cozida', 'cereais', 125, 30.1, 0.6, 0.3, 1.6, [{ label: 'pedaço médio', g: 70 }], 'Hortifrúti'),
  f('macarrao', 'Macarrão integral cozido', 'cereais', 149, 30.0, 5.9, 1.0, 4.0, [{ label: 'pegador', g: 110 }], 'Mercearia', ['gluten']),
  f('pao-frances', 'Pão francês', 'cereais', 300, 58.6, 8.0, 3.1, 2.3, [{ label: 'unidade', g: 50 }], 'Padaria', ['gluten']),
  f('pao-int', 'Pão de forma integral', 'cereais', 253, 49.9, 9.4, 3.7, 6.9, [{ label: 'fatia', g: 25 }], 'Padaria', ['gluten']),
  f('aveia', 'Aveia em flocos', 'cereais', 394, 66.6, 13.9, 8.5, 9.1, [{ label: 'colher de sopa', g: 15 }], 'Mercearia', ['gluten']),
  f('tapioca', 'Tapioca (goma hidratada)', 'cereais', 240, 59.0, 0.0, 0.0, 0.6, [{ label: 'colher de sopa', g: 15 }], 'Mercearia'),
  f('cuscuz', 'Cuscuz de milho cozido', 'cereais', 113, 25.3, 2.2, 0.7, 2.1, [{ label: 'fatia média', g: 100 }], 'Mercearia'),
  f('granola', 'Granola sem açúcar', 'cereais', 421, 65.0, 10.0, 13.0, 7.0, [{ label: 'colher de sopa', g: 12 }], 'Mercearia', ['gluten', 'oleaginosa']),
  f('quinoa', 'Quinoa cozida', 'cereais', 120, 21.3, 4.4, 1.9, 2.8, [{ label: 'colher de sopa cheia', g: 25 }], 'Mercearia'),
  f('inhame', 'Inhame cozido', 'cereais', 97, 23.2, 2.1, 0.2, 1.7, [{ label: 'unidade média', g: 100 }], 'Hortifrúti'),

  // Leguminosas
  f('feijao', 'Feijão carioca cozido', 'leguminosas', 76, 13.6, 4.8, 0.5, 8.5, [{ label: 'concha média', g: 86 }], 'Mercearia'),
  f('feijao-preto', 'Feijão preto cozido', 'leguminosas', 77, 14.0, 4.5, 0.5, 8.4, [{ label: 'concha média', g: 86 }], 'Mercearia'),
  f('lentilha', 'Lentilha cozida', 'leguminosas', 93, 16.3, 6.3, 0.5, 7.9, [{ label: 'concha média', g: 90 }], 'Mercearia'),
  f('grao-de-bico', 'Grão-de-bico cozido', 'leguminosas', 164, 27.4, 8.9, 2.6, 7.6, [{ label: 'colher de sopa', g: 22 }], 'Mercearia'),

  // Carnes, peixes e ovos
  f('frango', 'Peito de frango grelhado', 'proteinas', 159, 0, 32.0, 2.5, 0, [{ label: 'filé médio', g: 100 }], 'Açougue e peixaria', ['animal']),
  f('patinho', 'Patinho grelhado', 'proteinas', 219, 0, 35.9, 7.3, 0, [{ label: 'bife médio', g: 100 }], 'Açougue e peixaria', ['animal']),
  f('carne-moida', 'Patinho moído refogado', 'proteinas', 205, 0, 26.7, 11.0, 0, [{ label: 'colher de sopa', g: 25 }], 'Açougue e peixaria', ['animal']),
  f('tilapia', 'Filé de tilápia grelhado', 'proteinas', 128, 0, 26.2, 2.7, 0, [{ label: 'filé médio', g: 120 }], 'Açougue e peixaria', ['animal', 'peixe']),
  f('salmao', 'Salmão grelhado', 'proteinas', 229, 0, 26.1, 14.0, 0, [{ label: 'posta média', g: 130 }], 'Açougue e peixaria', ['animal', 'peixe']),
  f('ovo', 'Ovo de galinha cozido', 'proteinas', 146, 0.6, 13.3, 9.5, 0, [{ label: 'unidade', g: 50 }], 'Laticínios e ovos', ['animal']),
  f('clara', 'Clara de ovo cozida', 'proteinas', 52, 0.7, 11.0, 0.2, 0, [{ label: 'unidade', g: 33 }], 'Laticínios e ovos', ['animal']),
  f('lombo', 'Lombo suíno assado', 'proteinas', 210, 0, 35.7, 6.4, 0, [{ label: 'fatia média', g: 80 }], 'Açougue e peixaria', ['animal', 'suino']),
  f('atum', 'Atum em água (lata)', 'proteinas', 116, 0, 25.5, 0.8, 0, [{ label: 'lata drenada', g: 120 }], 'Mercearia', ['animal', 'peixe']),
  f('tofu', 'Tofu firme', 'proteinas', 76, 1.9, 8.0, 4.8, 0.3, [{ label: 'fatia', g: 50 }], 'Hortifrúti'),

  // Leite e derivados
  f('leite-desn', 'Leite desnatado', 'laticinios', 35, 4.9, 3.4, 0.2, 0, [{ label: 'copo americano', g: 190 }], 'Laticínios e ovos', ['lactose', 'animal'], 'ml'),
  f('leite-int', 'Leite integral', 'laticinios', 61, 4.6, 2.9, 3.2, 0, [{ label: 'copo americano', g: 190 }], 'Laticínios e ovos', ['lactose', 'animal'], 'ml'),
  f('iogurte', 'Iogurte natural desnatado', 'laticinios', 41, 5.8, 3.8, 0.3, 0, [{ label: 'pote', g: 170 }], 'Laticínios e ovos', ['lactose', 'animal']),
  f('iogurte-grego', 'Iogurte proteico natural', 'laticinios', 63, 4.0, 10.0, 0.4, 0, [{ label: 'pote', g: 160 }], 'Laticínios e ovos', ['lactose', 'animal']),
  f('minas', 'Queijo minas frescal', 'laticinios', 264, 3.2, 17.4, 20.2, 0, [{ label: 'fatia média', g: 30 }], 'Laticínios e ovos', ['lactose', 'animal']),
  f('cottage', 'Queijo cottage', 'laticinios', 98, 3.4, 11.1, 4.3, 0, [{ label: 'colher de sopa', g: 25 }], 'Laticínios e ovos', ['lactose', 'animal']),
  f('requeijao', 'Requeijão light', 'laticinios', 182, 3.4, 11.0, 14.0, 0, [{ label: 'colher de sopa', g: 15 }], 'Laticínios e ovos', ['lactose', 'animal']),

  // Frutas
  f('banana', 'Banana prata', 'frutas', 98, 26.0, 1.3, 0.1, 2.0, [{ label: 'unidade média', g: 70 }], 'Hortifrúti'),
  f('maca', 'Maçã fuji', 'frutas', 56, 15.2, 0.3, 0.0, 1.3, [{ label: 'unidade média', g: 130 }], 'Hortifrúti'),
  f('mamao', 'Mamão papaia', 'frutas', 40, 10.4, 0.5, 0.1, 1.0, [{ label: 'fatia média', g: 100 }, { label: 'metade de unidade', g: 150 }], 'Hortifrúti'),
  f('morango', 'Morango', 'frutas', 30, 6.8, 0.9, 0.3, 1.7, [{ label: 'unidade', g: 12 }], 'Hortifrúti'),
  f('laranja', 'Laranja pera', 'frutas', 37, 8.9, 1.0, 0.1, 0.8, [{ label: 'unidade média', g: 140 }], 'Hortifrúti'),
  f('manga', 'Manga palmer', 'frutas', 72, 19.4, 0.4, 0.2, 1.6, [{ label: 'fatia média', g: 80 }], 'Hortifrúti'),
  f('melancia', 'Melancia', 'frutas', 33, 8.1, 0.9, 0.0, 0.1, [{ label: 'fatia média', g: 200 }], 'Hortifrúti'),
  f('abacaxi', 'Abacaxi', 'frutas', 48, 12.3, 0.9, 0.1, 1.0, [{ label: 'fatia média', g: 75 }], 'Hortifrúti'),
  f('kiwi', 'Kiwi', 'frutas', 51, 11.5, 1.3, 0.6, 2.7, [{ label: 'unidade', g: 70 }], 'Hortifrúti'),
  f('uva', 'Uva', 'frutas', 53, 13.6, 0.7, 0.2, 0.9, [{ label: 'cacho pequeno', g: 100 }], 'Hortifrúti'),
  f('abacate', 'Abacate', 'gorduras', 96, 6.0, 1.2, 8.4, 6.3, [{ label: 'colher de sopa', g: 40 }], 'Hortifrúti'),

  // Hortaliças
  f('alface', 'Alface', 'hortalicas', 11, 1.7, 1.3, 0.2, 1.8, [{ label: 'prato raso', g: 40 }], 'Hortifrúti'),
  f('tomate', 'Tomate', 'hortalicas', 15, 3.1, 1.1, 0.2, 1.2, [{ label: 'unidade média', g: 100 }], 'Hortifrúti'),
  f('brocolis', 'Brócolis cozido', 'hortalicas', 25, 4.4, 2.1, 0.5, 3.4, [{ label: 'ramo médio', g: 30 }], 'Hortifrúti'),
  f('cenoura', 'Cenoura crua', 'hortalicas', 34, 7.7, 1.3, 0.2, 3.2, [{ label: 'colher de sopa ralada', g: 12 }], 'Hortifrúti'),
  f('abobrinha', 'Abobrinha cozida', 'hortalicas', 15, 3.0, 1.1, 0.2, 1.6, [{ label: 'colher de sopa', g: 30 }], 'Hortifrúti'),
  f('abobora', 'Abóbora cabotiá cozida', 'hortalicas', 48, 10.8, 1.4, 0.7, 2.5, [{ label: 'colher de sopa', g: 35 }], 'Hortifrúti'),
  f('espinafre', 'Espinafre refogado', 'hortalicas', 67, 4.2, 2.7, 5.4, 2.5, [{ label: 'colher de sopa', g: 25 }], 'Hortifrúti'),
  f('couve', 'Couve refogada', 'hortalicas', 90, 8.7, 1.7, 6.6, 5.7, [{ label: 'colher de sopa', g: 20 }], 'Hortifrúti'),
  f('pepino', 'Pepino', 'hortalicas', 10, 2.0, 0.9, 0.0, 1.1, [{ label: 'unidade média', g: 120 }], 'Hortifrúti'),
  f('pimentao', 'Pimentão', 'hortalicas', 21, 4.9, 1.1, 0.2, 2.6, [{ label: 'unidade média', g: 120 }], 'Hortifrúti'),
  f('cebola', 'Cebola', 'hortalicas', 39, 8.9, 1.7, 0.1, 2.2, [{ label: 'unidade média', g: 80 }], 'Hortifrúti'),
  f('alho', 'Alho', 'hortalicas', 113, 23.9, 7.0, 0.2, 4.3, [{ label: 'dente', g: 4 }], 'Hortifrúti'),

  // Óleos, gorduras e oleaginosas
  f('azeite', 'Azeite de oliva extravirgem', 'gorduras', 884, 0, 0, 100, 0, [{ label: 'colher de chá', g: 4 }, { label: 'colher de sopa', g: 8 }], 'Mercearia', [], 'ml'),
  f('pasta-amendoim', 'Pasta de amendoim integral', 'gorduras', 606, 20.0, 25.0, 50.0, 6.0, [{ label: 'colher de sopa', g: 15 }], 'Mercearia', ['oleaginosa']),
  f('castanha', 'Castanha-do-pará', 'gorduras', 643, 15.1, 14.5, 63.5, 7.9, [{ label: 'unidade', g: 4 }], 'Mercearia', ['oleaginosa']),
  f('chia', 'Chia', 'gorduras', 486, 42.0, 16.5, 30.7, 34.4, [{ label: 'colher de sopa', g: 10 }], 'Mercearia'),
  f('leite-coco', 'Leite de coco', 'gorduras', 166, 2.2, 1.0, 18.4, 0.7, [{ label: 'colher de sopa', g: 15 }], 'Mercearia', [], 'ml'),

  // Outros e suplementos
  f('mel', 'Mel', 'outros', 309, 84.0, 0, 0, 0, [{ label: 'colher de sopa', g: 15 }], 'Mercearia'),
  f('chocolate70', 'Chocolate 70% cacau', 'outros', 598, 46.0, 7.8, 42.6, 10.9, [{ label: 'quadradinho', g: 5 }], 'Mercearia', ['lactose']),
  f('cafe', 'Café coado sem açúcar', 'outros', 2, 0.4, 0.1, 0, 0, [{ label: 'xícara', g: 50 }], 'Mercearia', [], 'ml'),
  f('whey', 'Whey protein concentrado', 'suplementos', 400, 6.7, 80.0, 6.7, 0, [{ label: 'scoop', g: 30 }], 'Mercearia', ['lactose', 'animal']),
];

export const FOOD: Record<string, Food> = Object.fromEntries(FOODS.map((x) => [x.id, x]));
