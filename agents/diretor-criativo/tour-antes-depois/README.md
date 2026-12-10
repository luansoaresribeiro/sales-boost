# Antes e Depois — Passeio pelo seu espaço (dono, 10/12)

"esse mesmo tipo de vídeo… pro tour virtual… as fotos que o cliente tinha me mandado… cards… espalhados, jogados… na tela."

## Roteiro (46,6 s, 9:16, sem a marca do cliente)

**Regra do dono (10/12):** o passeio entra **inteiro, sem cortes**; pode acelerar trechos de passagem.

| Tempo | Parte | O que aparece |
|---|---|---|
| 0–2,6 s | Abertura | faixas laranja, logo, "Das fotos / ao passeio.", "Passeio pelo seu espaço · Tour virtual" |
| 2,6–9,4 s | Antes | as 16 fotos do cliente caem como cards tortos, um por cima do outro; contador sobe até 16; "O que o cliente mandou" |
| 8,6–10 s | Transição | as faixas laranja varrem os cards: "DEPOIS — As mesmas fotos. Um passeio pela casa." |
| 9,6–41,9 s | Depois | o tour inteiro: 0–13,6 s normal (varanda → sala → escada → jantar), 13,6–31 s acelerado 1,6× (despensa, escritório, corredor), 31–38,8 s normal (suíte e banheiro); 3 rótulos |
| 41,9–46,6 s | Fechamento | leque de 3 fotos → quadro do tour, "Suas fotos. / Um passeio de cinema.", logo e getsaleboost.com |

## Fotos do cliente
Ficam **fora do repositório** (casa de uma família, com objetos pessoais). Para gerar de novo: pôr as fotos em `f/p01.jpg`…
(560 px no lado maior) e ajustar a lista `PH` (ordem de queda) e `PORT` (fotos em pé) no `overlay.html`. O número do
contador é a quantidade real de fotos.

## Como gerar de novo
1. Arte: `node rend.cjs 0 46.6 1 fr` → `ffmpeg -framerate 24 -i fr/f%04d.png -c:v qtrle -pix_fmt argb ov.mov`.
2. Base: fundo `#0E0B0A` 9,6 s + o tour inteiro em 1080x1920/24 fps (trecho do meio com `setpts=(PTS-STARTPTS)/1.6`), `concat`, `tpad` até 46,6 s, `-fps_mode cfr`.
3. `overlay` da arte sobre a base com `-fps_mode cfr -r 24`.

## Pendente
- Efeitos sonoros (cards caindo, faixas, logo) — depende do custo do download dos efeitos.
- Uso público: aprovação do dono e autorização do dono da casa.
