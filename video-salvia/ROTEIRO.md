# Sálvia: vídeo para os sócios

O vídeo tem 61,6 s, em 1920×1080 a 30 fps.

- **Música:** gerada no vidIQ (Lyria), 120 BPM, com o drop em 8 s.
- **Motor:** HyperFrames, com o método da skill `showreel-interface`.

## A ideia em uma frase

O filme abre perguntando "Mais um software de nutricionista?" e fecha respondendo "Não é ~~mais um~~ software de nutricionista. É o paciente de volta."

Cada capítulo abre com uma pílula de navegação da própria Sálvia. A prova vem sempre das telas reais do app, capturadas do link publicado.

## Mapa (compasso = 2 s)

| Tempo | Cena | O que prova | Saída |
|---|---|---|---|
| 0–4 | Gancho (escuro) | "Mais um software de nutricionista?" com a pílula dourada | zoom através da pílula |
| 4–8 | Virada (claro) | "Não. É o que traz o paciente de volta." A pílula gira e trava em "Relação". | baralho 3D das telas; a tela Início vira tela cheia **no drop (8,0)** |
| 8–14 | Radar de atenção | A câmera mergulha no radar; a anotação percorre o risco de abandono e o toast de reengajamento aparece | chicote para a esquerda |
| 14–20 | Plano alimentar | O cursor clica em "Fechar a conta"; o odômetro vai de 1.212 a 1.653 kcal e a pílula passa de âmbar a verde. Entram a qualidade do cardápio (micros × DRI) e o total do dia. | chicote para cima |
| 20–26 | Sazonal Chef | Carrossel de 10 receitas (fotos do Vertex) e a lista de compras no app | o celular vai ao centro e o mundo vira escuro |
| 26–32 | App do paciente | 5 telas reais em carrossel: hoje, receitas, compras, evolução e conversa | mergulho na conversa |
| 32–40 | Acompanhamento (respiro da música) | "O paciente fala. Você responde." Chat, feedback com nota, peso e a comparação de avaliações revelada por cortina | chicote para a esquerda |
| 40–42 | Painel da academia | 4 indicadores B2B socando nas colcheias | chicote para baixo |
| 42–47 | Por que a Sálvia | Comparativo com Prime Coach e Gaia (benchmark de 06/12) | some no vazio |
| 47–54 | Desfecho | "Não é mais um software de nutricionista." Um risco dourado corta o "mais um". | soco no tempo 1 |
| 54–61,6 | Soco e assinatura | "É o paciente de volta." Logo, "Nutrição de precisão", o ecossistema, o piloto e o link. | fade para preto |

## Como editar e renderizar

O projeto fica em `video-salvia/reel/`:
- uma cena por arquivo em `compositions/frames/`;
- o estilo em `assets/salvia.css`;
- os efeitos de som em `cues.json`.

Para conferir uma cena:
- `python _dev/shoot.py 04-plano f3f6f2 0.5 2.5`, com o servidor `python -m http.server 8765` aberto em `reel/`.

Para refazer a trilha:
- `python ~/.claude/skills/showreel-interface/scripts/sfx.py mix --cues cues.json --dur 61.6 --saida assets/trilha-final.wav --musica assets/trilha-120.wav --musica-ganho -3 --fade 1.5`

Para renderizar:
- `npx hyperframes render -o renders/salvia.mp4 -q delivery`

## Cuidados

- Os números da academia são os dados de demonstração do protótipo, e a cena avisa isso.
- O comparativo reflete o benchmark interno (`benchmark/BENCHMARK_CONSOLIDADO.md`). Para uso externo, revise com cuidado as afirmações sobre concorrentes.
