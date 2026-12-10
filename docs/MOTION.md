# Motion — sistema de vídeo em motion graphics para qualquer empresa

> **Direção do dono, 07/12** ([decisão](DECISIONS.md#2026-12-07--motion-graphics-para-qualquer-empresa)). Este documento é a
> fonte do motion: o que vale aqui prevalece sobre os docs do produto imobiliário (guardado). O portal do cliente, o
> briefing, o pagamento e o CRM do Sales Boost continuam e servem ao motion.

## 1. O que é
Um sistema que produz vídeos de **motion graphics** para qualquer tipo de empresa, no **Higgsfield**. O cliente conta o
negócio no briefing; o sistema escolhe o estilo, monta o storyboard, produz, confere a qualidade e entrega.

## 2. Modos do Higgsfield (cada um com o seu papel)
| Modo | Para quê | Nunca para |
|---|---|---|
| **Higgsedit** (workflow `/video-editing`) — **o centro** | montar o vídeo **por código**: texto animado, formas, ícones, logo, máscaras, transições, câmera 2.5D. Exato, segue a marca, editável e refeito igual | — |
| **Gerar imagem + gerar vídeo** (Seedance, Kling…) | só cenas ilustradas ou realistas: personagem, ambiente, produto em 3D | texto, logo, ícones, gráficos |
| **Katana** | só quando o cliente pede "igual a este vídeo" ou manda filmagem própria | modo principal |

**Regra de ouro:** texto, logo, ícones e gráficos **sempre** saem do Higgsedit, nunca da IA de vídeo.

## 3. Catálogo de referências (o ativo mais importante)
Cada estilo tem 3 partes:
1. **o vídeo de referência**;
2. **a ficha do estilo**: técnica (tipografia cinética, 2D flat, 3D, colagem, líquido…), ritmo, transições, paleta, tipos
   de negócio e objetivos para os quais funciona;
3. **um modelo pronto no Higgsedit**, com as animações daquele estilo já programadas.

As referências são **inspiração**: não copiar o trabalho de outros estúdios cena por cena. Os modelos são nossos.

**Biblioteca no painel (dono, 07/12):** `/owner/biblioteca` guarda os **estilos** (ficha, referência, modelo Higgsedit) e
os **motions** — animações prontas, **18 tipos × 3 estilos = 54** (texto: palavra a palavra, máscara, destaque, riscar,
troca, contador · logo: revelação, assinatura final · transições: varredura, zoom através, máscara circular, deslize/corte
· ícones: traço, formas e setas · fundo animado · foto/produto: zoom com profundidade, moldura de celular/tela · chamada:
botão e WhatsApp). Montados no Higgsedit, sem IA de vídeo; gerados aos poucos: primeiro os **10 essenciais × 3 estilos = 30** (dono, 07/12), os outros só quando um storyboard pedir; a IA escolhe motions prontos (sem crédito) em vez de gerar a cada vídeo, com
custo informado antes (render medido no M0). "Elementos visuais" viraram motions (dono, 07/12). Nada é apagado.

**Storyboard fica no pedido (dono, 07/12):** cada pedido tem o seu storyboard na linha de produção (Produção → ficha →
"🗒 Storyboard"), com "Aprovar storyboard e produzir" e "Pedir ajuste". Os roteiros-base por tipo continuam no sistema como
ponto de partida. Piloto: o pedido de teste do agente virou o pedido do **Café Brasa** (empresa fictícia), com o storyboard
esperando o dono.

## 4. As 4 responsabilidades (o Claude não decide tudo sozinho)
1. **Briefing (Intake):** o questionário vira a ficha do cliente — negócio, produto, público, objetivo, tom, marca (logo,
   cores, fontes), duração e formato. Base: o briefing de 7 etapas que já existe (`presentationForm.ts`).
2. **Diretor Criativo (Claude):** escolhe de 1 a 3 estilos do catálogo, **justifica** e gera o storyboard cena a cena
   (duração, texto, elementos, movimento, transição, som).
3. **Produção:** cada cena vai para o modo certo, partindo do modelo do estilo; o Higgsedit junta tudo no final.
4. **Controle de Qualidade** (para o dono não revisar tudo na mão):
   - **texto e logo:** o texto do projeto comparado com o do storyboard, letra por letra;
   - **visual:** quadros de cada cena; o Claude compara com o storyboard e o estilo (cores da marca, enquadramento,
     elemento faltando, texto cortado);
   - **técnico, por medição:** duração, formato (9:16 / 16:9), volume do áudio, quadros pretos ou congelados;
   - **cenas da IA de vídeo:** checagem mais rígida (mãos, objetos que mudam, texto falso);
   - **falhou:** refaz só a cena, **no máximo 2 tentativas**, com teto de custo; se ainda falhar, vai para o dono com o
     motivo.

## 5. Aprovação humana — substituída em 09/12 (3)
- **Desde 09/12** (dono: "confiar que o produto seja gerado e entregue na hora"), o vídeo é gerado e entregue sozinho.
  - A **checagem automática** do Controle de Qualidade segura só o vídeo com problema e avisa o dono.
  - Há teto de gasto por vídeo e por dia.
  - O logo é usado sempre **sem fundo** (removido na produção).
- **Antes:** o dono aprovava o storyboard, antes de qualquer custo, e o vídeo final. Ver [DECISIONS 09/12 (3)](DECISIONS.md).

## 6. Na tela do cliente: os 4 robozinhos
Enquanto o vídeo é produzido (prazo de 5 dias úteis depois do pagamento), "Minha apresentação" mostra **4 robôs** —
Briefing · Diretor Criativo · Produção · Controle de Qualidade — andando e trabalhando (animação ilustrativa, reaproveita a
fábrica 3D guardada). O robô em destaque segue a **etapa real** do pedido. Tudo fica **dentro da animação** (dono, 07/12):
o nome de cada robô flutua sobre a cabeça dele, e a mensagem da equipe (o comentário do dono no CRM) aparece num balão
apontando para o robô em destaque — sem mensagem, o balão diz a etapa real. Nada afirma o que não está acontecendo.

## 6b. No painel do dono: a linha de produção (dono, 07/12)
> **09/12 (3) e (5):** a aba Produção saiu do menu (guardada no código; a entrega passa a ser automática). A receita de
> cada tipo fica na aba **Fluxo**; em 09/12 (6) a Biblioteca e os aprendizados dos testes entram nela.

Cada vídeo pago tem, na ficha do cliente, a **linha de produção**: o passo atual (Storyboard → **Aprovar storyboard** →
Produção → Controle de Qualidade → **Aprovação final**) e **cada pedido feito ao Higgsfield** (Higgsedit, imagem, vídeo,
Katana) ou ao Claude, com cena, referência do job, créditos gastos, link do resultado e situação (rodando, aprovado,
falhou, refazer). A tela de Produção soma os créditos contra a verba do piloto (250) e mostra o que espera o dono.
Cena com mais de 2 refações aparece em alerta. O cliente vê só o passo: os robozinhos seguem o passo real.

**Entrega (dono, 07/12):** no passo "Aprovação final", o dono envia o **arquivo original** (MP4/MOV, até 50 MB) para o
cofre privado da Sales Boost, assiste na ficha e clica em **"Aprovar e entregar"**: o vídeo aparece na tela do cliente,
sai o e-mail "Seu vídeo está pronto" e o cliente baixa **o mesmo arquivo, sem compressão** ("Baixar em qualidade
original"). Links temporários de 1 hora; ninguém de fora acessa o cofre. Arquivo maior: link externo (plano B).

## 7. Piloto (antes do catálogo inteiro)
3 estilos (**confirmados pelo dono em 07/12: tipografia cinética, 2D flat, premium minimalista**), 1 briefing de uma empresa fictícia, o storyboard
e o vídeo final. Objetivo: ver a qualidade e o custo reais. **Teto: 250 créditos do Higgsfield** (dono, 07/12).

| # | Etapa | Sai | Custo |
|---|---|---|---|
| M0 | Teste de bancada do Higgsedit: 5 s com texto + logo + forma, sem IA | 1 MP4 + custo e tempo do render | medido aqui |
| M1 | Catálogo dos 3 estilos: ficha + modelo Higgsedit de cada | 3 fichas + 3 modelos com prévia | ~5–10 créditos (ilustrações) |
| M2 | Briefing → ficha do cliente; empresa fictícia preenchida | ficha validada | 0 |
| M3 | Diretor Criativo: estilos com justificativa + storyboard | **aprovação do dono** | Claude ~US$ 0,05 (hipótese) |
| M4 | Produção: 3 vídeos de ~30 s (1 por estilo) | vídeos | render + até 2 cenas de IA (35 créditos cada) |
| M5 | Controle de Qualidade com refação limitada | relatório por vídeo | Claude ~US$ 0,10–0,30 (hipótese) + refações no teto |
| M6 | **Aprovação do dono** + custo real × estimado | seguir / ajustar / parar | 0 |

**Pronto quando:** 3 vídeos de ~30 s da empresa fictícia, relatório de qualidade sem erro bloqueante, texto e logo 100%
iguais ao storyboard, custo real por vídeo medido e as duas aprovações do dono.

**Custos de referência (consultados em 07/12, sem gastar):** cena de IA de 5 s (Seedance 2.5) = 35 créditos; imagem
(GPT Image) = 0,75 crédito. O Higgsedit não é geração de IA; o custo do render no ambiente do Higgsfield é medido no M0.
Conta hoje com 0 créditos: o piloto depende de recarga.

**Risco técnico que o piloto responde:** o Higgsedit roda no ambiente do Higgsfield, chamado por um agente (o Claude com o
Higgsfield conectado), não pelas funções do servidor. No piloto o agente opera direto; para automatizar (cliente paga →
vídeo sai) será preciso um "trabalhador" com acesso ao Higgsfield. Decidir com o custo real em mãos.

**Ficha do cliente (M2):** `clientSheet.ts` transforma o briefing na ficha que o Diretor Criativo usa (tipo, formato pelos
canais, roteiro-base, estilos, marca, provas só confirmadas e o que falta). Exemplo com a empresa fictícia do piloto:
[motion/ficha-exemplo.md](motion/ficha-exemplo.md). Na ficha do cliente do painel: "📋 Ficha do cliente" + copiar.

## 6c. Produção automática (dono, 07/12)
"Quando eu clico em produção, já comece a produzir no Higgsfield." Aprovar o storyboard (ou avançar para "Produção") põe o
pedido na **fila do agente** (`agent_status = queued`). O agente (Claude com o Higgsfield) produz cena a cena a partir dos
motions da Biblioteca, registra cada pedido ao Higgsfield, roda o Controle de Qualidade e deixa o vídeo no cofre; a ficha
mostra na fila · produzindo · parou (com o motivo, ex.: sem créditos) · pronto. O dono não sobe vídeo: só assiste e clica
"Aprovar e entregar". A mensagem para o cliente continua na ficha.

**O agente (tarefa agendada aprovada pelo dono em 07/12):** de hora em hora, das 8h às 22h (Brasília), abre um agente na
nuvem com Supabase + Higgsfield. Regras: fila vazia → encerra sem gastar; teto por vídeo = 1,5 × a estimativa do storyboard
(+ render medido) e nunca acima da verba restante de 250; sem saldo/verba → "parou" com o motivo; texto/logo/ícones só no
Higgsedit; máx. 2 refações por cena; registra cada pedido em `presentation_jobs`; roda o Controle de Qualidade; marca o
vídeo montado como **vídeo final** (`is_final`) e põe o pedido em "Aprovação final". O agente nunca entrega, nunca fala com
o cliente e nunca apaga nada. O "Aprovar e entregar" copia o vídeo final para o cofre e entrega num clique.

## 7b. Tipos de vídeo e revisões (dono, 07/12 (2))
- **30 s:** Produto ou serviço em destaque · Oferta ou lançamento · Convite (evento ou inauguração).
- **60 s (e 90 s, versão completa):** Apresentação da empresa · Apresentação comercial · Pitch para patrocinadores ou parceiros.
- **Em todas as durações: "Outro"**, com caixa de texto para o cliente dizer para que é o vídeo (dono, 07/12).
- **Cadastro:** os cartões de 30/60/90 s mostram só a duração (sem preço e sem descrição); o preço aparece na revisão, antes de pagar (dono, 07/12).
- Cada tipo = perguntas próprias no briefing + estrutura de cenas pronta (ponto de partida do Diretor Criativo) + estilos
  recomendados do catálogo.
- **Revisões:** 1 rodada incluída (texto, cor, troca de imagem), entregue em até 2 dias úteis; mudar o roteiro é pedido novo.
- **Entrega:** o resultado do Higgsfield vai direto para o cofre ("Usar como vídeo final"); o dono só assiste e aprova.

## 7b2. Som, estilo e marca (dono, 09/12)
- **Logo:**
  - **obrigatório na ficha da empresa**;
  - por padrão, todo vídeo leva o **logo pequeno, discreto e um pouco transparente no canto inferior direito**, o vídeo inteiro;
  - ele some na abertura e no final, onde o logo aparece grande;
  - o cliente pode desligar ("Logo pequeno no canto: Não");
  - sempre feito no Higgsedit, nunca pela IA de vídeo.
- **Novas perguntas no fim do briefing do vídeo:**
  - **clima da música** (animada, calma, elegante, impactante ou sem música);
  - ~~narração~~ e ~~legenda na tela~~: **saíram em 09/12 (7)** (ver abaixo);
  - **sons que combinam com o negócio** (opcional, 09/12 (7));
  - **vídeo de referência** (link, opcional);
  - **o que NÃO pode aparecer** (opcional).
- **Ficha de produção:** traz tudo isso na seção "Som, estilo e marca". O storyboard segue a ficha.

## 7b4. Production Engine (dono, 09/12 (8)) — vale por cima do "Higgsedit no centro"
- **Visual:** o Higgsfield, **pela API**, gera cenas e sequências a partir das fotos reais. **Pós:** o nosso estúdio
  (ffmpeg + `render-format`) faz a montagem, texto, logo, tipografia, som e cor. O Higgsedit deixa de ser o centro.
- **Ordem de trabalho e regras:** [DECISIONS 09/12 (8)](DECISIONS.md). O motor só é construído depois do benchmark por
  função (F1.5).
- **Orçamento:**
  - todo pedido à API reserva antes (`reserve_budget`), marca aceito (`budget_accepted`), fecha (`budget_settle`) e
    concilia (`budget_reconcile`);
  - os tetos estão em `api_budget` (em US$; 0 até o dono aprovar).

## 7b5. Cérebros de produção (dono, 09/12 (12))
- **Um cérebro por tipo de vídeo**, com o texto do dono ("SALES BOOST — PRODUCTION ENGINE · THREE CREATIVE INTELLIGENCE
  SYSTEMS"), guardado em `src/lib/brains.ts` (cópia em `_shared`):
  - **01 Product Showcase:** diretor de comerciais de produto de luxo;
  - **02 Apresentação:** diretor de filme de marca e motion design;
  - **03 Tour:** diretor de cinema de arquitetura.

  Vale também a **diretiva universal**, que termina num teste final de 7 perguntas para cada tomada.
- **Quem usa:** o agente que monta o storyboard, escolhe os movimentos e faz a checagem criativa lê `brainPrompt(família)`
  antes de cada vídeo. O prompt-mestre do Showcase (`showcasePrompt.ts`) é a parte do cérebro 01 que vai direto para a IA.
- **Na tela:** a aba Fluxo mostra o cérebro no topo de cada tipo, com o resumo em português, o princípio, o teste final e o
  texto completo.
- **Adendo do Cérebro 01 (dono, 10/12):** corte seco, 7–9 planos variados e pelo menos 2 planos premium, numa grade de
  100 BPM. Fica em `showcaseEdit.ts`, e `shotListIssues` reprova o filme que não cumprir.
- **Cérebro 04 — Comercial (10/12 (4)):** anúncio para vender, com as fotos reais do cliente. É um rascunho do agente e o
  dono revisa. Usa o mesmo critério de edição do Cérebro 01.
- **Limpeza junto (pedido do dono):** as receitas do Fluxo deixaram de citar o Higgsedit (substituído em 09/12 (8)) e o custo
  em créditos. O Showcase agora descreve os 2 passos validados no teste e o custo real em dólar.

## 7b3. Som sem narração e produção v2 (dono, 09/12 (7))
- **Nenhum vídeo tem narração.** O som é uma camada própria: música no clima escolhido + ambiente + efeitos do material ou
  mecânicos + transições. "O áudio reforça a imagem, não compete." A direção de som de cada família está na aba Fluxo.
- **Produção v2** (a partir da análise externa do fluxo, aprovada pelo dono): direção de arte antes das cenas. O caminho é
  direção visual (8 opções, escolhida pelo sistema) → referências aprovadas pelo dono → **Production Blueprint** (regras
  globais + cada cena) → cenas → checagem técnica + **checagem criativa com nota** (entrega sozinho com média ≥ 4 e nada
  abaixo de 3). Itens V1–V6 no [PENDENCIAS](PENDENCIAS.md).
- **Direções visuais:** Luxury Editorial, Cinematic Commercial, Modern Minimal, Futuristic, Industrial Premium, Lifestyle,
  Bold Advertising e Architectural Film.
  - Cada uma tem câmera, luz, cor, composição, ritmo, motion e som.
  - Os 3 estilos de motion antigos viram a camada de motion delas.
  - **Referências:** o agente grava em `direction_refs` (status `proposto`, só links públicos, uma nota curta de por quê);
    o dono aprova no Fluxo. O blueprint usa só as aprovadas.
- **Production Blueprint** (`src/lib/blueprint.ts`): é o storyboard com `version: 2`, `family`, `global` (conceito, emoção,
  direção + por quê, referências aprovadas, paleta, luz, contraste, câmera, motion e som) e, em cada cena, o propósito, o
  plano, a câmera, a luz, a composição e o som.
  - **Apresentação:** a cena também traz hierarquia, tipografia e fundo.
  - **Showcase/tour:** a cena também traz a foto real, a vista e o prompt com "no text".
  - **Showcase:** traz ainda a ficha de identidade do produto e o nível (1/2/3).
  - Gravado por `storyboard_save`, que recusa o blueprint incompleto (`blueprintIssues`). O storyboard antigo continua aceito.
- **Checagem criativa** (`src/lib/qualityScore.ts`): 8 critérios de 1 a 5 (câmera e enquadramento, luz, consistência,
  materiais, movimento, edição e ritmo, som, marca).
  - `deliveryVerdict` decide entre **entregar** (média ≥ 4 e nada < 3), **refazer** as cenas fracas (há tentativa e teto)
    ou **segurar** e avisar o dono.
  - Cena de alto risco sempre fica para o dono.
  - A checagem técnica vem antes: resolução e fps, cintilação, salto de câmera, objeto deformado, volume e sem narração.

## 7c. Product Showcase (dono, 09/12)
- **O que é:** uma segunda linha de vídeo no "O que você quer criar?", em que o produto é o protagonista.
- **Pacotes:** os mesmos do vídeo de apresentação (30/60/90 s). O preço é definido por último.
- **4 tipos, todos em PT e EN e em qualquer duração:**
  - **Hero Product Film:** close-ups de veios e textura, iluminação, movimentos de câmera;
  - **Lifestyle Product Film:** o produto aplicado no ambiente (mármore na cozinha, bicicleta encostada na casa);
  - **Features & Details:** acabamento, espessura, textura, tonalidade;
  - **Product Reveal:** revelação cinematográfica de um lançamento ("Reveal", não "Review", confirmado pelo dono).
- **Briefing:**
  - em todos os tipos: nome do produto, **fotos reais do produto (mínimo 3: frente, detalhe de perto, tamanho ou uso)** e material, acabamento, tonalidade e medidas, só o que for real;
  - Lifestyle: onde aplicar;
  - Features & Details: o que destacar;
  - Reveal: nome e data do lançamento.
- **Regra de produção:**
  - o **produto** é sempre o das fotos reais; cor, veio, acabamento e medidas nunca são inventados;
  - no Lifestyle, só o **ambiente em volta** pode ser criado por IA (não é o espaço do cliente);
  - texto e números só no Higgsedit e só os do briefing.
- **Ficha de produção:** traz o produto, as fotos e essa regra.

- **3 níveis (09/12 (7)):**
  - **1, preso às fotos (padrão):** cada cena parte de uma foto real, e o movimento fica dentro da vista que existe.
  - **2, reconstrução:** só com 4+ ângulos, incluindo lado e trás. É conferida contra as fotos e vale como alto risco.
  - **3, CAD do fabricante:** link na aba Produtos; é a geometria exata.
  - **Mapa de fotos:** cada cena diz a foto e a vista (frente, lado, costas, detalhe, uso). Girar sem fotos de lado e de trás
    é recusado.
## 8. Em aberto (decisão do dono)
- as referências de motion que viram os primeiros estilos (links ou vídeos);
- o formato final do briefing (quais perguntas) — hoje o de 7 etapas;
- como cobrar do cliente final (os pacotes de 06/12 estão em vigor no portal até o dono mudar);
- os tipos de 90 s (hoje: os de 60 s na versão completa).
