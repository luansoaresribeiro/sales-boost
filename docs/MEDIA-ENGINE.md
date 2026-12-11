# Sales Boost — Motor de Mídia (Higgsfield)

> **Estado real (2026-11-13), que vale acima do aviso abaixo:**
> - **No ar:**
>   - Tour virtual contínuo (menu Tour virtual, caminhada Kling entre fotos reais, conferência de ligação v4). Cobre só parte do imóvel: 8 de 22 ambientes na Tespon.
>   - Estúdio de vídeo no GitHub Actions desde 23/11 (acabamento 9:16 + encerramento, rodada a cada 10 min, modo fila `studio_queue`). A VPS foi desligada (servidor `revoked`, nada apagado).
>   - Mobiliar uma foto (`virtual-staging`).
> - **Mobiliamento em vídeo (30/11, código pronto, sem prova):** vídeo curto "vazio → mobiliado" com câmera parada, do
>   primeiro quadro = foto real ao último = foto mobiliada aprovada pela conferência de arquitetura (`virtual-staging`, ação `video`).
>   Espera a recarga do Higgsfield para o 1º teste.
> - **Só especificado:** tour do imóvel inteiro (Frente 1) e motor próprio de vídeo (Frente 2). Ver
>   [PLANO-TOUR-COMPLETO.md](PLANO-TOUR-COMPLETO.md).
> - **Fora do modelo** (13/11): criativo para anúncio pago. A parte "(2) Criativos de anúncio" abaixo fica como histórico.
> - O aviso "Nada disto está implementado ainda", logo abaixo, é de antes de out/2026 e fica como registro.

> Como fotos reais do cliente + inteligência da estratégia viram criativos
> prontos. **Nada disto está implementado ainda** — este doc é o plano
> aprovado (ver [DECISIONS.md](DECISIONS.md)), não o estado atual. Estado
> real das peças adjacentes (que já existem) em
> [ARCHITECTURE.md](ARCHITECTURE.md) etapas 4-6 e
> [CONTENT-INTELLIGENCE.md](CONTENT-INTELLIGENCE.md).

> **Divergência registrada (2026-10-21):** parte disto já está implementada —
> vídeos curtos do imóvel (`item-videos`, inclusive 3/semana pelo calendário),
> tratamento da foto real no Vault e mobiliar virtualmente (seções do fim
> deste doc). E o "tour completo em caminhada" descrito em "Escopo agora" foi
> **substituído pelo vídeo-isca** (1 cômodo, 2 cômodos vizinhos ou abertura
> de fora) em 2026-10-09 — ver [DECISIONS.md](DECISIONS.md). Como o
> automático escolhe imóvel/foto/tipo hoje e o que melhora:
> [PLANO-CRIATIVOS.md](PLANO-CRIATIVOS.md#família-tour-virtual--como-decide-hoje-e-o-que-melhora).

## Fluxo obrigatório (fotos do cliente + inteligência da estratégia)

1. O corretor sobe as fotos reais do imóvel no catálogo ("Meus imóveis" —
   **já existe**: `marketing_ai_knowledge`, `kind:'product'`, fotos em
   `meta`, capa em `image_url`).
2. A ESTRATÉGIA decide o que criar: Hermes (tese, público, objetivo do
   mês) + calendário semanal (pilar e formato de cada espaço) + ficha +
   respostas do onboarding (faixa de preço, bairros, cliente típico).
3. O Content Agent escreve o BRIEF de cada criativo: quais fotos usar e em
   que ordem, movimento de câmera de cada uma, ângulo do anúncio,
   texto/CTA (que o `render-format` aplica depois) e qual objetivo da
   estratégia a peça serve. **O Higgsfield nunca decide sozinho — só
   executa o brief.**
4. O Higgsfield recebe as FOTOS REAIS + o brief e devolve os criativos
   (clipes, visuais de anúncio).
5. O `render-format` aplica o texto; a montagem entrega o formato final.
6. Os criativos voltam como RASCUNHO no calendário
   (`marketing_ai_test_content` com `media` + tags) → aprovação do dono →
   Instagram.

## Provedor

**Único provedor de criativos nesta fase: Higgsfield** (API:
`docs.higgsfield.ai`; capacidades conhecidas: image-to-video,
text-to-video, speech-to-video). Secret: `HIGGSFIELD_API_KEY`. Fica atrás
de uma camada de ROTEADOR (1 provedor hoje; trocar/somar sem refazer o
resto do pipeline).

**Antes de usar:** confirmar na documentação atual as capacidades,
formatos aceitos (9:16), duração, preço por uso e como avisa que terminou
(webhook ou consulta) — a doc pode ter mudado desde a última checagem.

**Primeiro contato (2026-10-02):** SDK oficial `@higgsfield/client`
(v0.2.6, `@higgsfield/client/v2`, devDependency) + exemplo em
`scripts/higgsfield/index.ts` (Seedance 2.5 texto → vídeo, 5s, 720p,
16:9), rodado com `node --env-file=.env.local --experimental-strip-types`.
**Divergência:** o SDK usa `HF_CREDENTIALS` (`key-id:key-secret`), não
`HIGGSFIELD_API_KEY` — ainda não há secret no Supabase. Resultado da 1ª
execução: a API aceitou a chave e respondeu **"Not enough credits"** —
nenhum vídeo gerado, nada cobrado. Status possíveis do SDK: `completed`,
`failed`/`nsfw` (créditos devolvidos), cancelado. Os nomes dos campos de
entrada do Seedance (`duration`, `resolution`, `aspect_ratio`) não foram
conferidos na doc (bloqueada pela rede desta sessão).

## Escopo agora

**(1) Tour virtual em vídeo:** cada foto real → clipe curto com movimento
de câmera; entrega como **carrossel de vídeos** no Instagram, na ordem da
casa (fachada → sala → cozinha → quartos → área externa), sem montagem. Se
a API gerar 1 vídeo único a partir de várias fotos, mostrar como opção
alternativa.

**Divergência / decisão do dono (2026-10-08/09):** o tour virtual virou
**vídeo único em modo caminhada** (cada trecho vai de uma foto real até a
seguinte, `last_image_url` do Kling 3.0; ver [DECISIONS.md](DECISIONS.md)),
não carrossel de clipes soltos. **Esta mesma configuração vale pro plano
pago** — o grátis é só a versão curta (6 fotos). No plano: o tour usa **todos
os ambientes** do imóvel (fotos repetidas do mesmo cômodo são descartadas),
a **ordem é decidida pelo sistema** (cômodos vizinhos; passagem sem prova
na foto fica marcada "não confirmado") e o **corretor aprova a ordem antes
de gerar**. Modelo de volume (tour completo por imóvel + recortes, ou N
tours/mês) ainda em decisão do dono.

**(2) Criativos de anúncio:** visual do Higgsfield a partir da foto real +
texto via `render-format`.
> **Divergência (13/11):** anúncios pagos estão **fora do modelo atual**. Não construir sem decisão nova do dono.

## Regras

- **Prompt de vídeo:** só movimento de câmera; proibido
  adicionar/remover/alterar objetos, mudar tamanho de cômodo, vista ou
  céu; sem texto.
- **Imagem:** pode ajustar luz/cor/alinhamento; staging virtual só com
  aviso "Imagem ilustrativa – mobiliado virtualmente" + foto original
  junto (**ainda não implementado**); nunca esconder defeito do imóvel.
- **Assíncrono obrigatório** (Supabase Free = 150s/execução, ver
  [PITFALLS.md](PITFALLS.md)): fila de jobs (pendente → processando →
  pronto/falhou), webhook ou consulta, trava de tempo, nunca ficar preso.
- **Custo de cada chamada registrado por empresa** (mesmo padrão de
  `logStrategyCost`/`agent_performance` já usado pra estratégia — base dos
  futuros créditos por uso).
- **Instagram:** carrossel com a mesma proporção entre os itens, formato
  aceito pela API, dentro dos limites; publicação assíncrona (o
  publicador de carrossel já existe, ver
  [ARCHITECTURE.md](ARCHITECTURE.md) etapa 8 — o motor de mídia só
  precisa alimentá-lo com `media[]` no mesmo formato que já usa hoje).

## Posts de bairro (entorno do imóvel) — plano aprovado 2026-10-08

Não usa Higgsfield: é **foto**, não vídeo. Lugares perto via
OpenStreetMap (distância real), foto real via Wikimedia Commons (licença
livre + crédito) ou enviada pelo corretor. A IA nunca gera a imagem do
lugar. Detalhes em [DECISIONS.md](DECISIONS.md) (2026-10-08 — Volume de
vídeo, teto do grátis e fotos do entorno).

**Volume de vídeo:** 12/mês por cliente pago (espalhados pela estratégia);
30/mês no total para os vídeos grátis do diagnóstico.

## Futuro (não fazer agora)

- Avatar do corretor (speech-to-video; exige consentimento explícito).
- Voz do corretor (ElevenLabs/`voice-tts` já existe no produto pro Jarvis
  — reusar pra isso é trabalho futuro, não imediato).
- Imóvel real no fundo do corretor (avatar + cena real combinados).
- Montagem de Reel com legenda/música (ffmpeg na VPS — risco: a VPS do
  Hermes já é instável hoje, ver [ARCHITECTURE.md](ARCHITECTURE.md)).
  **Divergência (2026-10-12):**
  - O **acabamento** já existe: vídeo em pé 1080×1920 com fundo desfocado,
    entrada e saída suaves, áudio mudo e capa. Ele roda no "estúdio de
    vídeo" na VPS. Ver a seção abaixo e [DECISIONS.md](DECISIONS.md).
  - Legenda e música continuam no futuro.
- Tour 360° (exige câmera 360°/parceiro).
- `video_blueprint` na ficha (ordem de cenas por setor, generalizando o
  "fachada → sala → cozinha..." pra outros setores).

As functions `generate-image` (OpenAI) e `generate-video` (fal.ai) ficam
como estão — `generate-video` está deployada mas órfã (zero chamadores).
Migração/unificação pro Higgsfield é item futuro, não parte deste escopo.

## Vídeo grátis do trial — Parte B (plano, não implementado)

Tabela `trial_video_claims` (migration `20261002120000`, unique por
`company_id`; leitura só pro dono, escrita só service role). A edge
function da Parte B deve:

1. Inserir a linha `claimed` com service role **antes** de chamar a
   Higgsfield. Erro `23505` (já usado) → responder **409 sem chamar a
   API**.
2. Sucesso → marcar `completed` (guardar `item_id`/`job_ref`).
3. Falha da geração → marcar `failed` e **liberar a trava (delete da
   linha)**, pra o cliente não ficar sem vídeo por erro nosso.

A Parte A (tela `TrialVideoPreviews` no resumo do trial) só lê dados e não
chama nenhuma API de vídeo.

**Divergência (2026-10-08):** a Parte B foi implementada como **tour
virtual**: `supabase/functions/trial-video` (ações `start` com 6
`photo_urls`, `status`, `coupon_seen`) + tabela `video_tours` + colagem em
`_shared/mp4concat.ts` + tela `FreeVideoCard`. A trava segue a regra acima
(linha `claimed` antes de chamar a Higgsfield; falha de trecho tenta 1x de
novo, depois `failed` e a trava é apagada). Ver
[DECISIONS.md](DECISIONS.md) "Vídeo grátis vira TOUR VIRTUAL".
**Divergência (2026-10-11):** o grátis virou **kit** (2 vídeos "drone" de
cômodos + 1 criativo de design com a foto real tratada pela Higgsfield e o
texto do `render-format`). `trial-video` agora pede 3 `photo_urls` (2 cômodos
+ 1 destaque) e o kit também pode nascer no cadastro do diagnóstico
(`diagnosis-gift`). Motor em `_shared/freeKit.ts`. Ver
[DECISIONS.md](DECISIONS.md) "Presente no diagnóstico".
**Divergência (2026-10-14):** o kit virou **1 foto → 3 artes**, sem vídeo.
`trial-video` pede 1 `photo_urls`; a linha em `video_tours` nasce com
`clips: []` e o andamento é o do tratamento da foto (`creative`). As artes
ficam em `creative.final_urls` (uma por variação de
`config.gift_creative.variants`). Ver [DECISIONS.md](DECISIONS.md) "Kit
grátis: 1 foto → 3 artes".
Notas do QA (2026-10-14): tratamento preso há mais de 20 min vira falha (a
pessoa pode tentar de novo); arte que não imprimir em 6 consultas seguidas
sai como a foto tratada sem texto. No caminho do diagnóstico, o aviso diz
"pronto" quando a foto está tratada — as artes são impressas na primeira
visita ao painel (alguns segundos de "processando").


## Production Engine (09/12 (8))
O Higgsfield pela API passa a ser o motor visual de **todos** os vídeos, e o estúdio abaixo vira a pós-produção (montagem,
texto, logo, som e cor). Livro de gasto obrigatório antes de cada pedido (`api_spend`, ver [MOTION §7b4](MOTION.md)).
Benchmark por função antes de construir o motor ([PENDENCIAS](PENDENCIAS.md) F1.5).

### F1 — o que a API do Higgsfield oferece (lido em 09/12, só leitura)
Fontes: open.higgsfield.ai/quick-start · open.higgsfield.ai/pricing · página de cada modelo em open.higgsfield.ai/models/… ·
catálogo platform.higgsfield.ai/models.
- **Fluxo:**
  - envio em `POST https://api.higgsfield.ai/<modelo>`, cabeçalho `Authorization: Key <chave>`, que devolve `request_id`;
  - consulta em `GET /requests/<id>/status` até `completed`, `failed`, `nsfw` ou `canceled`;
  - cancelamento em `POST /requests/<id>/cancel` (parar de consultar **não** cancela);
  - referências: `POST /files/generate-upload-url` → PUT → `public_url`.
- **Catálogo:** 115 modelos (91 de vídeo, 24 de imagem).
  - **Foto→vídeo:** Kling 3.0/4.0, Seedance 2.0/2.5, Wan 3.0, MiniMax H3, LTX 2.5, PixVerse.
  - **Quadro inicial e final:** Kling O3/Omni, MiniMax H3.
  - **Várias referências:** Kling O3/Omni, Seedance, Wan 3.0, Kling 4.0.
  - **Vários planos:** Kling 3.0, Kling O3.
  - **Áudio:** não há modelo só de música ou de efeitos; vários geram som junto com o vídeo.
- **Preço de lista (US$ por segundo de vídeo):**

| Modelo | US$ por segundo |
|---|---|
| Kling O3 image-reference / first-last-frame | 0,0683 (720p) · 0,086 (1080p) sem som; 0,0911 · 0,1075 com som |
| MiniMax H3 Highspeed | 0,04 (480p) · 0,06 (768p) |
| MiniMax H3 Lite | 0,025–0,04 |
| Kling 3.0 Standard com som | 0,107 |
| Kling 3.0 Pro com som | 0,144 |
| Seedance 2.0 | a partir de 0,080 |
| Seedance 2.5 | a partir de 0,118 |
| Wan 3.0 | a partir de 0,038 |
| Wan 3.0 Prime | a partir de 0,051 |
| Kling 4.0 | a partir de 0,126 |
| Kling 4.0 Flash | 0,094 |

- **Limites:** 2 gerações ao mesmo tempo (10 com US$ 25 ou mais depositados em 28 dias).
- **Cobrança:** a API é cobrada em dólar, separada dos créditos do app. Há um endpoint de preço que dá o valor exato.
- **Orçamento aprovado (dono, 09/12):** US$ 15 por dia e US$ 40 no total, gravados em `api_budget`.

### F1.4 — função do benchmark `bench-higgsfield` (09/12 (10))
- **Acesso:** só com a senha interna do agente (cabeçalho `x-bench-token`). O banco guarda só o SHA-256 em `bench_access`
  (só `service_role`); desligar = `active=false`. Não é usada pelo site nem por clientes.
- **Ações:** `upload` (imagem → `post-images/renders/<empresa>/bench`, mp4 → `videos/bench/<empresa>`), `product`
  (mesma validação da aba Produtos), `price`, `submit`, `status`, `cancel`, `ledger` e `cleanup_deleted` (só caminhos de
  empresa apagada que está em `deleted_companies_backup`).
- **Gasto:** `submit` estima pelo preço oficial por segundo (o maior da faixa) → `reserve_budget` (teto do dia e total) →
  envio → `budget_accepted`; recusa se já há 2 rodando; só aceita imagens da própria conta. `status` copia o vídeo pronto
  para `videos/bench/<empresa>/<reserva>.mp4` e fecha a reserva com o estimado (conciliação com o extrato depois).
- **Modelos liberados:** Kling 3.0 Pro (foto→vídeo), Kling O3 (referência e primeiro/último quadro), MiniMax H3 Highspeed.
  Seedance entra quando o caminho exato da API for confirmado.

### F1.5 — o que o benchmark mostrou (09/12)
- **Produto (Showcase) em 2 passos:** foto (IA de imagem troca o fundo) → checagem de fidelidade → vídeo a partir da foto.
  Prompt: `showcasePrompt.ts` (prompt-mestre do dono).
- **Foto:** Seedream 5.0 Pro (`bytedance/seedream/v5.0/pro/edit`, 2k, US$ 0,108) manteve a bancada nos 2 cenários. Kling
  Image 4.0 mudou o ângulo e tirou peça (reprovado). Qwen Image 3 recusa `prompt_extend: false` (reescreveria o prompt).
  Imagem de 2k em PNG passa de 5 MB: converter para JPG antes de guardar no `post-images`.
- **Vídeo:** MiniMax H3 Highspeed (768p, US$ 0,06/s) e Kling 3.0 Pro (1080p, US$ 0,144/s) mantiveram o produto nos 4
  movimentos. MiniMax para o volume; Kling Pro nas tomadas de abertura e órbita.
- **Kling O3 referência** (gera o ambiente direto no vídeo) trocou as cubas: não usar para produto.
- **Macro:** recorte da foto aprovada (sem gerar outra imagem) funciona.
- **Rodada 3 (filme v2):** só Kling 3.0 Pro (nitidez igual em todo o filme). Para lateral, pedir "TRUCK RIGHT — a câmera desliza fisicamente num trilho": só "lateral tracking" quase não move. Envio pela `bench-higgsfield` estoura a memória acima de ~7 MB: comprimir o filme (crf 22) antes.
- **Rodada 4 (filme v3, 10/12):**
  - ângulos novos com o Seedream, usando como referência a foto aprovada e os quadros reais;
  - no Kling, funcionam "CRANE DOWN" (a câmera desce) e "rente como num slider"; não funciona "rack focus";
  - montagem com corte seco numa grade de 100 BPM (plano de 3 batidas = 1,8 s), conferida por `shotListIssues`.

## Estúdio de vídeo na VPS (2026-10-12)

Peças:
- **`media_jobs`:** a fila.
- **`vps-worker`:** a ponte entre a VPS e o sistema.
- **`public/vps/worker.mjs`:** roda na VPS e é servido pelo próprio site.
  Se atualiza sozinho a cada hora.
- **`public/vps/install.sh`:** o instalador.

Fluxo:
1. `tourEngine.advanceTour` recebe todos os trechos prontos.
2. Se o interruptor `vps_reel_finish` estiver ligado e houver servidor
   online, ele cria o trabalho `reel_finish`. O tour fica `assembling` com
   `assembly.mode = 'vps'`.
3. A VPS pega o trabalho (`claim`), monta com ffmpeg e sobe o vídeo no
   mesmo caminho de antes, no bucket `videos`. A capa vai pro
   `post-images/video-covers/`.
4. A VPS chama `complete`, que confere o arquivo no Storage e marca o tour
   `completed`.
5. Se não der certo, o tour volta pra colagem antiga sozinho.

O botão "Testar antes × depois" refaz o vídeo pronto mais recente em
`vps-test/`, sem mexer no original.

**Saída da VPS (23/11):** o mesmo estúdio roda no GitHub Actions (`.github/workflows/video-studio.yml`, `worker.mjs once`), a cada ~10 min, em modo fila (`feature_flags.studio_queue`): o tour entra na fila sem precisar de servidor online e espera até 90 min. O monitor passa a olhar a fila (trabalho > 30 min = alerta).

**Vigilância:** o monitor da plataforma (`platform-monitor`, a cada 10 min)
tem o serviço "Estúdio de vídeo (VPS Hostinger)". Com o acabamento ligado,
se o servidor ficar 5 min sem sinal, chega "🛡️ INCIDENTE CRÍTICO" no Telegram
do dono, com o comando pra reiniciar. Quando ele volta, chega "✅ SERVIÇO
RECUPERADO". Enquanto isso, os vídeos saem do jeito antigo.

Comandos (rodar no terminal da Hostinger):
- **Instalar:** gerar o comando na tela (Configurações → Servidor).
- **Atualizar na mão:**
  `curl -fsSL https://getsaleboost.com/vps/install.sh | sudo bash -s -- update`
- **Remover:**
  `curl -fsSL https://getsaleboost.com/vps/install.sh | sudo bash -s -- uninstall`
- **Ver o log:** `journalctl -u salesboost-worker -n 50`

## Mobiliar virtualmente (2026-10-14)

- Function `virtual-staging` (`start` → `status` → `result`), endpoint
  Higgsfield `/alibaba/qwen-image-3/edit` (o mesmo do criativo do kit).
- Entrada: só foto REAL que já está em `meta.photos` do item. Instrução por
  estilo + aviso da legenda ficam na ficha (`config.virtual_staging`).
- Saída: o dono aprova o antes/depois; a imagem vai pra
  `meta.staged_photos` (separada). `catalog-package` (carrossel do imóvel)
  usa até 2 delas logo após a capa e cola o aviso na legenda.
- Custo: por foto (mesmo modelo do criativo do kit). Teto mensal por
  empresa `VIRTUAL_STAGING_MONTHLY_CAP` (padrão 10); tabela
  `virtual_staging` registra cada pedido.
- Teste no ensaio (1 geração, estilo Moderno, foto de corredor quase vazio):
  sofá/almofadas/quadro entraram, porta/espelho/piso iguais. O
  enquadramento muda um pouco (saída 3:4) — documentado como divergência.

### Mobiliamento virtual em VÍDEO — especificação do dono (2026-11-13; não implementado)

> **Ordem:** só depois de fechar o teste do tour e a simplificação de usabilidade. Nada de código antes disso.
> **Ideia central:** não vender um vídeo de IA, e sim uma ferramenta de apresentação imobiliária que ajuda o comprador a ver o
> potencial do imóvel sem confundir isso com a realidade física dele.

**Onde fica:** dentro da aba **Tour virtual**, como função separada. O tour mostra o imóvel como ele é; o mobiliamento mostra
possibilidades para os cômodos vazios. Não abrir aba nova agora.

**Fluxo em 7 passos.** Nenhum vídeo é cobrado antes de a imagem ser aprovada.
1. O cliente escolhe o cômodo vazio. O sistema só aceita cômodo realmente vazio.
2. Escolhe um estilo de decoração predefinido: **Contemporâneo, Luxuoso, Minimalista ou Praiano**. As instruções de cada estilo
   ficam na ficha (`config.virtual_staging`, regra 6).
3. O Sales Boost gera a imagem mobiliada. Já existe: `virtual-staging`.
4. O cliente aprova ou pede outra versão.
5. O Sales Boost gera o vídeo.
6. O cliente aprova o vídeo.
7. O cliente publica ou baixa.

**O vídeo:** 9:16, de 6 a 8 s, em três cenas.
1. **Original:** o cômodo vazio por 1–2 s, igual à foto real.
2. **Transformação:** transição suave e controlada da foto original para a mobiliada, com movimento discreto de câmera.
3. **Resultado:** o ambiente mobiliado parado tempo suficiente para olhar os detalhes.

Deve parecer uma apresentação imobiliária profissional, não um truque de IA. No fim, a tela final com logo e chamada (estúdio).

**Regra técnica principal:** **não usar geração de vídeo para reconstruir o ambiente inteiro**, porque a IA de vídeo pode mudar
detalhes físicos durante a animação mesmo com a imagem final certa.
- **Preferência:** gerar a imagem mobiliada e montar o vídeo como uma transição controlada entre as duas fotos (original →
  mobiliada) com movimento discreto, ou seja, uma montagem e não uma geração.
- **Se usar vídeo gerado** e a estrutura não for preservada, o resultado não é usado.

**Fidelidade** (conferida antes de liberar a imagem e o vídeo):
- não alterar dimensões, paredes, portas, janelas nem piso;
- não bloquear passagens nem inventar portas ou janelas;
- respeitar a perspectiva e a iluminação originais;
- não colocar móvel incompatível com o tamanho do ambiente;
- guardar sempre a imagem original para comparação (original e mobiliada lado a lado);
- se a IA não conseguir preservar a estrutura, não gerar o vídeo.

**Transparência:**
- o vídeo não pode fazer parecer que o imóvel já está mobiliado;
- a etiqueta **"Imagem ilustrativa – mobiliado virtualmente"** fica **visível dentro do vídeo durante toda a parte mobiliada**,
  e não só na legenda (a legenda pode ser apagada);
- aprovação do dono antes de publicar (regra 1).
- **Achado (2026-11-12):** hoje a foto mobiliada pode ir para a página pública sem a etiqueta. Corrigir antes de lançar.

**Custo e produto (a medir, nada decidido):**
- **Custo real** = imagem mobiliada + vídeo ou montagem + tentativas extras + armazenamento e processamento + margem.
  Os US$ 0,42 por cômodo eram só a estimativa do vídeo.
- **Pacotes a testar:**

  | Pacote | O que entrega |
  |---|---|
  | 1 cômodo | imagem + vídeo |
  | 3 cômodos | pacote de transformação |
  | Imóvel completo | apresentação de vários ambientes |

- O preço vem depois do custo medido e da validação comercial, junto da conta dos Boosts (ver [PRODUCT.md](PRODUCT.md)).

## Vault com foto real (2026-10-14)

- `creative-generate` (`generateForCompany`): quando a ficha tem
  `config.real_photo_first = true` e o catálogo tem fotos, a imagem de
  cada post genérico vem de uma foto real sorteada do catálogo, tratada
  pela Higgsfield (`/alibaba/qwen-image-3/edit`, 1k, 3:4) e guardada em
  `post-images/renders/<empresa>/vault-real-*.png`.
- Espera até ~75s pelo tratamento; se não vier, usa a foto real crua
  (nunca trava o post). Carrossel: foto real crua em cada slide.
- Custo: 1 edição por post genérico. Sem teto próprio ainda — o volume é o
  do Vault (já limitado pelo plano).

## Tour virtual completo — menu próprio (2026-11-10)

**Divergência com o "vídeo-isca" (09/10):** o tour completo voltou, num menu próprio ("Tour virtual"). Os vídeos
curtos do card do imóvel continuam como estavam. Decisão em [DECISIONS.md](DECISIONS.md).

**Fluxo:**
1. A tela (`src/pages/dashboard/TourVirtualPage.tsx` + `TourBuilder.tsx`) chama `item-videos` `plan_tour`.
2. O servidor dá nota às fotos que faltam (`_shared/photoScore.ts`) e devolve a ordem (`_shared/tourOrder.ts`
   `orderTour`): abertura de fora → `walk_order` da ficha → fotos sem cômodo identificado.
3. O dono muda a ordem. A tela recalcula as passagens com a cópia `src/lib/tourOrder.ts`.
4. "Gerar" chama `creative-generate` `tour_piece`, que confere o imóvel e o estúdio, faz a legenda com as travas
   (`runVideoSlot` com `full`) e o encerramento, e chama `item-videos` `create` (`kind: 'tour'`, só pelo servidor).
5. `item-videos` recalcula os trechos pela nota gravada (`tourSegments`) e confere o teto com a soma deles.
   Depois manda cada trecho com a instrução do seu tipo (`clips[i].prompt`/`seconds`, em `tourEngine.submitAll`).
6. O estúdio da VPS junta todos os trechos + encerramento num Reels 9:16. O vídeo entra na peça, que aparece em
   Aprovações.

**Trechos** (imóvel inteiro, zero cortes desde 2026-11-11 à tarde; as regras anteriores ficam como histórico, ver DECISIONS):

| Tipo | Quando | Duração |
|---|---|---|
| `pair` | **com 2 fotos ou mais, todo trecho** (imóvel inteiro, zero cortes — dono, 2026-11-11 à tarde): caminhada da foto i até a i+1. Passagem que a ficha não confirma = `walk_unconfirmed` (amarelo na tela, aviso no post) | 6 s |
| `pair` com `entry` | a foto i é DE FORA (fachada/vista, ou varanda escolhida pelo dono): a câmera entra no imóvel pela abertura visível, com a instrução `pair_in` (passagem `walk_in`, amarela) | 6 s |
| `opening` / `room` | só num tour de 1 foto | 5 s |

> **Histórico (registrado, não apagado):** de manhã em 11/11 a foto de fora virava abertura própria com corte automático
> `enter` (#144), e o dono podia pedir ✂️ (#142). Os dois foram substituídos pela regra acima, a pedido do dono.

**Critérios de aceite do tour (gate técnico, dono, 11/11).** "Zero cortes" quer dizer continuidade **visual**: uma
única trajetória de câmera, sem salto de posição, mudança brusca de perspectiva ou "teletransporte". Cada trecho é
conferido sozinho, e um trecho ruim não é escondido pelo resto:

| Critério | Esperado |
|---|---|
| Fidelidade à foto inicial | sem elemento inventado |
| Fidelidade à foto final | chega no ambiente certo |
| Continuidade na junção | último quadro do trecho i ≈ 1º quadro do trecho i+1, sem salto |
| Arquitetura | sem parede, porta, corredor ou cômodo inventado |
| Movimento | suave e estabilizado |
| Transição | coerente com as fotos reais |

**Teste real (Tespon, 11/11, 8 fotos, US$ 3,53):**

| # | Passagem | Resultado |
|---|---|---|
| 1 | piscina (de fora) → salão | ⚠️ dissolveu: a foto não mostra porta de entrada |
| 2 | salão → sala de jogos | ✅ |
| 3 | sala de jogos → sala de baixo | ⚠️ caminho inventado entre andares: faltava a foto da escada |
| 4 | sala → jantar | ✅ |
| 5 | jantar → hall | ✅ |
| 6 | hall → quarto | ✅ |
| 7 | quarto → banheiro | ✅ |

Nenhum corte: o maior salto entre quadros vizinhos foi 0,25, abaixo do nível de corte. A próxima melhoria (fotos de
ligação) está no ROADMAP.

**Conferência de ligação, 1º uso real (Tespon, 11/11, depois do #147):** a v1 (Haiku 4.5, pergunta direta) foi rodada nas
mesmas 8 fotos e comparada com o vídeo acima:

| # | Passagem | Vídeo | v1 disse | Certo? |
|---|---|---|---|---|
| 1 | piscina → salão | ⚠️ | falta porta | ✅ |
| 2 | salão → jogos | ✅ | falta passagem | rígido demais |
| 3 | jogos → sala de baixo | ⚠️ | ligação visível | ❌ (a escada só aparece na foto de destino) |
| 5 | jantar → hall | ✅ | falta passagem | rígido demais |
| — | terraço (porta de vidro) → salão | — | falta porta | ❌ (a porta de vidro aparece) |

O erro do caso 3 é o perigoso (deixa gerar um trecho que inventa o caminho). Por isso a **v2** (`CHECK_VERSION = 2`,
Sonnet 5.5, ~US$ 0,01 por par): descreve as duas fotos antes de decidir; no mesmo andar aceita a abertura visível em
qualquer uma das fotos; troca de andar só com a escada visível na FOTO 1. Resultado da v1 guardado no imóvel é refeito.
**v2 nas mesmas fotos (21:22):** bloqueou o caso 3 (jogos → sala de baixo) ✅, mas bloqueou por engano hall → quarto e
quarto → banheiro (✅ no vídeo), ficou "incerto" no terraço com porta de vidro e nunca disse "ligação visível". Rígida
demais para uso. **v3** (`CHECK_VERSION = 3`): a IA só relata fatos (foto de fora?, mesmo andar?, escada na foto de
saída?, porta entre fora e dentro visível?) e a regra `decidePassage` decide, seguindo o que o vídeo real mostrou:
dentro de casa no mesmo andar passa; troca de andar só com escada na foto de saída; de fora para dentro só com a porta
aparecendo. **v3 nas mesmas fotos:** acertou as 5 passagens boas e o terraço → salão, mas deixou passar
jogos → sala de baixo (a IA disse "mesmo andar"; a escada só aparece na foto de destino) e ficou "incerto" na
piscina → salão. **v4:** escada só na foto de destino bloqueia ("falta foto da escada"); de fora para dentro com porta
"incerta" também bloqueia; os fatos que a IA respondeu ficam guardados junto (`facts`) para conferir erros.
**v4 nas mesmas fotos:** 7 de 7 iguais ao vídeo real — bloqueia piscina → salão ("falta porta") e jogos → sala de
baixo ("falta escada"), libera as 5 boas e o terraço → salão.

**Reteste pago (11/11, Tespon):**
| Trecho | Resultado | Custo |
|---|---|---|
| terraço (de fora, porta de vidro) → salão | ⚠️ sem corte e a câmera entra pela porta de vidro, mas pelo vidro aparece a sala de baixo (poltrona branca) que "vira" o salão no fim — a porta do terraço dá para a sala de baixo, não para o salão | US$ 0,504 |
| terraço → sala de baixo (o par certo) | ❌ falhou 3 vezes (sem cobrança). **Causa (log, 12/11): o saldo de créditos do Higgsfield acabou** ("Your credit balance is too low"). A tela só dizia "passagem falhou 2x"; agora o motivo do fornecedor fica guardado e aparece em português no Tour virtual | US$ 0 |

**Aprendizado:** a conferência sabe se a PORTA aparece, mas não sabe PARA QUAL cômodo ela dá. Quando o dono escolhe a
ordem, um par "porta visível" ainda pode ligar ao cômodo errado. Próximo passo: na tela, junto do ✅, mostrar "confira:
essa porta dá para o próximo cômodo?" (só texto, sem custo).

**Instrução de câmera:** "drone" orienta só o movimento. A IA não pode inventar geometria, arquitetura, cômodos, móveis
nem paisagem que as duas fotos não sustentem.

**Orçamento:**
- o tour completo não refaz trecho sozinho (`max_attempts: 1`);
- só reenvia pedido que nunca foi aceito, porque esse não é cobrado;
- se o tour falhar, `cost_usd` = soma dos trechos que ficaram prontos.
- **Próximo passo, ainda não feito:** reaproveitar trechos já pagos quando o dono refaz o tour.

As caminhadas se encadeiam: a foto de fim de uma é a de começo da próxima.

**Divergência corrigida (2026-11-11):** com a caminhada contínua (#142), a foto de fora passava a caminhar até a
foto seguinte (ex.: vista → hall). Isso obrigava a IA a inventar o caminho de fora até a porta (regra 4). Agora toda
foto de fora tem abertura própria e corte automático para dentro.

**Fila de espera:** o tour completo não entra na fila "aguardando estúdio". Se a VPS estiver fora do ar, a tela avisa
e nada é cobrado.

### Teste da área social (chamado de "imóvel inteiro" na hora) — 13/11 (Tespon) — trecho passou; imóvel inteiro NÃO (8 de 22 ambientes — ver PLANO-TOUR-COMPLETO.md)

- **Tour:** 8 fotos reais, 7 caminhadas de 6 s, abrindo de fora (`outside_first`): terraço → sala de baixo → sala de jantar → despensa/área de serviço → hall → corredor → quarto → banheiro, mais o encerramento do estúdio (logo + "Me chama no direct"). Vídeo de 41,3 s, 1080×1920.
- **Ligações:** as 7 passagens saíram "sim" na conferência v4 antes de gerar; nenhuma foi forçada com "gerar mesmo assim".
- **Conferência:**
  - corte: `ffmpeg scene>0.25` não achou nenhum corte;
  - folha de quadros 1/s e zoom 2/s nas passagens de risco:
    - a sala → jantar passa ao lado da escada, e o jantar já aparece atrás dela na foto real;
    - a despensa → hall sai pela porta do fundo, que aparece na foto da despensa;
  - nenhuma parede, porta ou cômodo inventado.
- **Custo:** US$ 3,528 (7 × US$ 0,504), gravado em `video_tours.cost_usd`; nenhuma falha, nenhuma regeração.
- **Fora do tour:** o andar de cima (salão, jogos, piscina), porque o imóvel não tem foto da escada. A conferência bloqueia esse caminho, que é o comportamento certo.
- **Achado na legenda (corrigido no mesmo PR):**
  - **Problema:** a legenda abria com "A fachada já entrega o endereço. Depois, a porta abre…" e dizia "da entrada até a varanda", mas o vídeo começa no terraço e termina no banheiro. Os números (180 m², 4 quartos, preço) vinham do cadastro e estavam certos.
  - **Causa:** o prompt só dizia "começando de fora, passando pelos ambientes".
  - **Correção:** `tourRoomLabels` (`_shared/tourOrder.ts`) passa ao prompt os ambientes reais na ordem do vídeo, com a proibição de citar fachada, entrada ou cômodo fora da lista.
  - **A peça deste teste** (`7e0f544c…`, em Aprovações, nada publicado) ficou com a legenda antiga: o dono edita ou descarta.


## Product Showcase — câmera sob controle (10/12 (11))

- **Biblioteca de movimentos** (`src/lib/showcaseCamera.ts`): 7 aprovados (aproximação, truck lateral, grua descendo,
  slider rente, luz varrendo com câmera parada, afastamento, quadro fixo), foco reprovado, órbita sem teste no Kling.
  Só Kling 3.0 Pro; MiniMax H3 só para nada (no filme 3 o movimento saiu parado/flutuando/aos trancos).
- **Receita do pedido** (`takePrompt`): preservação → 1 movimento aprovado + alvo → lente → luz igual à foto → não parece
  IA → proibições. `takeIssues` barra modelo errado, foto-base no ângulo errado e movimento lento em corte curto.
- **Checagem de movimento** (`scripts/motion-check.mjs`, ffmpeg): 1−SSIM entre o começo e o fim (mín. 0,12) e por meio
  segundo (média mín. 0,07; pedaço ≤ 1,45× a média); "parado" ≤ 0,06. Calibrada nas 20 tomadas dos 3 filmes da bancada.

## Arquitetura 2.0 — cérebros de etapa (10/12 (12))

- `src/lib/studioBrains.ts` (+ `_shared`): `planFilm()` liga **Diretor Criativo** (`CreativeBrief`: conceito, sensação,
  4 batidas, hero shot = plano mais longo do 3º ao penúltimo, look, função de cada plano) → **Diretor de Fotografia**
  (`ShotSpec`: movimento aprovado, lente, `LightDesign` key/fill/rim/contraste/kelvin/reflexos, composição, profundidade,
  foto-base, `stillPrompt` + `takePrompt`) → **Pós-Produção** (`PostSpec`: batida, cortes secos, `GRADES` com filtro ffmpeg,
  símbolo/logo, `SoundPlan` desenhado). `filmIssues()` barra filme sem batida, sem hero (ou hero < 1,2 s), plano sem luz,
  câmera fora da biblioteca, cor diferente do look e falta de variedade.
- **QC:** Motion QC = `scripts/motion-check.mjs`; Visual QC = `VISUAL_QC` (7 notas) + `visualVerdict` (média ≥ 4, nada < 3,
  fidelidade 5), notas gravadas em `flow_tests.scores`.

## Portões e critérios objetivos (10/12 (13))

- `studioBrains.ts`: `preTakeIssues(shot, BaseCheck)` (portão A: fidelidade, ângulo visto = ângulo pedido, luz),
  `montageIssues(shots, TakeUse[])` (`MIN_SECONDS` por movimento, hero ≥ 1,8 s, tomada nunca 2×, trecho dentro da tomada;
  entra em `filmIssues`), `VISUAL_GRID` (5/3/1 por critério), `AUTO_FAIL` (9 itens) e `visualVerdict(scores, autoFail)`,
  `MOTION_QC_PT` com os números de `scripts/motion-check.mjs`.
- Som pesquisado (10/12, sem fonte oficial acessível daqui): Envato Elements ≈ US$ 16,50/mês anual; Epidemic Sound Business
  US$ 30/mês anual ou US$ 75 mensal; Artlist Pro ≈ US$ 25/mês anual; ElevenLabs SFX ≈ US$ 0,12/min. Conferir antes de assinar.

## Som e 3 cérebros em todos os tipos (10/12 (14))

- `src/lib/soundDesign.ts` (+ `_shared`): `SFX_CATALOG` (IDs Epidemic Sound escolhidos via `search_sound_effects`),
  `MOVE_SFX`, `MIX`, `sfxTimeline(shots, {seed, heroId, setting, cutHits})`, `soundIssues`, `ffmpegMix`. Sem música.
  Licença: "One download covers one track in one video" → cada vídeo chama `download_sound_effect` de novo.
- `src/lib/studioFamilies.ts` (+ `_shared`): `STUDIO_FAMILIES` (arco, hero, Criativo/Fotografia/Pós, efeitos e checagem
  extra por tipo) e `briefIssues`. O vídeo do produto continua com o planejador completo (`studioBrains.ts`).

## Motor do vídeo do produto (F3, 10/12 (17))

- `src/lib/showcaseEngine.ts` (+ `_shared`, idênticos): `startOrder(pedido)` monta a ficha com `planFilm` (cenário de
  `SCENE_SETTINGS` conforme "Onde o seu produto aparece?", memória = filmes anteriores do produto/conta) e os pedidos:
  uma foto-base por ângulo (`STILL_MODEL`, referências = fotos reais, frente primeiro) e uma tomada Kling por plano.
- `nextJobs(estado)`: até 2 ao mesmo tempo, dentro do teto, tomada só com a foto-base aprovada.
- `advance(estado, evento)`: `enviado` · `pronto` · `falhou` · `portao_a` (`preTakeIssues`) · `portao_b` (resultado do
  `motion-check`) · `portao_c` (`visualVerdict`). Refaz 1 vez; depois segura.
- `montageSpec`: filtros ffmpeg de vídeo (trim por plano, 1080x1920/24, concat, cor do filme, pausa para o logo) e de
  áudio (`ffmpegMix`), com `montageIssues` e `soundIssues`.
- Preços `PRICES_USD` (página oficial, 09/12); `ENGINE_RULES.videoCapUsd = 8` (confirmado pelo dono, 10/12 (18)).
- Simulação: `node --experimental-strip-types scripts/sim-showcase-engine.mjs` (Higgsfield falso). Testes:
  `scripts/test-showcase-engine.mjs` (12).
- Ainda não ligado ao Higgsfield de verdade nem à máquina de montagem; os cenários de "uso" são de banheiro (vieram da
  bancada) — produto de outro tipo precisa de cenários próprios antes do 1º pedido real.

### Ligado ao Higgsfield (11/12 (20))
- `supabase/functions/showcase-produce`: dono (login) → `get` · `authorize` · `revoke`; agente (senha interna) →
  `start` (produto do cadastro, cenário do pedido, memória dos filmes anteriores do produto) · `tick` (consulta o enviado,
  guarda em `renders/<empresa>/engine/<pedido>/` ou `videos/engine/<pedido>/<empresa>/`, envia o próximo só com
  `engine_spend_ok`) · `gate` (portões A/B/C).
- `_shared/higgsfieldApi.ts`: preços, senha interna, `submitJob` (reserva → liga ao pedido → envia → aceito) e
  `pollReservation`; usado também pelo `bench-higgsfield`. Simulação: `deno run --allow-env scripts/sim-higgsfield-api.ts`.
- `jobInput` (motor): foto-base = Seedream com até 3 fotos reais, 2k, 9:16; tomada = Kling sobre a foto-base aprovada, 5 s, sem som.
- Tela: `EnginePanel` no pedido do Showcase (etapa, gasto × estimado × teto, pedidos, autorizar/pausar).

## Material aplicado (11/12 (21))
- `showcaseVariety.ts`: `ENVIRONMENTS` (banheiro, cozinha, backsplash, mesa, lareira, externa, piso, escada — superfície e
  cenários de dia/noite), `PIECE_SETTINGS` (o sorteio de peça pronta continua nos cenários de antes).
- `showcasePrompt.ts`: `materialStillPrompt` (`MATERIAL_PRESERVE`/`MATERIAL_NEGATIVE`, acabamento e espessura).
- `studioBrains.ts`: `planFilm({ material })`, `env` por plano (Versatilidade: abertura/desenvolvimento no 1º ambiente,
  valorização no 2º, fechamento no último), `AUTO_FAIL` + veio/acabamento/espessura.
- `showcaseEngine.ts`: `materialPlan` (só ambientes permitidos; "Deixe com a gente" não repete o último), foto-base por
  ângulo **e** ambiente, chapa como 1ª referência.
- Cadastro: `company_products.kind/material/applications`; ficha `vertical_playbooks` 'materiais'.
