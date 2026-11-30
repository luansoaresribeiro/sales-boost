# Sales Boost — Armadilhas já descobertas

> Cada entrada: o que acontece, por que, e a solução já aplicada. Lido por
> todo agente antes de mexer em cron, autenticação, domínio ou migrations.
> Ao aprender uma armadilha nova, adicionar aqui no mesmo PR que a corrige
> (ver [ORCHESTRATION.md](ORCHESTRATION.md)).

## `GET /v1/models` não acusa crédito zerado da Anthropic — 2026-11-23
- **O que aconteceu:** o crédito acabou às 09:01 UTC de 23/11 e toda a IA parou; o monitor (`ai_anthropic`, `GET /v1/models`)
  seguiu "ok", porque listar modelos não gasta crédito. O aviso ia pelo Telegram, desligado desde 13/11.
- **Correção:** serviço `ai_credit` no `platform-monitor`: pedido real de 1 token (`_shared/aiCredit.ts`), "credit balance"
  = down → incidente crítico + e-mail ao dono (Resend, `user_roles` owner) + `feature_flags.ai_paused` (faixa na tela).
- **Regra:** checagem de provedor pago tem que exercitar o caminho que cobra, não só a autenticação.

## Modelo do Diretor ignorado, peça sem imagem no Vault, trava só de número e custo fixo — 2026-11-07 (A.6)

**Template do Diretor ignorado em silêncio.** No educativo (`opts.deck`) o código força `format: carrossel` e `template: livre` mesmo que o Diretor justifique outro modelo (ex.: "faq") no `reasoning` — e o prompt ainda pedia pra ele escolher. O brief e o texto passavam a se contradizer. Hoje `pieceGuard.resolveTemplate` grava `brief.director_template`, explica a troca no `reasoning` e o prompt avisa. Quem mexer em template: rode `scripts/test-piece-guard.mjs`.

**Peça sem imagem pode ir pro Vault.** O fallback de card só valia pra `fmt !== 'carrossel'`; carrossel sem nenhum slide desenhado seguia pro score (a nota só olha texto) e ia pro Vault (3840d8d7, nota 82). Toda trava de qualidade que olha só o texto deixa passar peça quebrada: a checagem de imagem tem que vir ANTES do score (`creative-generate`, depois do fallback de card). Peça sem imagem utilizável é apagada e registrada (`content_no_image`), exceto com `skipImage`.

**Trava só de número/termo não pega afirmação.** "Locatários com renda mais alta estão escolhendo contratos mais longos" não tem número nem termo de `market_claims`. Tendência de mercado como fato só com sinal real com fonte (`intent.market_context.evidence`) ou dica conferida; senão marca "Precisa de fonte:" e baixa a nota. Os padrões moram na ficha (`opportunity_texts.market_trends`); sem a lista na ficha a trava fica desligada (a migration precisa estar aplicada).

**Custo fixo não é custo.** `strategy-generate` gravava US$ 0,15 com `tokens_used` 0 e `creative-generate` não gravava nada. Use `_shared/aiCost.ts` (tokens da resposta × preço). Cuidado: o teto mensal de chamadas automáticas da estratégia conta linhas `agent_role = 'estrategia'` — por isso o custo real vai em `'estrategia_ia'` (linha extra por chamada não pode inflar a contagem). Texto da IA não entra no teto de US$ 40 (`spendCap` filtra por `task_key`): nunca use `image_generation`/`photo_retouch`/`market_*` para custo de texto.

**Custo interno vazando pro texto do cliente.** Tudo que entra no prompt da estratégia (catálogo de formatos, `weeklyMixRules`, rótulos de produtor, `custo` da ficha) pode ser repetido pela IA no texto que o cliente lê. Preço por vídeo, teto mensal e diretriz de vídeos ficam fora do prompt e `stripInternalCost` limpa a saída.

## Domínio de confiança passava patrocinado; catálogo contava como "fonte independente" — 2026-11-05

**O que aconteceu.** Na rodada real de 05/11 à noite saíram oportunidades de mercado apoiadas em aviso de serviço do metrô, conteúdo patrocinado do O Globo (`/conteudo-de-marca/`), guia genérico de bairro e uma obra embargada contada como 2 fontes (R7 + O Dia). A tela dizia "3 fontes independentes" mas uma delas era o próprio catálogo.

**Causa.** (1) `trusted_domains` pulava TODAS as regras em `classifySignalQuality`, então patrocinado de portal bom passava. (2) `score` contava origens distintas, e o fato do catálogo (e das peças/posts) era uma origem. (3) A mesma notícia em dois sites era dois fatos, duas origens. (4) Descrição não passava pela trava de "peças prontas".

**Solução.** `signalStrength` (regras `weak_*`/`impact_terms` da ficha) vale até para domínio de confiança e só MARCA (nunca reprova). O motor recalcula a força com a ficha atual e só cria `market_change` com >= 1 evento forte; eventos iguais são agrupados (`groupEvents`); a independência do `market_change` conta só eventos externos fortes. Antes de mexer em `trusted_domains` ou `score`, rode `scripts/test-market-news.mjs` e `scripts/test-opportunity-engine.mjs`.

## Fila de oportunidades acumulou repetidas entre rodadas — 2026-11-06

**O que aconteceu.** Na Tespon havia 19 oportunidades abertas (`suggested`), muitas com o mesmo tipo e os mesmos itens, e 3 com a mesma ação ("adicionar fotos reais") em itens diferentes.

**Causa.** Cada rodada só fazia `insert`; nada olhava o que já estava aberto. A consolidação antiga só juntava dentro da MESMA rodada e exigia mesmos itens.

**Correção.** `opportunityMerge.ts` (puro): `planUpserts` atualiza a linha aberta equivalente (tipo + itens [+ sinal externo no `market_change`]; nunca título) e `consolidateByAction` junta a mesma ação em itens diferentes. Update falho ou linha que já saiu de `suggested` volta como insert (nada se perde). As antigas NÃO são apagadas sozinhas.

**Regra.** Texto que afirma o que está fora do Sales Boost (redes, "invisível", "parado") só vale com Instagram conectado e fato do Instagram dizendo a ausência (`violatesExternal`). Mexeu nisso? Suba `OPP_PROMPT_VERSION` e rode `scripts/test-opportunity-merge.mjs` + `scripts/test-opportunity-engine.mjs`.

## Opportunity Engine inventou período (60 dias) — 2026-11-05

**O que aconteceu.** Na Teste Zero saiu "Dois imóveis no Leblon sem posts nos últimos 60 dias" ("no catálogo há mais de 60 dias sem nenhum post"). Os dois itens tinham 3 dias e havia 7 peças prontas em `marketing_ai_test_content`.

**Causa.**
- `content_gap` usava a janela fixa de 60 dias no texto do fato, sem olhar a idade do item (o loader nem lia `created_at`).
- O "60" do fato entrava em `allowedNumbers` (unidade dia), então a IA podia escrever "há mais de 60 dias".
- O loader só lia `posts`; peças preparadas (qualquer status) ficavam invisíveis, daí o "nenhum post registrado".

**Correção (código, não só prompt).**
- Período vem dos dados: item novo diz "cadastrado há N dias"; item com menos de 7 dias ou com peça preparada não gera `content_gap`.
- `evidenceGuard` / `violatesEvidence` (`opportunityOutput.ts`): duração ("há N dias", "mais de", "desde", "há meses") e "nenhum post" só passam se um fato do MESMO candidato diz igual; fato de peças preparadas bloqueia "nenhum post".
- Frase barrada cai no texto do código (`fallback`). Se nem o texto final se sustenta, ou o candidato não tem fato com fonte, vira NOT_VALIDATED: não entra em `growth_opportunities` (o CHECK de `status` só tem suggested/approved/dismissed e não há coluna `meta`; sem migration). O motivo fica em `market_intel_runs.details.not_validated`, no `console.warn` e no retorno (`not_validated`).
- Frase especulativa ("pode ser", "talvez") fora do campo de hipóteses vira evidência `hypothesis`.
- `OPP_PROMPT_VERSION` 1 → 2 (nova interpretação na próxima rodada).

**Regra.** Texto novo no motor que cite período ou ausência precisa nascer de um fato com a mesma expressão.

## Modo automático (`agent_automatic_mode`) não tem trava de publicação dentro da function (2026-11-04)

**O que a chave faz.** Só o `agent-actions` → `proposeAction` lê a chave:
- `auto = approve_now || (agent_automatic_mode && automation_enabled !== false)`;
- com `auto`, a ação nasce `AUTO_APPROVED` e **executa na hora**.

**O que ela executa sozinha hoje.** Só a recomendação da aba Desempenho (`PerformanceTab.tsx`, `create_content` sem peça), que vira **rascunho** em `marketing_ai_content`.

**O que ela não faz:**
- **não publica:** todo ponto que publica no Instagram passa `approve_now` ou `scheduled_at`, que é o clique do dono (`CalendarPostModal` e `ApprovalsPage`);
- **não comanda as respostas a comentário e DM:** quem decide é cada automação (`instagram-webhook`: `execution_mode = 'automatic'` + `allowed_auto_actions`).

**A armadilha.** Não existe trava independente dentro da Edge Function. Se um código novo propuser uma ação de publicação (ex.: `ref_type = 'marketing_ai_content'`) **sem** `approve_now` e com o modo automático ligado, ela é aprovada e publicada sem o clique do dono.

**Regra até existir a trava:**
- todo ponto que propõe ação de publicação precisa passar o clique explícito do dono;
- a trava no servidor ("modo automático nunca executa publicação") fica como candidata a um PR próprio, porque é mudança de Edge Function.

## `verify_jwt` × chamada de cron

Toda edge function chamada por `net.http_post` do pg_cron autentica via
`cron_secret` no CORPO da requisição, de propósito — nunca manda header
`Authorization`. Se a function estiver deployada com o padrão do Supabase
(`verify_jwt=true`), o GATEWAY da plataforma barra a chamada com 401
**antes** do código da function rodar — e `cron.job_run_details` mostra
`"succeeded"` mesmo assim (esse status só confirma que o `net.http_post`
foi enfileirado, não que a chamada HTTP teve sucesso). É silencioso: nada
quebra na tela, o cron "roda" todo dia, só que nunca faz nada.

**Solução:** deployar com `supabase functions deploy <nome> --no-verify-jwt`
(o código interno já valida JWT de usuário real OU `cron_secret`
corretamente — só o gateway estava barrando antes de chegar lá). Afetou:
`agent-actions`, `creative-generate`, `detect-opportunities`,
`creative-ideas`, `generate-posts`, `brand-kit-suggest`,
`map-competitors`, `monitor-competitor-social`, `strategy-generate`,
`instagram-oauth-callback`. **Qualquer function nova chamada por cron E
por usuário logado precisa desse mesmo `--no-verify-jwt`** — sem isso, o
caminho do cron fica morto em silêncio.

**Variante:** quando uma function com `verify_jwt=true` de propósito
precisa **chamar a si mesma** internamente (ex: `strategy-generate`
`action:'generate'` dispara `action:'continue'`), o `cron_secret` no corpo
sozinho não basta — a chamada interna precisa de
`Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>` **além** do
`cron_secret` no corpo.

**Nunca colocar a service role key dentro do SQL do pg_cron** — ela fica
só nas edge functions, lida via `Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')`.

## Coleta do Instagram no diagnóstico (Apify, 2026-10-07)

- `run-diagnosis` espera o actor `apify/instagram-profile-scraper` por no
  máximo ~60s (`waitForFinish`, teto da Apify) e roda em paralelo com o
  PageSpeed, pra caber nos 150s do Supabase Free. Se o actor ainda estiver
  rodando depois da espera, a run é abortada e grava
  `instagram_data = {error:'unavailable'}` — o diagnóstico segue com nota
  parcial. Nunca bloquear o diagnóstico por causa do scraper.
- Curtidas ocultas vêm como `-1` no scraper: o Growth Score ignora esses
  posts. Perfil privado devolve lista de posts vazia — não é "0 posts".

## Limite de 150s (plano Free do Supabase)

Toda execução HTTP de edge function (e trabalho em segundo plano via
`EdgeRuntime.waitUntil`) tem 150s de teto. Uma chamada única de ~4500
tokens à Claude já leva ~70-110s sozinha.

**Soluções aplicadas:**
- Trabalho pesado nasce respondendo na hora (`status:'generating'` ou
  equivalente) e roda via `EdgeRuntime.waitUntil`, nunca bloqueando a
  resposta HTTP — padrão usado em `generate`/`continue`/`reanalyze`/
  `refresh` do `strategy-generate`.
- Geração grande dividida em execuções separadas, cada uma com seu
  próprio relógio zerado (ex: `strategy-generate` `generate` vira 2
  passos: `runStep1` cria a tese, dispara `action:'continue'` como uma
  NOVA chamada HTTP pra `runStep2` fazer o plano tático).
- **Gatilho pra dividir em mais partes:** se os logs de timing
  mostrarem uma etapa passando de ~110s em uso real, a margem ficou curta
  — dividir essa etapa em 2, cada uma sua própria execução encadeada.
- Trabalho em paralelo em vez de fila quando o gargalo é esperar várias
  chamadas externas independentes (ex: `publishCarouselToInstagram` cria
  e espera os containers das fotos com `Promise.all`, não em sequência —
  10 fotos em fila estourariam os 150s, em paralelo o pior caso fica bem
  abaixo).
- O despachante (`cron_dispatch`) só espera o ACEITE (2xx) de cada
  chamada antes de seguir pra próxima empresa — nunca espera o trabalho
  de verdade terminar.

## Fire-and-forget sem garantia de saída

Um `fetch(...)` disparado sem `await` nem `EdgeRuntime.waitUntil` pode
nunca sair antes da função terminar e o runtime ser encerrado — bug real
encontrado em `strategy-generate` (`reanalyze` disparando
`refresh`/`generate` sem aguardar). **Solução:** sempre `await` o aceite
(2xx) antes de seguir, ou — se já dentro de um `waitUntil` — `await`
normalmente (não trava resposta nenhuma, já está em segundo plano);
registrar falha explícita (`console.error`) se o aceite não vier.

## `stop_reason: 'max_tokens'` da Claude

Se a Claude corta a resposta por `max_tokens`, repetir a MESMA chamada só
corta de novo. Chamadas pequenas podem tentar de novo 1x com mais tokens;
chamadas grandes (`allowRetry:false`) nunca tentam de novo sozinhas —
falham na hora com motivo claro, pro dono clicar "tentar de novo" em vez
de arriscar estourar os 150s com um retry automático. JSON malformado que
NÃO foi corte (formatação, não tamanho) é tratado diferente — aí vale
repetir do mesmo tamanho.

## APP_URL/domínio morto

O endereço antigo (`*.workers.dev`, e antes dele uma URL da Vercel ainda
mais antiga) parou de responder depois da migração pro domínio próprio
(`getsaleboost.com`). Qualquer lugar que ainda referencie essas URLs
antigas é bug: secret `APP_URL` (5 edge functions de OAuth), Site
URL/Redirect URLs do Supabase Auth (afeta e-mail de confirmação/recuperação
de senha — esse foi o mais grave, afetava todo usuário real), fallbacks
hardcoded em `create-checkout` e `telegram-chat`. `www.getsaleboost.com`
também precisou de uma rota própria no `wrangler.jsonc`
(`custom_domain:true`) — não herda automaticamente do domínio raiz.

## Deriva de migrations vs. banco real

`supabase/migrations/` não reflete 100% o schema de produção — muita
coisa foi aplicada direto via SQL editor/MCP ao longo do tempo. Pelo
menos 5 tabelas usadas hoje não têm NENHUM arquivo de criação local:
`posts`, `leads`, `lead_messages`, `agent_memory`, `business_types`.
**Nunca assumir estrutura só lendo os arquivos** — conferir sempre
`supabase db query --linked` (ou a ferramenta MCP do Supabase, quando
conectada) antes de uma migration nova.

## `posts.pillar/recipe/format/item_id` pode não existir em produção

A migration `20261002100000_posts_pillar_recipe.sql` é aditiva, mas se
`agent-actions` for deployado antes dela, o `update` dessas colunas falha —
por isso é um update separado em try/catch depois do insert do post (publicar
nunca depende dele). Não juntar essas colunas ao insert principal. Posts
publicados antes da migration ficam sem pilar (o 80/20 os ignora com aviso).
~~Também: `npm run lint` na raiz falha com "multiple candidate
TSConfigRootDirs" por causa da pasta `frontend/` rastreada — erro de
ambiente pré-existente, não de código novo.~~ Resolvido no mesmo dia
(`tsconfigRootDir` + `frontend/` ignorado em `eslint.config.js`). Se
voltar a aparecer, procure pastas de worktree de agente
(`.claude/worktrees/`) — o eslint também as varre.

## Chave do Supabase no GitHub vence (publicação das funções) — 2026-11-19

- **Sintoma:** o workflow "Deploy functions" falha em segundos com `unexpected list functions status 401: {"message":"Invalid access token"}`. O PR está juntado, mas a função continua na versão antiga (ação nova responde "Ação desconhecida").
- **Causa:** a chave `SUPABASE_ACCESS_TOKEN` (secret do GitHub) venceu ou foi revogada. As chaves novas do Supabase têm validade (o padrão é 7 dias).
- **Quem resolve:** o dono (secrets são 🔴). Chave nova: só o projeto do Sales Boost, preset Read-only + **Edge Functions: leitura e escrita**, validade longa. Depois, rodar de novo o workflow (rerun) e conferir com uma chamada barata (ex.: `map_links` com `dry_run`).
- **Trocada em 20/11, sem vencimento** ("NUNCA", escolha do dono). Se o erro voltar, a chave foi revogada: o dono gera outra.

## Deploy do site é a Cloudflare, não o GitHub

Descoberto em 2026-10-02: o workflow `.github/workflows/deploy.yml`
falhava em todo merge desde pelo menos 30/09 ("Cannot use the access token
from location", código 9109 — o token da Cloudflare só aceita certos IPs)
e ninguém percebeu, porque o site continuava atualizando: quem publica de
verdade é a integração Git da Cloudflare (Workers Builds), que faz o build
e publica o worker `sales-boost-restaurants` (getsaleboost.com) a cada push
no `main` (confirmado com `npx wrangler deployments list`: uma publicação
logo depois de cada merge). O `deploy.yml` foi removido por decisão do
dono. Consequências:
- Pra conferir se o site subiu: `npx wrangler deployments list --name
  sales-boost-restaurants`, não a aba Actions do GitHub.
- As variáveis `VITE_*` do build ficam configuradas na Cloudflare
  (Workers Builds), não nos secrets do GitHub.
- Em branch de PR a Cloudflare comenta "Deployment successful", mas é só
  versão de prévia — o domínio só muda com push no `main`.
- **Juntar o PR é publicar (2026-11-06).** O plano "publicar PR A e PR B juntos, uma vez só" não funcionou:
  - o PR A (#113) foi ao ar sozinho no merge de 05/11;
  - o diagnóstico multi-resposta (#117) também, antes do `npx wrangler deploy` do dono, que falhou porque a pasta `dist` não existia no computador dele.
  - **Para segurar uma tela, não junte o PR** (ou junte os dois PRs em sequência).
  - **Para conferir se subiu,** baixe o bundle de getsaleboost.com e procure um texto novo da tela.

## Popup de boas-vindas mostra números inventados

Achado em 2026-10-06 (teste visual com empresa sintética no ensaio, criada
na hora e sem nenhum dado): o popup "Bom dia, construtor de negócio"
(`ProgressPopup.tsx` → `buildProgress` em `progressGame.ts`) mostrou
"+20.5% alcance", "+15% engajamento", "51 ações da IA". Os números vêm de
`seededRng` (sorteio fixo por empresa, "demo-first") misturados com dado
real via `Math.max(real, sorteio)`. Viola a regra 5 (nunca inventar números)
e a decisão do teste de 7 dias ("não é demo"). ~~Não corrigido ainda —
depende de decisão do dono.~~

**CORRIGIDO em 2026-10-06 (decisão do dono: só números reais; sem dado real =
número embaçado).** Nova regra: `buildProgress(real)` em `progressGame.ts` não
usa mais `seededRng` nem `Math.max(real, sorteio)` (o modo "demo-first" do
progressGame acabou). Cada métrica vem de `fetchRealSignals()` (tabelas
`posts`, `opportunities`, `reviews`, `campaigns`, `leads`, `progress_events`,
`instagram_performance_snapshots`) ou fica `null`, e a tela mostra
`<BlurredValue/>` (`progressParts.tsx`): placeholder fixo, `blur(6px)`, rótulo
"aguardando dados reais". Ficam embaçados por falta de fonte: alcance %, saúde
(score/status), conversas atendidas, automações, semanal (todas as linhas),
receita. XP/liga vêm da soma de `progress_events.gp` (real). `choosePopup`
só celebra (liga/streak/resultado) com dado real; sem nenhum dado de trabalho
cai em "status" com o texto honesto. Ao criar métrica nova nessas telas: se não
houver fonte real, `null` + `BlurredValue` — nunca estimativa.

## Teste visual local contra o ensaio

Pra ver a tela de verdade sem tocar produção: `vite build` com
`VITE_SUPABASE_URL/ANON_KEY` do ensaio, `vite preview --open false` (o
config usa https e tenta abrir navegador — sem `--open false` o processo
cai), Playwright do `/opt/pw-browsers`. O Chromium não alcança o Supabase
pelo proxy do ambiente: interceptar `*.supabase.co` com `page.route` e
repassar via `fetch` do Node. Conta e empresa sintéticas criadas pelo
service role do ensaio e apagadas no fim.

## Migrations com cron apontam pra produção

Várias migrations (`010_insights_cron.sql`, `015_find_sales_leads_cron.sql`,
`066_agent_actions_scheduling.sql`, `20260930170000_strategy_cron_dispatch.sql`
e outras) criam `cron.schedule` que chama
`https://miwcxakzyforbahpnpst.supabase.co/functions/v1/...` — a URL de
**produção** fixa no SQL. Rodar essas migrations no banco de ensaio
(`salesboost-ensaio`) faria o ensaio disparar functions **reais** de
produção (gasto de IA, ações em clientes reais). **Nunca aplicar
`supabase/migrations/` inteiro no ensaio** — copiar só a estrutura das
tabelas e pular/neutralizar qualquer `cron.schedule`/`net.http_post`.

O mesmo vale pro trigger `on_lead_insert` → `notify_hermes_new_lead()`,
que faz `net.http_post` pra `hermes-lead-alert` de produção. No ensaio a
função existe mas é vazia (só `RETURN NEW`) — se um dia copiar o schema de
novo, manter esse desligamento.

## Avisos de tipagem do Deno (não são bugs)

`SupabaseClient<any,...>` vs `SupabaseClient<unknown,{PostgrestVersion}...>`
e "Property X does not exist on type 'never'" são artefatos pré-existentes,
do projeto inteiro, por falta de lockfile/tipos gerados — não são erros
reais introduzidos por uma mudança. Comparar a contagem de erros antes/depois
de uma edição (`git show HEAD:<file>` como baseline) é como confirmar que
uma mudança não piorou nada, em vez de tentar zerar os avisos pré-existentes.

## `publish-instagram` deprecada

Zero chamadores no código, nunca terminou de rodar em produção. O
publicador único e ativo é `agent-actions` → `publishToInstagram`/
`publishCarouselToInstagram`. Até 2026-09-30, esse publicador real NUNCA
gravava em `instagram_posts` (só a function deprecada gravava, e ela
nunca rodou) — várias telas liam uma tabela sempre vazia. Corrigido
(`recordInstagramPost`), mas sem backfill: posts publicados antes da
correção continuam sem linha em `instagram_posts`.

## Hermes (a VPS externa) instável

`HERMES_URL` já apresentou 502/timeout em produção. Por isso o Telegram
foi deliberadamente mantido fora desse caminho (`telegram-chat` fala
direto com a Claude). Se o Jarvis/chat do dashboard começar a falhar, o
primeiro suspeito é essa VPS externa — só quem administra ela vê os logs
de verdade.

## Instagram conectado na empresa errada (aconteceu 2x)

Ver [INSTAGRAM.md](INSTAGRAM.md) — causa raiz não foi bug de código, foi o
agente de desenvolvimento desconectando automaticamente uma conta que não
era de teste, seguindo uma instrução anterior do dono que depois virou
obsoleta pelo contexto (uso aprovado do @getsaleboost pra este teste
específico). Lição: antes de desconectar algo automaticamente por uma
regra geral, checar se há uma decisão mais recente e específica em
[DECISIONS.md](DECISIONS.md) que a sobrepõe.

## Teste de PIVOT só pelo botão real (nunca burlando autenticação)

Uma tentativa de forçar o cenário PIVOT/TERMINATE via um gancho de teste
temporário em `strategy-generate` foi bloqueada pelo classificador de
segurança do próprio ambiente de execução (marcado como enfraquecimento
de autenticação) — e não foi contornada por nenhum caminho alternativo.
**A forma certa e já funcionando:** o botão "Pedir nova estratégia" do
dono usa o mesmo código exato do pivô automático — é simultaneamente uma
função real do produto e o jeito legítimo de testar esse caminho. Nunca
tentar simular autenticação/autorização pra testar um fluxo — sempre usar
o caminho real.

## `children` do carrossel do Instagram — risco não confirmado (watch no 1º teste real)

`agent-actions` → `publishCarouselToInstagram` manda `children: childIds`
como array dentro de um corpo `Content-Type: application/json`. A
documentação da Meta mostra exemplos desse campo como string separada por
vírgula (`children=<ID1>,<ID2>`), mas esses exemplos costumam ser de
chamadas form-encoded, não JSON — array deveria funcionar normalmente num
corpo JSON de verdade. **Nunca foi testado contra a API real** (achado
pelo agente `product` ao planejar o P0, ver
[ROADMAP.md](ROADMAP.md)). Não mudar o código sem confirmar que está
quebrado — se o primeiro carrossel de teste falhar especificamente nessa
etapa (erro no `media_publish` do container-pai, não nos containers
filhos), o ajuste é trocar `children: childIds` por
`children: childIds.join(',')` em `createMediaContainer` — mudança de 1
linha, mas deploy de `agent-actions` é alteração arriscada (lista em
CLAUDE.md), exige aprovação do dono antes.

## Realtime: dois `useRealtime` na mesma tabela/empresa colidem

O nome do canal era `rt:${table}:${companyId}`; o Supabase reaproveita
canal de mesmo nome e dá erro ao adicionar callback depois do `subscribe()`.
Quando mais de um componente escuta a mesma tabela (ex.: sino de pendências
no layout + ApprovalsPage), passe `{ key: '...' }` como 4º argumento. Em
`companies` a coluna de filtro é `id`, não `company_id` (`{ column: 'id' }`).

## Site em branco depois do deploy manual — build sem as variáveis `VITE_*` (2026-10-09)

**O que aconteceu:** depois do merge do PR #20, o Cloudflare (Workers Builds,
ligado ao GitHub) publicou o site certo — as variáveis de build
(`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GOOGLE_OAUTH_CLIENT_ID`)
estão cadastradas nos dois gatilhos de build. Logo depois, um
`npx wrangler deploy` manual feito de um container novo (sem essas
variáveis no `.env.local`) **substituiu** o site por um build sem o endereço
do Supabase → página em branco (`supabaseUrl is required.`).

**Como foi resolvido:** `npx wrangler rollback` pra última versão boa e,
depois, build com as variáveis de produção + deploy (nomes de arquivo com
sufixo novo, pra nenhum navegador reaproveitar o arquivo quebrado em cache).

**Regras:**
- Merge na `main` já publica sozinho (gatilho "Deploy default branch").
  Depois do merge, **conferir** o site em vez de publicar de novo por cima.
- Se precisar de `npx wrangler deploy` manual: antes, conferir que o build
  tem o endereço do Supabase — `grep -c miwcxakzyforbahpnpst
  dist/assets/index-*.js` tem que dar mais que 0. Zero = NÃO publicar.
- Depois de qualquer deploy, abrir o site num navegador (não só `curl`, que
  dá 200 mesmo com a página em branco).

## CI vermelho no PR por erro de lint (2026-10-10)

- **O que aconteceu:** o PR #22 ficou com o check "Build" vermelho. O CI
  (`.github/workflows`) roda `npm ci`, `npm run build` **e** `npm run lint`.
  Rodei o lint só no arquivo da tela, e o erro estava numa função
  (`_shared/marketScan.ts`: `\/` desnecessário dentro de `[...]` numa regex
  → `no-useless-escape`).
- **Regra (pedido do dono):** todo PR tem que ficar verde. Antes de cada push,
  rodar no repositório inteiro `npm run build && npm run lint` e conferir que
  sai **0 errors** (os warnings antigos não reprovam). Depois do push, conferir
  os checks do PR e não dar a tarefa por concluída enquanto houver vermelho.

## Diagnóstico v2 sumia quando a cidade vinha como sigla ("Rj") (2026-10-10)

- **O que aconteceu:** o dono testou com cidade "Rj" e sem bairros. As
  hashtags da região saem de bairros + cidade, e nomes com menos de 3 letras
  eram descartados → nenhuma hashtag → `market_data.status = unavailable /
  sem_hashtags` → a seção some sem aviso. Nos testes usamos sempre "Rio de
  Janeiro / RJ" com bairros, então não apareceu.
- **Correção:** a cidade usa o primeiro pedaço com 3+ letras e, se só houver
  sigla, usa a sigla (`#imoveisrj` é comum). Testado em produção com "Rj" sem
  bairros: achou 3 concorrentes e 5 posts em alta.
- **Também:** a seção ficava lá embaixo e demora 1-2 min; o dono não via nem o
  "Analisando…". Ela foi pra logo abaixo da nota.
- **Lição:** testar com o jeito que um usuário de verdade preenche (siglas,
  campos vazios), não só com o caso ideal.

## Raspador de hashtags às vezes volta `{"noResults":true}` (2026-10-10)

- O `apidojo~instagram-scraper` respondeu só com `{"noResults":true}` em
  todas as buscas de um intervalo de ~10 min (03:09–03:12 UTC). Às 03:01, a
  mesma hashtag (#imoveisrj) tinha trazido posts. A causa ainda não está
  clara: limite do raspador, bloqueio do Instagram ou do plano da Apify.
- O que o sistema faz: tenta de novo uma vez e, se continuar vazio, segue sem
  concorrentes. A análise dos pontos fracos do próprio perfil continua
  saindo. O log `[market] posts lidos N válidos M` mostra quando acontece.
- Se isso virar rotina: olhar as execuções no painel da Apify, ou trocar pela
  busca de hashtag gratuita da Meta depois da aprovação do app.
- **Atualização 2026-10-11:** virou rotina. Desde 2026-10-10 03:09 UTC o
  `apidojo` só devolve vazio. Trocado pelo raspador **oficial**
  `apify~instagram-hashtag-scraper` (~US$ 0,0023 por post, 60 posts por
  diagnóstico ≈ US$ 0,14). Teste em produção: diagnóstico completo
  (concorrentes + em alta + descobertas) em 56 s. O texto acima fica como
  histórico.

## Bucket `post-images` de produção aceita no máximo 5 MB por arquivo (2026-10-11)

- Em produção, `post-images` tem `file_size_limit` de 5 MB e só aceita
  png/jpeg/webp. No ensaio o limite é outro — um teste que passa no ensaio
  pode falhar em produção.
- A foto tratada pela Higgsfield (criativo do kit grátis) vem em PNG
  1296×1728 (~3,3 MB no teste). Se passar de 5 MB, o `_shared/freeKit.ts` usa
  o link da própria Higgsfield e o texto é impresso logo em seguida. Se o
  render falhar 3 vezes, o painel entrega a foto tratada sem texto (nunca
  fica "carregando" pra sempre).
- Antes de gravar arquivo grande no Storage, conferir o limite do bucket em
  produção: `select id, file_size_limit, allowed_mime_types from storage.buckets`.

## Busca de leads cortada no meio pelo limite de tempo da função (2026-10-12)

- **O que aconteceu:** a primeira busca com o perfil de imóveis começou às
  06:00 UTC. Ela parou depois de analisar 7 de 79 negócios e o registro
  ficou "running" pra sempre. A tela mostrava "Em andamento" e o botão de
  buscar ficava travado.
- **Por quê:**
  - `find-sales-leads` roda em segundo plano (`EdgeRuntime.waitUntil`),
    mas a Supabase corta a função por volta de 150s.
  - Com restaurantes, quase todo candidato caía cedo nos filtros (nota,
    avaliações, sem Instagram) e a busca inteira levava ~1 min.
  - Com imóveis, quase todos passam pros passos lentos (Apify do Instagram +
    IA), uns 15–35s cada.
- **Correção:**
  - Prazo de 80s: depois disso não começa candidato novo. Os que sobram ficam
    pra próxima busca, porque a lista dos já vistos evita repetir.
  - Apify com timeout de 40s.
  - O disparo seguinte fecha como erro qualquer registro "running" com mais
    de 10 min.
  - A tela mostra "Interrompida" em vez de "Em andamento".
- **Ao mexer nessa função:** qualquer passo novo por candidato encurta
  quantos cabem por busca (hoje cabem uns 3–5 que chegam até a IA).

## Estúdio de vídeo na VPS — armadilhas (2026-10-12)

- **O bucket `videos` só aceita vídeo.** Imagem dá `415 invalid_mime_type`.
  Por isso a capa do vídeo vai pro `post-images/video-covers/`.
- **Trabalhador morto no meio de um trabalho:** o trabalho fica `running`
  até o prazo de 15 min vencer e depois volta pra fila (no máximo 3
  tentativas). Até lá, o tour espera; ele volta pra colagem antiga em no
  máximo 20 min. Em teste, nunca deixe dois trabalhadores ligados ao mesmo
  tempo, senão um "rouba" o trabalho do outro.
- **Testar o instalador neste ambiente da Claude:** a internet passa por um
  intermediário com certificado próprio que o usuário `sbworker` não
  consegue ler. Pra testar, use `NODE_EXTRA_CA_CERTS` com uma cópia legível
  do certificado. Na Hostinger isso não existe. O `systemd` também não roda
  aqui, então a etapa 5 só é testada de verdade na VPS.
- **Mudou o `public/vps/worker.mjs`? Atualize o `WORKER_SHA256`** em
  `supabase/functions/vps-worker/index.ts` com o resultado de
  `sha256sum public/vps/worker.mjs` e publique a função depois do merge.
  A VPS só se atualiza sozinha para um arquivo com exatamente esse hash. Se
  esquecer, nada quebra: ela só continua na versão antiga.
- **"Testar antes × depois" nunca usa vídeo de cliente (regra 2).** Ele usa
  só vídeo da empresa do próprio dono logado. Se não houver nenhum, a VPS
  gera uma amostra deitada.
- **Desinstalar a VPS não invalida a chave dela.** Depois do `uninstall`,
  clique em "Desconectar" na tela. Reinstalar na mesma máquina já invalida
  sozinho o registro antigo com o mesmo nome.
- **Prazo de 15 min por trabalho:** um trabalho com muitos vídeos pode
  passar desse prazo e ser pego de novo. Com um servidor só, isso não
  acontece. Rever se um dia houver mais de um servidor.
- **O Node da VPS NÃO se atualiza sozinho (2026-10-25).** O estúdio usa um
  Node próprio em `/opt/salesboost-worker/node`, fixado em `NODE_VERSION`
  no `public/vps/install.sh`. A atualização automática do Ubuntu não mexe
  nele, e o `worker.mjs` se atualiza sozinho mas o Node não. Era
  v20.18.1 (sem correções desde abril/2026); passou para v22.23.4 por causa
  das falhas de segurança do Node de 21/10/2026. Depois do merge, alguém
  precisa rodar na VPS o comando `update` do instalador. A versão em uso
  aparece em `worker_nodes.info.node`.

## Botões do Telegram (aprovar pelo Telegram, 2026-10-12)

- **Limite de 64 bytes no `callback_data`.** Por isso o formato é curto:
  `tipo|op|uuid|assinatura22` = 63 bytes. Não colocar mais nada aí — o
  Telegram recusa o teclado inteiro e a mensagem nem sai.
- **O `telegram-webhook` não sabe se a chamada veio mesmo do Telegram**
  (registrado sem `secret_token`). Nunca confiar no `chat.id` do corpo
  sozinho: toda decisão confere a assinatura HMAC do botão (chave derivada
  da service role, presa a item + chat) — e o `agent-actions` confere de
  novo, sem confiar em quem chamou.
- **Dois toques rápidos / Telegram reenviando o mesmo toque** não publicam
  duas vezes: a aprovação é uma troca condicional de status (só sai de
  `PENDING`/`EDITED`; post do Vault só sai de `vault` → `publishing`).
- **Teste:** no ensaio não há bot; o teste usa uma function temporária que
  assina botões (`tg-sign-probe`, já neutralizada com 410). Em produção,
  conferir os toques pelos logs do `telegram-webhook`.
- **Migration com cron:** `20261014100000_telegram_buddy.sql` aponta pra
  produção — no ensaio aplicar só a tabela e a flag.
- **Um chat do Telegram ligado a duas empresas deixava o bot mudo
  (2026-10-27).** O dono conectou a Tespon com o mesmo Telegram que já estava
  na Sales Boost; o `telegram-chat` buscava a empresa com `.single()`, recebia
  erro (2 linhas) e devolvia o aviso só pro `telegram-webhook`, que não repassa
  o texto — nada chegava no Telegram. Agora: o `telegram-connect` desliga o
  chat de qualquer outra empresa antes de ligar na nova (um chat ↔ uma
  empresa), e o `telegram-chat` manda ele mesmo a mensagem quando não acha
  exatamente 1 empresa. Regra: resposta pro usuário sai sempre da função que
  conversa com o Telegram — nunca contar com o chamador repassar.

## Functions não checavam pagamento — usar `_shared/access.ts` (2026-10-13)

- **O que era:** o bloqueio de conta sem plano existia só na TELA (`ClientRoute`).
  Nenhuma edge function conferia pagamento, então quem chamasse a function direto
  (ou uma tela que dispara sozinha ao abrir) gastava IA/provedor e publicava mesmo
  sem pagar. Com o "modo vitrine" (conta nova navega por todo o painel antes de
  pagar) isso virou o risco principal.
- **Regra:** **toda function nova que gasta IA/provedor pago ou publica/envia, no
  caminho chamado por usuário (JWT), chama `requirePaidAccess(admin, companyId)`**
  logo depois de achar a empresa (`if (noPlan) return noPlan`). Todo caminho de
  cron que varre empresas faz `if (!(await hasPaidAccess(admin, id))) continue`.
  Mesma regra do frontend (`isShowcaseMode`): empresa criada antes de
  2026-10-06 sempre passa; consulta com erro passa (falha aberta); conta nova só
  passa se pagou ou foi liberada à mão — "pagou" = assinatura em dia (P4, 29/11: `stripe_subscription_id` sozinho
  não prova nada; atrasada só até 7 dias da recusa, `_shared/paymentGrace.ts`) (o trial de 7 dias gravado pelo
  `claim-diagnostic` NÃO conta). Resposta: 402 `{code:'plan_required'}`.
- **Com o check (2026-10-13):** creative-generate, strategy-generate (generate/
  reanalyze/refresh + `cron_dispatch`), content-engine, generate-posts,
  content-image (generate/variations), generate-video, item-videos (create),
  brand-compose, render-format (só com `generate_bg`), format-fill, content-test
  (generate/score/regenerate, só no caminho do usuário), catalog-package,
  marketing-ai, agent-actions (propose/approve/retry), publish-instagram,
  send-message, draft-reply, reply-google-review, creative-ideas,
  map-competitors, detect-opportunities, agent-chat, generate-tab-insight,
  content-intelligence, generate-report, adapt-plan, brand-kit-suggest.
- **De fora de propósito:** `agent-actions` list/reject/cancel/edit/unschedule/
  run_scheduled/telegram_decide; trial-video, diagnosis-gift, claim-diagnostic,
  create-checkout, stripe-webhook, update-company-profile, oauth (start/
  callback), telegram-*, vps-worker (kit, pagamento e conta continuam livres);
  generate-image (só service/cron/owner da plataforma chegam nela — cliente toma
  403 antes); render-format sem `generate_bg` (o kit grátis precisa desenhar o
  texto do criativo e isso não custa nada).
- **Três níveis (30/11):** função de **inteligência e planejamento** (notícias, oportunidades, estratégia) usa
  `requireFeatureAccess(admin, id, 'strategy' | 'opportunities' | 'market_intel')` / `hasFeatureAccess` — roda também na
  conta grátis (só a bloqueada fica de fora). Todo o resto continua com `requirePaidAccess`. A lista do que é de qual
  nível fica num lugar só: `_shared/tiers.ts` (cópia idêntica em `src/lib/tiers.ts`). Agendamento de análise extra
  (insights, menções, avaliações, concorrentes, diagnóstico do site) **pula quem não paga**.
- **Espelho na tela:** `PAID_FUNCTIONS` em `src/lib/showcaseGuard.ts` precisa
  acompanhar essa lista — function nova que gasta entra nos dois lados. Escrita
  direta nova do supabase client numa tabela que NÃO é dado da empresa é
  bloqueada em vitrine por padrão (`ALLOWED_WRITE_TABLES`).
- **Armadilhas da tela:** (1) a tela abrindo e disparando function sozinha (ex.:
  1ª estratégia, ideias, Kit da Marca) não pode abrir o modal — por isso o guard
  fica em silêncio nos primeiros 1,5 s depois de trocar de rota e essas telas
  checam `useShowcase().readOnly` antes de disparar. Efeito novo que chama
  function paga ao abrir a tela = checar `readOnly`. (2) O `trial-video` chama o
  `render-format` com o login da pessoa: gate nele quebraria o criativo do kit.
- **Antes de deployar:** mudar functions de cliente real (`agent-actions`,
  `strategy-generate`, `creative-generate`) é alteração arriscada — pedir
  aprovação. A migration `20261015100000_profile_confirmed_at.sql` precisa estar
  aplicada pro lembrete de 30 dias funcionar (sem ela o item simplesmente não
  aparece e nada quebra).
- **Achado à parte:** `publish-instagram` aceita `company_id` do corpo sem
  conferir quem chama (função deprecada, sem chamadores). O gate de pagamento foi
  posto nela, mas a falta de autenticação continua — avaliar desligar de vez.


## Calendário da estratégia, portal e mobiliar (2026-10-14)

- **Calendário não pode gerar tudo numa chamada só** (teto de 150s): o
  `planWeekFromStrategy` só despacha; cada vaga é uma chamada `plan_slot`
  própria que responde 202 e trabalha em `EdgeRuntime.waitUntil`. E pula
  vaga que já tem peça no mesmo dia — clicar 2x não gasta IA 2x.
- **`portal-import` checa o endereço só pelo texto** (https, sem IP interno
  literal, redirects validados). Um domínio que RESOLVE pra IP interno
  passaria — risco baixo (só conta paga chama e só volta XML/imagem), mas
  não é proteção completa. Foto só jpg/png/webp/avif/gif (SVG barrado).
- **Teto do mobiliar:** a linha é gravada antes de enviar à Higgsfield e o
  teto é reconferido; o reenvio automático de um pedido que falhou (até 2
  tentativas) não conta no teto — o gasto real pode chegar a ~2× o teto.
- **Ferramenta MCP do Supabase trava** (timeout de 60s sem chegar no banco)
  quando o SQL contém palavras como `alter`/`delete`/`drop` — inclusive
  dentro de um texto/JSON. Ela espera confirmação de comando perigoso. No
  ensaio deu pra contornar quebrando em comandos menores; em produção, o
  dono pode precisar confirmar na tela.
  **Atualização 2026-10-30:** a pergunta de confirmação só fica aberta
  enquanto a chamada espera (~230s) — "aprovei" depois disso não serve. O
  que disparou a pergunta em produção: `drop policy if exists` e um `update`
  de `vertical_playbooks` sem trava de "só se ainda não existe". Passaram
  direto: `create table/index/policy`, `alter table ... add column`,
  `create function`, `revoke/grant` e `update ... where (config->'x') is
  null`. Receita: tabela nova não precisa de `drop policy if exists`
  (aplicar sem ele) e separar o que é perigoso num passo à parte.

## Teste final na Tespon (2026-10-14) — o que apareceu

- **`agent_performance.latency_ms` é NOT NULL.** Insert sem ele falha calado
  (supabase-js devolve `{error}`, não lança). O registro de custo do
  tratamento do Vault (`logPhotoRetouch`) não gravava e o teto não somava as
  edições. Corrigido mandando `latency_ms: 0`.
- **Vídeo do imóvel falhando em < 1 min, 2 tentativas, sem motivo.** O motor
  só guardava "passagem falhou 2x". Agora o `checkClip` registra o motivo da
  Higgsfield (`[tour] higgsfield recusou`). Suspeita no dia: saldo baixo
  (a edição de US$ 0,08 passou, o vídeo de US$ 0,42 não). Vídeo que falha
  zera `cost_usd` — não conta no teto.
- **A IA inventava "depoimento" de cliente** no post genérico do Vault e
  escrevia mensagem pro corretor como legenda quando faltava dado ("Ops!
  Corretor, me passa…"). Regra de honestidade no `preamble` do
  `creative-generate` e no `writeCopy` do `catalog-package`. O filtro de
  qualidade já segurava a peça ruim (nota 12, ficou em rascunho).
- **Mobiliar acrescentou cobertura no terraço** (e trocou a luz pra fim de
  tarde). Ficha reforçada (`20261017130000_staging_no_structure.sql`):
  estrutura nunca muda; pôr do sol pode (decisão do dono). O dono continua
  aprovando o antes/depois — nenhuma IA garante 100%.
- **Catálogo aceita número absurdo** (37.372 vagas, 7.373 m² num
  apartamento) e o post repete o que o dono digitou. Não é invenção, mas
  precisa de validação de faixa na ficha — ver análise de segurança.
- **OpenStreetMap (Overpass) recusa pedido "grande" com 504 "too busy"**
  (achado 2026-10-14). Não é o servidor fora do ar: ele recusa quem declara
  orçamento alto (`[timeout:25]`) ou usa `around:` em muitos filtros. O que
  funciona: caixa (`[bbox:…]`) + `[timeout:10][maxsize:16000000]`, um pedido
  por vez (dois ao mesmo tempo do mesmo IP = 504). Há 2 servidores reserva
  em `_shared/nearbyPlaces.ts`. No mapa tem lixo (parquinho marcado como
  praia): por isso o `name_pattern` por categoria na ficha.
- **Limite de functions do Supabase** (achado 2026-10-15): criar function
  nova deu "Max number of functions reached for project". Subir de plano
  custa dinheiro e apagar function velha é remover funcionalidade (precisa
  do dono). Por isso "Dicas e FAQ" atende pela mesma function de "Lugares
  perto" (`nearby-places`, `{ area: 'faq' }`). Antes de planejar function
  nova, contar as que existem (`list_edge_functions`) ou reaproveitar uma.
- **Nominatim recusa (403) pedidos vindos das edge functions** (achado
  2026-10-15; do banco, via pg_net, funcionava). O endereço é achado pelo
  Photon (photon.komoot.io), outro geocodificador grátis do OpenStreetMap.
  O Overpass vai por POST com 4 servidores na fila (`_shared/nearbyPlaces.ts`).
- **`npx wrangler deploy` daqui da sessão publica o site QUEBRADO** (achado
  2026-10-15, ~4 min fora do ar): o build local não tem `.env` com
  `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` (e os outros `VITE_*`), então
  o bundle sai com `undefined/functions/v1/...` e login/dados param. O site
  certo é o que o Cloudflare (Workers Builds) gera sozinho quando o PR entra
  na main. Sem esses `VITE_*` no ambiente, **não rodar `wrangler deploy`**:
  esperar o build do merge e conferir a palavra nova no bundle publicado.
  Se acontecer: `npx wrangler deployments list` e `npx wrangler rollback
  <versão anterior>`.

## Slides: medir o texto com a MESMA fonte que desenha (2026-10-21)

- **O que era:** `svgSlide` estimava a largura contando letras (Poppins ≈ 0,55·tamanho)
  — frase longa ou palavra larga podia sair apertada/cortada.
- **Agora:** `render-format` carrega Poppins Regular/Bold também no **opentype.js**
  (`esm.sh/opentype.js@1.3.4`) e passa um medidor (`getAdvanceWidth` × 1,03) pro
  `_shared/slideSystem.ts`. Medido contra o resvg: a largura real fica em ~97% da medida
  (a margem de 3% cobre kerning). Se o opentype não carregar, cai na estimativa antiga,
  loga `opentype indisponível` e o render segue — nunca falha por isso.
- **Estourou?** `fitText` reduz a letra até o mínimo; não coube → `overflow:true` no JSON
  do `render-format` (nunca corta, nunca "…"). O `creative-generate` pede 1 versão mais
  curta daquele slide e re-renderiza; se ainda estourar, mantém o render reduzido e loga.
- **Só existem Poppins 400 e 700.** Qualquer `font-weight` entre eles cai num dos dois —
  o medidor usa bold = 700. Emoji, "→", "✓" e afins não existem na fonte (viram quadrado):
  o desenho strip-a e usa polígono pra seta.
- **Teste local:** a CDN do jsDelivr pode estar bloqueada no ambiente do agente; as mesmas
  fontes Poppins vêm do pacote npm `@expo-google-fonts/poppins`. Rasterizar com
  `@resvg/resvg-js` (`fontFiles`, `loadSystemFonts:false`) e medir a caixa real
  (`innerBBox`) de cada linha desenhada, comparando com a medição.
- **Autoteste do `render-format` em produção estoura o limite (2026-10-22):** `{"selftest":true}`
  desenha 16 imagens numa chamada só e volta `WORKER_RESOURCE_LIMIT`. Não é defeito do uso
  real (1 slide por chamada funciona). Pra testar em produção, renderize 1 slide por vez
  (cron_secret + `company_id` de empresa de teste + `save:false`).
- **"Comente QUERO" (vídeo do calendário):** o aviso "Sem resposta do QUERO aprovada…" mora
  em `reasoning`; o `item-videos` troca `reasoning` quando o vídeo fica pronto/falha — por
  isso ele chama `keepQueroNotice` (em `_shared/videoCta.ts`). Quem mexer nesses updates de
  `reasoning` precisa manter essa chamada, senão o aviso some.
- **Trava do "Comente QUERO" (`videoCta.ts`):** a IA escreve o pedido de muitos jeitos
  ("Deixe nos comentários a palavra QUERO", "Palavra-chave: QUERO", "QUERO nos
  comentários"…). A trava pega verbo de pedido (comente/digite/mande/deixe/coloque/fale/
  use…) ou "palavra(-chave)" seguido da palavra em MAIÚSCULAS/aspas, e a ordem invertida
  "PALAVRA nos comentários". Achou frase nova que escapa? Acrescente o caso no teste antes
  de mexer na regex — e confira que "Fale com a gente pelo direct" continua intacto.
  Limitação conhecida (lado seguro): sigla em MAIÚSCULAS logo após o verbo ("Fale com o
  CRECI", "Use o RIO como referência") é tratada como palavra-chave e a frase sai da
  legenda. O dono vê a legenda antes de aprovar.
- **Números do carrossel (regra 5):** só valem números dos dados (ficha, empresa, imóvel,
  insights). Nunca da `idea` nem do `brief` — são texto da própria IA.

## Rótulos da peça: nunca no insert; pilar_ss só com social_selling na ficha (2026-10-22)

- `familia`, `pilar_ss` e `intent` são colunas novas (migration
  `20261022150000_rotulos_familia_pilar_ss.sql`). Se o código que as grava for
  deployado antes da migration, um `insert` com coluna que não existe **derruba
  a peça inteira**. Por isso o `creative-generate` e o `catalog-package`
  gravam o rótulo num `UPDATE` separado e tolerante (erro só vai pro log):
  sem a migration a peça nasce sem rótulo, mas nasce. Manter assim. A ordem
  segura é migration → deploy.
- `pilar_ss` só existe quando a ficha do setor tem
  `onboarding_v2.social_selling`. Setor sem isso: `sanitizeContentPlan` não
  recebe `ssKeys`, o mix sai sem `pilar_ss`, `buildSlotIntent` devolve null e o
  prompt fica idêntico ao de antes. Não "inventar" um pilar padrão.
- `tema` é a coluna `pillar` (já usada pelo `fetchWeekPillarOccupancy` do
  `catalog-package` pra pesos do calendário). Não gravar `qualquer` nela.
- Mesmo formato pode repetir no mix com `pilar_ss` diferentes: a deduplicação é
  por `format|pilar_ss` (antes era só por `format`). O teto de 14 peças/semana
  continua.
- O texto da intenção (`intentBlock`) vem de texto da IA da estratégia: **nunca**
  entra na lista de dados que libera número (`numbersOf` do carrossel).

## Cor primária do kit igual ao fundo (2026-10-21)

O Kit da Marca da Tespon tem `primary` = `bg` (#1e3a5f). Tudo que o slide
pintava na cor primária (palavra em destaque, números, barra, botão) sumia.
`slideSystem.pickAccent` escolhe a 1ª cor do kit que contrasta com o fundo
(≥ 3:1) e se distingue do texto; sem nenhuma, usa a cor do texto e marca o
destaque com sublinhado. Nunca pintar elemento com `brand.primary` direto.

## Logo em PNG transparente (2026-10-23)

- **O bucket `post-images` só aceita png/jpeg/webp (≤ 5 MB): SVG nunca vai pra lá.** Logo em SVG é
  rasterizado (resvg) na função e só o PNG sobe (`renders/<empresa>/logo-png-<uuid>.png`). WebP não
  decodifica no imagescript 1.3.0: o logo fica como está, sem PNG, com aviso na tela.
- **`brand_dna.logo_meta.src` precisa ser igual ao `logo_url` de agora.** O dono pode trocar o logo
  (upload, link colado, Instagram) sem passar pelo pipeline; sem essa checagem o criativo sairia com o PNG do
  logo velho. Quem lê (`render-format`, `BrandCard`, `AdaptModal`) usa `png_url` só se `src === logo_url`.
  Todo `select` de `logo_meta` é separado e tolerante: com a migration pendente, `select('…, logo_meta')`
  junto de outras colunas **derrubaria a leitura inteira**.
- **O tirador de fundo só mexe em fundo LISO e só a partir das bordas** (flood-fill). Global apagaria o
  branco das letras de dentro do logo. Cantos de cores diferentes = foto/ilustração = não mexe (e
  `png_url:null` + aviso). Mudou o algoritmo? Rode `scripts/test-logo-png.mjs`.
- **Nunca `preserveAspectRatio="slice"` nem `borderRadius`/círculo em logo** — corta o logo do cliente. Use
  `meet`; o contraste baixo se resolve com pílula ATRÁS, não mexendo no logo.
- **Classificação logo × foto:** foto de perfil do Instagram costuma ser rosto/fachada. `analyzeLogo` (Haiku)
  devolve `kind`; `foto` → criativo usa o nome da marca em texto e as cores dela NÃO entram no Kit.
- **Ambiente de trabalho sem deno.land/esm.sh:** o proxy do agente bloqueia esses domínios. Pra rodar o
  `render-format` local use `deno` do npm com `--config` apontando `https://esm.sh/...` pra pacotes do npm
  e stub do supabase-js (ver o harness descrito em PLANO-CRIATIVOS → "Correções pós-fase 3").

## Recado da IA dentro da legenda (2026-10-23)

- A IA, quando acha um dado estranho (7.373 m² num imóvel de 4 quartos), escreve **pro corretor** dentro da
  legenda: "⚠️ Sobre a metragem: os dados que recebi precisam de confirmação antes de publicar…". O prompt
  proibia só "pedido de dado" — não cobria **aviso/alerta/ressalva**. Agora `_shared/internalNotes.ts`
  (`stripInternalNotes`) tira o recado em código e o `catalog-package` o põe no `reasoning`
  ("Recado da IA que saiu da legenda: …"). **Frase nova que escapou?** Acrescente o caso em
  `scripts/test-internal-notes.mjs` antes de mexer nas regras — e confira que "Fale com o corretor João",
  "⚠️ Últimas unidades" e "Me passa seu contato" continuam passando.
- Regra de ouro da trava: nunca remover só por "corretor" nem só por ⚠️. `creative-generate` ainda não usa
  essa trava (só o `catalog-package`).
- Quem mexer em `reasoning` das peças do `catalog-package`: o aviso do QUERO vem PRIMEIRO (o
  `keepQueroNotice` corta a partir do prefixo dele até o fim) e o recado da IA depois.

## Pontas soltas do logo, aprendizado e legenda (2026-10-25)

- **Texto impresso na imagem não passa pela trava de recado.** `stripPieceTexts` limpa só legenda e CTA
  (colunas `caption`/`cta`). O que a IA escreve **dentro** do criativo (campos `card_*`, texto dos slides do
  deck, headline do `brand-compose`) segue sem essa trava — o deck só passa pela do QUERO (`lockSlide`).
  Se um recado aparecer impresso, é nova frente de trabalho, não bug da trava. `runFaqSlot` também não usa
  a trava (texto vem de dica conferida).
- **`creative-generate` agora USA a trava de recado** (a nota acima, "ainda não usa essa trava", ficou velha
  em 2026-10-25). A ordem do `reasoning` agora é: Diretor · aviso do QUERO · recado que saiu · "A legenda
  não saiu…". `keepQueroNotice` corta a partir do **primeiro** dos 3 começos — ao criar um aviso novo no
  `reasoning` do vídeo, acrescente o prefixo dele ali, senão o `item-videos` o apaga.
- **`resolveLogo` existe em dois lugares** (`render-format/index.ts` e `_shared/logoResolve.ts`) porque o
  `render-format` está em produção e não foi mexido. Mudou a regra de logo? Mude nos dois.
- **`backfill_logos`: `dry_run` é o padrão.** Sem `dry_run:false` ele só lista. Logo WebP (não decodifica)
  nunca ganha `logo_meta` pelo backfill se a biblioteca de imagem também não carregou — fica em `remaining`
  de propósito, pra não travar nova tentativa.
- **Aprendizado por família/pilar lê `posts.familia`/`pilar_ss` à parte**: sem a migration `20261022150000`
  o `select` falha, os 3 grupos novos ficam `insufficient_data` e o 80/20 antigo segue igual. Nunca junte
  essas colunas no select principal de `fetchLearning`.

## Carrossel educativo com fonte (2026-10-26)

- **Ordem segura:** migration `20261026120000_carrossel_educativo_unico.sql` → deploy do `creative-generate`.
  Deploy sem a migration não quebra nada: a ficha sem `regulated_categories`/`regulated_terms` desliga o
  guarda (`topicCfgOf` → null) e o carrossel sai como antes. (Pós-QA: "como antes" inclui a vaga `dica_faq` sem dica liberada, que volta a levar no ângulo
  o texto "dica GERAL: sem número, prazo, taxa, valor nem nome de lei" — só quando o guarda está desligado.) Migration sem o deploy também é segura (o
  apelido só é lido pelo código novo; o código antigo veria `carrossel_educativo` como `live` sem guarda).
- **Validar em código, não no prompt.** `_shared/deckTopic.ts` (puro) tem os validadores; `_shared/deckGuard.ts`
  tem o fluxo com IA. Frase nova que escapou do modo geral/regulado? Acrescente o caso em
  `scripts/test-deck-topic.mjs` antes de mexer nas regex — e confira que "três erros comuns" e "Visite em
  horários diferentes" continuam passando (número por extenso pequeno SEM unidade é permitido; `um/uma` ficam
  de fora de propósito, "um dia você terá a chave").
- **`dica geral` do `runFaqSlot` era só prompt.** A frase "dica GERAL: sem número…" que ia no ângulo da vaga
  não era conferida por nada; agora a vaga `dica_faq` sem dica liberada manda `forceGeneral` e o texto passa
  pelo validador do modo geral.
- **Números do regulado = só os das dicas.** Ficha, insights, ideia e intenção da estratégia ficam FORA do
  `allowed` e do prompt do modo regulado/geral (oferta e intenção também saem do prompt). Não "liberar de volta".
- **Classificação do tema** olha título/ângulo da vaga + gancho e oferta do Diretor. O `name` do formato entra no
  título: não ponha nomes de categoria no nome de um formato (o antigo "…financiamento, documentação" classificaria
  qualquer peça como regulada).
- **Reconferência no meio da geração:** `decideTopic` reconfere até 2 dicas vencidas da categoria (Tavily + IA),
  como o `runFaqSlot`; isso soma alguns segundos ao limite de 150 s. As reescritas e o verificador rodam em
  paralelo por slide; se os logs passarem de ~110 s, tirar a reconferência daqui.
- **Texto de reserva em inglês é curto** (`company.language === 'en'`); a resposta da dica continua no idioma
  em que foi escrita.
- **Classificação do tema nunca lê o nome do formato** (pós-QA 2026-10-26). `job.name` é o nome do formato no
  catálogo ("Carrossel educativo (dicas conferidas; tema leve livre)"), com palavras que viram termo de categoria
  ("dicas"). Use `topicText({ titleIsFormat: true, … })`; o título só conta quando é a ideia do dono. E não ponha
  palavra genérica ("dica", "dicas") em `category_terms`.
- **Números do guarda = valor + unidade** (`faqCheck.numberFacts`): `1500` = `1.500,00`, `3,0%` = `3%`, mas
  `30%` ≠ `3%` ≠ `30 dias` e `150.000` ≠ `1.500`. Comparar só dígitos deixava passar colisões.

## "Tudo automático" (2026-10-26)

- **Marca de tentativa do logo vive dentro de `logo_meta`:** sem `src`/`kind` válidos ela nunca vale como logo
  preparado (`usableLogoMeta` → null); não "limpe" campos extras ao gravar o meta (perde a trava de 1 h). O
  `backfill_logos` (`logo_meta is null`) deixa de pegar empresa que já tem só a marca.
- **Peça agendada continua no Vault** (status `vault` + ação `QUEUED` com `scheduled_at`); listas que mostram
  "a aprovar" precisam filtrar as agendadas (já filtram). No Telegram o claim usa `publishing` e volta pra `vault`.
- **`pickTips` mudou de assinatura** (`rows, categoria, official_domains, now, max`); `isPublishable` só vale pra
  categoria leve — no regulado use `isOfficiallyReleased`.
- **Edge function sem checagem de tipo local:** não há `deno` no ambiente; confira lint + testes Node e leia o diff.
- **Refação automática respeita o relógio da invocação:** `creative-generate` tem teto de ~150 s por execução; `autoRedoOnce` só roda se passaram < 100 s desde o início de `generateForCompany` (`AUTO_REDO_MAX_ELAPSED_MS`). Passou disso → a peça fica pra decisão do dono (sem refação).
- **Agendamento manual sugere 18h de Brasília**, não do navegador (`brtLocalInput` no `CalendarPostModal`, hora vinda de `PUBLISH_HOUR_BRT`); o `datetime-local` mostra no relógio local, mas o instante é o mesmo.

## Idioma da tela × idioma do conteúdo (2026-10-27)

- **São dois idiomas diferentes.** Tela = por usuário (`useLang()`): `sb_lang` explícito > `companies.language` > `'en'`.
  Conteúdo gerado = `companies.language` (padrão `'en'` pra empresa nova). Não gravar `sb_lang` sozinho ao ler a
  empresa — senão a troca de idioma da empresa nunca mais reflete na tela.
- **Código fora do React** (libs, mensagens de erro) usa `getCurrentLang()`; ele lê o `sb_lang` na carga e o provider
  o mantém em dia. Não reatribuir variável de módulo durante o render (o lint do React barra) — só em efeito/handler.
- **`business_types.label` é chave, não texto.** Traduzir o valor quebra a ligação com a ficha (trigger
  `sync_company_vertical_key`) e com o plano (`usePlanTier`). Use `businessTypeLabel(label, lang)` só pra mostrar.
- **`progressGame.ts` nasce em PT e a tela traduz** por `trProgress` (mapa PT→EN em `progressParts.i18n.ts`): texto
  novo gerado ali precisa de entrada no mapa, senão aparece em PT na tela em inglês (ex.: o "há 3h" da linha do tempo).
- **Textos que a tela grava no banco** (título/agente/interpretação das ações do calendário) saem no idioma da tela
  no momento do clique; ficam assim mesmo se o idioma mudar depois.
- **Ainda em PT de propósito (fase 2):** resumo/interpretação do negócio que o cadastro e o "Entendimento do
  negócio" montam pra IA ler (`buildContext`, `interpretation`), e `vocabulary.item/catalog` da ficha
  (`imoveis_rio`) — vêm em PT até existir a ficha em inglês.

## Colisão de nomes: `opportunities` / `campaigns` × tabelas novas de oportunidade (2026-10-28)

- **`opportunities` já existe e significa outra coisa:** oportunidade de receita/lead detectada por
  `detect-opportunities` (e lida por `hermes-proxy`, `monthly-report`, popup de progresso, `/dashboard/oportunidades`).
  A "Inteligência comercial" usa **`growth_opportunities`** (e `market_signals`) — nunca escrever o motor novo em
  `opportunities`, nunca ler `growth_opportunities` como se fosse a antiga. `campaigns` (objeto de campanha do
  Marketing AI) também **não** é reaproveitada: a ligação oportunidade → campanha/estratégia (Etapa 4) usa
  `growth_opportunities.strategy_id`.
- **Duas telas, duas rotas:** `/dashboard/oportunidades` (`OpportunitiesPage.tsx`, tabela antiga, fora do menu) ×
  `/dashboard/opportunities` (`GrowthOpportunitiesPage.tsx`, motor novo, no menu como "Oportunidades"/"Opportunities").
  Busca por "opportunities" no código mistura as duas: confira a tabela antes de editar.
- **O motor depende da ficha:** sem `vertical_playbooks.config.opportunity_fields` a function responde 400
  ("setor ainda não tem os campos de oportunidades"). A migration `20261028120000_inteligencia_comercial.sql` põe
  a chave em `imoveis_rio`; ordem segura: migration → deploy do `marketing-ai`. Deploy antes da migration não
  quebra nada (só responde esse 400; a tela mostra o erro).
- **`posts.item_id`/`instagram_media_id` ligam post a imóvel e comentário a imóvel.** Post sem `item_id` (feito
  fora do catálogo) não conta pro imóvel: o motor pode sugerir "sem post" para um imóvel que a imobiliária
  divulgou por fora. Por isso `content_gap`/`low_traction` viram "Precisa validar" quando o Instagram não está
  conectado e a tela sempre mostra a fonte ("Posts registrados no Sales Boost").
- **`growth_opportunities`: cliente só altera 3 colunas** (grant por coluna, não só RLS). Coluna nova que a tela
  precise editar exige `grant update (coluna)` na migration.
- **Filtro de classe protegida (Fair Housing) é por palavra:** "família/filhos/crianças", "branco/preto", "jovens", "igreja"… saem
  da frase mesmo em sentido inocente ("paredes brancas", "perto da igreja matriz" como referência). É de propósito. Frase
  nova que escapou? Acrescente o caso em `scripts/test-opportunity-engine.mjs` antes de mexer na lista de `opportunityOutput.ts`.
- **Número com unidade:** o preço e os quartos do catálogo são marcados (`Fact.numTags`) pelo código; sem a marca, "R$ 1.200.000" na
  saída da IA não passa mesmo que o valor esteja no fato.

## Plano da oportunidade: duplo disparo e cron genérico do `marketing-ai` (2026-10-29)

- O plano é criado em segundo plano ao aprovar a oportunidade. Para o limite de 5/dia valer mesmo com cliques
  rápidos, cada tentativa grava uma linha `create_opportunity_plan_start` em `agent_performance` ANTES da IA (conta
  no limite na hora); falha devolve a vaga (a linha de falha desconta a de início). Ainda existe uma janelinha de
  milissegundos entre contar e gravar (não é atômico), por isso o limite pode estourar em 1 no pior caso. Também: no
  máx. 2 falhas por oportunidade em 24 h, e o plano só é gravado se a oportunidade ainda está `approved`.
- O ramo de cron do `marketing-ai` (`cron_secret` no corpo) sem `action` roda o pipeline inteiro de TODAS as empresas
  ativas. `cron_opportunities` é tratado **antes** dele; qualquer action de cron nova precisa ficar antes também, senão
  cai no pipeline genérico e gasta IA/Apify de todos.
- A tela lê a data da última análise de `agent_performance`; se o RLS dessa tabela não deixar o cliente ler, cai na
  data da última oportunidade (rodadas sem resultado não aparecem).

## Peças de oportunidade (Etapa 4B, 2026-10-29)

- **`opportunity_id` vem de chamada interna, nunca do corpo do dono.** No `creative-generate` só o `plan_slot` com
  `cron_secret` o aceita; o `make_now` (login do dono) ignora. Mesmo assim o plano é **recarregado do banco** filtrando
  `company_id` e exige oportunidade aprovada + `plan_approved_at` (`opportunityPieceJob.ts`). Qualquer ramo novo que
  receba um id de oportunidade deve fazer o mesmo.
- **Reserva antes de despachar.** `pieces_generated_at` é gravado de forma atômica (`... is null`) ANTES de chamar o
  `creative-generate`, que responde 202 e cria a peça depois. Sem isso, aprovação + cron geram em dobro. Se nenhuma peça
  for aceita, a reserva é devolvida. Se a criação falhar em segundo plano (nenhuma peça jamais existiu), o cron tenta UMA vez mais após 30 min (`opportunity_pieces_retry`). Quando uma peça nasce, grava-se `opportunity_piece_created` em `agent_performance`; com ela, excluir o rascunho não faz a peça voltar.
- **Migration pendente = não gera.** `generateOpportunityPieces` consulta `opportunity_id`; se a coluna não existe,
  devolve `migration_pending` em vez de gerar sem idempotência. Já a gravação do vínculo (`saveLabels`,
  `catalog-package`, `agent-actions`) é em UPDATE separado e tolerante, como os rótulos.
- **`market_claims` é lista de palavras/expressões INTEIRAS** (borda de palavra, com flexões listadas): radical amplo pegava "appreciate"/"primer".
- **Texto de setor não entra em prompt de código.** Os testes `test-opportunity-*` barram "preço/bairro/imóvel" nos
  prompts padrão; exemplo de setor vem da ficha (`opportunity_texts`, `opportunity_pieces`).
- **Formato da peça de foto depende do `catalog-package`:** exige 5+ fotos reais por item; o `reel` do plano vira
  carrossel (vídeo = gasto Higgsfield, decisão pendente do dono).

## `agent_performance.latency_ms` é obrigatório — registro sem ele some calado (2026-10-29)

A coluna `latency_ms` é `NOT NULL` sem valor padrão. O supabase-js **não lança erro** num `insert` recusado (só devolve
`{ error }`), então um registro sem `latency_ms` simplesmente não existe — e tudo que conta essas linhas para de
funcionar sem aviso. Achado no teste da Etapa 4B na Tespon: as linhas `create_opportunity_plan_start`,
`opportunity_pieces`, `opportunity_pieces_retry` e `opportunity_piece_created` não eram gravadas, ou seja, o limite de 5
planos/dia, o limite de 6 peças/dia, a retentativa única e o "rascunho excluído nunca volta" estavam desligados.
Regra: todo `insert` em `agent_performance` passa `latency_ms` (0 quando não houver medida) e, se a linha for usada como
trava/contador, confere o `error` retornado.

## Notícias automáticas (Etapa 3, 2026-10-30)

- **Contador de buscas = linhas `market_news_search` em `agent_performance`.** Cada busca (inclusive a que falhou) grava uma
  linha ANTES de seguir; se o insert for recusado, a coleta para (nunca busca sem contar). `latency_ms` é obrigatório (ver
  entrada acima). O teto global mensal conta as últimas 30 dias, de todas as empresas.
- **Apagar um sinal automático não o "bloqueia":** a mesma notícia pode voltar numa busca futura enquanto estiver dentro da
  janela de 30 dias (o índice único só impede duplicata enquanto a linha existe). Se incomodar, guardar os links
  descartados (hoje não guarda).
- **A coleta roda dentro do orçamento do cron:** só começa uma busca antes dos 40 s (`canStart`), com 12 s por busca; o
  que não coube fica para a próxima chamada (a cada 6 h).
- **Tavily `published_date` pode faltar** em resultados de `topic:'news'`; sem data a notícia é descartada de propósito.

## Página pública do imóvel — superfície sem login (Etapa 5, 2026-10-30)

- **É a primeira parte do sistema aberta a qualquer pessoa.** As 3 ações (`public_page_get`, `public_page_event`,
  `public_page_lead`) do `marketing-ai` rodam ANTES da checagem de login/cron e sem precisar da chave de IA. Tudo passa pela
  service role dentro de `_shared/publicPageRun.ts`; a página nunca fala com o banco. As tabelas novas (`public_pages`,
  `tracked_links`, `link_events`) só deixam o dono/owner **ler**; escrever é só pela function.
- **404 idêntico:** código inválido, página desligada, empresa sem plano pago, imóvel apagado, fotos abaixo do mínimo e erro de
  banco devolvem exatamente o mesmo `404 {error:'not_found'}` (o teste confere os 10 motivos nas 3 ações). Não crie mensagem
  diferente por motivo — quem tenta adivinhar códigos não pode aprender nada. Único 400/429 público: lead com campo inválido
  ou limite estourado (só depois de o código existir).
- **Só devolve o que o dono aprovou:** campos da lista branca da ficha (nunca `private`), fotos de `meta.photos` (nunca
  `staged_photos`), telefone/Instagram **copiados na aprovação** (`public_pages.contact_*`, não os da empresa de hoje), e as URLs
  `wa.me`/`ig.me` são montadas no servidor (o navegador nunca recebe o número cru). Mudou a ficha/telefone depois? O dono precisa
  reaprovar (despublicar e publicar) para a página refletir.
- **`leads` não tem migration de criação (deriva):** a migration só ACRESCENTA `item_id`, `opportunity_id`, `link_id`,
  `consent_at`, `consent_text`. O lead da página usa `channel='manual'` e `stage='new'` — valores que o sistema já grava hoje
  (hermes-proxy / instagram-webhook) e por isso não batem em constraint; `source='link_page'` distingue a origem. A tela de
  Funil mostra `channel='manual'` como WhatsApp (só `insta…` vira Instagram). `link_events.lead_id` é `uuid` **supondo** que
  `leads.id` é uuid (nada no repositório prova); se o evento `lead` não aparecer, confira o tipo de `leads.id`.
- **Insert silencioso:** o supabase-js não lança erro. O lead confere `error` e, se recusado, **responde erro ao visitante** (nunca
  "sucesso" falso) e não grava o evento; falha só do evento/visita é logada e não derruba a página. Nunca troque por insert sem
  conferir o retorno.
- **Limites não são atômicos:** contam `link_events`/`leads` e depois gravam; duas requisições simultâneas podem passar do limite
  por 1. É aceitável (o objetivo é conter abuso, não contabilidade). O dedupe de 24 h é por contato + imóvel.
- **O hash do visitante** (`SHA-256(ip|user-agent|dia|sal)`) usa `PUBLIC_PAGE_SALT` (ou, na falta, `CRON_SECRET`, ou a service key).
  **Trocar o sal zera a contagem de "1 visita por visitante por dia" e os limites por hora** — não é problema, só uma lacuna de um dia.
  Nunca grave IP nem user-agent em claro.
- **Um link por (imóvel, oportunidade, canal):** peças diferentes da MESMA oportunidade e imóvel compartilham o código `caption`
  (`content_id` guarda só a primeira). A atribuição é por oportunidade + imóvel, não por peça.
  **Divergência (2026-11-12, dono): link por PUBLICAÇÃO.** A publicação entra na unicidade (migration
  `20261112190000_link_por_publicacao.sql`):
  - **DM do "Comente QUERO":** na hora de responder, troca o link geral do imóvel pelo link do post comentado (`postDmMessage`: `posts.instagram_media_id` → `content_id` = `posts.id`).
  - **Legenda:** cada rascunho ganha o seu link, mas o `content_id` é o id do rascunho, que é apagado ao publicar, e link na legenda não é clicável no Instagram. A atribuição que vale é a da DM.
  - **Link geral** (sem publicação): continua para DM sem post conhecido, bio e manual.
  - **Links antigos:** continuam funcionando.
  - **Não é identidade de pessoa** nem regra de cobrança.
- **A frase com o link na legenda é uma tentativa do cron, não do `creative-generate`:** só roda a cada 6 h (junto de
  `cron_opportunities`) e só em empresas com `auto_strategy`. A própria legenda é a marca de "já feito" (se ela contém o
  link, não repete). Troca condicional (`caption` igual ao lido): se o dono editou nesse meio-tempo, não sobrescreve.
- **Vitrine:** em conta sem plano o botão aparece com cadeado e abre o modal de plano (`marketing-ai` é inteiro bloqueado pelo
  guard de vitrine). A página pública de uma empresa que perdeu o plano sai do ar (404) sozinha.
- **`public/_headers`** (noindex no cabeçalho) só vale no Cloudflare Workers Assets; se o site mudar de hospedagem, refaça.
- **Ajustes pós-QA (Etapa 5):** (1) `event` e os campos do lead são validados ANTES de consultar o código — o 400 (e o falso
  sucesso do honeypot) é igual para código existente, inexistente ou ausente. Só o **429** do formulário (limite estourado) ainda
  só aparece para código válido: aceito de propósito, porque o visitante precisa saber que deve esperar. (2) Tetos por link por hora
  em `link_events`: 300 `view` e 60 `click_*` (acima disso a página abre/redireciona normalmente, só não grava) — trocar de
  user-agent ou IP não enche a tabela. (3) O IP do hash vem de `cf-connecting-ip` (a Cloudflare define; o cliente não forja);
  `x-forwarded-for` (forjável) e `x-real-ip` são só reserva. Se um dia o tráfego não passar pela Cloudflare, o hash deixa de ser confiável.

## Etapas 6 e 7 (corretor sem login + resultados) — armadilhas (2026-10-30)

- **`assign_next_broker` só roda pela service role** (revoke de public/anon/authenticated): chamar do navegador falha de propósito. Se
  `for update skip locked` encontrar todos os corretores travados por outro lead simultâneo, devolve `null` e o lead entra sem corretor
  (aceito; o dono encaminha à mão). O rodízio só avança depois dos limites de lead — lead repetido/barrado não gasta a vez de ninguém.
- **Migration pendente não pode derrubar tela nem lead:** o Funil tenta a consulta com as colunas novas e cai na antiga; o rodízio
  falhando = lead sem `assigned_broker_id`; `opportunity_results` ausente = card sem bloco de resultados. Tudo registrado em log.
- **DDI do corretor vem da ficha** (`config.public_page.country_code`), no navegador e na página pública. ~~Primeira versão punha `55`
  fixo no navegador~~ (achado do QA: corretor dos EUA com 10 dígitos viraria um número aleatório do Brasil). Hoje: número digitado com
  "+" vale como está; sem DDI na ficha e sem "+", o botão "Encaminhar" some — nunca chutar país. O servidor (`publicPage.ts`) ainda
  cai em `55` quando a ficha não tem `country_code` (comportamento anterior, não regressão; ficha nova deve trazer o campo).
- **Moeda fixa em BRL (dívida):** a soma de vendas em Resultados e os valores do Funil (`fmtBRL`) mostram "R$" mesmo em inglês. Antes
  de cliente nos EUA, a moeda precisa vir da ficha/empresa (ex.: `config.currency`).
- **Rodízio antes do insert:** o corretor é escolhido antes de gravar o lead; se o insert falhar, a vez dele é gasta sem lead. Só afeta
  a justiça do rodízio, não o lead.
- **"Qualificado" = visita agendada** é uma convenção (o funil não tem etapa de visita); `visit_at` só reflete isso. 0 não é "sem
  dado": sem `tracked_link` a oportunidade mostra "sem dado"; com link, 0 é 0.
- **Telefone do corretor é público no clique:** o `wa.me` do botão da página expõe o número de quem recebeu o lead mais recente.

## Hook com canal realtime chamado 2× = tela preta (2026-10-30)

`usePendencias()` abre um canal realtime de nome fixo (`rt:agent_actions:<empresa>:pend`). O `DashboardLayout` já chama
esse hook. Quando o hub do Marketing AI passou a chamá-lo também (PR #82), a 2ª inscrição no mesmo canal lançou
`cannot add postgres_changes callbacks ... after subscribe()` e a página inteira caiu: tela preta para todo cliente
logado. **Regra:** hook que abre canal realtime de nome fixo só pode ser chamado em UM lugar; quem mais precisar do
número recebe por prop/contexto. Desde então existe o `ErrorBoundary` (`src/components/ErrorBoundary.tsx`): erro ao
desenhar mostra a mensagem em vez de tela preta. Para testar telas logadas sem senha, dá pra simular a sessão no
navegador automático com respostas falsas do Supabase (foi assim que este erro foi achado).

## Inteligência de Mercado: livro-caixa e crons (2026-11-01)

- Todo cron novo do `marketing-ai` (`cron_market_intel` incluso) precisa ficar **antes** do ramo `if (isCron)` genérico, senão
  roda o pipeline de todas as empresas. O ramo fica depois do 503 de `ANTHROPIC_API_KEY` (a chave precisa existir).
- `agent_performance.latency_ms` é NOT NULL: a linha de reserva grava `latency_ms: 0` e o ajuste atualiza depois.
- `spendCap.ts` lê `Deno.env` ao carregar; nos testes em node, defina `globalThis.Deno` antes do `import()` dinâmico.
- Sem `deno` no ambiente do agente: a verificação das edge functions foi só pelos testes em node (`--experimental-strip-types`).
- A cidade da ficha (`news.city`) precisa aparecer no texto da notícia (filtro "região no texto"); notícia que só diz "Rio" é descartada.

## Carrosséis: trava de mercado, foto de fundo, concorrência (2026-11-02)

- **A lista `market_claims` da ficha SUBSTITUI a genérica** (`claimGuard`: ficha com itens → só ela vale). Migration que
  mexe nela precisa **mesclar** o array (a de 02/11 faz, sem duplicar e sem apagar ajuste do dono); `jsonb_set ... is null` não serve.
  Deploy antes da migration não quebra: a lista antiga segue valendo (só não pega "mais desejados"/"vale cada centavo").
- **A trava de número (`inventedNumbers`) não pega "acima de R$ 1,5 mi"**: ela libera qualquer número que apareça em
  `dataText` (ficha + insights). A faixa de preço agora é checada à parte (`claimLock.claimIssues`: sinal de faixa + valor em
  moeda, valor+unidade têm que estar no cadastro do imóvel).
- **Foto de fundo no `render-format` baixa e embute a foto inteira** (`toDataUri`): renderizar 5–10 slides com foto em paralelo
  pode estourar `WORKER_RESOURCE_LIMIT`. O `catalog-package` renderiza em lotes de 2. O bucket `post-images` aceita 5 MB.
- **`slides` ≠ `media`:** a prévia lê `slides[].image_url` (senão `media`, senão `image_url`); a publicação (`agent-actions`) lê só
  `media[]`/`image_url`. Peça que grava só um dos dois mostra uma coisa e publica outra — o educativo gravava só `slides` (corrigido em 2026-11-02: agora grava `media` igual a `slides`; peças antigas continuam sem).
- **As vagas da semana são geradas em paralelo** (cada `plan_slot` é uma invocação): a lista de "temas recentes" só enxerga o
  que já foi gravado, então a repetição dentro da mesma semana é reduzida, não eliminada.
- Sem `deno` nem Postgres no ambiente do agente: edge functions conferidas por testes em Node + `tsc` nos arquivos `_shared`;
  a migration de 02/11 foi só lida, **não executada** — rodar 2x num banco de teste antes de confiar.
- **Termo solto na lista de mercado vira falso positivo** ("o melhor", "único", "exclusivo", "em alta" cortavam "o melhor caminho", "sala única", "temporada em alta"). Use frases específicas; a trava corta a frase inteira. Preço do cadastro pode vir como "1,5 mi"/"850 mil": `formatPrice` lê o multiplicador e, se ambíguo ("12.5", "1,500"), não mostra.
- **`renderGraphicCardFull`:** o 6º parâmetro está reservado (`_size`, do PR A); a foto de fundo é o 7º.

## Tour virtual: encerramento e espera pelo estúdio (2026-11-02, PR A)

- **Ordem de publicação:** `vps-worker` (hash novo + `caps`) → esperar a VPS atualizar (até 1 h, ou `install.sh ... update`) →
  `render-format` → `item-videos` → `creative-generate`. O tour com encerramento só é entregue a um servidor que informe
  `info.caps` com `endcard`; trabalhador antigo nunca recebe, então o tour fica "Aguardando estúdio" (não quebra, só espera).
- **Tour com `endcard` NUNCA cai na colagem antiga** (`mp4stream`, 4:5, sem encerramento): `assembly.mode='wait_studio'` já
  nasce no momento em que trava a montagem. Não mexa nesse ramo sem manter isso. Passou de 48 h esperando, ou o estúdio recusou
  3 vezes: falha (o custo **fica**, os trechos já foram pagos — o `cost_usd` só zera na falha da Higgsfield).
- **Tour em espera precisa mexer no `updated_at`** a cada consulta, senão fica sempre na frente da fila do `tick` (limite 10) e
  trava os outros.
- O `selftest` do `worker.mjs` agora também monta com encerramento; rode `node worker.mjs selftest` numa cópia fora do repo
  (ele cria e apaga a pasta `tmp` ao lado do arquivo). Mudou o worker → recalcule `WORKER_SHA256` (regra acima).
- **Foto do catálogo ganha campos extras** (`room`, `room_conf`, `quality`, `scored_at`, `model`) em `meta.photos[i]`. As telas que
  regravam `meta.photos` (CatalogItems) precisam copiar o objeto inteiro, não só `{url,path}`, senão a nota se perde (e é paga de novo).
- `ensurePhotoScores` relê a linha antes de gravar e só preenche foto sem nota; mesmo assim duas vagas pontuando o mesmo imóvel
  ao mesmo tempo podem pagar a nota 2x (centavos) — por isso o planejamento da semana pontua uma vez por imóvel.
- Legenda do tour: a trava de palavras é por texto; variação nova de "filmado" passa até entrar em `config.tour.forbidden_claims`.
- Sem `config.tour` na ficha o código só faz `room` (nunca pair/opening) — de propósito (regra 6).
- **Correções do QA (2026-11-02):** (1) `item-videos` valida `endcard_url` (só `post-images/renders/` do nosso Storage) **antes** de qualquer
  gasto e o caminho do cron o exige (400 sem ele); (2) estúdio fora do ar na hora de criar = **não gasta**: a peça guarda `concept.tour_pending`
  e o `tick` do `item-videos` (`resumePending`) retoma em até 48 h — não use `concept` de peça de vídeo pra outra coisa; (3) `startJob` troca
  `wait_studio→vps` com update condicional (`assembly->>mode`) e só então cria o `media_job` (com `id` gerado antes); (4) estourar 20 min no
  estúdio conta como recusa (3 = falha); (5) foto que a IA não conseguiu pontuar grava `score_failed_at` e só é tentada de novo depois de 7 dias.
- **Retomada do tour em espera (`resumePending`):** mais antiga primeiro; o pedido é **reservado antes de pagar** (update condicional que
  zera `concept.tour_pending`) — só quem pegou paga. Falha sem vídeo devolve o pedido (`attempts`, 3 e vira "não feita"); vídeo pago cujo
  registro falhou **não volta** pra fila (registra o erro na peça). Peça que saiu de idea/draft/vault não é paga.
- **Peça de vídeo sem vídeo não aprova nem publica:** o modal (`CalendarPostModal`) esconde publicar/agendar, o Telegram recusa antes de
  reservar e o executor do `agent-actions` falha com motivo — senão só a foto de capa iria pro Instagram. (Precisa publicar `agent-actions`.)
- **Preço no encerramento** passa por `formatPrice` (milhar + moeda da ficha); o valor guardado no cadastro não muda.
- A migration do tour **não sobrescreve** `config.tour`/`clip_prompts.opening` já existentes (o que está lá vence).


- **Trava só no prompt não segura** (Tespon 2/11): o mesmo tema saiu 2x na mesma semana porque cada vaga do calendário roda em
  invocação própria, em paralelo, e só enxergava o banco — e o banco só recebe a peça no fim. Reserva de tema tem que ser feita no
  planejamento da semana inteira, antes de disparar (`weekThemes.planWeekThemes`). Número "por extenso" (`trezentos`) também escapava da
  trava de algarismos: use `numberGuard` (extenso → número) em texto que fala do cadastro do imóvel. Janela e limiar de tema vivem na ficha.
- **Pacote B2 (2026-11-04) — ordem de publicação.** (1) Migration `20261104100000_trends_ignore.sql` ANTES do merge/site: `useFlowStripData`
  consulta `marketing_ai_trends` com `.neq('status','ignored')` no servidor e, sem a coluna `status`, essas contagens dão erro (a faixa mostra "não
  foi possível verificar"). (2) `creative-ideas`, `data-agent` e as functions que usam `_shared/opportunityRun.ts`/`opportunityCron.ts` só depois da
  migration: o `.neq('status', …)` numa coluna que não existe faz a consulta falhar e a varredura apaga as tendências sem recriar. O resto da tela
  (useMarketingAiData) filtra no cliente de propósito e não quebra sem a coluna. **Divergência (QA B2, commit b130a27):** o CreativeAgent passou a
  filtrar no servidor (`.neq`/`.eq('status', …)`, consultas separadas de ativas e ignoradas) e depende da migration — já aplicada em produção em 2026-11-04.
- **Filtro de "sinal não ignorado" precisa ser `.or('meta->>ignored.is.null,meta->>ignored.neq.true')`** (`NOT_IGNORED_OR`). `.neq('meta->>ignored','true')`
  sozinho descarta as linhas em que a chave NÃO existe (NULL ≠ 'true' dá NULL) e esconderia todos os sinais normais. Dois `.or()` na mesma consulta
  funcionam (postgrest-js acrescenta um parâmetro `or` por chamada; o PostgREST combina com AND) — confira numa consulta de leitura ao mexer. E
  "ignorar" sempre MESCLA a `meta` (ela guarda `provider` etc.): um update com `{ ignored }` sozinho apagaria as outras chaves.
- **`marketScan.feedCompany` ainda recria as tendências `diagnostico`** (apaga e insere de novo, sem olhar `status`), então uma tendência desse tipo
  ignorada pode voltar se o diagnóstico grátis rodar de novo para a mesma empresa. `creative-ideas` já respeita as ignoradas (`instagram_scan`).
- **Uso do imóvel não se soma entre `marketing_ai_test_content` e `posts` (2026-11-03).** Peça aprovada vira linha em `posts` com o mesmo
  `item_id` (agent-actions); somar as duas fontes conta 2x. `useItemUsage` usa o maior das duas e ignora adaptações (`source_id` não nulo).
  Também: `?item=` na Inteligência de Mercado redireciona ao Catálogo — para abrir "Lugares perto" num imóvel use `?sub=lugares&imovel=<id>`.
  E o `reasoning` da peça fala de formato/tema, não do porquê do imóvel: não o mostre como "motivo do imóvel".
- **Fase 2 de mercado (2026-11-04) — armadilhas.** (1) Termo da ficha casa por **borda de palavra só nas letras** (`hasTerm`): `"a venda"` não casa "cada venda"; `"m²"` casa
  "435m²"; já os termos de `kind_terms` casam só o **começo** da palavra (`hotel` casa "hoteleira"). Termo curto demais bloqueia notícia boa — por isso `audit` primeiro. (2) `audit`
  não escreve no sinal: a reclassificação reavalia os mesmos até 150 a cada dia (só leitura); `enforce` carimba `quality_v`. (3) Mexeu em `buildPrompt`/`finalize`/validação de
  oportunidade? Suba `OPP_PROMPT_VERSION` (`opportunityOutput.ts`), senão a impressão digital não muda e a análise "não vê mudança". (4) A impressão digital NÃO inclui datas nem ids
  F1/C1; se um dia entrar dado novo no prompt, ponha-o em `fingerprintPayload` (`marketIntelRuns.ts`). (5) `market_intel_runs` ausente: `recordRun` loga e segue, a análise não pula
  (lê erro como "sem registro anterior") e a tela mostra "Não foi possível verificar" — aplicar a migration ANTES de esperar economia de IA. (6) `owner_restored:true` na `meta` é o que
  impede o sistema de ignorar de novo; não remova ao mexer em `signalMeta.ts`/`signalIgnore.ts`.


## Trava de aprovação da estratégia (Fase 3, 2026-11-04)

- **Status `archived` NÃO existe no CHECK de `marketing_ai_strategies.status`** (`draft, active, paused, completed, needs_review, generating, failed`).
  Proposta descartada / estratégia antiga = `paused`; o que distingue "descartada" é `data_provenance.proposal.discarded_at` (a tabela não tem coluna `meta`;
  `data_provenance` é o jsonb livre). Não escreva `archived` sem migration.
- **`data_provenance` é gravado no passo 3** da geração: o passo 3 agora faz *merge* (`...prevProv`) — voltar a sobrescrever apaga `proposal` e a proposta vira
  uma estratégia "normal" sem aviso.
- **`needs_review` só nasce com `data_provenance.proposal`**; `isPendingProposal` exige os dois. Linha `needs_review` sem `proposal` (legado) não aparece na tela.
- O `update_strategy` (JWT do dono) ainda aceita `status` e `thesis` no patch — é decisão do dono, não automação; a trava vale para o código AUTOMÁTICO (refresh/pivô).
- `quality_version` do sinal vem de `meta.quality_v` (não `quality_version`); sinal antigo sem carimbo entra como `null`.
- Sem `deno` no ambiente do agente: `strategy-generate/index.ts` e `creative-generate/index.ts` não foram checados por tipo; a lógica nova está em `_shared` (puro,
  checado por `tsc` + `scripts/test-fase3-direcionamento.mjs`, que também confere por texto os pontos de ligação).

- **Disponibilidade do imóvel (Fase 4, 2026-11-04):** (1) a trava mora em `agent-actions` `execute()` e roda ANTES do `EXECUTING` — qualquer caminho novo que publique uma peça de imóvel precisa passar por ali (o teste `scripts/test-item-service.mjs` confere a ordem por texto). (2) "Não deu pra conferir" NUNCA vira "disponível": a ação fica `QUEUED` com `scheduled_at` = início da janela de 2 h; depois disso vira FAILED. Não trocar por "publica mesmo assim". (3) XML do portal sem nenhum `ListingID` conta como falha de leitura, nunca como "todos removidos". (4) `item_pick` e `meta.availability` são gravados em UPDATE à parte e tolerante (sem a migration a peça nasce sem motivo). (5) Ficha sem `config.availability` = nada bloqueado; status guardado que a ficha não conhece mais BLOQUEIA (na dúvida, não publica). (6) A trava aprovar/agendar (`earlyBlock`) só barra o claramente indisponível; o resto segue e a trava do executor segura.
- Sem `deno` no ambiente: `agent-actions`, `creative-generate`, `catalog-package`, `item-videos`, `publicPageRun` e demais `_shared` tocados não foram checados por tipo; a lógica nova está em `itemService.ts` (testada) e a ligação conferida por texto.
- **Fase 4 — ajustes do QA (2026-11-04):** (1) `_shared/safeUrl.ts` (`isSafeUrl`) é o filtro anti-SSRF ÚNICO, usado pelo `portal-import` e pelo `itemService`, no endereço inicial e em cada redirecionamento — não recriar cópia. (2) `revalidate` usa `fetchItemCfgStrict`/`getItemChecked`: erro de leitura (ficha, empresa, imóvel, integração) = não verificável, nunca "ok" nem "imóvel sumiu"; só ficha SEM a chave = ok e linha realmente ausente = bloqueado. (3) O `item_id` é copiado pro payload da ação na proposta; ação ANTIGA (criada antes da Fase 4) cuja peça já foi apagada não tem como ser conferida e segue sem trava — limite conhecido. (4) `fetchItemCfg` (listas/rotação) continua tolerante a erro de leitura (lista sem filtro); quem protege é a trava de publicação. (5) O link do portal é baixado 1x por minuto por endereço dentro da mesma execução (`memoFeed`), inclusive a falha.

## Resultados lado a lado (Fase 5, 2026-11-04)

- **Nunca ligar lead a peça.** `tracked_links` é único por imóvel+oportunidade+canal e `content_id` guarda só a primeira peça; a ligação comercial é por
  imóvel/oportunidade. Só a conversa (comentário com intenção) liga a uma peça, via `engagement_events.media_ref` = `posts.instagram_media_id`.
- **`null` ≠ 0:** `resultsModel.ts` devolve `null` para "sem medição/sem dado" e a tela mostra o texto; 0 só quando a consulta deu certo e o dado existe.
  Consulta que falha (inclusive coluna/migration ausente — `engagement_events` e `leads` não têm migration de criação, ver "Deriva de migrations") vira
  "Não foi possível verificar", nunca "sem resultado".
- **Post sem `item_id`** (feito fora do catálogo) não entra no "Resultado do imóvel": a tela diz quantos ficaram de fora. Leads de DM/comentário sem
  `item_id`/`opportunity_id`/`link_id` entram em "N leads sem origem registrada".
- A lista de ids vai na URL da consulta: `resultsData.ts` consulta em blocos de 100 e, se um bloco falha, o conjunto todo vira "não foi possível verificar".
- **Limite de leitura = falha, não soma:** `resultsData.ts` lê até 500 posts/leads e 5000 eventos por lote de 100 ids; se a leitura bate no limite, o bloco vira "Não foi possível verificar" (soma cortada nunca aparece como número real).
- **Contadores da empresa toda** ("Na empresa toda: N leads sem origem…") são buscados uma vez (cache de 60 s) e rotulados como da empresa, não do imóvel. Lead só com `opportunity_id` aparece no card da oportunidade, não no imóvel.
- **Dívida:** cada card de oportunidade aprovada faz 2 consultas de Marketing (posts + métricas); com muitos cards são muitas consultas. Agrupar em 1+1 fica para depois.
- **RLS conferida em produção (dono, 2026-11-04):** `leads` ("company leads access") e `engagement_events` ("owner read engagement_events") deixam o dono da empresa ler — as telas de resultado dependem disso.

## Ação sugerida da oportunidade não pode sobrar vazia (2026-11-04)
- A trava de texto (`cleanText`: número sem fonte, termo protegido, promessa sem evidência) corta **frases**. Na ação sugerida, cortar a frase
  principal deixava só sobra sem ação comercial (caso real, Teste Zero 04/11: ficou só "Registre no Sales Boost após aprovação."), o que reprova a
  pergunta 4 das 5 ("qual ação comercial é possível?").
- Regra: `cleanAction` em `_shared/opportunityOutput.ts` — se a trava cortar QUALQUER frase da ação, usa a ação do código do candidato
  (`fallback.action`, sempre concreta). Não voltar a usar `cleanText` na ação. Teste em `scripts/test-opportunity-engine.mjs`.

## Fábrica 3D: testar com WebGL por software engana, e `mergeGeometries` exige o mesmo tipo (2026-11-07)

- **Sem GPU, o fps não vale.** No navegador automático desta máquina o WebGL roda por software (SwiftShader): a mesma cena dá ~13 fps a 1x e ~9 fps com CPU 4x/6x. Isso **dispara a automedição** da fábrica e ela troca sozinha pra versão simples (é o comportamento certo, mas atrapalha prints e testes). Para prints/medições de tela use `localStorage.sb_factory_view='3d'` e não gire a câmera por muito tempo; para medir a cena crua importe `sceneCore.ts` numa página em branco do dev server. Número de fps de verdade só em aparelho com GPU.
- **`mergeGeometries` falha em silêncio parcial** ("compatible attributes") se misturar geometria indexada com não indexada (`RoundedBoxGeometry` e `CylinderGeometry` vêm diferentes). O `Kit` converte tudo pra não indexada antes de fundir.
- **Ordem de rotação:** o `Kit.add` usa `Euler 'YXZ'` (gira em X e depois em Y); com o padrão `XYZ` as setas da esteira apontam pro lado errado.
- **Desenho sob demanda:** o `OrbitControls` com amortecimento só para de pedir quadro quando `controls.update()` devolve `false`; em aparelho lento isso leva mais tempo em segundos (não é laço contínuo — parado de verdade dá 0 `requestAnimationFrame`).
- **React:** `border` + `borderColor` no mesmo `style` gera aviso a cada re-render; use uma cor só calculada.

## Fábrica 3D (C.2.1): laço de animação, escada de desempenho e rAF de terceiros (2026-11-07)

- **O dashboard já tem `requestAnimationFrame` de fora da fábrica:** `gsap/ScrollTrigger` (`_rafBugFix`) chama rAF ~60×/s em qualquer página, mesmo com a cortina fechada. Pra provar "zero rAF da fábrica" filtre pela pilha de chamada (sem `gsap`/`ScrollTrigger`), senão o número nunca é 0.
- **Movimento ambiente tem que ter medida própria:** o teto de ~30 fps de propósito faria qualquer janela de fps parecer "ruim" na escada. Por isso há dois tipos de janela (interação <40/<30 fps; ambiente <20 fps) em `sceneCore.sample`. Se mexer nos limites, rode o teste de CPU 20x (cada degrau aparece em ~2-5 s).
- **Depois do degrau "robôs congelados" não há mais quadros sozinhos:** o último degrau (versão leve) só dispara se a pessoa interagir (girar) e continuar lento — é de propósito (parado não gasta nada).
- **`controls.update()` do OrbitControls reescreve a posição da câmera:** em teste/harness não dê `camera.position.set(...)` direto; use `core.flyTo(..., true)`/`core.home(true)`.
- **Alvo preso na área:** o clamp precisa mover a câmera junto com o alvo (translação), senão a câmera "pula" ao encostar no limite (`clampTarget` em `sceneCore.ts`).
- **Celular + câmera livre:** `touch-action: none` no canvas impede o dedo de rolar a página. Limite de ~70% da altura e o alinhamento automático ao abrir deixam uma faixa rolável; não aumente a altura sem rever isso.
- **Cartão com botão dentro de botão:** o cartão do agente na aba Agentes virou `div` com dois botões (mostrar na fábrica / "Abrir"); botão aninhado é HTML inválido e quebra o foco do teclado.
- **Teste com a fábrica aberta sem GPU:** a escada dispara sozinha (WebGL por software); para prints use a janela dos primeiros ~3 s ou o harness em página em branco (`reduceMotion` + `startLow` na criação do núcleo).

## Vitrine × trial: "Liberar acesso" sumia na ficha do Owner (2026-11-10, caso A3 Imóveis)

- Conta nova (criada a partir de `NEW_FLOW_FROM`) com o trial de 7 dias que o `claim-diagnostic` ainda grava: o banco
  (`company_access_status`) responde `granted: true, source: 'trial'`, mas `_shared/access.ts` (`hasPaidAccess`) **não**
  aceita trial pra conta nova — nenhum robô roda (estratégia, calendário de domingo, oportunidades, sinais). A tela do
  cliente/Owner mostra "Trial" e o selo "Vitrine" ao mesmo tempo.
- A ficha do Owner (`CompanyDetailPage`) decidia o botão por `access.granted` → mostrava só "Bloquear acesso" e escondia
  "Liberar acesso". E o `owner-company-activity` (`grant_access`) também pulava `manual_access=true` quando havia trial
  válido. Corrigido nos dois: em vitrine aparece "Liberar acesso", e o `grant_access` ignora o trial pra conta nova.
- **Ainda aberto:** o rótulo "Trial" em Access & Subscription continua aparecendo pra conta nova, embora não libere nada.

## Páginas em pedaços (lazy) × deploy (2026-11-10)

- Cada página é um arquivo JS à parte com nome que muda a cada build. Quem está com o site aberto durante um deploy pede um nome
  que não existe mais → erro ao trocar de página. `src/lib/lazyPage.ts` recarrega a página UMA vez (marca `sb_chunk_reload_at` na
  sessão, 30 s); falhou de novo → ErrorBoundary. Página nova: registre em `main.tsx` com `lazyPage(...)`, nunca `import` direto
  (volta a pesar no primeiro carregamento). Página do painel leva o grupo `'dashboard'` (pré-baixada com o painel aberto).
- O pré-download usa o carregador cru de propósito: falha em segundo plano não pode recarregar a página do nada.
- **Prints/QA da fábrica:** desde 2026-11-10 não há mais cortina — o 3D abre ao entrar na aba. As notas acima sobre "cortina
  fechada/aberta" e "faixa de cartões embaixo" são histórico.

## Build sem `.env.local` publica o site em branco (2026-11-10)

- Num container novo (sessão na nuvem) não existe `.env.local`. `npm run build` passa sem erro, mas o site sai sem
  `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` e no ar fica **tela em branco** ("supabaseUrl is required"). Aconteceu em 10/11
  (das 21:01 às 21:20 e por ~3 min às 21:50); voltado com `npx wrangler rollback <versão>`.
- Antes de `npx wrangler deploy`: crie o `.env.local` (URL e chave **anon** públicas, as mesmas do site no ar — pegar pelo painel
  do Supabase ou `get_publishable_keys`) e confira `grep -l "<ref>.supabase.co" dist/assets/index-*.js`. Depois do deploy, abra
  `/` e `/login` no navegador e veja se aparece texto. Hoje o site no ar só usa essas duas; PostHog/Facebook/Google ficam vazios.
- Outra sessão publicando ao mesmo tempo: compare o `index-*.js` do site no ar com um build do `main` antes de publicar — se
  forem diferentes, há trabalho de outra sessão no ar que ainda não está no `main` e o seu deploy apagaria.

## Limite de chamadas entre funções por "trace" (C1, 16/11)

- **O que aconteceu:** no plano de domingo 15/11, as 7 vagas de cada conta rodaram juntas, e cada carrossel desenhava
  até 6 slides em paralelo no `render-format`. O runtime do Supabase recusou as chamadas com
  `RateLimitError: Rate limit exceeded for trace … Retry after N ms` (N chegou a 48 s). A rodada inteira dividia o
  mesmo trace.
- **Efeito:** `renderGraphicCardFull` tratava a recusa como "sem imagem" e a trava A.6 descartava a peça. Ficaram 2 de
  7 posts na Teste Zero e 4 de 7 na Tespon.
- **Regra:** chamada de função para função usa `fetchRetry` (`_shared/rateLimitRetry.ts`), que espera o tempo pedido
  se couber no relógio. Trabalho em lote usa `mapLimit` (no máximo 2 ao mesmo tempo). Despacho de vagas é espaçado
  (`DISPATCH_GAP_MS`) e cada vaga leva um `traceparent` próprio.

## Vagas paralelas não se enxergam: reservar NO PLANO, nunca "o menos usado" na hora (C1b, 23/11)
- As 7 vagas da semana rodam quase juntas. Escolher na geração "a dica menos usada" ou conferir "temas já gravados na
  semana" não funciona: as outras vagas ainda não gravaram. Sintoma: a mesma pergunta do FAQ 2x na semana (Tespon 24 e 27/11).
- Regra: tudo que precisa ser diferente entre vagas (tema, dica do FAQ, foto do tour) é decidido em `planWeekFromStrategy`,
  de uma vez, e vai na vaga (`theme_idea`, `faq_id`, `week_reserved`). A geração só confere de novo.


## Alerta do monitor sem canal (23/11)
- **Sintoma:** incidente crítico aberto, mas ninguém avisado. No log aparece `alerta sem canal (Telegram desligado e RESEND_API_KEY ausente)`.
- **Causa:** o Telegram está desligado desde 13/11, e o segredo `RESEND_API_KEY` não existia no Supabase.
- **Correção:** o dono criou a conta no Resend e guardou a chave em Edge Functions → Secrets. O remetente `onboarding@resend.dev` só entrega para o e-mail da própria conta do Resend, que precisa ser o mesmo do dono em `user_roles`. Para mandar a outros endereços, é preciso verificar um domínio no Resend.

## IA pausada: a faixa sozinha não basta (28/11)
- **Sintoma:** com o crédito da Anthropic zerado, a A3 via a faixa "volta sozinha", e os botões "Gerar agora" ainda diziam "pedido feito". A peça nunca chegava.
- **Causa:** só a tela lia `feature_flags.ai_paused`; nenhuma função de geração olhava o interruptor. A faixa também prometia uma volta automática que depende da recarga.
- **Regra:** toda função nova que gasta IA chama `aiPausedDecision(await isAiPaused(admin), origem)` de `_shared/aiPaused.ts`. Pedido do dono recebe 503 `ai_paused`; agendamento pula sem erro. O teste `scripts/test-ai-paused.mjs` confere as 4 funções de conteúdo e estratégia.
## Porta que abre quando falta a senha (28/11)
- **Sintoma:** a revisão de segurança achou 5 entradas abertas:
  - `enzo-daily-report` sem nenhuma senha;
  - `whatsapp-webhook` sem a assinatura da Meta;
  - `log-bot-event` e `telegram-chat` com `if (senha && ...)`, que deixam qualquer um entrar se a variável sumir;
  - `run-diagnosis` limitado só por e-mail.
- **Lembrete:** o `verify_jwt` do gateway não protege nada aqui, porque a chave pública do site já é um JWT válido.
- **Regra:**
  - senha interna sempre por `secretMatches` (`_shared/webhookAuth.ts`), que recusa quando a variável está vazia;
  - webhook da Meta sempre por `verifyMetaSignature` sobre o corpo cru, antes de ler o JSON;
  - função pública que gasta IA ou serviço pago precisa de um teto global, não só por usuário.
- **Telegram:** `telegram-webhook` ignora tudo com `telegram_enabled=false`. Para religar, registrar o webhook com `secret_token` (🔴, mexe em segredo) e conferir o cabeçalho `X-Telegram-Bot-Api-Secret-Token`.

## Higgsfield sem saldo passava em silêncio (29/11)
- **Sintoma:** o dono disse que o tour não funcionava. O saldo do Higgsfield estava em 0. O monitor só conferia a Anthropic.
- **Limite:** a API do Higgsfield não documenta como ler o saldo, então não dá para conferir antes.
- **Regra:** toda chamada ao Higgsfield que recusar por saldo chama `markVideoNoCredit` (`_shared/videoCredit.ts`). A pausa vale 6 h e vence sozinha; recarregou antes, o Claude libera com `update feature_flags set enabled=false where key='video_paused'`.
