# Gaia: varredura completa por dentro (06/12/2026)

Feita com o Aron logado no Chrome (conta em teste grátis), navegando só para ver. Nada foi salvo, enviado ou excluído. O único paciente aberto foi o caso de **demonstração** que a própria Gaia cria, com personagens fictícios. Nenhum dado real foi copiado, e nenhum código ou imagem da Gaia foi reaproveitado.

## Como a varredura foi feita

- **REA (Reverse Engineer Anything, v5).** A v7 exige um Node mais novo que o instalado.
  - Listou as abas do Chrome pela porta 9334.
  - Fez a inspeção passiva da página (`inspect-web-page`): recursos, armazenamento e acessibilidade.
  - Fez a análise do bundle (`analyze-web-bundle`). Ela só capturou o script de proteção da Cloudflare, porque o app já estava carregado.
- **Mapa de rotas.** Saiu dos nomes dos módulos e das rotas declaradas no JavaScript público da Gaia, que é carregado por qualquer visitante. Foram 487 módulos e cerca de 60 rotas.
- **Navegação tela a tela.** Feita com o browser-harness, em 24 páginas gerais, 19 abas da ficha, 14 abas da biblioteca, o editor de plano, uma consulta registrada, os menus e as ajudas.
- **Material bruto** (capturas de tela e textos): `scratchpad/gaia-scan`, na pasta temporária da sessão.

## 1. Mapa do produto

**Barra superior** (ícones com dica ao passar o mouse): Início · Agenda · Feed · Monitoramentos · Biblioteca · Personalização · Pré-consulta · Importar dados · Financeiro *(em breve)* · Avisos por WhatsApp *(em breve)*.

À direita da barra: Meus dados (exportar tudo) · orbe da assistente · modo privacidade · sino · conta.

| Área | Rota | O que tem |
|---|---|---|
| Início | `/dashboard` | Duas colunas. **Esquerda:** busca de paciente, filtro por tag, "+", filtros Ativos / Pré-consulta / Arquivados, seleção em lote para arquivar e, abaixo, o feed do diário em cartões com foto. **Direita:** agenda Dia/Semana/Mês, "Conectar agenda" (Google), "Criar link" e "Agendar". |
| Agenda | `/calendar` | Mini-calendário do mês, **status da semana** (Todos, Agendado, Confirmado, Realizado, Cancelado, com contagem) e grade semanal das 05h às 23h em slots de 30 min. |
| Feed | `/diario` | Feed dos pacientes com filtro por nome, **"Só não reagidas"**, curtir e **ranking "Quem mais compartilhou"** (7 dias, 30 dias, tudo). |
| Monitoramentos | `/monitoramentos` | Caixa de entrada das respostas dos check-ins. Os check-ins são criados na ficha. |
| Biblioteca | `/biblioteca` | 14 abas em 3 grupos (ver seção 3). |
| Personalização | `/personalizacao/:aba` | **PDF:** timbrado, logo, assinatura com posição, marca d'água, cor da barra das refeições, "cada parte em página nova", rodapé profissional campo a campo, retrato ou paisagem e prévia ao vivo. **Links:** fundo, cor dos botões, logo e foto, com prévia no celular de pré-consulta, convite do app e agendamento. |
| Pré-consulta | `/configurar-pre-consulta` | Endereço público próprio. Cada questionário publicado ganha um link. |
| Importar dados | `/importar-dados` | Migração assistida de conta, mais importação por tipo (exames de sangue, bioimpedância, DXA, antropometria, plano alimentar em PDF) com revisão antes de salvar. |
| Assistente | `/assistente` | Conversas "Geral" e "Paciente atual". Só lê uma ficha depois que você **conecta o paciente**. Atalhos: Meus horários livres, Consulta no catálogo, Escrever um texto. Aceita anexo e áudio. |
| Perfil | `/perfil` | Nome, CRN com exemplo de formato, CPF e endereço com o aviso "pacientes não veem", pronome (Ela/Ele, que muda os textos), preferência de notificação, fuso e atalhos para Equipe e Personalização. |
| Equipe | `/equipe` | Convite de **secretária** (5 vagas) com a lista **PODE / NÃO ACESSA**, termo de sigilo e registro de cada ação. |
| Lixeira | `/lixeira` | Restaura por 30 dias. Depois, só pelo suporte. Com 60 dias, o item é apagado. |
| Assinatura | `/assinatura` | R$ 79,90/mês ou R$ 590/ano. A IA (gravação da consulta, anamnese ao vivo, prontuário, exames por PDF, rótulo por foto) é o produto pago. |
| Outras | — | Suporte (WhatsApp e e-mail, com o alerta "não envie dados clínicos"), Treinamento ao vivo com turmas, Integração com IA *(indisponível)*, Financeiro, WhatsApp e Linha do tempo *(em breve)*. |
| Públicas | `/agendar/:slug`, `/pre-consulta/...`, `/q/:slug` | Agendamento online, pré-consulta, questionário, convite do app e portabilidade de dados. |
| Paciente | `/paciente/*`, app | App próprio do paciente (login por convite). |

## 2. A ficha do paciente (o coração do produto)

**Cabeçalho fixo da ficha:**
- botões **Histórico**, **Prontuário** e **Próxima consulta**;
- no caso demo, uma faixa "DEMONSTRAÇÃO" explicando por onde começar.

**Coluna esquerda:**
- botão grande **Iniciar atendimento** (microfone);
- o paciente (iniciais, nome e idade);
- o menu agrupado, que pode ser **recolhido** e vira um trilho de ícones.

| Grupo | Abas | Destaques |
|---|---|---|
| Cadastro | Dados cadastrais · Aplicativo | **Notas privadas** ("Só você vê: quem indicou, família, um detalhe da vida"). Tags. Arquivar. Convite do app com status "Não conectado" e a explicação de que o e-mail de acesso não muda o de contato. |
| Atendimento | Anamnese · Consultas · Prontuário · Linha do tempo | Cada lista tem **"Registrar … anterior"** (para lançar o histórico antigo), **Importar PDF** e **Nova …**. O prontuário traz uma evolução por data com "Ver fontes da consulta" e "Inserir prescrição do plano", além de um **Resumo longitudinal** gerado sob demanda. |
| Avaliação | Avaliação física · Argo-Scan · Cálculo energético · Exames | Gráfico de composição por avaliação com **seleção de quais entram**. "**Comparar:** tempo total × avaliação anterior" com deltas. Leitura das dobras com legenda Desceu / Estável (±0,5 mm) / Subiu / Fora do protocolo e boneco 3D. Cálculo energético com **"Usar no plano"**. Exames divididos em **Pedidos × Resultados**, com comparação entre coletas, "Tudo dentro da referência", busca e grupos (Hemograma, Perfil lipídico…). |
| Plano | Prescrição alimentar · Suplementação · Orientações · Receitas | Botões "Importar PDF", **"Usar modelo"** e "Novo". Cada orientação e suplemento tem **"No app"**, **"Salvar como modelo"** e **"PDF individual"**. |
| Acompanhamento | Diário de hábitos · Monitoramento | Check-in recorrente pelo app, com modelos. |
| Arquivos | Documentos · Materiais de apoio · Anexos | Documentos (atestado, recibo, encaminhamento) ficam **fora do prontuário**. Materiais têm controle do que fica liberado no app. Anexos são **só do nutri**, e o paciente não vê. |

**Padrão que se repete em todas as abas:**
1. Rótulo pequeno da seção, em versalete.
2. Nome do paciente.
3. **"?"** com a explicação da seção. A de Avaliação física, por exemplo, cita os protocolos de dobras e as faixas de IMC usadas.
4. À direita, sempre na mesma ordem: **visibilidade no app** (interruptor), Gerar PDF, Importar PDF e a ação principal.

**Editor do plano alimentar:**
- **Modo foco:** a ficha recolhe para um trilho de ícones, com o microfone no topo.
- **Cabeçalho:**
  - nome do plano;
  - **"Plano salvo"**, o salvamento automático visível;
  - "No app";
  - desfazer e refazer;
  - "Adicionar refeição";
  - **"Liberar plano"**.
- **Cada refeição tem:**
  - arrastar para reordenar;
  - recolher;
  - nome e horário (a máscara 20:00 insere os dois-pontos sozinha);
  - nº de opções e "+ Opção".
- **Cada opção tem:**
  - "+ Alimento";
  - "Texto" (observação livre);
  - câmera (foto da refeição);
  - editar e mais ações.
- **Painel "Acesso rápido"** à direita, com 4 ícones: suplementação, orientações, cálculo energético e exames. Dá para consultar e editar outra aba sem sair do plano.
- **Pílula flutuante de totais** no canto: E kcal, P, L e C, com **g/kg** embaixo de cada um.
- **Tour de novidade dentro do contexto:** 3 telas sobre "Fotografe o rótulo", com "Agora não" e "Avançar", que aparece a primeira vez que se abre o editor.

**Consulta registrada:**
- "Resumo da consulta · data";
- status **"Prontuário atualizado"**;
- imprimir, Editar data, Editar e Anotações;
- abas Resumo da consulta e Conteúdo completo.

## 3. Biblioteca (o que se reaproveita)

Três grupos:
- **Plano alimentar:** planos completos (30 modelos Gaia), refeições, receitas, observações, grupos alimentares (13 pré-definidos), meus alimentos (cadastrar ou **ler rótulo**) e fotos das refeições.
- **Conduta:** orientações, suplementação, listas de exames, materiais de apoio (11 da Gaia) e documentos.
- **Avaliação:** anamneses e questionários de monitoramento (3 modelos, com frequência sugerida).

A regra de ouro: **tudo que se escreve na ficha pode virar modelo** ("Salvar como modelo" e "Favoritar observação"), e todo modelo tem a etiqueta de origem (Modelo Gaia × seu).

## 4. Avisos e linguagem (o que faz a Gaia parecer premium)

- **Estados vazios que ensinam.** Têm sempre título, uma frase de por quê e a ação. Exemplos:
  - "Salve uma refeição para reutilizar: no plano, abra o menu da refeição e escolha 'Salvar como modelo'";
  - "Guarde arquivos deste paciente… o paciente não vê nada daqui".
- **Quem vê o quê**, dito em cada lugar:
  - "Só você vê";
  - "Pacientes não veem";
  - "Fica só para você";
  - o interruptor "No app" em cada bloco.
- **Segurança sem medo:**
  - "Nada é salvo sem a sua revisão";
  - lixeira com prazos claros;
  - "Você continua com acesso a todos os seus dados mesmo depois que a assinatura terminar";
  - exportação completa listando tudo que vai no arquivo.
- **"Em breve" honesto:** a página existe, com selo EM BREVE e uma frase sobre o que virá, em vez de esconder o item.
- **Ajudas contextuais "?"** com a base técnica (protocolos, referências).
- **Microtextos de campo:** "Pode digitar só o número… como CRN-3 12345/P" e "Os dois-pontos são inseridos automaticamente".
- **Status de salvamento** sempre visível ("Plano salvo", "Prontuário atualizado").
- **Demonstração guiada:** um paciente demo completo e uma faixa dizendo o próximo passo.

## 5. O que a Sálvia deve aproveitar (priorizado por eficiência)

| # | Item | Por quê | Esforço |
|---|---|---|---|
| 1 | **Cabeçalho-padrão das abas** (rótulo, nome, "?", visível no app, PDF, ação principal) | Ensina uma vez e serve para todas as abas. | Baixo |
| 2 | **Ajuda "?" por seção**, com a base técnica (DRI, protocolos, fórmulas) | Dá credibilidade clínica ao Lucas e à demo. | Baixo |
| 3 | **Interruptor "No app"** por bloco (plano, orientações, avaliações, fotos) | Controle fino do que o paciente vê. | Médio |
| 4 | **Status de salvamento visível**, mais desfazer e refazer no editor | Dá confiança e evita o medo de perder dado. | Médio |
| 5 | **Pílula flutuante de totais com g/kg** no editor | Leitura instantânea sem rolar a tela. | Baixo |
| 6 | **Painel "Acesso rápido"** no editor (energia, exames, orientações) | Monta o plano sem trocar de aba. | Médio |
| 7 | **Modo foco:** a ficha recolhe em trilho de ícones no editor | Mais espaço útil. | Baixo |
| 8 | **"Registrar anterior"** em consultas, anamnese e avaliações | Essencial para migrar pacientes antigos. | Baixo |
| 9 | **Notas privadas e tags** no cadastro | Relacionamento ("quem indicou"). | Baixo |
| 10 | **Comparar avaliações:** tempo total × anterior, com escolha de quais entram no gráfico | Leitura de evolução melhor. | Médio |
| 11 | **Exames: Pedidos × Resultados**, com "tudo dentro da referência" | Fecha o ciclo do exame. | Médio |
| 12 | **"Salvar como modelo" em todo lugar** e Biblioteca em 3 grupos, com a origem | Produtividade a cada novo paciente. | Médio |
| 13 | **Status da semana na agenda** (agendado, confirmado, realizado, cancelado) | Gestão do dia. | Baixo |
| 14 | **Feed com "Só não reagidas"** e ranking de engajamento | Nada fica sem resposta. Conversa com o nosso radar. | Baixo |
| 15 | **Estados vazios que ensinam** e linguagem "quem vê o quê" | É o acabamento premium. | Baixo |
| 16 | **Lixeira com 30 dias** e **Exportar meus dados** | LGPD e confiança, bom argumento de venda. | Médio |
| 17 | **Secretária com PODE / NÃO ACESSA** | Relevante para a academia (recepção). | Alto, precisa de backend |
| 18 | **Paciente demo com faixa "próximo passo"** | A demo da World Gym se conduz sozinha. | Baixo |

**Fica de fora por ora:**
- gravação e transcrição da consulta, leitura de laudos e de rótulos, e assistente com IA. São o núcleo pago da Gaia e dependem de IA generativa, backend e LGPD;
- Argo-Scan;
- integrações (Google Agenda, WhatsApp).

### Implementado na Sálvia em 06/12/2026 (primeiro lote)
- **Itens 1 e 2:** cabeçalho-padrão em todas as seções da ficha, com ajuda "?" e selo de quem vê.
- **Itens 5 e 7:** pílula flutuante de totais (kcal, % da meta, g e g/kg, em âmbar quando sai da margem) e modo foco no plano.
- **Item 8:** "Registrar consulta anterior" e "Registrar avaliação anterior".
- **Item 9:** notas privadas e tags editáveis na visão geral.
- **Item 13:** status da semana na agenda, com filtro e confirmar, realizar ou cancelar por ocorrência.
- **Item 15:** estados vazios que ensinam (plano, avaliações, exames, feedbacks, agenda do dia, busca de pacientes, Sazonal).

### Implementado na Sálvia em 06/12/2026 (segundo lote)
- **Item 3:** interruptor "No app" por bloco (plano, orientações, receitas e compras, evolução), respeitado no app do paciente.
- **Item 4:** "Salvo às HH:MM" e desfazer e refazer por paciente, com Ctrl+Z e Ctrl+Shift+Z.
- **Item 6:** painel "Acesso rápido" no editor, com energia, anamnese, exames fora da referência e regras.
- **Item 14:** ranking "Quem mais respondeu" nos Feedbacks e lista de quem ficou sem resposta.

### Implementado na Sálvia em 07/12/2026 (terceiro lote)
- **Item 10:** comparar avaliações (anterior × tempo total, deltas coloridos pelo objetivo) e escolha do que entra no gráfico.
- **Item 11:** pedidos de exame com listas salvas, texto para copiar e lançamento do resultado a partir do pedido.
- **Item 12:** "Salvar como modelo" e "Usar modelo" nas orientações e nos suplementos, listas de exames e a aba Modelos de conduta na Biblioteca.
- **Item 16:** lixeira de 30 dias com restauração e exportação completa (.json) e planilha de pacientes (.csv).
- **Item 18:** roteiro da demonstração em 6 passos, marcado ao visitar.

Fica pendente só o **item 17 (secretária)**, que depende de backend e login próprio.

## 6. Onde a Sálvia já está à frente

- **Radar de risco de abandono:** a Gaia tem feed e ranking, mas nada que diga *quem precisa de você* com o motivo.
- **Sazonal Chef e regras de receita determinísticas.**
- **"Fechar a conta" do plano** contra a meta.
- **Painel da academia (B2B).**
- **Micronutrientes × DRI e qualidade do cardápio** (veio do WebDiet). No editor da Gaia, só aparecem os macros.
