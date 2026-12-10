# Sales Boost — Arquitetura

> O ciclo oficial de 10 etapas (fonte de verdade sobre QUALQUER descrição
> antiga que conflitar) + stack + modelo de dados + variáveis de ambiente.
> Auditado contra o **código real**, não contra comentário/documentação
> antiga — "parcial"/"não existe" aqui significa que o código de verdade
> cobre só um pedaço da ideia completa, ou nada.

## O ciclo de crescimento (10 etapas)

Fluxo de ponta a ponta que todo trabalho de crescimento passa (ou devia
passar) — da coleta de dado até resultado realimentando a próxima decisão.

Legenda: ✅ existe e funciona como descrito · 🟡 existe parcialmente ·
❌ não existe ainda.

1. **Data Agent** (catálogo com fotos reais + negócio/onboarding +
   concorrentes/mercado + resultados, tudo num lugar) — 🟡 parcial.
   `supabase/functions/data-agent/index.ts` (a function de verdade, chamada
   por `strategy-generate`/pelo frontend) + `shared/data-agent/domains.ts`
   (schema estático — títulos, perguntas, `gaps` por domínio).
   `data-agent/index.ts` **não** importa `domains.ts` — o campo `gaps`
   nunca sai na resposta real da function. Quem lê `domains.ts` (incluindo
   `gaps`) é só o FRONTEND, direto (`IntelligenceDomainsPanel.tsx` e
   `HermesGapsPanel.tsx`) — funciona porque o Vite bundla `shared/`
   normalmente, mas são duas fontes diferentes (uma ao vivo via HTTP, outra
   estática via import direto), não uma só. Cobre 9 domínios reais
   (`business, customer, market, competition, digital, content, history,
   resources, performance`), lendo tabelas de verdade (`competitors`,
   `reviews`, `leads`, `posts`, `diagnostics` etc.). **Não existe** domínio
   de "catálogo com fotos reais" como pensado aqui — existe
   `marketing_ai_knowledge` (kind='product') como catálogo de itens, lido
   direto por `catalog-package`/`CatalogItems.tsx`, não pelo Data Agent.

2. **Hermes/Estratégia** — ✅ existe.
   `supabase/functions/strategy-generate/index.ts`. Lê a ficha do setor
   (`fetchPlaybookBlock`) e uma memória estratégica real (via `data-agent`
   → domínio `history`, que lê `marketing_ai_brain_nodes`,
   `marketing_ai_strategy_log`, `marketing_ai_experiments`). Desde
   2026-10-19 também recebe o **escopo do produto** (`SCOPE_BLOCK`: o que o
   Sales Boost executa e o que não executa) e os **pilares de Social
   Selling** (ficha `onboarding_v2.social_selling` + nível de cada pilar no
   diagnóstico ligado à empresa). Grava `content_plan.pillars` e
   `funnel_plan[].pillar`. Ver [DECISIONS.md](DECISIONS.md) 2026-10-19.
   **Automático**:
   `claim-diagnostic` dispara a 1ª estratégia sozinha logo após o cadastro;
   um despachante (`action:'cron_dispatch'`, pg_cron diário) reavalia
   semanalmente (`reanalyze`) e atualiza o plano tático mensalmente OU
   quando o check-up pede ajuste (`action:'refresh'` — **desde a Fase 3,
   2026-11-04:** só refaz plano de conteúdo (mix/pilares/linha central) e metas;
   tese, foco, os 2 objetivos, orçamento e o público/objetivo de cada etapa do funil
   ficam como estão — `_shared/strategyLock.ts`; silencioso). Estratégia NOVA
   (`generate`) a partir do check-up (PIVOT/TERMINATE) agora nasce como **proposta**
   (`status:'needs_review'`, metadados em `data_provenance.proposal`) e a ativa continua
   rodando; o dono aprova/descarta na tela (`approve_proposal` / `discard_proposal`,
   só JWT do dono). Estratégia nova imediata só **pelo botão do dono
   "Pedir nova estratégia"** (`StrategySection.tsx` — pede confirmação + o
   "por quê", usa o mesmo caminho de código do pivô automático) — só nesses
   casos avisa o dono (Telegram + Atividades).
   Interruptor em 2 níveis: geral (`hermes_config.auto_strategy_enabled`,
   painel Owner → Configurações → Tipos de negócio) e por empresa
   (`companies.auto_strategy`) — Liga dos Sonhos fica **desligada** até o
   dono decidir (ver [DECISIONS.md](DECISIONS.md)).
   Teto de custo: até 5 empresas por rodada do despachante, até 10
   chamadas automáticas/mês por empresa; custo de cada chamada
   (`agent_role:'estrategia'`) registrado em `agent_performance` e visível
   no painel "Uso de IA" na página de detalhe da empresa (Owner).
   Autenticação: function deployada com `--no-verify-jwt` (ver
   [PITFALLS.md](PITFALLS.md)) — código valida `cron_secret` OU JWT real
   do dono; caminho cron usa `company_id` do corpo, caminho JWT nunca
   aceita `company_id` do corpo (sempre resolve pela própria empresa do
   usuário logado). `reanalyze`/`refresh` respondem na hora e fazem o
   raciocínio em segundo plano via `EdgeRuntime.waitUntil`
   (`runReanalyze`/`runRefresh`) — ver [PITFALLS.md](PITFALLS.md) pro
   histórico do bug de timeout que isso corrigiu.

3. **Calendário semanal 80/20** — 🟡 parcial.
   `supabase/functions/creative-generate/index.ts` (`planWeekForCompany`),
   `supabase/migrations/067_weekly_calendar.sql`. O cron semanal existe de
   verdade (`weekly-calendar-plan-sun-18h-brt`, domingo 18h BRT) e decide
   1-2 posts por dia. **Não existe regra 80/20** nem proporção fixa
   pilar-comprovado vs. experimental como regra de código — a IA decide
   quantidade, não a mistura de tipo de conteúdo. O `catalog-package`
   (pacote por item, ver [CONTENT-INTELLIGENCE.md](CONTENT-INTELLIGENCE.md))
   tem um cap por-pilar-por-semana (`pillarCap`, baseado no peso da ficha)
   que é o único lugar com algo parecido com proporção real hoje.
   **P2 parte 1:** o cálculo 80/20 por pilar/receita/formato existe em
   `supabase/functions/_shared/learning.ts` (puro, 56 dias, ≥3 posts por
   grupo) e é injetado no `refresh` da estratégia; `posts` ganhou
   `pillar/recipe/format/item_id` (migration `20261002100000`), gravados por
   `agent-actions`. Ainda não alimenta o calendário. Ver [LEARNING.md](LEARNING.md).

4. **Content Agent** (roteiro/brief de cada peça) — 🟡 parcial.
   `creative-generate` (campo `video_script`), `content-engine`,
   `content-intelligence`, `generate-posts`, `catalog-package`. Só o
   `creative-generate` produz algo parecido com roteiro — texto livre
   único ("como gravar"), não uma quebra estruturada cena-a-cena. Nenhuma
   function produz hoje um BRIEF estruturado pro motor de mídia (ordem de
   fotos, movimento de câmera por foto) — é o que
   [MEDIA-ENGINE.md](MEDIA-ENGINE.md) ainda precisa construir.

5. **Motor de mídia com roteador** (foto real + render-format; Higgsfield
   atrás de um roteador; imagem IA só pra bairro/marca, nunca o item) —
   🟡 parcial. Ver [MEDIA-ENGINE.md](MEDIA-ENGINE.md) pro plano completo.
   `supabase/functions/render-format/index.ts` (cards SVG→PNG, custo de
   crédito = 0, confirmado), `supabase/functions/generate-video/index.ts`
   (fal.ai real — `fal-ai/ltx-video/image-to-video` — **sem nenhum
   chamador em todo o repo**, function órfã, deployada mas não plugada em
   botão nenhum). **Higgsfield não existe em lugar nenhum do código ainda**
   — é o provedor decidido (ver [DECISIONS.md](DECISIONS.md)), mas a
   integração é trabalho futuro ([ROADMAP.md](ROADMAP.md) P3). A regra
   "imagem IA nunca desenha o item de verdade, só cena de bairro/marca" não
   está codificada como checagem — só a regra geral de "nunca escrever
   texto" (`NO_TEXT_RULE`, ver [PITFALLS.md](PITFALLS.md)) existe de
   verdade, duplicada em cada function que gera imagem.

6. **Montagem** (juntar imagem/vídeo/avatar + texto no formato final) —
   ❌ não existe como etapa própria, salvo pra cards estáticos.
   `render-format` já faz montagem real (fundo + texto em SVG) mas só pra
   card estático. Não existe montagem equivalente pra vídeo (juntar
   `video_url` com legenda/texto) nem pra avatar (que nem existe ainda).

7. **Aprovação do dono** (obrigatória) — ✅ existe.
   `supabase/functions/agent-actions/index.ts`. `agent_actions.approval_status`
   (`PENDING/APPROVED/AUTO_APPROVED/REJECTED/EDITED/CANCELLED`) trava
   `execution_status` (`NOT_READY/QUEUED/EXECUTING/EXECUTED/FAILED`) até
   decisão humana explícita (`decide()`, grava `approved_by`); o fluxo de
   `posts` (`rascunho→aprovado→publicado`) segue a mesma trava. Sólido em
   toda a base.
   **Aprovar a semana (2026-11-10):**
   - o dono vê os posts planejados de hoje até +7 dias e aprova todos com 1 clique (bloco "Sua semana" em
     Central do dono → Aprovações, `src/pages/dashboard/WeekApproval.tsx`);
   - no servidor, `agent-actions` `approve_week` cria uma ação por peça, pelo mesmo caminho do "Agendar":
     `APPROVED` + `approved_by` + `scheduled_at` no dia, às 18h de Brasília;
   - o cron de 5 em 5 min publica, com as travas de sempre na hora de sair;
   - `unschedule_week` cancela em lote;
   - regras puras em `_shared/weekApproval.ts` (cópia da tela em `src/lib/weekApproval.ts`);
   - teste em `scripts/test-week-approval.mjs`.

   **Domingo:** o plano semanal avisa "Sua semana está pronta" (`log-bot-event`, `AGENT_ACTION` / `week_ready`).

8. **Distribuição Instagram** — ✅ existe (imagem única e carrossel).
   `agent-actions` → `publishToInstagram` (foto única) e
   `publishCarouselToInstagram` (2-10 fotos): fluxo oficial (containers
   filhos `is_carousel_item` + container `media_type:'CAROUSEL'` +
   `media_publish`). Containers filhos criados/esperados em PARALELO
   (`Promise.all`) — ver [PITFALLS.md](PITFALLS.md) pro motivo (150s).
   Disparado quando a peça de `marketing_ai_test_content` tem `media` com
   2+ itens (ex: recipe `carrossel_tour` do `catalog-package`) — 1 item
   continua publicando como foto única. Depois de publicar grava em
   `posts` (com `instagram_media_id`) E em `instagram_posts`
   (`recordInstagramPost`). **Caminho de conteúdo que PUBLICA de
   verdade:** `creative-generate` → `marketing_ai_test_content`
   (`planned_for`) → `agent_actions` (aprovação) →
   `publishToInstagram`/`publishCarouselToInstagram` → `posts`
   (`instagram_media_id`) + `instagram_posts`. Aprovar `posts` com
   `ref_type:'post'` **não** publica (só marca `status:'aprovado'`) — é um
   caminho de aprovação separado, sem publicador automático ligado.

9. **Conversão** (comentário-palavra-chave/DM → lead, resposta rascunhada
   pela IA lendo a ficha) — ver status atualizado em
   [CONVERSION.md](CONVERSION.md) (este arquivo pode ficar defasado; o doc
   de Conversão é a fonte de verdade pra essa etapa).

10. **Resultados → memória estratégica → volta pro 1 e 2** — 🟡 parcial.
    `supabase/functions/instagram-performance/index.ts` (grava
    `instagram_performance_snapshots`), `data-agent` (domínios
    `performance`/`history` leem de volta), `strategy-generate` (lê via
    `fetchDataAgentState` a cada rodada). O loop é real pra
    engajamento/alcance/leads. **Não fecha pra receita** — ver gap em
    [LEARNING.md](LEARNING.md). **Fase 5 (2026-11-04):** as telas já mostram
    Marketing e Comercial lado a lado, por imóvel e por oportunidade (nunca
    por peça), com "sem dado"/"Não foi possível verificar" em vez de 0 —
    ver [LEARNING.md](LEARNING.md) e [DECISIONS.md](DECISIONS.md).

### Hermes do produto ≠ agentes de desenvolvimento

O "Hermes" desta seção (etapa 2) é o motor que decide o MARKETING do
cliente final (dono de imobiliária, etc.). Os agentes de desenvolvimento
(`.claude/agents/*.md` — ver [ORCHESTRATION.md](ORCHESTRATION.md)) são quem
CONSTRÓI o Sales Boost. Não confundir os dois — um é produto, o outro é
processo de engenharia.

## Jarvis — voz, chat de texto, oportunidades e dashboard

Esta seção fica fora do ciclo de 10 etapas acima (que é especificamente
sobre o motor de conteúdo/Instagram) mas é parte real e ativa do produto —
preservada aqui pra não se perder na reorganização dos docs.

**As 4 peças do produto** (como o produto se apresenta pro dono):

1. **Jarvis (voz + HUD 3D)** — `/jarvis`, tela full-screen fora do
   dashboard. Motor: `hermes-proxy` edge function (tool use via Hermes, uma
   VPS externa separada do Supabase/Cloudflare). Voz entrada: Web Speech
   API (browser-native). Voz saída: ElevenLabs via `voice-tts`. Toggle
   "Sempre ouvindo": reinicia STT 700ms após ficar idle. Sem
   `ELEVENLABS_API_KEY` → modo texto, nada quebra. 3D Orb: Three.js, 900
   partículas Fibonacci + wireframe + inner glow, 4 estados (idle/
   listening/thinking/speaking).
2. **Agente chat (texto)** — `/dashboard/agente`, fallback/alternativa ao
   Jarvis por voz, mesmo motor (`hermes-proxy`). Ferramentas com aprovação
   humana: `create_post`, `create_multiple_posts`,
   `content-intelligence` (tendências/campanhas semanais automáticas, só
   rascunho). Regra de ouro: o agente nunca publica sozinho.
3. **Revenue Opportunities** — varre canais, lista oportunidades com valor
   estimado ("3 leads sem resposta", "7 avaliações negativas sem
   resposta"). Botão "Resolver tudo" (fila de ações em lote — Fase 5, não
   construído ainda).
4. **Dashboard** — métricas + timeline do que o agente fez/está pendente.
   Cada aba de dados tem "Análise do agente" (`generate-tab-insight`,
   `insights_reports`), 1x/dia via pg_cron (só reprocessa se 7+ dias).

### Loop de voz do Jarvis (detalhado)

```
🎤 Fala → Web Speech API (pt-BR/en-US) → texto
  → hermes-proxy (Supabase: tools + dados da empresa)
  → fetch pro HERMES_URL (VPS externa — quem raciocina de verdade)
  → hermes-proxy executa as ferramentas que o Hermes pediu (grava no banco)
  → resposta em texto → voice-tts (ElevenLabs) → 🔊 áudio
  → JarvisOrb reage (idle → listening → thinking → speaking)
```

O Hermes (a VPS externa) não tem identidade própria — só "veste" o
prompt/ferramentas que o `hermes-proxy` manda a cada mensagem. Quem executa
de verdade (criar post, salvar lead) é sempre o `hermes-proxy` (Supabase),
nunca o Hermes. **Hermes (`HERMES_URL`) ficou sem servidor em 24/11** (a VPS `srv1824556` foi cancelada; os alertas do monitor foram desligados, ver DECISIONS 24/11). Antes disso já era **instável** (502/timeout
observados) — por isso o Telegram foi deliberadamente mantido fora desse
caminho (`telegram-chat` fala direto com a Claude, sem passar pelo Hermes).

### Agentes do Jarvis (papéis ativos)

| Agente | Especialidade | Status |
|--------|--------------|-------|
| Geral | Posts, conteúdo, reputação, concorrência, diagnóstico do site, atendimento (leads/follow-up) | **Ativo** — único papel hoje. Chave interna continua `marketing` em `hermes-proxy` (histórico de `agent_messages`/`agent_performance`); nome exibido é "Agente Geral". Liga/desliga em `/owner/company/:id` (checkbox "Marketing AI"). |
| Dev (Claude) | Executa código | Ativo |

Agente de Vendas foi excluído (decisão do dono) — ferramentas de
lead/follow-up (`list_leads`, `create_lead`, `update_lead_stage`,
`draft_followup`) continuam existindo em `hermes-proxy`, o Agente Geral já
tem acesso a elas.

### Ciclo autônomo do Jarvis (quando cada function tática roda sozinha)

Camada diferente do ciclo de 10 etapas acima — essa aqui descreve QUANDO
cada function roda (cron, "vale a pena agir agora"), não AS ETAPAS.

`hermes-proxy` em modo cron (`cron_secret`) pergunta primeiro ao Hermes
(papel "orquestrador", só leitura) se vale a pena agir (`decideRolesToRun`)
— só então roda (`runAutonomousCycle`). Disparado por `run-agents` (atalho
fino que repassa pro `hermes-proxy`).

**Divergência (2026-10-12):** a mesma VPS `srv1824556` (Hostinger KVM 2)
passa a rodar também o "estúdio de vídeo" (serviço `salesboost-worker`, ver
[MEDIA-ENGINE.md](MEDIA-ENGINE.md#estúdio-de-vídeo-na-vps-2026-10-12)). O
Hermes e o timer abaixo continuam como estão.

Dois agendamentos coexistem: (1) VPS `srv1824556`, systemd timer
`sales-boost-marketing.timer` → `/opt/sales-boost-cron/marketing_cycle.sh`,
a cada 30 min; (2) pg_cron nativo do Supabase chamando edge functions
direto (`instagram-auto-post-daily` → `run-agents`,
`generate-posts-weekly`, `detect-opportunities-daily`,
`generate-tab-insight-daily`).

| Função | Decide agir quando... | Fica quieto quando... |
|-------|------------------------|------------------------|
| `detect-opportunities` | sempre varre (barato) | nada mudou — não reavisa |
| `draft-reply` | há review sem `ai_draft` | já rascunhou tudo |
| `generate-posts` | sinal `no_content` aberto (7+ dias sem post) | já existe `stale_draft` |
| `map-competitors` | 7+ dias sem escanear | escaneou recentemente |
| `monitor-competitor-social` | 7+ dias sem checar | idem |
| `site-diagnosis` | URL mudou, ou 30+ dias | site igual e recente |
| `content-intelligence` (campanha) | 7+ dias sem campanha e sem `stale_draft` | já existe `stale_draft` |
| `generate-tab-insight` | 7+ dias desde o último relatório | relatório fresco |

Toda ação real do agente é reportada em 2 lugares, sempre com o motivo:
Telegram (`notifyMarketing()` → Cloudflare Worker `marketing-bot` →
`/notify`) e aba Atividades (`bot_notifications`, logado via
`log-bot-event`).

### Telegram — infraestrutura

- **Recebimento:** `telegram-webhook` (Supabase) → chama `telegram-chat`.
- **Resposta:** `telegram-chat` (Supabase) fala direto com a Claude
  (Anthropic), ferramentas próprias de leitura de dados reais, regra
  estrita de nunca inventar números (`count:'exact'` do Postgres). Modelo:
  `claude-sonnet-4-6`.
- **Avisos automáticos** (`AGENT_ACTION`, `OPPORTUNITY_DETECTED`,
  `STRATEGY_PIVOT` etc.) ainda é o Cloudflare Worker `marketing-bot`, rota
  `/notify` — não migrou pro Supabase.
  - *Divergência (2026-10-12):* no código atual os avisos passam por
    `log-bot-event` (Supabase), que grava em `bot_notifications` e manda
    direto pra API do Telegram — o Worker não aparece mais nesse caminho.
- **Telegram amigo** (2026-10-12, opt-in por empresa em Configurações →
  Notificações, `notification_prefs.telegram_buddy`): `telegram-buddy`
  (pg_cron a cada 10 min, silêncio 22h–8h de Brasília, máx. 3 mensagens
  por rodada, cada item uma vez só via `telegram_buddy_sent`) avisa
  pedido de aprovação pendente (`agent_actions`), post novo no Vault e
  lead novo. Aprovação com botão: 1º toque troca por "Tem certeza?", 2º
  toque → `telegram-webhook` (`callback_query`) → `agent-actions`
  `telegram_decide`, que confere de novo a assinatura HMAC do botão (presa
  a item + chat), o chat do dono, o opt-in e o status ainda pendente
  (troca condicional: dois toques nunca publicam duas vezes). Interruptor
  geral: `feature_flags.telegram_buddy`. Só pedido `PENDING` é aprovável
  pelo Telegram (editado no painel depois do aviso → volta pro painel). O
  `hermes-lead-alert` só deixa o aviso de lead pro buddy quando ele vai
  avisar agora (`buddyDeliversNow`); senão avisa ele mesmo e marca o lead
  como avisado em `telegram_buddy_sent` (nem some, nem duplica).
- **Auditoria do fluxo do Telegram (2026-11-04, só leitura).** Feita a partir do código e do `cron.job` de produção. Divergências registradas, **não corrigidas** (escopo separado):
  - Os avisos `OPPORTUNITY_DETECTED` e `REPORT_READY` mandam "Use /relatorio", mas `/relatorio`, `/diagnostico` e `/concorrentes` respondem só "acesse o dashboard" (`telegram-webhook`, cerca da linha 245).
  - `telegram-webhook` grava `start`, `conectar_ok` e `chat_response` em `bot_notifications` **sem `company_id`**. Por isso as conversas nunca aparecem na Atividade da empresa.
  - `enzo-daily-report` (`DAILY_REPORT`) e `daily-briefing` **não têm agendamento em produção**, mas o rótulo "Relatório diário" existe na tela de Atividade.
  - O `monthly-report` avulso também não tem agendamento. O mensal que roda é o `periodic-report` (dia 1, 10:00 UTC).
  - `hermes-lead-alert` e `hermes-daily-scan` mandam direto para a API do Telegram e **não gravam** em `bot_notifications`. O Telegram amigo grava.
  - Não há como o dono desligar:
    - os `AGENT_ACTION` do `creative-generate` (plano semanal e post de teste diário);
    - `hermes-daily-scan`;
    - `REPORT_READY`.
  - O pivô manual de estratégia (`strategy-generate`, cerca da linha 1171) chega com o texto genérico "Nova atualização do Sales Boost.", porque falta template e mensagem.
  - `bot_notifications` está no tempo real do banco, mas a tela de Atividade só lia uma vez. A correção, só de tela, entra no PR B (Atividade no sino).
- **`vendas-bot`** (Cloudflare Worker) ainda não migrado — mesmo ponto
  cego de logs que `marketing-bot` tinha antes.
- **`group-manager`** (Cloudflare Worker) cria grupos/convida bots — usa
  biblioteca de cliente Telegram (login como usuário), tecnologia diferente
  dos outros dois.

## Stack

- **Frontend:** React + Vite, TypeScript, Tailwind CSS, deploy via
  Cloudflare Workers.
- **Auth/DB:** Supabase (Auth + Postgres + RLS).
- **Agente:** Supabase Edge Functions definem as ferramentas e guardam os
  dados — quem raciocina de verdade (Jarvis, chat, ciclo autônomo) é o
  Hermes, servidor externo (VPS separada) chamado via `hermes-proxy`.
  (`agent-chat`, versão antiga que chamava a Claude direto, está
  deprecada.)
- **Telegram tem cérebro próprio e independente:** `telegram-chat` fala
  direto com a Claude, sem passar pelo Hermes — decisão deliberada pra
  manter o canal estável mesmo quando o Hermes falha.
- **IA:** Claude API (`claude-sonnet-4-6`).
- **PDF:** apitemplate.io. **Email:** Resend. **Pagamentos:** Stripe.
- **Coleta de dados:** Apify (reviews, redes sociais, Maps) + Google
  PageSpeed Insights.

### Regras de arquitetura

- Multi-tenant: `companies` é a raiz; toda tabela tem `company_id` com RLS.
- Roles: `owner` (operador/admin), `client` (dono do negócio).
- Nunca expor chave de API no frontend — sempre via Edge Functions.
- i18n desde o início — nunca string hardcoded na UI (seguido de forma
  inconsistente em componentes mais novos — débito técnico conhecido).
- **Idioma (2026-10-27):** dois idiomas, dois donos. **Tela = por usuário**
  (`LanguageContext`): escolha explícita em `localStorage['sb_lang']` vence; sem
  escolha, `companies.language` da empresa logada (`'pt'` → pt, senão en); sem
  empresa → `'en'`. A regra só lê, nunca grava o `sb_lang` sozinha. **Conteúdo
  gerado = por empresa** (`companies.language`, padrão `'en'` desde a migration
  `20261027120000_ingles_padrao.sql`; editado em Configurações). Código fora do
  React lê a tela com `getCurrentLang()`. `business_types.label` é chave em PT
  (ficha/plano): traduzir só na exibição (`businessTypeLabel`). Ver
  [DECISIONS.md](historico/DECISIONS-2026-09-a-10.md#2026-10-27--inglês-como-idioma-principal-mercado-eua-inteiro).
- **Fichas de imóveis (17/11, E1):** `imoveis_rio` (Brasil) e `imoveis_us` (EUA). A ficha sai do tipo de negócio: "Realtor
  (EUA)" → `imoveis_us` (gatilho `sync_company_vertical_key`). A `imoveis_us` tem as mesmas chaves de campo do imóvel
  (`bairro`, `preco`, `m2`…) e mais `currency: '$'`. A área é lida em sq ft. `market_intel.news.city` vazio → a busca de notícias
  usa `companies.city` (`cityFor`, `_shared/marketNewsRun.ts`). Os slides do imóvel seguem o idioma da conta e a moeda da ficha
  (`OfferLocale`, `_shared/carouselOffer.ts`). A licença não trava a publicação (`block_publish_without: false`) até a revisão
  jurídica (E2).
- Deploy: `npm run build` → `npx wrangler deploy` (manual, sem CI/CD —
  ver P4 em [ROADMAP.md](ROADMAP.md)).
  > **Divergência (12–13/11):** o site é publicado sozinho pela Cloudflare (Workers Builds) depois de cada merge na `main`,
  > e as funções pelo `.github/workflows/deploy-functions.yml`. O comando manual fica só como plano B.

## Modelo de dados (principal)

```
companies (id, user_id, business_name, business_type, city, website_url,
  instagram_url, instagram_user_id, instagram_username,
  instagram_access_token, instagram_token_expires_at, instagram_auto_post,
  goal, plan, created_at, active, telegram_chat_id, notification_prefs,
  social_data, google_rating, google_review_count, vertical_key,
  playbook_answers, answer_status, auto_strategy, agent_automatic_mode, ...)
  `answer_status` (2026-10-16): estado de cada resposta da ficha quando não há
  valor — `unknown` ("Não sei"), `na` ("Não se aplica"), `later`
  ("Preencher depois"), `auto` (lido do Instagram, a confirmar). Ver
  `src/lib/onboardingV2.ts` e DECISIONS.md (onboarding imobiliário v2).
user_roles (user_id, role)  -- 'owner' | 'client'
posts (id, company_id, content, platform, status, image_url,
  instagram_media_id, image_suggestion, best_time, campaign_id, created_at)
  -- status: 'rascunho' | 'aprovado' | 'publicado'
instagram_posts (id, company_id, instagram_media_id, caption, image_url,
  status, posted_at, likes_count, comments_count, created_at)
agent_messages (id, company_id, role, content, agent_role, created_at)
agent_memory (id, company_id, agent_role, key, value, type, updated_at)
agent_performance (id, company_id, agent_role, task_key, task_description,
  success, error_message, cost_usd, latency_ms, created_at)
agent_actions (id, company_id, agent_key, action_type, channel, target,
  title, description, payload, approval_status, execution_status,
  ref_type, ref_id, scheduled_at, approved_by, approved_at, ...)
diagnostics (id, company_id, website_url, status, pagespeed_mobile,
  pagespeed_desktop, frontend_review, created_at)
reviews (id, company_id, source, author, rating, text, review_date,
  sentiment, themes, owner_reply, google_review_id, created_at)
opportunities (id, company_id, type, title, description, value_estimate,
  status, created_at)
campaigns (id, company_id, name, goal, brief, source, created_at)
leads (id, company_id, name, contact, channel, source, stage, status,
  value_estimate, notes, last_contact_at, next_action_at, created_at)
lead_messages (id, lead_id, company_id, direction, channel, content,
  status, scheduled_for, sent_at, external_id, created_at)
insights_reports (id, company_id, tab_key, summary, suggestions[],
  created_at)
vertical_playbooks (key, name, version, config jsonb, enabled)
marketing_ai_knowledge (id, company_id, kind, module, image_url, meta
  jsonb, content, ...)  -- catálogo de itens (kind='product')
marketing_ai_test_content (id, company_id, kind, idea, caption, hashtags,
  cta, format, image_url, media jsonb, item_id, pillar, recipe, provider,
  planned_for, quality_score, status, familia, pilar_ss, intent, ...)
  -- 'draft'|'vault'|'adapt'. Rótulo único da peça (fase 3, 2026-10-22):
  -- pillar = TEMA (pilar de conteúdo da ficha), familia = o que é
  -- (tour|oferta|educativo|bairro|eventual), pilar_ss = pra que serve (chave
  -- do pilar de Social Selling da ficha), intent = a intenção da estratégia
  -- que guiou a peça (jsonb). `posts` também ganhou familia e pilar_ss, mas o
  -- agent-actions ainda não os copia na publicação.
marketing_ai_strategies (id, company_id, kind, parent_strategy_id, name,
  status, thesis, primary_constraint, strategic_opportunity,
  active_components, funnel_plan, budget, estimates, last_reanalyzed_at,
  last_refreshed_at, ...)
marketing_ai_strategy_log (id, company_id, strategy_id, decision_type,
  recommendation, reasoning, status, created_at)
engagement_automations (id, company_id, name, active, trigger_type,
  intent_type, keywords[], media_ref, post_id, campaign_id, action_type,
  message, create_lead, execution_mode, allowed_auto_actions[], ...)
engagement_events (id, company_id, automation_id, channel, ig_user,
  ig_user_id, comment_text, media_ref, intent_detected, ai_interpretation,
  action_type, action_message, status, agent_action_id, error, created_at)
market_signals (id, company_id, kind, region, title, summary, source_name,
  source_url, observed_at, collected_by, meta, created_at)
  -- 2026-10-28 (migration 20261028120000): sinal de mercado com fonte e data.
  -- Etapa 1: vazia; a Etapa 2 deixa o cliente colar à mão (RLS de escrita já existe).
  -- Pacote B2 (2026-11-04): "Ignorar sinal" grava meta.ignored=true + meta.ignored_at (MESCLA a meta; restaurar = ignored:false e
  -- tira ignored_at). Sem migration. Quem NÃO conta sinal ignorado: motor de oportunidades (_shared/opportunityRun.ts), gatilho do cron
  -- (_shared/opportunityCron.ts), contagens da tela (useFlowSummary, useFlowStripData, useDecisionKpis, GrowthOpportunitiesPage).
  -- Filtro padrão: marketingAi/signalIgnore.ts → NOT_IGNORED_OR ('meta->>ignored.is.null,meta->>ignored.neq.true').
  -- A lista (marketSignals.tsx, MarketFeed.tsx) mostra os ignorados num bloco recolhível "Ignorados (N)" com a evidência completa.
marketing_ai_trends (... source: instagram_scan | diagnostico | null) -- 2026-11-04 (migration 20261104100000): + status text
  -- ('active'|'ignored', default 'active', CHECK) + ignored_at timestamptz. O dono só atualiza essas 2 colunas (grant por coluna + policy
  -- de UPDATE por empresa). Ignorada sai das sugestões ativas e a linha/evidência fica. Quem filtra: creative-ideas (não apaga a ignorada
  -- e não recria título igual — _shared/trendIgnore.ts), data-agent, _shared/opportunityRun.ts, CreativeAgent (no servidor desde b130a27 — exige a migration), useMarketingAiData
  -- (no cliente), useFlowStripData (.neq no servidor — exige a migration). NÃO filtram ainda: marketScan.feedCompany (recria as 'diagnostico'
  -- sem olhar status — só roda no diagnóstico grátis) e marketing-ai (insere tendências 'sugeridas pela IA' sem checar título repetido).
growth_opportunities (id, company_id, kind, title, description,
  commercial_problem, evidence jsonb [{type: fact|data|hypothesis, text,
  source, date}], item_ids uuid[], audience, suggested_action,
  how_to_measure, confidence, needs_validation, status, priority_rank,
  priority_reasons jsonb, run_id, decided_at, decided_by, strategy_id,
  created_at, plan jsonb, plan_generated_at, plan_approved_at)  -- plan*: 2026-10-29 (Etapa 4A)
  -- 2026-10-28: saída do Opportunity Engine. Cliente lê e só altera
  -- status/decided_at/decided_by (grant por coluna); criar é só pela function.
  -- ATENÇÃO nomes: `opportunities` (acima) e `campaigns` têm OUTRO significado
  -- e NÃO são estas tabelas — ver PITFALLS.md.
```

## Opportunity Engine (Inteligência comercial, 2026-10-28) — 🟡 até teste em produção

Decisão: [DECISIONS.md](historico/DECISIONS-2026-09-a-10.md#2026-10-28--inteligência-comercial-para-imobiliárias-opportunity-engine).
Código: `supabase/functions/_shared/opportunityEngine.ts` (fatos + candidatos), `opportunityOutput.ts` (prompt,
validação, prioridade), `opportunityRun.ts` (banco + IA) e o despacho `action: 'run_opportunities'` em
`marketing-ai/index.ts`. Tela: `/dashboard/opportunities` (`GrowthOpportunitiesPage.tsx`). Teste de lógica pura:
`node --experimental-strip-types scripts/test-opportunity-engine.mjs`.

- **Entradas (só leitura):** catálogo (`marketing_ai_knowledge` kind='product', campos de `meta.fields` lidos pelos
  papéis da ficha `config.opportunity_fields`), `posts` e `engagement_events` dos últimos 60 dias (vínculo
  comentário → item: `media_ref` = `posts.instagram_media_id` → `posts.item_id`), `marketing_ai_competitors`,
  `marketing_ai_trends`, `market_signals`. `leads` não entra: não há vínculo lead → imóvel no banco.
- **Passo A (código, sem IA) — candidatos por regra:** `content_gap` (bairro do catálogo sem NENHUM post — qualquer
  status — em 60 dias); `low_traction` (item COM post publicado e zero comentários nesses posts; **sempre
  hipótese**, causas possíveis preço/fotos/comunicação; exige Instagram conectado); `positioning` (hashtag que ≥2
  concorrentes repetem e a empresa não usa; notas do concorrente entram como "dado"); `market_change` (sinal ou
  tendência **com fonte** citando um bairro onde há item do catálogo; tendência cuja fonte é a própria IA é
  ignorada). `unmet_demand` existe no schema mas ainda não tem regra. Cada fato tem `type` (fact/data), `source`
  e `date` real (`null` quando o dado não tem data; "contei agora" usa a data de hoje).
- **Passo B (IA):** Claude (`claude-sonnet-4-6`, mesmo cliente do marketing-ai) recebe SÓ fatos + candidatos
  (no máx. 5, os de melhor prioridade) e devolve JSON com até 3 oportunidades redigidas. Idioma =
  `companies.language`. Síncrono (1 chamada, `AbortSignal` de 100 s, abaixo do teto de 150 s); sem candidato
  nem chama a IA. Custo vai pra `agent_performance` (`task_key='run_opportunities'`). Auth: JWT da empresa +
  `requirePaidAccess` (vitrine bloqueada; a tela abre o modal de plano). Chamadas repetidas em < 90 s reaproveitam
  a rodada anterior (não gasta IA de novo). Roda **antes** do `getConfig`: não exige o Marketing AI configurado.
- **Texto de setor na ficha (regra 6):** `config.opportunity_fields` (papéis dos campos) e `config.opportunity_texts`
  (pt/en: causas possíveis de pouca reação, ressalva do prompt, exemplos de público), ambos na migration. Sem
  `opportunity_texts` valem textos genéricos do código ("valor anunciado", "localização", "categoria do item").
- **Prompt:** fatos e candidatos vão dentro de um bloco `<dados>…</dados>` com instrução de que é dado, nunca
  instrução; todo texto vindo do banco (títulos, notas de concorrente, sinais, tendências) é saneado — uma linha,
  sem `<` `>`, ~200 caracteres (`promptSafe`).
- **Rodada repetida:** o marcador é a última execução bem-sucedida de `run_opportunities` em `agent_performance`
  nos últimos 90 s (gravada mesmo com 0 oportunidades), não a última linha de `growth_opportunities`.
- **Validação em código:** evidência `fact`/`data` sempre vem do fato guardado (texto, fonte e data do banco) —
  id inexistente é descartado; número no texto que não esteja nos fatos → a **frase** sai (campo vazio cai no
  texto padrão do código); termo de classe protegida (lista ampla PT/EN: situação familiar — filhos, crianças, famílias —, raça/cor, religião, origem, deficiência, sexo/gênero/orientação/estado civil, idade; falso positivo é preferível) → a frase sai (no público, vira vazio); número vale por **valor + unidade** ("60 dias" não libera "60%"; moeda só se o fato for o preço; quartos só se o fato for quartos); a IA só acrescenta
  `hypothesis`. Confiança é do código: `needs_validation` se for hipótese (low_traction), tiver < 2 evidências ou
  houver ressalva (Instagram desconectado, 1 fonte só, poucos posts, coleta velha); senão `high` (≥4
  evidências e ≥3 fontes independentes), `medium` (≥2 e ≥2) ou `low`.
- **Prioridade explicável (código):** (1) nº de evidências com fonte, (2) nº de imóveis ligados, (3) fontes
  independentes; "precisa validar" sempre depois das com base. `priority_reasons` são frases geradas pelo código.
  Nenhuma pontuação inventada.
- **Tabelas:** `market_signals`, `growth_opportunities` (ver "Modelo de dados"). Sem cron. A tela mostra a rodada
  mais recente (sem as descartadas) + as aprovadas de rodadas anteriores; o que falta pra achar mais é calculado
  na tela a partir de contagens (nada é persistido).
- **Etapa 2 — entrada manual de sinais (2026-10-28):** a seção "Sinais de mercado" da tela de Oportunidades
  (`src/pages/dashboard/marketSignals.tsx`) grava direto em `market_signals` com o supabase-js (RLS da empresa;
  `collected_by='manual'`), sem function nem migration. Exige título, nome da fonte e data (não futura) porque o
  motor descarta sinal sem título ou sem fonte; link opcional (http/https). A região sugere (datalist) os valores
  do campo de localização (`config.opportunity_fields.location`) dos itens do catálogo; o rótulo vem da ficha.
  Lista os 50 mais recentes, com apagar (confirmação). Vitrine: botões com cadeado abrem o modal de plano —
  `market_signals` **não** está em `ALLOWED_WRITE_TABLES` do `showcaseGuard`, então o guard também bloqueia a
  escrita. Salvar não roda o motor: o aviso manda clicar em "Encontrar oportunidades" (intervalo de 90 s).
  Divergência: o motor casa região por texto normalizado (igual/contida), então grafia diferente do catálogo não liga.

- **Etapa 4A — plano da oportunidade + rodadas automáticas (2026-10-29) — 🟡 código pronto, falta migration/deploy/teste.**
  Decisão: [DECISIONS.md](historico/DECISIONS-2026-09-a-10.md#2026-10-29--inteligência-comercial-etapa-4-plano-a-e-peças-b-tudo-automático).
  Código: `_shared/opportunityPlan.ts` (lógica pura: prompt, conferência, formato, CTA), `opportunityPlanRun.ts`
  (banco + IA: `decideOpportunity`, `createOpportunityPlan`, `approveOpportunityPlan`), `opportunityCron.ts`
  (rodadas automáticas). Tela: `opportunityPlan.tsx`. Testes: `scripts/test-opportunity-plan.mjs`.
  - **Actions do `marketing-ai`:** `decide_opportunity` {opportunity_id, status: approved|dismissed|suggested} (JWT +
    empresa do login + `requirePaidAccess`; grava status/decided_at/decided_by com a service role filtrando
    `company_id`; ao aprovar sem plano, cria o plano em `EdgeRuntime.waitUntil` e responde na hora);
    `approve_opportunity_plan` {opportunity_id, undo?} (grava `plan_approved_at`); `cron_opportunities` (cron_secret
    no corpo, antes do ramo de cron genérico do arquivo). **Não existe action de criar/refazer plano manualmente.**
  - **Plano (1 chamada à IA, `claude-sonnet-4-6`, 2000 tokens):** entrada = oportunidade (título, problema, público,
    ação, medir, evidências com tipo/fonte/data) + imóveis ligados lidos pelos papéis da ficha, tudo em `<dados>`
    saneado. Saída gravada em `growth_opportunities.plan`; `plan_generated_at=now()`, `plan_approved_at=null`.
    Validação em código (reaproveita `opportunityOutput.ts`): número só se estiver nas evidências/imóveis com a
    unidade certa; Fair Housing em todo texto (público vazio cai no da oportunidade, se limpo); promessa de resultado
    ("garantido", "vai vender", "+X%") tira a frase; métrica sem número; `format_suggestion` só
    carousel/reel/post/story (inválido ou sem motivo → `post` marcado como "formato padrão"); `item_ids` só da
    oportunidade; evidências citadas viram snapshot do que está guardado. **CTA:** pedido de comentário com
    palavra-chave vira o alternativo da ficha (`ctas.sem_automacao`; inglês: "Send us a DM") e o plano marca
    `cta_replaced`. Custo (inclusive falha) em `agent_performance`, `task_key='create_opportunity_plan'`, com
    `task_description` começando por `opp:<id>`.
  - **Limite:** 5 planos/empresa/24 h (429 com mensagem pt/en), contando também tentativas em andamento (linha
    `create_opportunity_plan_start` gravada antes da IA; falha devolve a vaga); no máx. 2 falhas por oportunidade em 24 h
    (vale para aprovar e para o cron). Com 429 a oportunidade fica sem plano e o cron gera depois. Plano já existente nunca
    é regerado. Desfazer/descartar a oportunidade zera `plan_approved_at`; o plano gerado em segundo plano só é gravado
    se a oportunidade ainda está aprovada. Busca que falhou há < 6 h não é repetida pelo cron.
  - **Rodadas automáticas (`cron_opportunities`):** por empresa elegível (`auto_strategy=true`, interruptor geral
    `hermes_config.auto_strategy_enabled`, `hasPaidAccess`, ativa, ficha com `opportunity_fields`): roda a busca se a
    última rodada (`agent_performance` `run_opportunities` com sucesso — agora gravada também com 0 candidatos) tem > 7
    dias OU há `market_signals` criado depois dela; e cria o plano das aprovadas sem plano. Até 3 empresas por chamada
    e nenhuma IA nova depois de 40 s (cabe nos 150 s); responde na hora e trabalha em segundo plano.
  - **Agendamento — EXISTE desde 2026-10-29** (cron `opportunities-auto`, a cada 6 h, minuto 17; a nota original dizia
    "não criado", mantida abaixo como histórico). SQL de referência (o segredo vem do mesmo lugar dos outros crons — não
    escrever o valor aqui):
    ```sql
    select cron.schedule('opportunities-auto', '0 */6 * * *', $$
      select net.http_post(
        url := 'https://<PROJECT_REF>.supabase.co/functions/v1/marketing-ai',
        headers := '{"Content-Type":"application/json"}'::jsonb,
        body := jsonb_build_object('action','cron_opportunities','cron_secret','<CRON_SECRET igual aos outros crons>')
      );
    $$);
    -- desfazer: select cron.unschedule('opportunities-auto');
    ```
    `marketing-ai` precisa estar deployada com `--no-verify-jwt` (PITFALLS "verify_jwt × chamada de cron").
  - **Notícias de mercado automáticas (Etapa 3, 2026-10-30 — 🟡 código pronto, falta migration + deploy):** dentro do
    `cron_opportunities`, por empresa elegível e ANTES de `shouldRunOpportunities`, `marketNewsRun.ts` busca na Tavily
    (`topic:'news'`, `search_depth:'basic'`, `exclude_domains` da ficha) as notícias das até 3 regiões do catálogo com mais
    itens e grava em `market_signals` (`collected_by='system'`, `meta.provider='tavily'`); sinal novo já dispara nova rodada
    e a `market_change` aparece. Lógica pura em `marketNews.ts` (filtros: data válida/não futura/≤ days, região no
    título ou trecho, sem portal, só https, link único por empresa pelo índice `market_signals_system_url_uq`). Texto de
    setor na ficha: `config.market_news` (migration `20261030100000_noticias_automaticas.sql`). Limites: 3 buscas e 5
    sinais novos por empresa/7 dias; `MARKET_NEWS_MONTHLY_CAP` (padrão 120) conta `agent_performance`
    `task_key='market_news_search'`. Chave: `getTavilyKey` (env `TAVILY_API_KEY` ou `_app_config`); respeita o interruptor
    `insight_sources` tavily. Teste: `scripts/test-market-news.mjs`. Decisão: [DECISIONS.md](historico/DECISIONS-2026-09-a-10.md#2026-10-30--inteligência-comercial-etapa-3-notícias-de-mercado-automáticas).
  - **Inteligência de Mercado ampla — estágios 1-3 (2026-11-01 — 🟡 código pronto no branch `mi-stage1-3`; falta migration, deploy do
    `marketing-ai`, cron e secrets).** SUBSTITUI a coleta semanal descrita acima (mantida como histórico; divergência registrada
    em [DECISIONS.md](historico/DECISIONS-2026-11-01-a-09.md#2026-11-01--inteligência-de-mercado-ampla-estágios-1-3)):
    - **Teto em dólar (estágio 1):** US$ 5/cliente/mês para Apify+Tavily (`MARKET_INTEL_CAP_USD`, padrão 5; ficha
      `market_intel.split` = instagram 3 / news 2, reduzida proporcionalmente se a soma passar do teto), **dentro dos US$ 40**:
      `spendCap.monthSpend` soma `market_news_search` e `market_intel_apify` no campo `market_usd`. Livro-caixa em
      `agent_performance.cost_usd` (`latency_ms: 0` obrigatório): **reserva** o custo estimado antes de cada chamada paga e
      **ajusta** depois (erro HTTP da Tavily = 0; timeout/queda = reserva fica). Reserva que não grava = não chama. Preço da
      busca: `TAVILY_COST_USD` (padrão 0,008 — **A CONFIRMAR** com o extrato da Tavily). Plano de gasto: dólares que restam ÷ dias
      que restam ÷ custo = buscas de hoje (limitado por `max_searches_per_day` da ficha e pelo contador mensal por empresa
      `max_searches_per_month`). Lógica pura: `_shared/marketIntel.ts` (+ teste `scripts/test-market-intel.mjs`).
    - **Notícias v2 (estágio 2):** ficha `config.market_intel.news` (migration `20261101100000_inteligencia_mercado_ficha.sql`):
      tópicos `{kind, query{pt,en}}` com `{region}` (bairros do catálogo) / `{city}`, `kind` dentro do CHECK de `market_signals.kind`
      (launch, infrastructure, economy, tourism, ...), portais excluídos, janela. Rotação diária por (tópico x bairro);
      lotes de 3 buscas em paralelo (12 s); **1 rodada por empresa por dia**; mesmo filtro de qualidade (data válida, região no
      texto, https, sem portal); dedupe por URL normalizada (sem `utm_*`/`fbclid`/fragmento) e por título. Quem coleta é a action
      `cron_market_intel` do `marketing-ai` (`_shared/marketIntelCron.ts`; `cron_secret` no corpo; mesma elegibilidade do
      opportunityCron + interruptor `insight_sources` tavily; até 2 empresas com trabalho por chamada; nada novo após 40 s).
      O `cron_opportunities` **parou de coletar**; `shouldRunOpportunities` mantém "sinal novo -> nova rodada" com **mínimo de 24 h**
      entre rodadas. `MARKET_NEWS_MONTHLY_CAP` e os tetos semanais fixos foram aposentados.
    - **Agendamento (NÃO criado — o agente principal cria em produção).** Diário, 09:43 UTC (06:43 Rio):
      ```sql
      select cron.schedule('market-intel-daily', '43 9 * * *', $$
        select net.http_post(
          url := 'https://<PROJECT_REF>.supabase.co/functions/v1/marketing-ai',
          headers := '{"Content-Type":"application/json"}'::jsonb,
          body := jsonb_build_object('action','cron_market_intel','cron_secret','<CRON_SECRET igual aos outros crons>')
        );
      $$);
      -- desfazer: select cron.unschedule('market-intel-daily');
      ```
      Cada chamada atende até 2 empresas; com mais clientes use `'43 9,13,17 * * *'` (as já atendidas no dia saem
      sozinhas por "já coletou hoje", sem custo).
    - **Tela (estágio 3):** aba "🌐 Mercado" em Dados (`marketingAi/MarketFeed.tsx`): feed de `market_signals` com filtros por
      bairro e tipo, selo "Automático", fonte (domínio com link) e data da fonte, apagar; "Última coleta: dd/mm — próxima:
      amanhã" lido de `agent_performance` (se o RLS impedir a leitura, a linha some). Sem botão de gerar.
  - **Fase 2 — Inteligência de mercado (2026-11-04 — 🟡 código pronto no branch `claude/nifty-shannon-ysp818-fase2`; falta aplicar 2 migrations,
    deploy de `marketing-ai` e publicar o site; sem PR ainda).** Decisão e medição: [DECISIONS.md](historico/DECISIONS-2026-11-01-a-09.md#2026-11-04--fase-2-inteligência-de-mercado-qualidade-registro-por-rodada-e-sem-reinterpretar).
    - **Filtro de qualidade na ficha** (`config.market_intel.news.quality`, migration `20261104120000_market_intel_quality.sql`): `mode` off | audit | enforce,
      `version`, `block_url_patterns`, `block_title_terms`, `block_title_all` (grupos "E"; sem regex), `min_summary_chars`, `kind_terms` (por tipo, casa o começo da
      palavra), `max_per_host_per_run`, `trusted_domains` (passam pelas regras), `min_score` (nota da Tavily; `null` = não filtra). Código genérico:
      `parseQuality` (`marketIntel.ts`), `classifySignalQuality` e `filterHitsReport` (`marketNews.ts`; o `filterHits` antigo é só um invólucro). Novos sinais gravam
      `meta.score`, `meta.quality_v`, `meta.quality_ok`; só `collected_by='system'`. `exclude_domains` continua valendo desde já (a Tavily nem devolve).
    - **Reclassificação** dos sinais já gravados (`reclassifySignals`, `_shared/marketIntelRuns.ts`), chamada dentro do `cronMarketIntel` ANTES dos limites de
      orçamento: até 150 por empresa por chamada, guarda de 40 s. Sem `quality_v` (ou versão menor) e reprovado → mescla `ignored:true, ignored_at, ignored_by:'system',
      ignored_reason, quality_v` (nunca apaga; `owner_restored:true` nunca é ignorado). `audit` só conta e registra (não escreve no sinal). A tela mostra
      "Ignorado pelo sistema: <motivo>" x "Ignorado por você"; restaurar limpa `ignored_by/ignored_reason` e grava `owner_restored:true`.
    - **Registro por rodada** — tabela `market_intel_runs` (migration `20261104110000_market_intel_runs.sql`; RLS: dono da empresa lê, ninguém de fora escreve): uma
      linha por `collect` (pesquisado/coletado/filtrado/aceito, custo da rodada e acumulado do mês), `reclassify` e `interpret` (candidatos, oportunidades, tokens,
      `fingerprint`, `unchanged`). `recordRun` nunca derruba a coleta/análise. Campo nulo = "não medido".
    - **Não reinterpretar sem mudança** (`runOpportunities`): SHA-256 do conteúdo enviado à IA (texto/fonte/tipo dos fatos, tipo/região/itens dos candidatos, idioma,
      `OPP_PROMPT_VERSION`; sem datas nem ids F1/C1). Igual ao da última análise bem-sucedida → não chama a IA, grava `unchanged=true, tokens=0` e a linha
      `run_opportunities` ("sem mudança", sucesso) que zera o relógio de 7 dias. Gatilhos de 24 h/7 dias inalterados. **Suba `OPP_PROMPT_VERSION` ao mexer em
      `buildPrompt`/`finalize`.** `buildCandidates` agora devolve `usedSignalIds`.
    - **Tela "O que mudou"** (sem tela nova): bloco no topo do feed de Mercado (`MarketChanges.tsx`) e linhas no "Status da coleta" do hub (`DecisionKpis.tsx`), via
      `useMarketChanges.ts` + `marketChanges.ts` (puro). Estados: carregando / "Não foi possível verificar" (erro ou tabela ausente) / "Ainda não há rodada registrada" /
      contador nulo = "não medido" / demo com a etiqueta "exemplo". Testes: `scripts/test-market-news.mjs` (amostras reais) e `scripts/test-market-runs.mjs`.
  - **Tela:** sem botões de gerar; mostra "Próxima análise automática: semanal (e quando você cadastra um sinal novo)"
    e a data da última análise; oportunidade aprovada sem plano mostra "Montando o plano…" (recarrega a cada 10 s por 2
    min, depois "o plano sai na próxima rodada automática"); botões "Aprovar plano"/"Desfazer aprovação".
    Aprovar/descartar a oportunidade passou de update direto no banco para `decide_opportunity` (o grant de update do
    cliente continua existindo, sem uso pela tela).
- **Estado:** 🟡 código e teste de lógica prontos; falta aplicar a migration em produção (depois do merge), fazer
  o deploy do `marketing-ai` e rodar na Tespon. A Etapa 1 **não** publica nem envia nada.

- **Etapa 4B — plano aprovado → peças em rascunho (2026-10-29) — 🟡 código pronto; migration/deploy/teste em produção por fazer.**
  Decisão: [DECISIONS.md](historico/DECISIONS-2026-09-a-10.md#2026-10-29--inteligência-comercial-etapa-4b-plano-aprovado--peças-em-rascunho-automático).
  Código: `_shared/opportunityPieces.ts` (lógica pura: formato sem vídeo, quantidade, limites, idempotência, mapa da
  ficha), `opportunityPiecesRun.ts` (banco + despacho), `opportunityPieceJob.ts` (monta a vaga no `creative-generate`).
  Testes: `scripts/test-opportunity-pieces.mjs`. Migration: `20261029130000_oportunidade_pecas.sql` (aditiva).
  - **Fluxo completo:** `run_opportunities` (cron/sinal novo) → oportunidade **sugerida** → dono **aprova** (`decide_opportunity`)
    → plano criado sozinho (`createOpportunityPlan`) → dono **aprova o plano** (`approve_opportunity_plan`) →
    `marketing-ai` chama `generateOpportunityPieces` em segundo plano → por peça, `POST creative-generate {action:'plan_slot',
    cron_secret, company_id, opportunity_id, piece:{format, mode:'item'|'text', item_id?}}` (responde 202) →
    `buildOpportunityJob` **recarrega o plano do banco** (empresa + status aprovado + `plan_approved_at`; o corpo não é
    confiado) e monta a vaga → `runPlanSlot` (o mesmo do calendário): modo texto = `generateForCompany` (carrossel de
    slides com `intent` do plano), modo foto = `catalog-package` (`only_recipe`, `loose`) → peça em `marketing_ai_test_content`
    (rascunho) com `opportunity_id` e `intent` (`SlotIntent.opportunity`, sem `pilar_ss`) → nota de qualidade → vault =
    **Central de Aprovações** → dono aprova → `agent-actions` cria o `posts` **copiando `opportunity_id`** (bloco separado e
    tolerante, como os rótulos). `make_now` (login do dono) ignora `opportunity_id`.
  - **Formato:** plano `carousel|post|story` → mapa da ficha `config.opportunity_pieces` (`{carousel:{item,text},…}`); só
    formato `live`; foto = `item_package` com receita, texto = `post`; **`item_video`/`dm` nunca**. `reel` → carrossel +
    nota em `plan.pieces_info.notes`. `plan.pieces_count` (1–3, padrão 2) e `plan.pieces_info` (o que foi feito).
  - **Limites/custo:** 3 por plano (também conferido no `creative-generate`), 6 por empresa por dia (`opportunity_pieces`).
  - **Cron:** `cron_opportunities` passa a também pedir as peças dos planos aprovados sem peças (só despacha; sem IA, não
    ocupa vaga das 3 empresas). Resumo agora traz `pieces`.
  - **Tela:** oportunidade com plano aprovado mostra "Gerando as peças…" (recarrega a cada 10 s por 15 min), depois
    "N peças na Central de Aprovações" com link para `/dashboard/aprovacoes` (só rascunhos pendentes; "M em revisão de qualidade" se alguma não
    chegou ao vault e "K aprovadas" para os posts já aprovados/publicados). Na Central, a peça mostra o selo "Da oportunidade: <título>".
  - **Qualidade:** `claimGuard`/`hasUnsupportedClaim` (opportunityOutput.ts) tiram frases com adjetivo de mercado sem
    dado nos fatos (lista: ficha `opportunity_texts.market_claims`, senão `DEFAULT_MARKET_CLAIMS`); `photoCounts` entra no
    prompt do `run_opportunities` e do plano, e `actionForPhotos` troca a ação por "adicionar fotos reais" quando o item
    não tem foto.
    **Atualização 2026-11-02 (PR B):** a mesma trava agora também vale nas peças do **calendário** (carrossel, legenda,
    CTA e hashtags) — `_shared/claimLock.ts`, chamada por `creative-generate` e `catalog-package`. Termo da ficha só passa
    se o cadastro do imóvel citado (ou, no modo regulado, a dica conferida) traz a palavra; faixa de preço ("acima de
    R$ X") só passa se o valor com unidade está no cadastro. Disparou: reescreve 1x → corta só a frase → `reasoning`
    "Tirei afirmação sem fonte: …". Detalhes em [PLANO-CRIATIVOS.md](PLANO-CRIATIVOS.md#pr-b--qualidade-dos-carrosséis-2026-11-02).
  - **Divergências/atenção:** (a) o vínculo `opportunity_id` é gravado num UPDATE à parte (migration pendente não derruba
    a peça), mas `generateOpportunityPieces` **não gera** se a coluna não existe (sem idempotência não há segurança);
    (b) o cliente pode ter UPDATE direto em `marketing_ai_test_content`: a Etapa 6 deve juntar `opportunity_id` **sempre
    filtrando por `company_id`** dos dois lados; (c) desfazer a aprovação do plano **não apaga** peças já geradas.
  - **Reverter:** bloco "Como reverter" no próprio arquivo da migration; as functions voltam pelo commit anterior.

- **Etapa 5 — página pública do imóvel + link rastreável (2026-10-30) — 🟡 código pronto; migration/deploy/aprovação do dono por fazer.**
  Decisão: [DECISIONS.md](historico/DECISIONS-2026-09-a-10.md#2026-10-30--inteligência-comercial-etapa-5-página-pública-do-imóvel--link-rastreável--lead-com-origem).
  Código: `_shared/publicPage.ts` (puro: código sem ambíguos, lista branca de campos, fotos reais, validação do lead, limites,
  `wa.me`/`ig.me`, hash do visitante, frase com link uma vez só), `_shared/publicPageRun.ts` (banco). Tela pública
  `src/pages/public/PublicPropertyPage.tsx` (rota `/p/:code`, fora do `ClientRoute`); tela do dono `PublicPageButton.tsx` (no card do
  imóvel em `CatalogItems.tsx`). Teste: `scripts/test-public-page.mjs`. Migration: `20261030110000_pagina_publica_imovel.sql`.
  - **Modelo:** `public_pages` (item_id PK, `enabled`, `approved_at/by`, `contact_phone/contact_ig` copiados na aprovação),
    `tracked_links` (`code` 8 caracteres, único por imóvel + oportunidade + canal), `link_events` (`view`/`click_whatsapp`/
    `click_dm`/`lead`, `visitor_hash`, nunca IP), e `leads` ganha `item_id`, `opportunity_id`, `link_id`, `consent_at`, `consent_text`.
    RLS: dono/owner só leem; escrita só service role. Variável opcional `PUBLIC_PAGE_SALT` (sal do hash do visitante; sem ela usa `CRON_SECRET`). Ficha `imoveis_rio.config.public_page` = `fields` (lista branca), `min_photos`,
    `country_code`, `caption_line`.
  - **Limitação (2026-11-04, Pacote B1):** o link rastreável **não identifica uma peça** — é único por (imóvel, oportunidade, canal) e `content_id` guarda só a primeira peça que o criou, mas várias peças podem usar o mesmo link. O funil (`leadOrigin.ts`) mostra imóvel + canal (+ oportunidade se `opportunity_id`), nunca peça de origem, e não se infere peça por `content_id`. Para ter peça de origem seria preciso um vínculo confiável (ex.: link por peça).
  - **Ações do `marketing-ai`:** públicas (sem login, antes de auth/cron): `public_page_get`, `public_page_event`,
    `public_page_lead`. Com login + plano pago: `get_public_page` (prévia/estado) e `set_public_page {item_id, enabled}` (aprovação).
  - **Onde o link entra:** `opportunityCron.ts` → `attachTrackedLinks` (rascunhos de oportunidade, canal `caption`, uma vez só,
    nunca peça aprovada); `item-videos` `list` → mensagem NOVA do QUERO ganha o link (canal `dm`). `creative-generate` e
    `instagram-webhook` NÃO foram tocados.
  - **Divergência:** a Etapa 5 do ROADMAP falava em "encaminhar ao corretor" e em tocar o `instagram-webhook` — nenhum dos dois
    foi feito (corretor = Etapa 7; DM/comentário seguem sem atribuição).
  - **Reverter:** bloco "Como reverter" na migration; as functions voltam pelo commit anterior; o site pelo `wrangler rollback`.

- **Etapas 6 e 7 (mínimas) — resultados por oportunidade + corretor sem login (2026-10-30) — 🟡 código pronto; migration/deploy por fazer.**
  Decisão: [DECISIONS.md](DECISIONS.md). Migration `20261030120000_resultados_e_equipe.sql`: `brokers` (RLS só da dona; owner da
  plataforma lê), `leads` + `visit_at/proposal_at/proposal_value/closed_at/closed_value/assigned_broker_id`, `link_events.broker_id`,
  funções `assign_next_broker` (security definer, só service_role) e `opportunity_results` (security invoker). Código:
  `_shared/publicPageRun.ts` (rodízio no lead; corretor no clique), `src/pages/dashboard/resultsBrokers.ts` (lógica pura),
  `opportunityResults.tsx` (card da oportunidade), `settings/BrokersCard.tsx`, `marketingAi/FunnelTab.tsx`. Teste:
  `scripts/test-results-brokers.mjs` (+ casos de corretor em `test-public-page.mjs`). As telas caem no comportamento antigo se a migration
  ainda não foi aplicada (consulta de leads sem as colunas novas; sem bloco de resultados).
  - **Reverter:** bloco "Como reverter" na migration; functions e site voltam pelo commit anterior.

## Botão "+" (Pacote B2, 2026-11-04)
`BusinessContextButton.tsx` abre `PlusMenu.tsx` (menu acima do botão). Regra "só aparece se funciona" em `plusOptions.ts` (função pura, testada
por `scripts/test-plus-options.mjs`; o hook `usePlusOptions.ts` busca os dados só quando o menu abre, cache de ~60 s): **Adicionar `<item>`**
(rótulo da ficha; vai a `/dashboard/catalogo?add=1`, que abre o formulário e limpa o parâmetro) · **Gerar peça agora** (só sem vitrine e com
`make_now_options` 200 trazendo ≥ 1 formato usável: `post` ou imóvel com ≥ 5 fotos; 402/zero formatos some; falha mostra "Não foi possível
verificar"; abre `MakeNowPicker` num modal e depois oferece "Ver em Peças avulsas" → `/dashboard/marketing-ai/content`) · **Adicionar sinal**
(só sem vitrine e com `opportunity_fields.location` na ficha → `CatalogSchema.signals`; vai a `/dashboard/opportunities?add=signal`, que abre o
formulário recolhido, rola e foca). O atalho `sb:open-add` do sino/estratégia continua indo direto ao Catálogo.

## Faixa de fluxo dos agentes (2026-11-01)

Pedido do dono: o que aparece nas abas de cada agente tem que ser o fluxo REAL, com rastreamento no front-end. No topo de cada
agente há uma faixa horizontal (empilha no celular) com os passos reais, ligados por setas; cada passo mostra nome, explicação, pílula
de status (✅ ok / ⏳ aguardando / ⚠️ erro com o texto real encurtado / 🚧 em construção), "última vez", "próxima" (só quando as
regras do código permitem calcular), 1–2 contagens e, em laranja, o que espera o dono. Sem dado = "sem dado ainda" (regra 5).
- **Componente:** `src/pages/dashboard/marketingAi/FlowStrip.tsx` (só desenha). **Dados:** `useFlowStripData.ts` (um hook por agente).
  **Montagem dos passos:** `flowStripSteps.ts` (`marketSteps`, `oppSteps`). **Regras puras:** `flowStripLogic.ts` (`nextOpportunityRound`
  espelha `shouldRunOpportunities`: > 7 dias, ou sinal novo e já passaram 24 h; falha há < 6 h não tenta). Teste: `scripts/test-flow-strip.mjs`.
- **Prontos:** Inteligência de Mercado (`dados`; clicar abre a sub-aba, respeitando abas condicionais da ficha) e Motor de Oportunidades
  (`/dashboard/opportunities`; clicar rola até a lista). **Faltam:** Estratégia, Ativação, Resultados e Aprendizado (ROADMAP).
- **Livro-caixa:** a RLS de `agent_performance` não está nas migrations (tabela criada fora delas), então a tela não depende dela:
  a função `public.company_flow_status(p_company uuid) returns jsonb` (migration `20261101200000_company_flow_status.sql`) é
  **somente leitura**, `security definer`, `set search_path = public`; confere que a empresa é de quem chama (ou dono da plataforma) e
  devolve só agregados (última execução, sucesso, erro com 160 caracteres, contagens, soma de custo do mês, teto de notícias da ficha).
  `revoke` de public/anon, `grant` só a `authenticated`. Se a função não existir ou falhar, a faixa mostra "sem dado ainda". Reverter:
  `drop function if exists public.company_flow_status(uuid);`
- **Limites honestos:** o cron não é consultado do navegador (texto fixo: `market-intel-daily` 09:43 UTC = 06:43 do Rio; `opportunities-auto`
  a cada 6 h); o teto mensal mostrado vem da ficha (o secret `MARKET_INTEL_CAP_USD`, se existir, não é visível ao banco); coleta do
  Instagram (estágio 4) aparece como 🚧 em construção.

## Mapa de telas dos agentes (atualizado 2026-11-03)

> **2026-11-07 (C.2):** os 5 cartões do fluxo saíram do hub e foram pra aba **Agentes** (`/dashboard/agentes`, `AgentsPage.tsx`, item do menu logo abaixo do hub),
> junto da **Fábrica 3D parada** (`marketingAi/factory/`, chunk à parte — ver [DECISIONS.md](historico/DECISIONS-2026-11-01-a-09.md#2026-11-07--aba-agentes--fábrica-3d-parada-c2)).
> **2026-11-10:** cortina e cartões **saíram** da aba Agentes — o 3D abre direto e é a aba inteira (ver [DECISIONS.md](DECISIONS.md)). O parágrafo abaixo fica como histórico.
>
> **2026-11-07 (C.2.1 — mapa da fábrica):** a fábrica agora é uma **cortina** no topo da aba Agentes (`FactorySection.tsx` + `CurtainUi.tsx`): fechada = HTML/CSS, 5 luzes + frase do que precisa do dono, **sem three e sem laço de animação**; aberta = chunk `FactoryScene` (`sceneCore.ts` câmera livre/escada de desempenho, `stations.ts` estações, `robots.ts` 5 robôs, `conveyor.ts`) ou a versão leve 2D (`StationUi.tsx`, mesmo conteúdo do painel 3D). O que cada robô mostra vem de `robotState.ts` (mapa estado → pose, testado em `scripts/test-robot-state.mjs`): só `EXECUTING` (estação 4) vira "Trabalhando"; estados desconhecidos ficam desligados, nunca "Descansando". Ver [DECISIONS.md](historico/DECISIONS-2026-11-01-a-09.md#2026-11-07--fábrica-c21-cortina-câmera-livre-e-robôs-que-mostram-a-verdade).
> No hub ficou só a linha "Sua equipe de agentes" (5 luzes 2D + "Ver agentes →"). O item 4 da lista abaixo ("os 5 cards do fluxo") vale hoje para a aba Agentes.

**Hub, de cima pra baixo (Fase 1, 2026-11-03):** (1) cabeçalho; (2) **4 indicadores de decisão** (`DecisionKpis.tsx` + `useDecisionKpis.ts`;
cada tile mostra a regra e leva à tela de origem: Sinais → Inteligência de Mercado `?sub=mercado`, Oportunidades → `/dashboard/opportunities`,
Direcionamento → Estratégia, Ações prontas → `/dashboard/aprovacoes`) e o bloco recolhido **"Status da coleta"**; (3) painel de
receita/ROAS/funil (`DataVeil` + `GrowthCommandCenter`, desceu); (4) os 5 cards do fluxo. Modo demonstração: indicadores com números de
exemplo (`buildDecisionDemo`, rotulados "exemplo"). Abas da Inteligência de Mercado (`?sub=`): `mercado` = "Insights e evidências",
`ideias` = "Direcionamento e ideias", `lugares` = "Inteligência de localização", `faq` = "Base de conhecimento".
Hub `/dashboard/marketing-ai` (selos = 5 agentes, mesmos ícones dos cards) → cada agente tem a barra "← Voltar" (volta ao hub) e o 🔁
`FeedbackWidget` ("O que a IA está aprendendo"):
- 📊 Inteligência de Mercado `/dashboard/marketing-ai/dados` (`?sub=mercado|ideias|lugares|faq` — rótulos novos acima; `?imovel=<id>` escolhe o imóvel de
  "Lugares perto"; `?item=<id>` redireciona ao Catálogo) — 🔁 `dados`.
- 💡 Motor de Oportunidades `/dashboard/opportunities` — 🔁 `opportunities` (pilares `competitor`+`tracking`). "Imóveis ligados" linka ao Catálogo.
- 🧭 Estratégia `/dashboard/marketing-ai/estrategia` — 🔁 `estrategia`.
- ✍️ Ativação `/dashboard/marketing-ai/content` — 🔁 `content`. O calendário mostra o imóvel de cada peça; o modal tem "Imóvel desta
  peça" + "Por que este imóvel".
- 🔀 Resultados e Aprendizado `/dashboard/marketing-ai/conversao` — 🔁 `conversao` (pilar `tracking`).
- 📸 Catálogo `/dashboard/catalogo` (`?item=<id>` destaca) — 🔁 `catalogo` (pilar `content` + lições). Cada imóvel mostra a linha de uso.
- **Uso dos imóveis:** `marketingAi/useItemUsage.ts` (uma consulta por empresa; `marketing_ai_test_content` por `item_id` + `posts`;
  cache 30 s; falha = `ok:false` e as telas escondem a linha). Fontes e limites em [DECISIONS.md](DECISIONS.md) (2026-11-03).
- `/dashboard/oportunidades` (tela antiga, tabela `opportunities`) NÃO é `/dashboard/opportunities`; o Resumo do teste agora aponta para a segunda.

## Estado atual do código

- **Site publicado:** https://getsaleboost.com/ (+ www). O endereço antigo
  `*.workers.dev` não responde mais (ver [PITFALLS.md](PITFALLS.md)).
- **`agent-chat` está deprecada** — nenhuma tela chama mais, substituída
  pelo `hermes-proxy`. Ainda não foi apagada.
- **`publish-instagram` está deprecada** — zero chamadores no código,
  nunca terminou de rodar em produção. Ainda não foi apagada. O publicador
  real é `agent-actions` (ver etapa 8 acima).
- Supabase migrations em `supabase/migrations/` têm deriva real vs. o
  schema de produção — algumas tabelas usadas hoje não têm NENHUM arquivo
  de criação local (`posts`, `leads`, `lead_messages`, `agent_memory`,
  `business_types` — criadas direto em produção). **Nunca confiar
  cegamente nos arquivos aqui** — conferir o schema real via
  `supabase db query --linked` antes de assumir estrutura.
- i18n via `src/i18n.ts` (dashboard usa `src/i18n-dash.ts`) — inconsistente
  em componentes mais novos.
- **Importar do portal (2026-10-14):** `portal-import` lê o XML VRSync
  (padrão ZAP/VivaReal) que o CRM do corretor já gera pros portais — grátis,
  sem API paga. Ações `preview` (lista os anúncios e guarda o link em
  `company_integrations`, type `portal_feed`) e `photo` (proxy da foto,
  porque o CDN do CRM não libera CORS). Proteção de proxy: só https, sem IP
  interno, redirect validado, teto de tamanho. O dono escolhe quais anúncios
  importar em Agente de Dados → Catálogo (`CatalogImport.tsx`); as fotos
  passam pelo mesmo corte 4:5 do upload manual e o item guarda
  `meta.source.listing_id` (evita importar 2x). O mapa anúncio → campos fica
  na ficha (`config.catalog_import`). Conta vitrine recebe 402. Ainda **não
  sincroniza sozinho** — reimportar é manual.

## Variáveis de ambiente

```
# Frontend (.env.local)
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_GOOGLE_OAUTH_CLIENT_ID=

# Supabase Edge Functions (secrets)
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
PAGESPEED_API_KEY=
APIFY_TOKEN=
RESEND_API_KEY=
STRIPE_SECRET_KEY=
ELEVENLABS_API_KEY=          # voz do Jarvis — sem isso cai pra modo texto
ELEVENLABS_VOICE_ID=         # opcional
APITEMPLATE_API_KEY=         # PDF de relatórios mensais
INSTAGRAM_APP_ID=
INSTAGRAM_APP_SECRET=
INSTAGRAM_VERIFY_TOKEN=
APP_URL=                     # https://getsaleboost.com — usado nos redirects OAuth
CRON_SECRET=                 # autentica chamadas de cron/internas (ver PITFALLS.md)
BOT_WEBHOOK_SECRET=          # autentica log-bot-event
HIGGSFIELD_API_KEY=          # ainda não usado em código — ver MEDIA-ENGINE.md
```

## Rota `/setup` — fim do cadastro (2026-10-06)

> **Removida em 2026-10-19 (decisão do dono).** A página e o gate saíram. Quem paga
> ou é liberado à mão entra direto no painel.
> - As respostas do diagnóstico são importadas pra empresa no 1º acesso
>   (`importDiagnosisAnswers` em `src/lib/onboardingV2.ts`, chamado no `DashboardLayout`).
> - O sino (`src/lib/usePendencias.ts`) cobra o que falta: dados do negócio, perguntas,
>   fotos e Instagram.
> - `/setup` redireciona pra `/dashboard/settings?section=entendimento`.
> - `useSetupStatus` e `setupRules` continuam: a tela da estratégia usa pra dizer o que falta.
>
> O texto abaixo é histórico.

Tela `src/pages/setup/SetupPage.tsx`, atrás do login e **fora** do
`DashboardLayout`. "Alimentar os dados reais": Instagram em destaque
(mesma chamada `instagram-oauth-start` das Configurações), cartões
obrigatórios (dados do negócio, perguntas da ficha, itens do catálogo com
fotos mínimas — cada um só aparece se existir na ficha) e rodapé "Ir para
o painel". Status em `src/lib/useSetupStatus.ts`; as regras de "pergunta
respondida" / "item com fotos suficientes" ficam em `src/lib/setupRules.ts`,
**compartilhadas com o sino** (`usePendencias`) pra nunca discordarem.
Config da ficha: `vertical_playbooks.config.setup` (`instagram_required`,
`min_items`; padrão false/1). Gate em `ClientRoute` (`src/main.tsx`), depois
de todos os checks de login/empresa/acesso: aplica só se
`company.created_at >= SETUP_GATE_FROM` e sem assinatura; carregando =
spinner, incompleto = `/setup`, erro = deixa passar. `/trial` e
`/access-blocked` ficam fora do gate. Abrir `/setup` já completa mostra a
tela normal com o botão liberado (não redireciona). Divergência anotada:
o catálogo no /setup reusa `CatalogItems` em `setupMode` (sem "Gerar
pacote", pra não gastar IA no cadastro).

> **Divergência (2026-10-13):** o `ClientRoute` não prende mais conta nova sem
> pagamento em `/gratis` ("modo grátis" de 2026-10-10). Ela vira **modo vitrine**:
> `isShowcaseMode` (`src/lib/setupGate.ts`) navega por todo o `/dashboard/*` em
> somente visualização (`ShowcaseProvider` + `src/lib/showcaseGuard.ts`) e o
> servidor barra o que gasta/publica (`supabase/functions/_shared/access.ts`,
> ver [PITFALLS.md](PITFALLS.md)). O `/setup` segue só depois de pagar e a
> ordem dos checks do `ClientRoute` não mudou. Detalhes em
> [DECISIONS.md](DECISIONS.md) (2026-10-13).

## Estado do trial (atualizado 2026-10-02)

Antes: 3 dias fixos, estados `trial_day_1/2/3`. Agora: o total vem do par
`trial_started_at`/`trial_expires_at` (`TrialInfo.totalDays`; padrão novo
`TRIAL_DAYS = 7`), estado único `trial_active` (+ `trial_expiring` nas
últimas 6h). `claim-diagnostic` ainda grava 3 dias até ser deployada.
O painel do trial (`TrialSummaryPage`) mostra só contagens reais das
tabelas existentes; sem dado, "Hermes ainda está analisando".

## Divergência registrada (Pacote A, 2026-11-03): onde peça, imóvel e oportunidade são gravados

- `marketing_ai_test_content.item_id` **não é gravado em peça de texto** (carrossel/post educativo): só os produtores com imóvel
  (`catalog-package`, `item_video`) gravam. Por isso "educativo" nunca tem imóvel na medição e o Tipo de ativação usa `item_id`
  como sinal de "tem imóvel" (ver [DECISIONS.md](DECISIONS.md), 2026-11-03 "Pacote A").
- `opportunity_id` e `intent` são gravados por `saveLabels` (`creative-generate`) num UPDATE separado e tolerante; `intent.funnel.objective`
  vem da etapa do funil e `intent.opportunity.objective` do plano da oportunidade. Peça antiga pode não ter `intent`.
- O motivo da escolha do imóvel **não é gravado por peça** (o rodízio, o "Gerar agora" e o pacote do catálogo não deixam marca).
- A regra de "vaga aberta" do calendário vive em `src/pages/dashboard/marketingAi/calendarSlots.ts` e é usada também pelo topo da Estratégia.


## Imóveis e disponibilidade (Fase 4, 2026-11-04)
`supabase/functions/_shared/itemService.ts` é o serviço único: `listPickableItems` (fotos mínimas da ficha + disponível), `availabilityOf`, `revalidate` (status manual + link do portal, prazo de 8 s, cache de 1 h em `meta.availability.checked_at`), `rankItems` (rotação "menos usado em 21 dias") e `buildPickReason`/`saveItemPick` (motivo em `item_pick`). Ficha: `vertical_playbooks.config.availability {statuses, blocking, default, removed, labels}`. Trava de publicação em `agent-actions` `execute()`. Decisões em [DECISIONS.md](historico/DECISIONS-2026-11-01-a-09.md#2026-11-04--fase-4-imóveis-e-ativação-imóvel-indisponível-não-publica). Diverge do texto antigo "O motivo da escolha não é gravado": agora é, quando a peça é nova (peças antigas seguem "motivo não registrado").

## Limpeza D1: funções e telas sem uso (28/11)
- **Saíram do código** 14 Edge Functions que nada chamava (sem tela, sem outra função, sem agendamento no `cron.job`): `voice-tts`, `agent-tools`, `find-place`, `global-references`, `import-reviews`, `scrape-social`, `request-verification`, `owner-monitor`, `agent-chat`, `brand-compose`, `send-message`, `enzo-daily-report`, `daily-briefing`, `website-summary`.
- **Também saíram** 20 arquivos de tela não importados (páginas antigas de agentes, reviews e posts, e abas antigas do Marketing AI).
- **Ficaram de propósito:**
  - `hermes-daily-scan` e `insights-collect` (têm agendamento ativo);
  - `content-engine` (agendamento cadastrado, desligado);
  - Telegram e Hermes (desligados, guardados por decisão do dono);
  - toda tabela.
- **Para apagar as cópias publicadas:** Actions → **Delete functions** (`.github/workflows/delete-functions.yml`). O botão só aceita nome que não existe mais no código.
- **`hermes-daily-scan`:** chamava `HERMES_URL` (VPS cancelada em 23/11) e falhava todo dia; o agendamento foi **desligado** em 28/11 a pedido do dono (a função continua no código).

## Painel do dono (modelo novo, 02/12)

- **Menu fixo** (`src/pages/owner/OwnerNav.tsx`, montado no `OwnerRoute`): Visão geral (`/owner`) · Clientes
  (`/owner/clients`) · Receita e custos (`/owner/costs`) · Saúde (`/owner/health`) · Prospecção · Configurações.
- **Visão geral** (`OwnerOverviewPage.tsx`): receita do mês = assinantes em dia × R$ 199 (estimado) + avulsos pagos no mês
  (`addon_purchases`, valor real); assinantes, grátis, liberados à mão, bloqueados; contas novas na semana; vídeos prontos,
  criativos e downloads do mês; interruptores (`feature_flags`). Custo do mês em US$ via `api-usage`; **margem não é
  calculada** (custo em US$, receita em R$, sem câmbio).
- **Fonte:** `owner-companies` devolve `studio` por cliente, `overview` e `flags`. A regra é pura e testada em
  `_shared/ownerStudio.ts` (`scripts/test-owner-studio.mjs`) e usa o mesmo `videoXp.ts` do painel do cliente.
  `owner-company-activity` devolve `studio` (últimas gerações e avulsos) para a ficha do cliente (`OwnerCompanyStudio.tsx`).
- **Fora da tela, sem apagar** (`LEGACY_SCREENS` na ficha): editor de posts/pilares, modos de IA por plano antigo,
  teste grátis/plano anual, Telegram. Saúde mostra só IA com crédito, funções, site e Higgsfield (`video_paused`);
  `platform_services` de Hermes, Telegram, Meta, VPS e o agente antigo estão com `enabled=false`.


## Apresentação comercial em vídeo (virada 06/12)
- **Fluxo:** site → `/signup` → login → conta sem empresa cai em `/comecar` (questionário de 7 etapas,
  `src/pages/request/PresentationRequestPage.tsx`) → `presentation-request` `submit` cria a empresa (sem diagnóstico, sem
  trial, `vertical_key` pelo gatilho = `generico`) e o pedido → painel `/dashboard/apresentacao` (status, respostas, vídeo).
- **Regra única:** `supabase/functions/_shared/presentationForm.ts` (perguntas, validação, estados). Cópia idêntica em
  `src/lib/presentationForm.ts`, conferida por `scripts/test-presentation-request.mjs`.
- **Tabela `presentation_requests`** (migration `20261206120000_pedido_apresentacao.sql`): `submitted → approved →
  in_production → delivered` ou `declined`; 1 pedido aberto por empresa (índice único parcial). RLS: a conta só lê o seu;
  `insert/update/delete` revogados de anon/authenticated (só o servidor grava).
- **Função `presentation-request`** (contrato no topo): cliente `get`/`submit`; dono `list`/`set_status`/`deliver`
  (transições de `canTransition`, mudança condicional no status atual). Imagens só da pasta
  `post-images/references/pedido/<user>/` (bucket de leitura pública: o link do arquivo é aberto). Aviso por e-mail só
  para o dono. Sem IA e sem custo.
- **Dono:** aba **Pedidos** (`/owner/pedidos`, `OwnerRequestsPage.tsx`) e faixa "pedidos esperando" na Visão geral. O vídeo é
  produzido fora da plataforma, com aprovação de gasto do dono para cada um; a entrega é o link colado.
- **Painel antigo guardado:** `src/lib/productMode.ts` (`LEGACY_DASHBOARD = false`). Desligado: menu só com "Minha
  apresentação" e Configurações; rotas antigas (`marketing-ai`, `agentes`, `catalogo`, `tour-virtual`, `oportunidades`,
  `progresso`, `aprovacoes`…) levam à apresentação; `/onboarding` e `/diagnostico` levam ao `/comecar`; a estratégia
  automática da conta nova, o sino, o pop-up, o teste grátis e a faixa de vitrine não rodam. Código, funções e dados
  intactos; religar = `true`.

## Jornada paga, CRM e robozinhos (fase 1, 06–07/12)
- **Regras:** `_shared/presentationFlow.ts` (pacotes 30/60/90 s = R$ 490/550/590, etapas `started → briefing_done → paid →
  in_production → delivered` + `cancelled`, prazo de 5 dias úteis, cadastro curto, WhatsApp, e-mails) com cópia idêntica em
  `src/lib/presentationFlow.ts` (`scripts/test-presentation-flow.mjs`). Operações: `_shared/presentationOps.ts` (e-mail ao
  cliente pelo Resend com `RESEND_FROM`, histórico `presentation_events`, `markPaid` idempotente).
- **Função `presentation-request`:** `start` público (chave anônima; conta nova entra na hora pelo token do link de acesso,
  e-mail existente só recebe o link; 5 por hora por rede; campo invisível), `get`/`save`/`submit`/`checkout` (Stripe
  `price_data`, metadata `kind=presentation`) e dono `list`/`stage`/`note`. `stripe-webhook`: `checkout.session.completed`
  e `async_payment_succeeded` → `markPaid`.
- **Banco** (migration `20261207120000_jornada_apresentacao.sql`): colunas de contato, pacote, preço, datas, sessão do Stripe
  e origem em `presentation_requests`; etapas ampliadas; `presentation_events` só para o servidor.
- **Telas:** `/comecar` (`StartForm` sem senha → briefing com salvamento na conta → revisar e pagar), "Minha apresentação"
  (linha do tempo, prazo, robozinhos), dono: `/owner` Visão geral, `/owner/crm`, `/owner/producao` (`src/pages/owner/presentation/`);
  telas antigas do dono guardadas por `OWNER_LEGACY=false`.
- **Robozinhos** (`src/pages/dashboard/motionStudio/`): cena three.js própria (câmera fixa, ≤ 30 fps só visível, versão leve
  2D); destaque pela etapa real (`studioState.ts`, `scripts/test-motion-studio.mjs`).
- **Linha de produção (07/12):** regras em `_shared/motionProduction.ts` (cópia idêntica em `src/lib/`,
  `scripts/test-motion-production.mjs`): passos `storyboard → storyboard_review → production → quality → final_review`,
  pedidos ao Higgsfield/Claude (ferramenta, cena, ref, créditos 0–1000, link https, situação), teto de 2 refações por cena,
  verba do piloto 250. Banco (migration `20261208120000_linha_producao.sql`): `presentation_requests.production_step` (o
  cliente vê só o passo; os robozinhos seguem ele) e `presentation_jobs` (só o servidor). Função: dono `step`, `job`,
  `job_update`; `list` devolve `jobs`. Tela: `ProductionLine.tsx` na ficha; Produção com créditos usados e "esperando você".
  Celular: classes `ow-*` no `OwnerNav.tsx` (abas roláveis, CRM em lista por etapa, ficha em tela cheia).
- **Entrega do arquivo (07/12):** bucket PRIVADO `entregas` (mp4/mov, 50 MB, sem política: só o servidor), colunas
  `video_path`/`video_bytes`/`video_meta` (migration `20261208130000_entrega_arquivo.sql`). Dono: `upload_url` (link de
  envio assinado) → envio direto do navegador → `attach` (servidor confere o arquivo no cofre) → `stage delivered` (arquivo
  OU link https). `get`/`list` devolvem `video_play_url` e `video_file_url` (download com nome bonito), válidos 1 h. Regras
  em `presentationFlow.ts` (`deliveryFileProblem`, `deliveryPathOk`, `deliveryFileName`, `deliveryInfo`). Tela: `FinalFile.tsx`.
  **"Usar como vídeo final" (07/12 (2)):** dono `use_job {id, job_id, meta?}` — o servidor baixa o `url` do pedido ao
  Higgsfield (só `RESULT_HOSTS` de `motionProduction.ts`, https, até 3 redirecionamentos conferidos um a um, até 50 MB) e
  grava no cofre; o pedido ao Higgsfield vira "aprovado". No piloto o agente registra o pedido com o link do resultado.
- **Revisões (07/12 (2)):** regras em `presentationFlow.ts` (`REVISIONS_INCLUDED=1`, `REVISION_BUSINESS_DAYS=2`,
  `revisionState`, `canRequestRevision`, `validateRevision`, `REVISION_RULE`). Banco (migration `20261208140000_revisoes.sql`):
  colunas `revision_*` e `pending_video_*` (o pedido continua `delivered`). Cliente `revise {text}` (uma vez; e-mail ao dono).
  Durante a revisão, `upload_url`/`attach`/`use_job` gravam em `pending_*` (o cliente segue vendo o vídeo anterior); dono
  `revision_done` troca pendente → vídeo e manda o e-mail "pronto". Telas: `RevisionBox.tsx` (cliente) e a ficha do dono.
- **Tipos de vídeo (07/12 (2)):** `_shared/videoTypes.ts` (cópia idêntica em `src/lib/`): 6 tipos (30 s: produto,
  oferta, convite; 60/90 s: empresa, comercial, pitch), cada um com descrição, estilos sugeridos e cenas (`beatPlan` dá os
  segundos). Guardado em `answers.video_type` (sem coluna nova); perguntas próprias com `onlyFor` em `presentationForm.ts`
  (`activeFields`; `briefingPercent` ignora as de outro tipo). `start` aceita `video_type` opcional; `checkout` recusa tipo
  que não combina com o pacote; o briefing iguala `answers.duration` ao pacote.
- **Biblioteca do motion (07/12; motions e storyboard no pedido — migration `20261208160000_motions_storyboard_pedido.sql`):** `kind` passa a ter `motion` (18 tipos em `MOTION_TYPES`, por estilo; `data.motion_type`); storyboard sai da biblioteca e vai para `presentation_requests.storyboard`/`storyboard_status`/`storyboard_note` (só o dono vê), ações `storyboard_save` e `storyboard_review`; tela `StoryboardView.tsx` na linha de produção. Tabela `motion_library` (migration `20261208150000_biblioteca_motion.sql`; RLS sem
  políticas, só o servidor): `kind` style/storyboard/element, `status` draft → proposed → approved → archived (nada é
  apagado). Função `motion-library` (só dono): `list`, `save`, `status`. Regras em `_shared/motionLibrary.ts` (cópia em
  `src/lib`): `storyboardIssues` (cenas sem buraco, regra de ouro: texto/logo nunca pedidos à IA, vídeo de IA ≤ 10 s por
  cena), `storyboardCredits`, `validateItem`. Tela `OwnerLibraryPage.tsx`. Itens iniciais: `scripts/fixtures/biblioteca-inicial.json`.
- **Fila do agente (07/12):** colunas `agent_status` (queued/running/blocked/done), `agent_note`, `agent_updated_at` (migration `20261208170000_fila_agente.sql`). `storyboard_review approve` e `step production` põem em `queued`. O agente lê a fila pelo banco, produz no Higgsfield, grava `presentation_jobs`, o vídeo (`video_path` via cofre) e o status. Dono: `client_note` (mensagem ao cliente). Tela do dono sem envio manual de vídeo nem registro manual de pedido. `presentation_jobs.is_final` (migration `20261208180000_job_final.sql`, um por pedido): o agente marca o vídeo final; o "Aprovar e entregar" chama `use_job` (copia para o cofre) e entrega (`deliverySource` em `motionProduction.ts`). Agente: tarefa agendada "Sales Boost — agente de produção" (8h–22h, de hora em hora).
- **Formulário único da empresa (07/12 (3)):** `/comecar` = cadastro curto (sem pacote) → ficha da empresa (`COMPANY_STEPS`:
  empresa com objetivos, oferta, público, diferenciais, materiais) → `/dashboard/criar` ("O que você quer criar?",
  `CreateHubPage.tsx`). `/comecar/video` = perguntas do vídeo (`VIDEO_STEPS` + duração) → revisar e pagar. Ação `brief`
  valida só a empresa e grava em `companies.brief` (migration `20261208190000_ficha_empresa.sql`); pedido novo nasce com a
  ficha. Menu do cliente: Criar · Meus vídeos.
- **Landing:** o celular do topo toca `public/videos/salesboost-motion.mp4` (720x1280, ~3 MB, capa `.jpg`), mudo com botão de som.

## Espaços (Plataforma P2, dono 07/12 (3))
- **Tela:** `/dashboard/espacos` (`src/pages/dashboard/SpacesPage.tsx`, regras em `src/lib/spaces.ts`, teste
  `scripts/test-spaces.mjs`). O cliente cadastra qualquer espaço físico (imóvel, Airbnb, hotel, restaurante, loja,
  clínica, escritório, outro) com fotos reais e, em cada foto, o ambiente (à mão, sem custo).
- **Dados:** o **mesmo registro do antigo "Meus imóveis"**: linha em `marketing_ai_knowledge` (`module='visual'`,
  `kind='product'`), `image_url` = capa, `meta.photos = [{url, path, ambiente?}]`, `meta.fields = {name, space_kind, address?}`.
  Fotos 4:5 no bucket `post-images` (`renders/{empresa}/catalog-*.jpg`). Nenhuma migration: é o formato que o motor do
  tour (`item-videos`, `_shared/photoSpaces.ts`) já lê, então a etapa P4 reaproveita sem mudar o banco. Imóveis
  cadastrados na tela antiga aparecem aqui como "Imóvel".
- Ao editar, a tela relê o `meta` antes de gravar e preserva o que a IA do tour (`spaces`) e o mobiliamento
  (`staged_photos`) já gravaram.

## Guia na tela (Plataforma P5, dono 07/12 (3))
- `src/components/GuideOverlay.tsx` escurece a tela e clareia o ponto `[data-guide=…]` com um balão "Próximo / Pular".
  O ponto destacado continua tocável; tocar fora avança o guia. Passos e regras em `src/lib/guideSteps.ts` (teste
  `scripts/test-guide.mjs`).
- Roda no "Criar" (`/dashboard/criar`) na primeira visita, em 3 passos: ficha → vídeo → tour/Espaços. O "visto" fica no
  `localStorage` (`sb_guide_seen_v1`, sem banco, sem custo). "Rever o guia" abre de novo. Para um guia em outra tela,
  basta pôr `data-guide` no elemento e uma lista de passos.

## Tour virtual — coleta estruturada (dono, 08/12)
- **Detalhe completo:** [TOUR-INTAKE.md](TOUR-INTAKE.md).
- **Tela:** `/dashboard/espacos/:itemId/tour` (`src/pages/dashboard/tour/`), assistente de 7 passos com gravação automática.
- **Regras:** `src/lib/tourIntake.ts` = `_shared/tourIntake.ts` (cópia idêntica).
- **Função:** `tour-intake`, com as ações `get`, `save` e `lock`. Não gasta nada.
- **Tabelas:** `tour_projects`, `tour_rooms`, `tour_connections`, `tour_photos` e `tour_scenes`, fechadas ao navegador, mais a gravação atômica `tour_save_draft`.
- **Produção (08/12 (3)):** função `tour-produce` (só o dono: `list`, `produce`, `redo`) + regras `src/lib/tourProduction.ts`
  = `_shared/tourProduction.ts`. Cada parte do roteiro vira uma linha em `video_tours`, que a rotina `item-videos` (5 em 5 min)
  gera e manda montar. Simulação do motor: `scripts/sim-tour-engine.ts` (Deno).
- **Tour interativo (09/12):**
  - `tour-intake` ganha `publish`, `unpublish` e `public_get` (sem login, por `share_token`);
  - página pública `/t/:token` (`src/pages/tour/`), com 360 em three.js;
  - regras em `interactiveTour`/`isPanorama` (`tourIntake.ts`).

## Fluxo (09/12 (5))
- **Receitas:** `src/lib/videoRecipes.ts` (famílias + estrutura de cenas por tipo; `missingRecipes()` garante que todo tipo tem receita). Teste: `scripts/test-video-recipes.mjs`.
- **Tela:** `/owner/fluxo` (`src/pages/owner/OwnerFlowPage.tsx`), só o dono.
- **"Gerar meus vídeos":** cartões com vídeo de exemplo (`DEMO` em `CreateHubPage.tsx`).
- **Biblioteca no Fluxo (09/12 (6)):** apresentação = `OwnerLibraryPage embedded`; Showcase e tour = `library` em `videoRecipes.ts` ("a criar"). Rota `/owner/biblioteca` guardada, fora do menu.
- **Direções visuais (09/12 (7)):** `src/lib/visualDirections.ts` (= `_shared`): 8 direções, `pickDirection` (sugestão justificada). Referências em `direction_refs` (só o servidor), função `direction-refs` (`list`, `decide`; só o dono). Tela: `FlowDirections.tsx` dentro do Fluxo. Teste: `scripts/test-visual-directions.mjs`.
- **Blueprint (09/12 (7)):** `src/lib/blueprint.ts` (= `_shared`), validado em `presentation-request` → `storyboard_save` (fotos do pedido/produto, referências aprovadas). Teste: `scripts/test-blueprint.mjs`.
- **Nota criativa (09/12 (7)):** `src/lib/qualityScore.ts` (= `_shared`), coluna `flow_tests.scores`. Teste: `scripts/test-quality-score.mjs`.
- **Aprendizados (09/12 (6)):** tabelas `flow_tests` e `flow_learnings` (só o servidor), função `flow-learnings` (`list`, `decide`; só o dono). Regras: `src/lib/flowLearning.ts` = `_shared/flowLearning.ts`. Teste: `scripts/test-flow-learning.mjs`.

## Produtos (09/12 (4))
- **Tabela e função:** `company_products` (só o servidor), função `products` (`list`, `save`, `archive`).
- **Tela:** `/dashboard/produtos`. Fotos em `post-images/renders/{empresa}/prod-*`, sem recorte, até 2048 px.
- **Regras:** `src/lib/products.ts` = `_shared/products.ts`.
- **No Product Showcase:** o briefing escolhe o produto (`answers.product_id`). O servidor (`presentation-request`) troca nome, fotos e especificações pelos do cadastro. `validateAnswers` aceita as fotos do pedido e as da empresa.

## Margem por vídeo (10/12 (19))
- `api_spend.order_id` (+ `budget_link_order(reserva, pedido)`): o gasto de IA de um pedido real fica ligado a ele;
  `bench-higgsfield` aceita `order_id` (só pedido da mesma empresa). Gasto sem pedido = testes e benchmark.
- `usd_brl_rates(day, rate, source ptax|dono)`: dólar do dia, só o servidor lê.
- `owner-margins` (só o dono): `list {month}` e `set_rate {day, rate}`; regras puras em `src/lib/orderMargin.ts`
  (+ `_shared`, idênticos; `scripts/test-order-margin.mjs`). Tela: `MarginPanel` na Visão geral.
