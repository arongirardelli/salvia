import type { Patient } from '../engine';

// Conteúdo da ajuda "?" de cada seção da ficha e quem vê o quê no app do paciente.
export type Seen = { label: string; tone: 'app' | 'private' | 'mixed' };

export const HELP: Record<string, { what: string; basis: string[]; tip?: string }> = {
  geral: {
    what: 'O resumo do caso: meta, adesão, peso, entregas do atendimento, risco de abandono, notas e consultas.',
    basis: [
      'O risco de abandono soma sinais objetivos: queda e média da adesão, dias sem registro no app, peso estável, feedback baixo ou sem resposta, mensagens não lidas e plano perto do fim.',
      'As entregas mostram o que já foi feito neste atendimento e o que falta.',
    ],
    tip: 'Use "Registrar consulta anterior" para trazer o histórico de quem já atendia em outro lugar.',
  },
  anamnese: {
    what: 'Objetivo, histórico clínico, rotina, sono, intestino, intolerâncias e aversões.',
    basis: ['Intolerâncias e aversões viram regras do plano e do Sazonal Chef com um clique.', 'Pode ser preenchida na consulta ou enviada para o paciente responder pelo app antes.'],
  },
  avaliacoes: {
    what: 'Peso, dobras, circunferências e composição corporal por avaliação, com a evolução entre elas.',
    basis: [
      'Protocolos: Jackson & Pollock 3 e 7 dobras, Durnin & Womersley (densidade convertida em % de gordura por Siri), Faulkner, Marinha dos EUA por circunferências ou o valor da bioimpedância.',
      'Cintura com faixas da OMS por sexo, cintura/estatura (Ashwell: 0,5 e 0,6) e cintura/quadril (0,90 homens; 0,85 mulheres).',
    ],
    tip: 'Use "Registrar avaliação anterior" para lançar medidas antigas com a data original.',
  },
  fotos: {
    what: 'Fotos por posição (frente, costas e lados), com comparação lado a lado ou deslizando.',
    basis: ['As fotos ficam só com você. O post 4:5 para redes sociais só sai com autorização de imagem e com a opção de ocultar o rosto.'],
  },
  exames: {
    what: 'Resultados de exames por coleta, com alerta do que está fora da referência.',
    basis: ['Referências gerais para adultos, separadas por sexo quando necessário. A referência do laboratório e o contexto clínico prevalecem.'],
  },
  energia: {
    what: 'Taxa metabólica basal, gasto total e a meta calórica que alimenta o plano.',
    basis: [
      'TMB por Mifflin-St Jeor, Harris-Benedict revisada, Cunningham ou Katch-McArdle (as duas últimas usam a massa magra).',
      'Gasto total = TMB × fator de atividade, mais o gasto das atividades cadastradas (MET × peso × horas).',
    ],
  },
  plano: {
    what: 'O cardápio por variação, com opções, substituições, equivalentes e a qualidade do dia.',
    basis: [
      'Macros calculados a partir da TACO/TBCA. Micronutrientes comparados à DRI (IOM) do sexo do paciente.',
      'Densidade calórica: muito baixa < 0,6; baixa < 1,5; média até 4; alta acima (kcal/g).',
      'O paciente só recebe o plano quando você publica, com um resumo do que mudou.',
    ],
    tip: 'A pílula de totais no canto da tela acompanha você enquanto monta o plano.',
  },
  regras: {
    what: 'Até onde o dia e cada refeição podem se afastar da prescrição quando o paciente troca alimentos ou usa receitas.',
    basis: ['As margens valem para as trocas no app e para o Sazonal Chef. Ingredientes proibidos bloqueiam a receita na hora.'],
  },
  sazonal: {
    what: 'Receitas do Sazonal Chef ajustadas à porção que cabe em cada refeição do plano.',
    basis: ['A porção é calculada para bater a refeição dentro das margens das Regras. Receitas com ingrediente proibido aparecem bloqueadas.'],
  },
  acompanhamento: {
    what: 'Feedbacks semanais, respostas e o envio recorrente até o fim do plano.',
    basis: ['O score do feedback (0 a 100) pesa mais a adesão e completa com fome, energia e sono.'],
  },
  progresso: {
    what: 'Peso, adesão, hidratação e composição corporal ao longo do acompanhamento, com relatório em PDF.',
    basis: ['A adesão vem das refeições marcadas no app. A hidratação, dos copos registrados contra a meta de água.'],
  },
};

// Seções com interruptor "No app": o que o paciente vê de cada bloco
export const APP_SWITCH: Record<string, { key: 'plan' | 'orientacoes' | 'receitas' | 'evolucao'; label: string } | undefined> = {
  plano: { key: 'plan', label: 'Plano no app' },
  sazonal: { key: 'receitas', label: 'Receitas e compras no app' },
  avaliacoes: { key: 'evolucao', label: 'Evolução no app' },
  progresso: { key: 'evolucao', label: 'Evolução no app' },
};

export function seenIn(tab: string, p: Patient): Seen {
  const vis = (k: 'orientacoes' | 'receitas' | 'evolucao') => p.appVis?.[k] !== false;
  switch (tab) {
    case 'plano': return p.plan.version === 0 ? { label: 'Ainda não publicado', tone: 'private' } : p.plan.hidden ? { label: 'Oculto no app', tone: 'private' } : { label: 'Visível no app', tone: 'app' };
    case 'sazonal': return vis('receitas') ? { label: 'Receitas no app', tone: 'app' } : { label: 'Receitas ocultas no app', tone: 'private' };
    case 'progresso': case 'avaliacoes': return vis('evolucao') ? { label: 'Paciente vê a evolução', tone: 'mixed' } : { label: 'Evolução oculta no app', tone: 'private' };
    case 'anamnese': return { label: 'Paciente pode responder pelo app', tone: 'mixed' };
    case 'acompanhamento': return { label: 'Feedbacks chegam do app', tone: 'mixed' };
    default: return { label: 'Só você vê', tone: 'private' };
  }
}
