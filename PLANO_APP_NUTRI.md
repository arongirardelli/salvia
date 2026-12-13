# App Nutri: análise da reunião e plano de trabalho

> Base: transcrição da reunião com Lucas e Ricardo (82 min). A transcrição mistura os falantes em alguns trechos, então a atribuição de quem disse o quê é aproximada.

---

## 1. O que foi decidido / entendido na reunião

### Visão do negócio
- **Empresa de soluções para o mercado fitness e de saúde.** A porta de entrada é a **academia**, que quer aumentar o ticket por aluno (nutri, fisio, pilates dentro da unidade).
- **Ecossistema com 4 a 5 frentes:**
  1. **App de treino** (Ricardo, com apoio do Victor): já funciona (web/HTML, Android; Play Store prevista para janeiro). Destaques: adapta o treino ao tempo disponível, reage a dor e a estagnação.
  2. **Nutrição** (Aron): **o foco deste projeto.**
  3. **Sazonal Chef** (Aron): app de receitas que lê a dieta, sugere receitas equivalentes, monta o cardápio da semana e gera a lista de compras. Continua sendo vendido **à parte** e as funções dele são integradas ao ecossistema.
  4. **Atendimento/agendamento com IA** (agente no WhatsApp que agenda, cobra e organiza a agenda). Primeiro piloto numa clínica.
  5. **Contabilidade/financeiro/ERP**: fica para depois, com a ideia de **integrar a um ERP existente** em vez de construir um.
- **Modelo de negócio (ainda aberto):** B2B. Quem paga é o profissional ou a academia, e o paciente/aluno usa de graça. As ideias citadas foram implementação de R$ 15 a 20 mil + mensalidade (~R$ 900) e assinatura por faixa de clientes para o profissional. **A precificação fica com o Vander.**
- **Futuro (não é MVP):** marketplace B2C com profissionais validados pelo ecossistema, destaque pago estilo Doctoralia, contratação de nutri freelance por academias, integração da lista de compras com iFood/Uber Eats, patrocínio de marcas (Nestlé, Max Titanium) e Gympass/Wellhub.

### Go-to-market
- Apresentação para **Vander e Angela Borges** (sócios da World Gym, com acesso a uma rede nacional) em **dezembro**. A janela é de **~20 dias** para ter um **protótipo funcionando** ("abrir o computador e mostrar").
- **Piloto gratuito** em uma academia (≈1 ano, com suporte e coleta de dados) e só depois cobrança e expansão para a rede.
- O Ricardo sugeriu **focar num nicho**, o público de academia/"maromba", e mostrar na apresentação que o módulo de nutrição pode ser vendido separadamente (clínicas, hospitais, nutris fora do fitness).

### Requisitos de nutrição levantados na conversa
| # | Requisito | Origem |
|---|---|---|
| R1 | Dieta entregue **dentro do app** (sem PDF por WhatsApp), simples e clara | Ricardo |
| R2 | Nutri edita rápido **pelo celular** ("+100 g de arroz") e o paciente recebe atualizado | Ricardo |
| R3 | **Chat** paciente ↔ nutri para tirar dúvidas | Ricardo |
| R4 | **Videoconsulta** dentro do app | Ricardo |
| R5 | **Paciente não edita a dieta**: só o nutri prescreve ou altera | Aron |
| R6 | Monitorar **adesão** e ajustar quando o paciente não cumpre | Ricardo/Aron |
| R7 | **Lista de compras automática** a partir da dieta prescrita | Aron |
| R8 | Sugestão de receitas que batam **macros**, e não só calorias | Lucas |
| R9 | **Filtros** nas receitas: tempo de preparo, restrições (ex.: sem proteína animal), nº de porções/dias | Lucas |
| R10 | Escalar porções ("rende 6, você come 1") com o cálculo feito na hora | Lucas/Ricardo |
| R11 | Respeitar a **tolerância de cada nutri** (aceita 1 col. de azeite? leite de coco?) | Aron |
| R12 | Base de composição de alimentos (**TACO**) como referência | Aron/Lucas |
| R13 | **Reduzir custo de IA**: lógica determinística/local em vez de chamar o LLM a cada requisição | Ricardo |
| R14 | Bloquear quem não é profissional de prescrever (coach sem CRN) | Lucas |
| R15 | Painel para a academia ver resultados (atendimentos, faturamento gerado) | Lucas |

### Pontos em aberto que afetam o app de nutri
1. **Marca única ou marcas separadas?** O Lucas prefere comunicar separado (nutri × personal) e o Ricardo prefere juntar e focar num nicho.
2. Público-alvo da apresentação: academia (B2B) primeiro, mas o app nutri também precisa funcionar sozinho para o nutricionista autônomo.
3. Stack e infraestrutura comuns: o Sazonal está migrando de Vercel+Supabase para **Cloudflare**, e o app do Ricardo usa outra base. É preciso definir a integração (identidade única do paciente, API).
4. Disponibilidade do Victor (dev, sócio do Ricardo, tem emprego).
5. Regras legais: **LGPD** (dados de saúde são dados sensíveis), **resoluções do CFN** sobre teleconsulta e prescrição, e validação de CRN.

---

## 2. Proposta do App Nutri

**Tese:** um sistema de prescrição e acompanhamento em que **a dieta nasce estruturada** (alimento, quantidade, refeição, horário, macros). Isso libera o diferencial que nenhum concorrente tem integrado:

> Dieta prescrita → **Sazonal Chef** gera receitas equivalentes, cardápio da semana e lista de compras, **respeitando as regras que o nutri definiu** para aquele paciente.

Ganho técnico: quando a dieta já é criada na plataforma, **não precisa de IA para ler PDF**. Os dados chegam exatos, o custo por requisição cai a quase zero (resolve o R13) e o casamento por macros fica preciso (resolve o R8). A leitura de PDF por IA continua existindo só para o **Sazonal avulso** (dietas de fora).

### Os dois lados do produto
- **Nutri (web + mobile):** cadastro de pacientes, anamnese, avaliação antropométrica, cálculo de gasto energético, montagem da dieta com substituições e equivalentes, modelos, edição rápida no celular, chat, agenda, videoconsulta, acompanhamento de adesão e evolução.
- **Paciente (app):** dieta do dia, substituições permitidas, check de refeição/adesão, receitas do Sazonal, lista de compras, chat, registro de peso, fotos e medidas.

### Regras de flexibilidade do nutri (diferencial)
Por paciente ou por modelo, o nutri define: margem de kcal/macros por refeição (ex.: ±5%), ingredientes "livres" (temperos, azeite até X ml), alimentos proibidos/alergias, grupos de substituição liberados. O Sazonal só sugere o que estiver dentro dessas regras. Isso responde à crítica do Lucas sobre sugestões "fora" da dieta.

---

## 3. Plano de execução

### Fase 0: Alinhamento (agora)
- [ ] Confirmar o escopo do app nutri para a apresentação de dezembro × v1 × futuro
- [ ] Decidir a marca (única × separada) e a stack comum com o Ricardo
- [ ] Levantar acessos e materiais dos concorrentes (Prime Coach: o Aron usa; WebDiet e Gaia: site, vídeos, trial)

### Fase 1: Benchmark (WebDiet, Gaia, Prime Coach)
- [ ] Mapear as funcionalidades de cada um: prescrição, substituições/equivalentes, base de alimentos, app do paciente, acompanhamento, agenda/financeiro, IA, preço
- [ ] Registrar fluxos e usabilidade que valem copiar (especialmente do Prime Coach)
- [ ] **Matriz comparativa** com "melhor de cada um" e as lacunas do mercado, que viram nosso diferencial

### Fase 2: Definição do produto
- [ ] Personas: nutri de academia, nutri autônomo, paciente, gestor da academia
- [ ] Jornadas principais: 1ª consulta → prescrição → acompanhamento → retorno
- [ ] Backlog priorizado (MoSCoW) e recorte do **MVP para a demo**
- [ ] Modelo de dados: alimento, medida caseira, grupo de equivalência, dieta, refeição, opção/substituição, regra de flexibilidade, paciente, consulta
- [ ] Base de alimentos: TACO + IBGE/POF (+ rótulos e alimentos customizados do nutri)
- [ ] Contrato de integração com o Sazonal Chef e com o app de treino (paciente único, API)

### Fase 3: Protótipo para a apresentação (~20 dias)
Escopo mínimo sugerido para impressionar na demo:
1. Nutri monta uma dieta estruturada com busca na TACO, totais de macros em tempo real e substituições por equivalência
2. Nutri define as regras de flexibilidade do paciente
3. Paciente vê a dieta no app, marca as refeições feitas e vê as substituições
4. **Botão "Variar com Sazonal Chef"**: receitas compatíveis, cardápio da semana e lista de compras
5. Edição rápida pelo celular do nutri, com o paciente vendo a atualização
6. Painel simples da academia (nº de pacientes, consultas, adesão média)

Fica para depois da demo: videoconsulta, agente de atendimento, financeiro, marketplace B2C.

### Fase 4: Piloto
- [ ] 1 academia + 1 ou 2 nutricionistas pilotos, e testes antes disso com pacientes de confiança do Aron
- [ ] Coleta de feedback e métricas (adesão, tempo para montar uma dieta, retenção)
- [ ] Ajustes, depois cobrança e expansão para a rede

---

## 4. Do que preciso do Aron para seguir
- Acesso (ou prints/gravações de tela) do **Prime Coach**, apontando o que você mais gosta nele
- Materiais ou links do **WebDiet** e do **Gaia** (ou autorização para eu pesquisar na web)
- Documentação MD do **Sazonal Chef** (a mesma que vai para o Ricardo) e onde está o código
- Preferências de stack (seguir Cloudflare, como na migração do Sazonal?) e se o app nutri será web-first
