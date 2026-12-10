# Antes e Depois — peça de exemplo do nosso trabalho (dono, 10/12)

"vai ser mais um produto para dar exemplos do nosso trabalho… um vídeo do antes e depois um vídeo do depois. Preciso que
tenha nossa identidade visual, cores e tipografias e um motion design maneiro."

## Roteiro (30,5 s, 9:16)
| Tempo | Parte | O que aparece |
|---|---|---|
| 0–2,6 s | Abertura | faixas laranja diagonais, logo Sales Boost, "Do celular / ao comercial.", "Vídeo do seu produto · Product Showcase" |
| 2,6–9,6 s | Antes | o vídeo do cliente (celular), pílula "ANTES", "● REC", legenda "O que o cliente mandou" |
| 8,6–10 s | Transição | faixas laranja cobrem a tela: "DEPOIS — Mesmo produto. Direção de comercial." |
| 9,6–25,8 s | Depois | o nosso filme inteiro; pílula "DEPOIS"; 3 rótulos: cenário, luz e câmera, produto idêntico |
| 25,8–30,5 s | Fechamento | quadros lado a lado (antes → depois), "Seu produto real. / Vídeo de comercial.", logo e getsaleboost.com |

## Versão em uso (dono, 10/12)
Peça de divulgação **sem a marca do cliente**: o filme do "depois" entra sem o símbolo MM no canto e sem o logo no
final (o filme segura no banheiro e escurece). A regra dos logos (10/12 (6)/(8)) vale para o vídeo entregue ao cliente,
não para a nossa peça de exemplo.

## Como gerar de novo (outro cliente)
1. Trocar `thumb_antes.jpg` e `thumb_depois.jpg` (um quadro de cada vídeo, 600 px de largura) e, se quiser, os textos em
   `overlay.html`.
2. Quadros da arte (transparente): `node rend.cjs 0 30.5 1 fr` (Playwright; 732 PNGs).
3. Montar com ffmpeg: base = fundo 2,6 s + 7 s do vídeo do cliente + o nosso filme, completada com fundo até 30,5 s
   (`fps=24`, `tpad`); arte → `ov.mov` (`-c:v qtrle -pix_fmt argb`); `overlay` da arte sobre a base com `-fps_mode cfr -r 24`.
   (Sobrepor a sequência PNG direto desalinha o tempo — passar antes por `ov.mov`.)

## Pendente
- Efeitos sonoros (regra de 10/12 (14)): faixas, transição e logo — depende de conferir o custo do download dos efeitos.
- Uso público: aprovação do dono e autorização do cliente (Manuel Maia).
