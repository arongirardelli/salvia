# Benchmark consolidado: Prime, WebDiet e Gaia → Sálvia

Atualizado em 06/12/2026. As três plataformas foram vistas por dentro:
- **Prime:** pela gravação de tela do Aron.
- **WebDiet e Gaia:** logados no Chrome do Aron, navegando como usuário, sem salvar dados reais.

Nenhum código, imagem ou dado de paciente foi copiado. O visual da Sálvia foi escrito do zero, e os elementos de marca (orbe, flor e folhas de vidro) foram gerados no Vertex AI exclusivamente para nós.

Detalhes de cada varredura:
- [PRIME_GRAVACAO.md](PRIME_GRAVACAO.md)
- [WEBDIET_VARREDURA.md](WEBDIET_VARREDURA.md)
- [GAIA_VARREDURA.md](GAIA_VARREDURA.md): todas as páginas e abas, avisos, padrões de organização e as 18 melhorias priorizadas

## Como cada um se posiciona

| | Prime | WebDiet | Gaia |
|---|---|---|---|
| Foco | Gestão do consultório e venda (clientes, financeiro, produtos, comunidade) | Ferramenta clínica completa e densa, muito conteúdo (cursos, lâminas, receitas) | Produto premium com IA no centro (leitura de laudos, transcrição, assistente) |
| Visual | Escuro, funcional | Escuro azul-acinzentado, denso, com banners de upgrade | Claro, vidro e iridescência, cartões brancos, botões em pílula: o mais bonito dos três |
| Ponto forte | Etapas do cliente, entregas, feedback com score, comparação de fotos | Editor de dieta: micronutrientes × DRI, densidade, substitutos, protocolo de condutas | Experiência: barra de vidro, ficha com navegação lateral, modo privacidade, modelos de plano, PDF com a marca |
| Ponto fraco | Visual datado, financeiro pesa na navegação | Excesso de botões e upsell; aparência de painel administrativo | Muita coisa ainda "em breve" (linha do tempo, financeiro, WhatsApp); depende de IA para quase tudo |

## Gaia: o que foi visto

**Navegação**
- Barra superior de vidro com ícones: Início, Agenda, Feed, Monitoramentos, Biblioteca, Personalização, Pré-consulta e Importar dados.
- Do lado direito: "Meus dados", orbe da assistente, modo privacidade, notificações e conta.

**Início:** caso de demonstração (personagens fictícios), feed do diário dos pacientes e agenda semanal com "Conectar agenda" e "Criar link".

**Ficha do paciente**, numa lateral agrupada:
- **Cadastro:** dados cadastrais e aplicativo (convite de acesso).
- **Atendimento:** anamnese (com importação de PDF), consultas, prontuário e linha do tempo (em breve).
- **Avaliação:** avaliação física, Argo-Scan (gordura estimada por fotos), cálculo energético e exames (pedidos × resultados, comparação entre coletas, faixas de referência).
- **Plano:** prescrição alimentar, suplementação, orientações e receitas.
- **Acompanhamento:** diário de hábitos (com ranking de quem mais compartilha) e monitoramento (check-ins recorrentes pelo app).
- **Arquivos:** documentos (atestados, recibos, encaminhamentos), materiais de apoio e anexos.

**Biblioteca**
- 30 planos-modelo (Baixo FODMAP, Cetogênica, Low carb… em várias faixas de kcal), refeições, receitas, observações, grupos alimentares, meus alimentos e fotos das refeições.
- Também orientações, suplementação, listas de exames, materiais, documentos, anamneses e questionários.

**Personalização:** PDF com timbrado, logo, assinatura, marca d'água, cor da barra das refeições, "cada parte em página nova", rodapé profissional e prévia ao vivo.

**IA:**
- importação de laudos (sangue, bioimpedância, DXA, antropometria, plano em PDF);
- migração de conta;
- assistente conversacional ("Meus horários livres", "Escrever um texto").

**Visual medido no navegador:**
- fonte Geist;
- fundo claro (#f4f7fb) com flores de vidro iridescentes nas bordas;
- cartões brancos com raio de 28px e reflexo interno;
- barra de vidro com gradiente e desfoque com saturação;
- botões em pílula com brilho radial;
- orbe animado para a assistente.

## O que a Sálvia aproveitou de cada um

### Do Prime
- Etapas do paciente em kanban (aguardando → pronto → em atendimento → em acompanhamento) e entregas do atendimento.
- Feedback com score e resposta que vai para o chat; agendamento de feedback recorrente até o fim do plano.
- Configurações do plano (nome, ocultar, exibir a partir de, dias por variação) e refeições substitutas.
- Fotos: comparação lado a lado ou deslizando, ocultar rosto, post 4:5 com autorização de imagem.
- Orientações (água, refeição livre, suplementos com fórmula, rodapé), PDF e prévia no app.

### Do WebDiet
- **Micronutrientes × DRI:** barras de adequação para cálcio, ferro, sódio, potássio, magnésio, vitaminas C, A e B12, mais fibras, com referência por sexo.
- **Densidade calórica** do dia e de cada refeição, com classificação.
- **Kcal não proteica por grama de nitrogênio.**
- **Checklist de finalização do plano**, com a meta de água pelo peso (35 ml/kg).
- Protocolo de condutas com % cumprido (incorporado ao checklist).

### Da Gaia
- **Identidade visual**, adaptada às cores da Sálvia:
  - barra superior de vidro em verde-sálvia e dourado;
  - fundo claro com flor e folhas de vidro geradas para nós;
  - cartões brancos de 28px com reflexo e botões em pílula com brilho;
  - abas em pílula, fonte Geist e saudação em serifa;
  - entrada em cascata e elementos flutuando devagar.
- **Orbe "Inteligência Sálvia":** abre a leitura do consultório (quem precisa de você e atalhos). É determinístico, sem IA generativa.
- **Modo privacidade:** embaça nomes e dados para mostrar a tela em reunião ou demo.
- **Ficha com navegação lateral agrupada** (Atendimento, Avaliação, Plano, Acompanhamento).
- **Biblioteca de modelos:** 5 planos-modelo (emagrecimento, hipertrofia, vegetariano, sem lactose, controle glicêmico) que se ajustam à meta de quem recebe.
- **Personalização do PDF:** cor da barra das refeições, nome, CRN, contato, rodapé, assinatura e "cada variação em página nova", com prévia ao vivo.

## Onde a Sálvia continua à frente
- **Radar de risco de abandono**, que nenhum dos três tem com essa clareza.
- **Sazonal Chef:** a prescrição vira receita, cardápio da semana e lista de compras dentro das regras do nutri.
- **Painel da academia (B2B)** para a World Gym.
- **"Fechar a conta" e regras de receita determinísticas:** o plano bate a meta sem depender de IA.

## Fica para depois (anotado, não implementado)
- **Importação de laudos e de plano em PDF com IA** (Gaia e WebDiet): exige backend e LGPD.
- **Monitoramento com check-ins personalizados** (Gaia): hoje temos o feedback semanal.
- **Pedidos de exame**, documentos (atestado, recibo) e materiais de apoio (Gaia e WebDiet).
- **Diário alimentar com foto** e reações (WebDiet e Gaia).
- **Fármaco-nutrientes** (WebDiet).
- **Fotos de receitas** geradas no Vertex: na fila, conforme combinado.
