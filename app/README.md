# Sálvia: nutrição de precisão

Protótipo do app do nutricionista do ecossistema, com app do paciente, integração com o Sazonal Chef e painel da academia. Todos os dados são fictícios (8 pacientes, fotos ilustrativas) e ficam salvos no navegador. O botão **Restaurar demo** volta ao estado inicial.

## Rodar
```
npm install
npm run dev        # abre em http://localhost:5173
npm run audit      # auditoria com olhar de nutricionista sobre o motor e os cálculos clínicos
npm run deploy     # build + publicação na Cloudflare (https://salvia-nutri.arongirardelli.workers.dev)
```

## Visual
Vidro botânico em tons de sálvia (referência de experiência: Gaia).
- **Estrutura:** barra superior de vidro, fundo claro com flor e folhas de vidro, cartões brancos de 28px com reflexo interno e botões em pílula.
- **Tipografia:** Geist, com Fraunces na saudação.
- **Movimento:** entrada em cascata, orbe girando e contadores animados. Tudo é desligado com "reduzir movimento".
- **Imagens:** o orbe, a flor e as folhas em `public/img/brand` foram gerados no Vertex AI (Gemini 3 Pro Image) só para a Sálvia.
- **Benchmark:** o que veio de cada concorrente está em `../benchmark/BENCHMARK_CONSOLIDADO.md`.

## O que tem
| Área | O que faz |
|---|---|
| **Hoje** | Radar de atenção (risco de abandono, plano vencendo, feedback ruim sem resposta), agenda real do dia e indicadores. |
| **Pacientes** | Lista ou etapas (aguardando → pronto → em atendimento → em acompanhamento, arrastando), entregas do atendimento, dias restantes do plano e filtro de renovação. **Novo paciente** com produto, convite + anamnese pelo app e plano a partir de modelo já ajustado à meta. |
| **Agenda** | **Status da semana** (agendado, confirmado, realizado, cancelado, com contagem e filtro) e ações por ocorrência, inclusive em séries recorrentes. Semana com consulta, retorno, feedback recorrente (até o fim do plano), compromisso e evento com vagas; atendimento online. |
| **Feedbacks** | Caixa de entrada com score (adesão, fome, energia, sono), resposta que vai para o chat do app, ranking **Quem mais respondeu** (7 dias, 30 dias, tudo) e quem está sem resposta no período. |
| **Ficha do paciente** | Visão geral · Anamnese · Avaliações · Fotos · Exames · Energia e metas · Plano alimentar · Regras · Sazonal Chef · Acompanhamento · Progresso. |
| **Organização da ficha** | Cada seção abre com o mesmo cabeçalho: grupo, nome, **ajuda "?"** com a base técnica (fórmulas, protocolos, referências) e o selo **quem vê** (só você, visível no app, paciente vê a evolução). No plano, a ficha recolhe em um **trilho de ícones** (modo foco) e uma **pílula de totais** com kcal, % da meta e g/kg fica fixa no canto. Visão geral com **notas privadas**, **tags editáveis** e **consultas realizadas**, com "Registrar consulta anterior" para trazer o histórico de outro consultório. Estados vazios explicam o próximo passo. **Salvamento automático visível** com desfazer e refazer (botões ou Ctrl+Z / Ctrl+Shift+Z) por paciente. **Interruptor "No app"** por bloco: plano, orientações (continuam no PDF), receitas e compras, e evolução. No editor, **Acesso rápido** a energia, anamnese, exames e regras sem sair do plano. |
| **Anamnese** | Objetivo, histórico, medicamentos, rotina, sono, intestino, ciclo; intolerâncias e aversões viram regra do plano com um clique. Pode ser pedida pelo app. |
| **Avaliações** | **Registrar avaliação anterior** com a data original. **Comparar** com a avaliação anterior ou o tempo total (deltas coloridos pelo objetivo) e escolher quais avaliações entram no gráfico. Pollock 3 e 7 dobras, Durnin & Womersley, Faulkner, Marinha (só circunferências) e bioimpedância. % de gordura (Siri), massa magra, cintura, RCQ e cintura/estatura com risco. Atualiza peso e % de gordura do paciente. |
| **Fotos** | Galeria por data e posição, upload (reduzido no navegador), comparação lado a lado ou deslizando, métricas do período, ocultar rosto, download e post 4:5 só com autorização de imagem. |
| **Exames** | **Pedidos × resultados**: pedido a partir de listas salvas, texto para copiar e lançamento só com o que foi pedido, que conclui o pedido. 18 marcadores com referência por sexo, alertas, HOMA-IR calculado e evolução. |
| **Energia e metas** | Mifflin, Harris-Benedict, Cunningham e Katch-McArdle lado a lado; atividades por MET; meta de peso com prazo (alerta acima de 1% do peso por semana); peso ajustado com IMC ≥ 30. |
| **Qualidade do cardápio** | Densidade calórica, kcal não proteica/gN, 8 micronutrientes + fibras contra a DRI (por sexo) e checklist de finalização (água pelo peso, orientações, suplementos, refeição livre, opções substitutas, horários). |
| **Plano alimentar** | Variações (dias da semana), refeições substitutas, horário e nome editáveis, duplicar, excluir, refeição predefinida, descrição personalizada do alimento, criar alimento, observação por refeição, busca por grupo, **Fechar a conta**, equivalentes calculados, análise por refeição, orientações (água, refeição livre, observações, suplementos com fórmula, rodapé), ocultar/agendar exibição, publicar versão, **Exportar PDF**, **Prévia no app**. |
| **Por equivalentes** | Porções por grupo geradas do plano por alimentos; o paciente escolhe o alimento dentro do grupo, com exemplos coerentes com o horário e com as restrições. |
| **Regras / Sazonal Chef** | Margens, livres, restrições, trocas liberadas; receitas, cardápio da semana e lista de compras (regras do Sazonal v2). |
| **Acompanhamento / Progresso** | Feedbacks, agendamentos, notas privadas, renovação do plano; peso, adesão, hidratação, composição e relatório em PDF. |
| **Biblioteca** | Alimentos próprios (com checagem 4/4/9), refeições predefinidas, fórmulas, 5 modelos de cardápio (ajustam à meta de quem recebe), receitas, **modelos de conduta** (orientações e listas de exames, salvos a partir do plano e dos pedidos) e **personalização do PDF** (cor, CRN, rodapé, assinatura, prévia ao vivo). |
| **Conta, lixeira e exportação** | A conta (canto superior direito) exporta tudo em .json e uma planilha .csv de pacientes. Avaliações, exames, fotos, notas, agendamentos e pedidos excluídos vão para a **lixeira por 30 dias** e podem ser restaurados. |
| **Roteiro da demonstração** | Seis passos para a apresentação na World Gym (radar, ficha, plano, Sazonal, app do paciente, painel da academia), marcados sozinhos ao visitar. Oculta-se no X e volta pela conta. |
| **Modo privacidade e Inteligência Sálvia** | O olho na barra embaça nomes para apresentar a tela. O orbe abre a leitura do consultório (quem precisa de você e atalhos), sem IA generativa. |
| **App do paciente** | Plano do dia (ou “seu nutri está preparando seu plano”), orientações, água, check de refeições, trocas, modo por equivalentes, receitas, compras, pesagem, envio de fotos, feedback semanal e chat. |
| **Painel da academia** | Alunos com nutricionista, adesão, resultado, receita e retenção. |

## Motor e cálculos
`src/engine.ts` (dieta, receitas, radar) e `src/clinic.ts` (antropometria, exames, porções, METs, fotos). Tudo determinístico, sem chamada de IA.

**Regras de receita** (iguais às do Sazonal, decididas depois do teste do Lucas em 30/11/2026): proteína obrigatória e nunca trocada; opção por opção; contenção com franquia de 50 kcal; porção ancorada na proteína; carboidrato e azeite que faltam viram “complete com”; perfil detectado pelo plano; trava do dia; fator de cocção na lista de compras.

**Porção por grupo** (mesmo macro-âncora das trocas): cereais 30 g CHO · frutas 15 g CHO · proteínas 25 g PTN · laticínios 8 g PTN · gorduras 8 g LIP · leguminosas 70 kcal · hortaliças 20 kcal. Ovos e castanhas sempre inteiros.

## Limites conhecidos (protótipo)
- 67 alimentos aproximados da TACO/USDA e 27 receitas. Na versão real: TACO + TBCA completas e o acervo do Sazonal pela API.
- Sem backend, login e LGPD: dados e fotos ficam no localStorage (as fotos enviadas são reduzidas, mas o navegador tem limite de ~5 MB).
- PDF pelo diálogo de impressão do navegador (“Salvar como PDF”).
- Fora do escopo: financeiro, venda de planos, importação de dieta por arquivo e treino.
