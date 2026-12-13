# Roteiro de validação: Sálvia (para o Lucas)

Objetivo: olhar o protótipo como nutricionista e apontar o que não faz sentido clínico. Todos os pacientes e fotos são fictícios. Se algo ficar estranho, **Restaurar demo** (menu lateral) volta ao início.

## Já testado antes de chegar em você
- A auditoria automática (`npm run audit`) roda o motor e os cálculos clínicos nos pacientes da demo. Começou com **53 problemas**; agora sobram **6**, todos o comportamento esperado: refeições em que só existem receitas “com ajuste” e o sistema prefere não sugerir.
- Corrigido por causa da auditoria: planos que não fechavam com a meta, porções absurdas (9 g de pão, 2½ ovos), proteína pelo peso total em IMC ≥ 30, Cunningham para todo mundo, receitas trocando a proteína, conversão para porções inflando a energia (agora dentro de 4%), exemplo de arroz e patinho no café da manhã, “3½ castanhas”, treino contado duas vezes (fator de atividade + MET).

## O que testar (25 min)
1. **Hoje e Pacientes:** o radar faz sentido? Teste a visão **Etapas** (arraste um paciente) e os filtros.
2. **Marina → Plano alimentar:**
   - ajuste com + e −, ⇆ equivalentes, **Fechar a conta**;
   - edite horário/nome, adicione uma refeição, use uma **refeição predefinida**, escreva uma **descrição personalizada** (lápis) e uma observação;
   - **Por equivalentes → Ativar este modo**: as porções e os exemplos fazem sentido?
   - confira o card **Qualidade do cardápio**: micronutrientes × DRI, densidade calórica e o checklist de finalização;
   - preencha as **Orientações** (insira uma fórmula), **Exportar PDF** e **Publicar**. Depois **Prévia no app**.
3. **Marina → Avaliações e Fotos:** os % de gordura por protocolo batem com o que você calcularia? Em **Fotos → Comparar**, teste “Deslizar” e o post 4:5.
4. **Juliana → Exames:** os alertas e o HOMA-IR estão corretos? **Diego → Avaliações** (protocolo da Marinha).
5. **Rafael → Energia e metas:** METs, meta de peso e equação padrão (Cunningham para quem treina pesado).
6. **Beatriz (nova) → Anamnese:** “Simular resposta do paciente” e “Aplicar às regras”. Faça uma avaliação nova.
7. **Feedbacks:** responda o do Rafael. **Agenda:** agende um feedback semanal.
8. **Novo paciente** a partir do modelo: o plano já nasce na meta?
9. **App do paciente:** registre peso, envie fotos e um feedback; veja se aparecem na ficha.
10. **Camila (vegetariana)** e **Bruno (sem lactose):** aparece algo que não deveria (receitas, trocas, exemplos de porção)?

11. **Organização (inspirada na Gaia):** em qualquer seção da ficha, abra o **"?"**: a base técnica está certa? Na Visão geral, use **Registrar consulta anterior**, as **notas privadas** e as **tags**. No Plano, veja o **trilho de ícones** e a **pílula de totais** no canto. Na **Agenda**, confirme e cancele um horário e veja o **status da semana**.

12. **Controle e segurança:** mude algo no plano e use **Desfazer** (ou Ctrl+Z fora de um campo). Desligue **"Evolução no app"** em Progresso e veja em **Ver como paciente**. No editor, use o **Acesso rápido** (energia, anamnese, exames, regras). Em **Feedbacks**, veja o ranking.

13. **Terceiro lote:** em Avaliações, use **Comparar** (anterior × tempo total) e desmarque uma data do gráfico. Em Exames › **Pedidos**, crie um pedido pela lista "Check-up metabólico" e lance o resultado. No plano, use **Usar modelo…** e **Salvar como modelo** nas orientações. Exclua algo e restaure pela **Conta › Lixeira**. Siga o **Roteiro da demonstração** no canto inferior esquerdo.

## Perguntas em aberto para você
- Porção por grupo: 30 g CHO (cereais), 15 g CHO (frutas), 25 g PTN (proteínas), 8 g PTN (laticínios), 8 g LIP (gorduras). Você usaria outras referências?
- Score do feedback: 60% adesão + fome + energia + sono. Que peso você daria?
- A franquia de 50 kcal fora do plano é boa? Por refeição ou por dia?
- Margem padrão (±10% kcal, ±15% macros) e −12% de carboidrato no dia de descanso: bons pontos de partida?
- Trocas de proteína (frango ↔ tilápia): sempre fixas ou liberáveis pelo nutri?
- Referências dos exames: algum valor que você ajustaria (vitamina D, ferritina)?
- Micronutrientes: os 8 escolhidos (cálcio, ferro, sódio, potássio, magnésio, vitaminas C, A e B12) são os que você olha? Adequado a partir de 80% da DRI faz sentido?
- Meta de água de 35 ml/kg: você usa outra referência?
- Status da agenda: consulta passada sem marcação conta como realizada. Prefere que fique pendente até você marcar?
