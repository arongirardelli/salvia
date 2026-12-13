// Pacientes ⇄ planilhas: reconhece as colunas de qualquer sistema (WebDiet, Dietbox, Gaia, Excel próprio),
// normaliza valores, junta linhas da mesma pessoa (histórico de peso) e evita duplicar quem já está na Sálvia.
import { radar, uid, type Patient } from '../engine';
import { isoDay, shortDate, STAGES, type Stage } from '../clinic';
import type { Table } from './sheets';

export type FieldId =
  | 'name' | 'email' | 'phone' | 'cpf' | 'sex' | 'birth' | 'age' | 'height' | 'weight' | 'fat' | 'goal'
  | 'product' | 'planEnd' | 'stage' | 'tags' | 'gym' | 'date' | 'notes';

export const FIELDS: { id: FieldId; label: string; aliases: string[] }[] = [
  { id: 'name', label: 'Nome', aliases: ['nome', 'nome completo', 'paciente', 'nome do paciente', 'cliente', 'nome do cliente', 'aluno', 'name', 'full name'] },
  { id: 'email', label: 'E-mail', aliases: ['email', 'e mail', 'correio eletronico', 'mail'] },
  { id: 'phone', label: 'Telefone', aliases: ['telefone', 'celular', 'whatsapp', 'whats', 'fone', 'tel', 'contato', 'telefone celular', 'phone', 'mobile'] },
  { id: 'cpf', label: 'CPF', aliases: ['cpf', 'documento', 'cpf do paciente'] },
  { id: 'sex', label: 'Sexo', aliases: ['sexo', 'genero', 'sexo biologico', 'sex', 'gender'] },
  { id: 'birth', label: 'Data de nascimento', aliases: ['data de nascimento', 'nascimento', 'dt nascimento', 'dt nasc', 'data nasc', 'aniversario', 'birth', 'birthday', 'date of birth'] },
  { id: 'age', label: 'Idade', aliases: ['idade', 'anos', 'age'] },
  { id: 'height', label: 'Altura (cm)', aliases: ['altura', 'altura cm', 'altura m', 'estatura', 'height'] },
  { id: 'weight', label: 'Peso (kg)', aliases: ['peso', 'peso kg', 'peso atual', 'massa corporal', 'peso corporal', 'weight'] },
  { id: 'fat', label: '% gordura', aliases: ['gordura', 'percentual de gordura', 'gordura corporal', 'gc', 'bf', 'body fat', '% gordura', 'gordura %'] },
  { id: 'goal', label: 'Objetivo', aliases: ['objetivo', 'meta', 'objetivo do paciente', 'objetivo texto', 'goal'] },
  { id: 'product', label: 'Produto', aliases: ['produto', 'plano', 'pacote', 'plano contratado', 'servico', 'modalidade'] },
  { id: 'planEnd', label: 'Fim do plano', aliases: ['fim do plano', 'vencimento', 'validade', 'data de vencimento', 'termino', 'fim', 'expira em'] },
  { id: 'stage', label: 'Etapa', aliases: ['etapa', 'status', 'situacao', 'fase'] },
  { id: 'tags', label: 'Etiquetas', aliases: ['etiquetas', 'tags', 'grupo', 'grupos', 'marcadores', 'categoria'] },
  { id: 'gym', label: 'Academia', aliases: ['academia', 'unidade', 'local', 'local de atendimento', 'clinica'] },
  { id: 'date', label: 'Data da medida', aliases: ['data', 'data da consulta', 'data da medida', 'data da avaliacao', 'data da pesagem', 'consulta', 'ultima consulta', 'date'] },
  { id: 'notes', label: 'Observações', aliases: ['observacoes', 'observacao', 'obs', 'notas', 'anotacoes', 'comentarios', 'notes'] },
];

export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[%]/g, ' % ').replace(/[^a-z0-9%]+/g, ' ').trim();
const ALIAS = new Map<string, FieldId>();
for (const f of FIELDS) for (const a of [f.label, ...f.aliases]) ALIAS.set(norm(a), f.id);

/** Qual campo da Sálvia uma coluna representa (ou null) */
export function guessField(header: string): FieldId | null {
  const n = norm(header);
  if (ALIAS.has(n)) return ALIAS.get(n)!;
  const bare = n.replace(/\b(do|da|de|paciente|cliente|atual|em|kg|cm)\b/g, ' ').replace(/\s+/g, ' ').trim();
  if (ALIAS.has(bare)) return ALIAS.get(bare)!;
  if (/\bgordura\b|% ?gc/.test(n)) return 'fat';
  if (/nasc/.test(n)) return 'birth';
  if (/e ?mail/.test(n)) return 'email';
  if (/celular|whats|telefone|fone/.test(n)) return 'phone';
  if (/^nome\b/.test(n)) return 'name';
  return null;
}
export const headerScore = (cells: string[]) => new Set(cells.map(guessField).filter(Boolean)).size;

/* ---------- valores ---------- */
export function num(s: string): number | undefined {
  const m = s.replace(/\s/g, '').match(/-?[\d.,]+/);
  if (!m) return undefined;
  let t = m[0];
  if (t.includes(',') && t.includes('.')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else t = t.replace(',', '.');
  const v = Number(t);
  return Number.isFinite(v) ? v : undefined;
}
export function date(s: string): string | undefined {
  const t = s.trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (m) { let y = Number(m[3]); if (y < 100) y += y > Number(String(new Date().getFullYear()).slice(2)) ? 1900 : 2000; return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
  if (/^\d{5}(\.\d+)?$/.test(t)) return new Date(Math.round((Number(t) - 25569) * 86400000)).toISOString().slice(0, 10); // série do Excel
  return undefined;
}
const validDate = (iso?: string) => !!iso && !Number.isNaN(new Date(`${iso}T12:00:00`).getTime()) && Number(iso.slice(5, 7)) <= 12 && Number(iso.slice(8, 10)) <= 31;
const ageFrom = (birth: string) => { const b = new Date(`${birth}T12:00:00`), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a; };
const digits = (s: string) => s.replace(/\D/g, '');
// Telefone no padrão brasileiro para guardar: (11) 98765-4321
export const phoneBR = (d: string) => { const x = d.replace(/^55(?=\d{10,11}$)/, ''); return x.length === 11 ? `(${x.slice(0, 2)}) ${x.slice(2, 7)}-${x.slice(7)}` : x.length === 10 ? `(${x.slice(0, 2)}) ${x.slice(2, 6)}-${x.slice(6)}` : d; };
const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s|-)(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/\b(Da|De|Do|Das|Dos|E)\b/g, (w) => w.toLowerCase());
export function goalOf(s: string): Patient['goal'] | undefined {
  const n = norm(s);
  if (!n) return undefined;
  if (/(perd|emagrec|reduc|gordura|secar|defini|cutting|deficit)/.test(n)) return 'perda';
  if (/(ganh|hipertrof|massa|bulking|aument|superavit)/.test(n)) return 'ganho';
  if (/(manut|saude|qualidade|reeduca|equilib|performance|desempenho)/.test(n)) return 'manutencao';
  return undefined;
}
function stageOf(s: string): Stage | undefined {
  const n = norm(s);
  return STAGES.find((x) => norm(x.label) === n || x.id === n)?.id
    ?? (/aguard|pendente|novo/.test(n) ? 'aguardando' : /pronto/.test(n) ? 'pronto' : /atendim|ativo/.test(n) ? 'atendimento' : /acompanh/.test(n) ? 'acompanhamento' : undefined);
}

/* ---------- linhas → rascunhos de paciente ---------- */
export type Mapping = (FieldId | 'ignore' | 'note')[];
export type Draft = {
  key: string; rows: number[]; name: string; email: string; phone: string; cpf: string;
  sex?: 'F' | 'M'; birth?: string; age?: number; heightCm?: number; weightKg?: number; bodyFat?: number;
  goal?: Patient['goal']; goalNote?: string; product?: string; planEnd?: string; stage?: Stage; tags: string[]; gym?: string;
  weights: { date: string; kg: number }[]; notes: string[]; extras: string[];
  issues: string[]; warnings: string[]; match?: string; matchBy?: string;
};

// Colunas calculadas que a própria Sálvia exporta: não voltam como nota na reimportação
const COMPUTED = new Set(['risco de abandono', 'avaliacoes exames feedbacks', 'paciente desde'].map(norm));
export const autoMapping = (t: Table): Mapping => {
  const used = new Set<FieldId>();
  return t.headers.map((h) => { if (COMPUTED.has(norm(h))) return 'ignore'; const f = guessField(h); if (!f || used.has(f)) return 'note'; used.add(f); return f; });
};

const keysOf = (d: Pick<Draft, 'cpf' | 'email' | 'phone' | 'name'>) => [
  d.cpf.length === 11 ? `cpf:${d.cpf}` : '',
  d.email ? `email:${d.email}` : '',
  d.phone.length >= 10 ? `tel:${d.phone.slice(-9)}` : '',
  d.name ? `nome:${norm(d.name)}` : '',
].filter(Boolean);

export function buildDrafts(t: Table, map: Mapping, existing: Patient[]): Draft[] {
  const drafts: Draft[] = [];
  const index = new Map<string, Draft>();
  t.rows.forEach((row, ri) => {
    const v = (f: FieldId) => { const i = map.indexOf(f); return i >= 0 ? (row[i] ?? '').trim() : ''; };
    const d: Draft = {
      key: '', rows: [ri], name: titleCase(v('name').replace(/\s+/g, ' ')), email: v('email').toLowerCase().replace(/\s/g, ''), phone: digits(v('phone')), cpf: digits(v('cpf')),
      tags: v('tags') ? v('tags').split(/[;,|]/).map((x) => x.trim()).filter(Boolean) : [], weights: [], notes: [], extras: [], issues: [], warnings: [],
    };
    const sx = norm(v('sex'));
    if (sx) d.sex = /^(f|fem|feminino|mulher|female|w)/.test(sx) ? 'F' : /^(m|masc|masculino|homem|male)/.test(sx) ? 'M' : undefined;
    const b = date(v('birth')); if (validDate(b)) { d.birth = b; d.age = ageFrom(b!); }
    const age = num(v('age')); if (age && !d.age) d.age = Math.round(age);
    let h = num(v('height')); if (h) { if (h < 3) h *= 100; d.heightCm = Math.round(h); }
    const w = num(v('weight')); if (w) d.weightKg = Math.round(w * 10) / 10;
    const fat = num(v('fat')); if (fat !== undefined) d.bodyFat = fat < 1 ? Math.round(fat * 1000) / 10 : fat;
    if (v('goal')) { d.goal = goalOf(v('goal')); d.goalNote = v('goal'); }
    if (v('product')) d.product = v('product');
    const pe = date(v('planEnd')); if (validDate(pe)) d.planEnd = pe;
    if (v('stage')) d.stage = stageOf(v('stage'));
    if (v('gym')) d.gym = v('gym');
    const md = date(v('date'));
    if (d.weightKg) d.weights.push({ date: validDate(md) ? md! : '', kg: d.weightKg });
    if (v('notes')) d.notes.push(v('notes'));
    map.forEach((m, i) => { if (m === 'note' && row[i]?.trim()) d.extras.push(`${t.headers[i]}: ${row[i].trim()}`); });

    // mesma pessoa em várias linhas (ex.: uma linha por consulta) vira um paciente com histórico
    const ks = keysOf(d);
    const same = ks.map((k) => index.get(k)).find((x) => x && !conflict(x, d));
    if (same) { merge(same, d); keysOf(same).forEach((k) => index.set(k, same)); return; }
    ks.forEach((k) => index.set(k, d));
    drafts.push(d);
  });

  const byKey = new Map<string, Patient>();
  for (const p of existing) keysOf({ cpf: digits(p.cpf ?? ''), email: p.email.toLowerCase(), phone: digits(p.phone), name: p.name }).forEach((k) => byKey.set(k, p));
  for (const d of drafts) {
    d.weights.sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
    const last = d.weights[d.weights.length - 1]; if (last) d.weightKg = last.kg;
    d.key = keysOf(d)[0] ?? `linha:${d.rows[0]}`;
    if (!d.name) d.issues.push('Sem nome');
    else if (d.name.split(' ').length < 2) d.warnings.push('Só o primeiro nome');
    if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) d.warnings.push('E-mail inválido');
    if (d.cpf && d.cpf.length !== 11) d.warnings.push('CPF incompleto');
    if (!d.weightKg) d.warnings.push('Sem peso');
    if (!d.sex) d.warnings.push('Sem sexo');
    if (d.weightKg && (d.weightKg < 25 || d.weightKg > 350)) d.warnings.push('Peso fora do comum');
    const hit = keysOf(d).map((k) => [k, byKey.get(k)] as const).find(([, p]) => p && !conflict({ email: p.email.toLowerCase(), cpf: digits(p.cpf ?? '') }, d));
    if (hit) { d.match = hit[1]!.id; d.matchBy = hit[0].split(':')[0] === 'tel' ? 'telefone' : hit[0].split(':')[0] === 'nome' ? 'nome' : hit[0].split(':')[0].toUpperCase().replace('EMAIL', 'e-mail'); }
  }
  return drafts;
}

// Homônimos: mesmo nome, mas e-mail ou CPF diferentes, são pessoas diferentes
const conflict = (a: { email: string; cpf: string }, b: { email: string; cpf: string }) => (!!a.email && !!b.email && a.email !== b.email) || (!!a.cpf && !!b.cpf && a.cpf !== b.cpf);

function merge(a: Draft, b: Draft) {
  a.rows.push(...b.rows);
  for (const k of ['email', 'phone', 'cpf', 'name'] as const) if (!a[k] && b[k]) a[k] = b[k];
  for (const k of ['sex', 'birth', 'age', 'heightCm', 'bodyFat', 'goal', 'goalNote', 'product', 'planEnd', 'stage', 'gym'] as const) if (b[k] !== undefined) (a as Record<string, unknown>)[k] = b[k];
  a.tags = [...new Set([...a.tags, ...b.tags])];
  for (const w of b.weights) if (!a.weights.some((x) => x.date === w.date && x.kg === w.kg)) a.weights.push(w);
  a.notes.push(...b.notes.filter((n) => !a.notes.includes(n)));
  a.extras.push(...b.extras.filter((n) => !a.extras.includes(n)));
}

/* ---------- rascunho → paciente da Sálvia ---------- */
const GOAL_TXT = { perda: 'Perda de gordura', ganho: 'Hipertrofia', manutencao: 'Manutenção' };
const wEntry = (w: { date: string; kg: number }) => ({ d: shortDate(w.date || isoDay(0)), kg: w.kg });

export function toPatient(d: Draft, source: string): Patient {
  const goal = d.goal ?? 'manutencao', sex = d.sex ?? 'F', kg = d.weightKg ?? 0;
  const kcal = goal === 'perda' ? 1600 : goal === 'ganho' ? 2400 : 2000;
  const end = d.planEnd ?? isoDay(30);
  const notes = [
    ...d.notes.map((text) => ({ at: isoDay(0), text })),
    ...(d.extras.length ? [{ at: isoDay(0), text: `Dados importados de ${source}: ${d.extras.join(' · ')}` }] : []),
  ];
  return {
    id: `p${uid()}`, name: d.name, sex, age: d.age ?? 30, heightCm: d.heightCm ?? (sex === 'F' ? 162 : 175), weightKg: kg, bodyFat: d.bodyFat ?? (sex === 'F' ? 30 : 20),
    activity: 1.375, goal, goalNote: d.goalNote || GOAL_TXT[goal], target: { kcal, ptnGkg: goal === 'ganho' ? 2 : 1.6, lipGkg: 0.8 },
    plan: { variants: [{ id: 'treino', name: 'Plano diário', days: [0, 1, 2, 3, 4, 5, 6], meals: [] }], version: 0, publishedAt: '—', pending: [], history: [], waterL: kg ? Math.round(kg * 0.35) / 10 : 2.5,
      notes: '', name: 'Plano alimentar', hidden: true, freeMeal: '', supplements: '', footer: '', mode: 'alimentos', portions: {} },
    rules: { kcalMargin: 10, macroMargin: 15, freeFoods: ['alface', 'tomate', 'pepino', 'cebola', 'alho', 'cafe'], freeOilG: 4, forbidden: [], forbiddenTags: [], swapGroups: ['cereais', 'proteinas', 'frutas', 'laticinios', 'leguminosas', 'gorduras', 'hortalicas'], recipes: true, maxMinutes: 60, recipeSwaps: true, outsideKcal: 50 },
    weights: d.weights.map(wEntry), adherence: [], lastCheckinDays: 0, nextVisit: 'A agendar', feedbackPending: false, unread: 0,
    hue: Math.floor(Math.random() * 360), since: new Date().toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', ''), gym: d.gym ?? 'Consultório', plan$: 0,
    checks: {}, chat: [], stage: d.stage ?? 'pronto', planEnd: end, tags: [...new Set(d.tags)], email: d.email, phone: phoneBR(d.phone), product: d.product ?? 'A definir',
    cpf: d.cpf || undefined, birth: d.birth, assessments: [], photos: [], exams: [], feedbacks: [], appts: [], notes, water7: [], activities: [],
  };
}

/** Atualiza quem já existe: preenche o que estava vazio, troca o que mudou e soma pesagens novas */
export function applyUpdate(p: Patient, d: Draft, source: string) {
  if (d.email) p.email = d.email;
  if (d.phone && digits(p.phone) !== d.phone) p.phone = phoneBR(d.phone);
  if (d.cpf) p.cpf = d.cpf;
  if (d.sex) p.sex = d.sex;
  if (d.birth) p.birth = d.birth;
  if (d.age) p.age = d.age;
  if (d.heightCm) p.heightCm = d.heightCm;
  if (d.bodyFat !== undefined) p.bodyFat = d.bodyFat;
  if (d.goal) p.goal = d.goal;
  if (d.goalNote) p.goalNote = d.goalNote;
  if (d.product) p.product = d.product;
  if (d.planEnd) p.planEnd = d.planEnd;
  if (d.gym) p.gym = d.gym;
  p.tags = [...new Set([...p.tags, ...d.tags])];
  for (const w of d.weights) { const e = wEntry(w); if (!p.weights.some((x) => x.d === e.d && x.kg === e.kg)) p.weights.push(e); }
  if (d.weightKg) p.weightKg = d.weightKg;
  for (const text of d.notes) if (!p.notes.some((n) => n.text === text)) p.notes.unshift({ at: isoDay(0), text });
  if (d.extras.length) p.notes.unshift({ at: isoDay(0), text: `Dados atualizados de ${source}: ${d.extras.join(' · ')}` });
}

/* ---------- exportação ---------- */
const br = (iso?: string) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split('-').reverse().join('/') : '');
const stageLabel = (s: Stage) => STAGES.find((x) => x.id === s)?.label ?? s;
export const EXPORT_COLS: { id: string; label: string; on: boolean; get: (p: Patient) => string | number }[] = [
  { id: 'name', label: 'Nome', on: true, get: (p) => p.name },
  { id: 'email', label: 'E-mail', on: true, get: (p) => p.email },
  { id: 'phone', label: 'Telefone', on: true, get: (p) => p.phone },
  { id: 'cpf', label: 'CPF', on: false, get: (p) => p.cpf ?? '' },
  { id: 'sex', label: 'Sexo', on: true, get: (p) => (p.sex === 'F' ? 'Feminino' : 'Masculino') },
  { id: 'birth', label: 'Data de nascimento', on: false, get: (p) => br(p.birth) },
  { id: 'age', label: 'Idade', on: true, get: (p) => p.age },
  { id: 'height', label: 'Altura (cm)', on: true, get: (p) => p.heightCm },
  { id: 'weight', label: 'Peso (kg)', on: true, get: (p) => p.weightKg },
  { id: 'fat', label: '% gordura', on: true, get: (p) => p.bodyFat },
  { id: 'goal', label: 'Objetivo', on: true, get: (p) => GOAL_TXT[p.goal] },
  { id: 'goalNote', label: 'Objetivo nas palavras do paciente', on: false, get: (p) => p.goalNote },
  { id: 'stage', label: 'Etapa', on: true, get: (p) => stageLabel(p.stage) },
  { id: 'product', label: 'Produto', on: true, get: (p) => p.product },
  { id: 'planEnd', label: 'Fim do plano', on: true, get: (p) => br(p.planEnd) },
  { id: 'gym', label: 'Academia', on: false, get: (p) => p.gym },
  { id: 'tags', label: 'Etiquetas', on: true, get: (p) => p.tags.join('; ') },
  { id: 'since', label: 'Paciente desde', on: false, get: (p) => p.since },
  { id: 'risk', label: 'Risco de abandono', on: false, get: (p) => { const r = radar(p); return r.level === 'alto' ? 'Alto' : r.level === 'medio' ? 'Médio' : 'Baixo'; } },
  { id: 'counts', label: 'Avaliações / exames / feedbacks', on: false, get: (p) => `${p.assessments.length} / ${p.exams.length} / ${p.feedbacks.length}` },
];

// Modelo para quem vai migrar: as colunas que a Sálvia entende, com uma linha de exemplo
export const TEMPLATE_HEADERS = ['Nome', 'E-mail', 'Telefone', 'CPF', 'Sexo', 'Data de nascimento', 'Altura (cm)', 'Peso (kg)', '% gordura', 'Objetivo', 'Produto', 'Fim do plano', 'Etiquetas', 'Data da medida', 'Observações'];
export const TEMPLATE_ROWS = [
  ['Maria Exemplo Silva', 'maria@exemplo.com', '(11) 98888-7777', '', 'Feminino', '15/03/1990', '165', '72,4', '31', 'Perda de gordura', 'Trimestral', '30/03/2027', 'Academia; Manhã', '01/12/2026', 'Apague esta linha antes de importar'],
];

export const newId = uid;
