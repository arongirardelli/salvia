# Benchmark: Prime Coach (app.primecoaching.com.br)

> Fonte: observação da conta do Aron em 01/12/2026, pela porta de depuração do Chrome. Nomes e dados de pacientes foram omitidos de propósito.
> Status: **parcial**. Cobre o painel, a biblioteca de dieta e o editor de cardápio. Ainda faltam o app do paciente, o acompanhamento, os feedbacks e o diário.

## Posicionamento
Plataforma de **consultoria online** para personal e nutri: treino + dieta + vendas + financeiro + comunidade. É forte no lado comercial (Prime Pay, metas, renovação, LTV, carrinho abandonado, CRM no "Prime Max").

## Menu (mapa do produto)
- **Principal:** Resumo (dashboard) · Agenda
- **Gestão:**
  - Produtos: meus produtos, assinaturas, carrinho abandonado, afiliados (PRO)
  - Clientes: ativos, feedbacks, diário de registros, mensagens, todos, análises de engajamento, desistências
  - Bibliotecas: dieta e protocolo · treino e cardio · cursos (PRO)
  - Ferramentas: importar treino/dieta · importar clientes · grupos (PRO)
  - Financeiro
- **Crescimento:** Prime Club (lives, ranking, recursos) · Prime Max (CRM, WhatsApp/DM, formulário qualificatório, Ads Analytics) · Apps · Feed/comunidade
- **Conta:** responsável técnico (exigência de **CRN/CREF** de quem prescreve), colaboradores (PRO), assinatura, créditos/add-ons
- Suporte com IA no WhatsApp ("Ana", 24h), aulas em vídeo contextuais em cada tela, treinamento ao vivo gratuito, notas de atualização

## Dashboard
- Receita do dia/semana/mês/ano com comparação ao período anterior, projeção do mês e meta mensal
- **"Para fazer agora":** atendimentos pendentes, feedbacks pendentes, conversas não lidas, desistências (30 dias)
- Próximos agendamentos por tipo (consulta, retorno, feedback, evento, aniversário)
- Clientes ativos (por gênero), ticket médio, renovações × novas vendas, **LTV médio, taxa de renovação, contestação/reembolso**
- Notificações em tempo real: "paciente X finalizou o treino", "enviou novas fotos"

## Biblioteca de dieta
- **Bases de alimentos:** Meus alimentos (próprios ou copiados das tabelas) · **TACO** (597) · **TBCA** (5.589) · **USDA** (7.231)
- Criar alimento: descrição, **grupo alimentar** (açúcares e doces, carnes e ovos, cereais/pães/tubérculos, frutas, hortaliças, leguminosas, leite e derivados, óleos e gorduras, outros), idioma (PT/EN/ES), porção + unidade (g, ml, unidade, fatia, colheres de sopa/chá/sobremesa/servir, xícara, copo, concha, scoop, porção, "à vontade"), **medidas caseiras** por alimento, CHO/PTN/LIP/fibra (kcal calculada) e micronutrientes opcionais
- **Histórico de alterações** de alimentos nas dietas dos clientes
- **Fórmulas:** textos de prescrição de suplementos/manipulados reutilizáveis
- **Cardápios predefinidos (templates)** em pastas, classificados por público (masc./fem.)
- **Refeições predefinidas:** refeição salva para reuso, que pode ser criada direto do plano

## Editor de cardápio (plano alimentar)
- Abas: **Configurações · Cardápio · Análise nutricional · Orientações**
- Configurações: nome exibido no app, classificação, **dias da semana** em que o cardápio vale (todos / dias úteis / fim de semana / dias avulsos), permitindo cardápios diferentes por dia; **preview no app**
- Cardápio: lista de refeições com **horário + nome**, totais de C/P/G/kcal por refeição; dois modos: **"Por alimentos"** e **"Por equivalentes"**
  - Refeição expandida: tabela alimento | qtd | medida caseira | C | P | G | kcal, com reordenar (arrastar), **substituir alimento** (ícone ⇆) e excluir; totais + fibras; **observações da refeição** para o paciente
  - **Refeição substituta:** cada refeição pode ter N opções completas alternativas (ícone ⇄), cada uma com macros próprios
  - **Salvamento automático** durante a edição
- Análise nutricional: kcal, CHO, PTN, LIP, fibras (total e **g/kg**), gráfico de distribuição de macros (%), micronutrientes, vitaminas, minerais e tipos de gordura
- Orientações: ingestão hídrica (em litros), refeição livre, observações gerais, **prescrição de suplementos/manipulados** (com fórmulas predefinidas), texto de rodapé do plano

## O que vale aproveitar
1. O "Para fazer agora" no dashboard, que transforma dados em tarefas
2. Três bases oficiais (TACO/TBCA/USDA) + alimentos próprios com medidas caseiras
3. Refeições substitutas inteiras + substituição por alimento + modo por equivalentes
4. Templates de cardápio, refeições predefinidas e fórmulas, que aceleram muito a prescrição
5. Cardápio por dia da semana e preview do que o paciente vê
6. Exigência de CRN, que resolve o "coach sem formação" levantado na reunião
7. Ajuda contextual (vídeo por tela) + suporte com IA no WhatsApp

## Lacunas / oportunidades para o nosso app
- Não tem nada como o **Sazonal**: receitas que respeitam a dieta, cardápio semanal e lista de compras
- Não vi **regras de flexibilidade** do nutri (margens, ingredientes livres), a confirmar
- O foco é a venda de consultoria online, não a operação **dentro da academia**: falta painel para o gestor e integração com o personal da unidade
