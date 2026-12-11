# Sales Boost — Decisões

> Cada decisão com data e motivo. Quando o código real divergir de uma
> decisão aqui, registrar a divergência no doc técnico correspondente
> ([ARCHITECTURE.md](ARCHITECTURE.md),
> [CONTENT-INTELLIGENCE.md](CONTENT-INTELLIGENCE.md) etc.) em vez de
> apagar a decisão daqui.

## Decisões em vigor

> Uma linha por tema, com o que vale **hoje** e o link para a entrada de origem. Quando uma decisão nova substitui
> outra, a linha muda aqui e a entrada antiga ganha "substituído em DD/MM". Entradas antigas nunca são apagadas.

| Tema | O que vale hoje | Origem |
|---|---|---|
| Identidade (operacional) | **11/12 (24): passeio no mesmo "Gerar meus vídeos", com "Qual espaço?".** **11/12 (23): vários vídeos por empresa (1 rascunho por vez); botão "Gerar meus vídeos".** **11/12 (22): pitch comercial para qualquer empresa em `pitch/comercial/` (o de imobiliária vira histórico).** **11/12 (21): material ≠ peça pronta; "Em qual ambiente?" (até 3, só os permitidos); 8 ambientes de aplicação; fidelidade de material.** **11/12 (20): motor do vídeo do produto ligado ao Higgsfield; gasto só com "Autorizar produção" do dono no pedido.** **10/12 (19): margem por vídeo no painel (dólar oficial do dia; vídeos e passeios).** **10/12 (17): benchmark fechado (Seedream nas fotos, Kling 3.0 Pro no movimento) e motor do vídeo do produto em simulação; teto por vídeo do produto US$ 8 (confirmado em 10/12 (18)).** **10/12 (16): 2ª peça de exemplo — "Antes e Depois" do passeio pelo espaço (fotos do cliente como cards espalhados → tour inteiro, sem cortes; só acelera trechos).** **10/12 (15): pasta do Diretor Criativo (direção + identidade visual + peças de exemplo); 1ª peça "Antes e Depois".** **10/12 (14): sem música (o cliente põe no Instagram); efeitos sonoros ligados à câmera sempre; 3 cérebros de etapa nos 4 tipos.** **10/12 (13): 3 portões (foto-base aprovada antes de gerar vídeo, Motion QC com números, Visual QC com reprovação automática) + regra fixa da montagem; som ≈ US$ 0,55–3 por vídeo, sem assinar até o dono escolher.** **10/12 (12): Arquitetura 2.0 — 3 cérebros de etapa (Diretor Criativo → Diretor de Fotografia → Pós-Produção) para todos os tipos, começando pelo produto; Motion QC + Visual QC; som desenhado, não gerado.** **10/12 (11): cenário varia à vontade; câmera só com movimentos aprovados (Kling, 1 por pedido, foto-base no ângulo certo) + checagem automática de movimento + receita fixa do pedido.** **10/12 (10): sem teste pago atrás de teste; formato = o cliente escolhe, direção = o sistema varia (memória por cliente/produto); revisão dos 4 cérebros contra vídeos iguais.** **10/12 (9): variedade inclui o "mundo" do filme (cenário, luz, lente, câmera, ritmo, cor; ≥ 4 de 6 mudam), sem tomada reaproveitada; custo misto (Kling Pro nos destaques).** **10/12 (7): diferenciação = vídeo que não parece IA + nunca dois vídeos iguais (6 abordagens, memória por produto/conta).** **10/12 (8): dois logos por conta (símbolo no canto; logo completo no fim; só escrita = nada no canto).** **10/12 (6): só o símbolo da marca no canto direito de baixo durante o vídeo (sem fundo) + logo completo no fechamento; por agora só no teste da bancada (Manuel Maia); depois dos testes, o logo da conta entra em todos os vídeos dela.** **10/12 (4): nomes simples + técnico (empresa/produto/comercial/espaço), linha Comercial (mesmo preço, Cérebro 04 rascunho) e HDR no Showcase e no Tour.** **10/12 (3): Showcase pergunta "Onde o seu produto aparece?" (padrão: "Deixe com a gente").** **10/12 (2): filme v3 da bancada = referência de direção (não modelo final); música fora de foco.** **10/12: Showcase com corte seco, 7–9 planos variados e pelo menos 2 planos premium (adendo do Cérebro 01).** **09/12 (12): um cérebro por tipo de vídeo (01 Showcase, 02 Apresentação, 03 Tour) + diretiva universal, no Fluxo e seguido pelo agente.** **09/12 (11): Showcase com o prompt-mestre do dono, em 2 passos (foto com o cenário novo → checagem → vídeo), ~15 s com 4 movimentos.** **09/12 (10): só a A3 fica cadastrada; os testes são na A3 (peça pode aparecer); "fazer muito com pouco" com o material que o cliente manda.** **09/12 (8): Production Engine — Higgsfield (API) no visual, nosso estúdio na pós; benchmark antes do motor; testes na Tespon (substituído em 09/12 (10): na A3); orçamento em dólar no servidor; sem cadeado de exclusão.** **09/12 (7): produção v2 (direção de arte → blueprint → cenas → checagem criativa com nota ≥ 4); sem narração, som como camada.** **09/12 (6): Biblioteca e aprendizados dos testes dentro do Fluxo (regra só com a confirmação do dono); docs reescritos para a direção atual ([SALES-BOOST](SALES-BOOST.md)).** **09/12 (5): aba "Fluxo" (receita de cada tipo, só o dono) e cartões com exemplo.** **09/12: + Product Showcase (Hero, Lifestyle, Features & Details, Reveal; mesmos pacotes) e tour interativo com 360 opcional.** **Sistema de vídeo em motion graphics para qualquer empresa**, produzido no Higgsfield (07/12): briefing → Diretor Criativo (estilo + storyboard) → Produção (Higgsedit no centro — substituído em 09/12 (8)) → Controle de Qualidade. Detalhe: [MOTION.md](MOTION.md). Portal, pagamento e CRM de 06/12 continuam. **07/12 (3):** plataforma com formulário único da empresa e "o que criar": vídeo de apresentação e tour virtual de qualquer espaço (aba Espaços, guia na primeira entrada). Substitui a de 06/12. | [07/12](#2026-12-07--motion-graphics-para-qualquer-empresa) · antes [06/12](#2026-12-06--virada-apresentação-comercial-em-vídeo-grátis-por-questionário) |
| Posicionamento | **11/12 (29): marca Sales Boost só como marca d'água discreta no whitelabel.** **11/12 (28): a empresa põe o logo dela e os vídeos saem com a marca dela; agências podem comprar e revender com a marca delas.** **11/12 (27): plataforma whitelabel, que faz parte dos processos da empresa** ("Eu não quero te vender, eu quero fazer parte dos processos da empresa. A plataforma vai ser whitelabel"). Detalhes a definir (W1). **Diferenciação (10/12 (7)): vídeos que não parecem IA e variados sobre o mesmo produto, com abordagens diferentes — nunca dois iguais.** Frase de 23/11 abaixo continua no histórico: **"Sales Boost — Real Estate Opportunity & Growth Platform"**: "Identificamos oportunidades comerciais para imobiliárias e ajudamos a transformá-las em ações." Documento institucional: [SALES-BOOST.md](SALES-BOOST.md). Substitui "Technology Partner for Real Estate" (13/11). | [23/11](#2026-11-23--posicionamento-real-estate-opportunity--growth-platform) |
| Fonte de verdade | **[SALES-BOOST.md](SALES-BOOST.md) é a fonte oficial** da empresa; Website, Product Documentation e Sales Strategy derivam dele e não podem contradizê-lo. Princípio: *"We don't just help real estate agencies create content. We help them identify opportunities and turn them into action."* | [23/11 (2)](#2026-11-23-2--sales-boostmd-é-a-fonte-oficial-de-verdade-princípio-orientador) |
| Slogan | **Substituído em 23/11** pela frase do posicionamento. A visita ao imóvel continua sendo a medida de sucesso; visita garantida nunca é prometida. | [23/11](#2026-11-23--posicionamento-real-estate-opportunity--growth-platform) |
| Mercado | **Qualquer empresa que vende** (06/12), não só imobiliárias. Site e questionário em PT e EN. | [06/12](#2026-12-06--virada-apresentação-comercial-em-vídeo-grátis-por-questionário) · antes [17/11](#2026-11-17--mercado-dos-eua-aberto-agora-tim-reyes-liberado) |
| Idioma | O setor define o idioma: `imoveis_rio` = português. Idioma ≠ país ≠ regras. **Toda tela tem a troca PT/EN** (16/11): diagnóstico, cadastro, entrada, páginas legais e painel. Texto novo nasce nos dois idiomas, inclusive na ficha. **O idioma dos posts é escolhido no cadastro** (`companies.language`, padrão = idioma da tela) e todos os agentes o seguem (16/11). | [16/11 noite, 2](#2026-11-16-noite-2--idioma-dos-posts-escolhido-no-cadastro) · [16/11](#2026-11-16--aprovações-do-dono-tradução-pten-em-todas-as-telas-a3-avisada) · [02/11](historico/DECISIONS-2026-11-01-a-09.md#2026-11-02--idioma-pelo-setor-a-ficha-diz-o-idioma-padrão) · [07/11](historico/DECISIONS-2026-11-01-a-09.md#2026-11-07--plataforma-internacional-idioma--país--regras-dono) |
| Modelo de negócio | **11/12 (26): à venda só o vídeo do produto e o passeio pelo espaço**; vídeo da empresa e comercial guardados; mais de 3 vídeos ou plano mensal = vídeo da empresa grátis. **11/12 (25): preço por linha e duração, em R$ e US$; o idioma escolhido na plataforma decide a moeda** (PT cobra em real, EN em dólar). Produto e comercial 30/60/90 s: R$ 490/690/990 · US$ 149/199/299. Empresa: R$ 690/990/1.490 · US$ 199/299/449. Estimativas nossas marcadas no registro. Assinaturas (Starter R$ 497/2 vídeos, Growth R$ 997/5, Business R$ 1.997/12) aprovadas como próximo item. Pagos no fim, depois do briefing (Stripe); vídeo em até 5 dias úteis; 1 rodada de revisão. Substitui os preços de 06/12 (2). | [11/12 (25)](#2026-12-11-25--preços-novos-em-r-e-us-conforme-o-idioma) · [07/12 (2)](#2026-12-07-2--tipos-de-vídeo-revisões-90-s-mantido-entrega-direto-da-produção) · antes [06/12 (2)](#2026-12-06-2--jornada-paga-pacotes-prazo-de-5-dias-úteis-e-crm) |
| Preço do tour | **11/12 (25): passeio pelo espaço até 8 ambientes R$ 790 · US$ 249; 9–15 R$ 990 · US$ 299 (estimativa); 16+ R$ 1.190 · US$ 399; mobiliar R$ 49 · US$ 15 por ambiente (estimativa).** Ainda não vendido pela tela (P3): aparece como "a partir de". Substitui R$ 97 / R$ 19 de 07/12 (3). | [11/12 (25)](#2026-12-11-25--preços-novos-em-r-e-us-conforme-o-idioma) · antes [07/12 (3)](#2026-12-07-3--plataforma-formulário-único-da-empresa--o-que-criar-vídeo-de-apresentação-e-tour-virtual--espaços--guia) |
| Lead | **Lead qualificado = os critérios 1–6 do [CONVERSION.md](CONVERSION.md)** (aprovado em 24/11; 30 dias para duplicado, contestação em 7 dias). Sem preço até haver medição. | [10/11](#2026-11-10--novo-modelo-cenários-de-tour-lead-sem-preço-e-portões-da-fase-4-dono) |
| Boosts | **Em aberto**, sem código de cobrança. Com os 3 níveis (30/11) a cobrança é a mensalidade + os Additional Services cobrados à parte; se os adicionais serão em Boosts ou por serviço, é decisão do dono depois. | [30/11](#2026-11-30--três-níveis-grátis-plano-pago-e-additional-services) |
| Anúncios pagos (impulsionar) | **Voltam para a plataforma** (13/11 noite): a **Campanha** (campanha ideal, anúncios, Saúde da Meta) é item próprio do menu, no grupo **Pro**. O anúncio continua "em construção" (só leitura do Meta Ads hoje), e nada vai ao ar sem aprovação. **Em aberto:** se o anúncio entra no modelo comercial e no preço. Substitui "fora do modelo" (13/11 tarde). | [13/11 noite](#2026-11-13-noite-2--telegram-desligado-hoje-vps-depois-campanha-volta-com-anúncio-pago-grupo-pro-no-menu) |
| Prioridade | **07/12 (3): "Plataforma"** — formulário único da empresa → "o que criar" → aba Espaços + tour virtual (motor guardado) → guia na primeira entrada. Segue o piloto do motion (M0–M6) quando houver recarga. | [07/12 (3)](#2026-12-07-3--plataforma-formulário-único-da-empresa--o-que-criar-vídeo-de-apresentação-e-tour-virtual--espaços--guia) · [07/12](#2026-12-07--motion-graphics-para-qualquer-empresa) |
| Autonomia dos agentes | Semáforo 🟢🟡🔴 do [CLAUDE.md](../CLAUDE.md). Código geral com testes verdes é 🟢, mesmo chegando à A3. Ao pedir decisão, o agente diz o que falta, por quê, as alternativas (custo e prazo) e a recomendação. | [13/11](#2026-11-13--decisões-do-dono-identidade-mercado-modelo-d1-autonomia-e-documentação) · substitui [29/10](historico/DECISIONS-2026-09-a-10.md#2026-10-29--autonomia-do-agente) |
| Merge e publicação | O agente junta o próprio PR com tudo verde dentro da frente aprovada, **exceto** PR que muda `CLAUDE.md`, `.claude/agents/` ou `ORCHESTRATION`, que espera a revisão do dono (resumo de no máximo 6 linhas). Instruções da IA do produto seguem o fluxo normal com testes, salvo se mudarem a direção. Site e funções vão ao ar sozinhos depois do merge. | [13/11 tarde](#2026-11-13-tarde--decisões-do-dono-frequência-catálogo-editorial-revisão-de-prs-verbas-e-frente-de-conteúdo) · [11/11](#2026-11-11-noite-2--eu-junto-os-prs-conferência-de-ligação-v2-enquete-sem-bairro-na-frase) · [11/11](#2026-11-11-noite-5--funções-publicadas-sozinhas-depois-do-merge) · [12/11](#2026-11-12--o-site-já-é-publicado-sozinho-correção) |
| Aprovação humana | Nada vai ao público (post, DM, resposta) sem aprovação humana. | [07/11](historico/DECISIONS-2026-11-01-a-09.md#2026-11-07--etapa-0-nenhuma-publicação-no-instagram-sem-aprovação-humana-dono) |
| Conformidade | CRECI obrigatório para publicar. O texto público passa pela trava de proteção. | [09/11](historico/DECISIONS-2026-11-01-a-09.md#2026-11-09--etapa-1--parte-a-creci-obrigatório-para-publicar-dono-autorizada-em-0711) · [09/11](historico/DECISIONS-2026-11-01-a-09.md#2026-11-09--etapa-1--parte-b-proteção-do-texto-que-vai-ao-público-dono-autorizada-em-0711) |
| Tour virtual | **Produto à parte** do agente de conteúdo, com fluxo e modelo comercial próprios. Pronto para cliente = **imóvel inteiro**, sem inventar passagem. **08/12: coleta estruturada antes de gerar; 08/12 (3): passou de 1 min, sai em partes de até ~50 s, produzidas cena a cena** (ordem ≠ ligação; caminhada só com passagem informada pelo cliente; validação antes de gastar; roteiro cena a cena; [TOUR-INTAKE](TOUR-INTAKE.md)). Pode sair em várias partes. Vídeo do imóvel só no menu Tour virtual. Tour pronto **e cômodo mobiliado** podem virar **post extra**, além do post do dia, só com a aprovação do dono ([D8, 13/11 noite](#2026-11-13-noite--d8-tour-pronto-e-cômodo-mobiliado-viram-post-extra)). **Partes (D3, 20/11):** social, íntima e lazer, até ~8 passagens e ~50 s cada, respeitando a arquitetura real. Mobiliado nunca inventa arquitetura (trava 1.3c). | [08/12](#2026-12-08--tour-virtual-coleta-estruturada-antes-de-gerar) · [13/11](#2026-11-13-tarde--decisões-do-dono-frequência-catálogo-editorial-revisão-de-prs-verbas-e-frente-de-conteúdo) · [13/11](#2026-11-13--tour-do-imóvel-inteiro-motor-próprio-e-saída-de-vpstelegram-planejamento-nada-implementado) · [11/11](#2026-11-11-noite--agente-de-conteúdo-só-com-foto-vídeo-do-imóvel-só-no-tour-virtual-avatar-em-breve) · [20/11 tarde](#2026-11-20-tarde--testes-do-tour-primeiro-na-a3-com-condições-d3-d2-trava-do-mobiliado-e-ritmo-de-trabalho) |
| Conteúdo | O agente de conteúdo cuida **só dos posts e da estratégia editorial**, só com foto. Sem o formato "Quanto você pagaria?". Formatos novos só depois de o dono aprovar o **catálogo editorial** (8 a 10 formatos, com dado real). A Campanha saiu das abas do conteúdo e virou item do menu, no grupo **Pro** (13/11 noite). **23/11:** organizado por **6 objetivos comerciais**; **proprietários** passam a ser público (máx. 1 peça/semana no início); o C3 inclui as etapas 1 a 3 da [AUDITORIA-CONTEUDO](AUDITORIA-CONTEUDO.md). | [23/11 (4)](#2026-11-23-4--auditoria-do-conteúdo-aprovada-objetivo-comercial-proprietários-e-c3-ampliado) · [13/11 tarde](#2026-11-13-tarde--decisões-do-dono-frequência-catálogo-editorial-revisão-de-prs-verbas-e-frente-de-conteúdo) · [11/11](#2026-11-11-noite--agente-de-conteúdo-só-com-foto-vídeo-do-imóvel-só-no-tour-virtual-avatar-em-breve) · [11/11](#2026-11-11-noite-3--sai-o-formato-quanto-você-pagaria) |
| Frequência de posts | **Plano pago (30/11):** o plano automático tem **exatamente 1 post por dia, 7 por semana**; no grátis a semana sai em temas e ideias, com o post bloqueado. DM, "Comente QUERO", stories e mensagens não contam. Faltou material para um dia: usar um formato que não depende de imóvel; nunca deixar o dia vazio nem repetir peça. "Gerar agora" é extra e continua permitido. | [13/11 tarde](#2026-11-13-tarde--decisões-do-dono-frequência-catálogo-editorial-revisão-de-prs-verbas-e-frente-de-conteúdo) |
| Validação comercial | **Sem prazo** (o 17/11 saiu) e **não bloqueia** trabalho técnico aprovado. Continuam bloqueados até ela acontecer: Boosts, preço de lead e Fase 4 (o preço do tour saiu em 07/12 (3)). Não citar nos relatórios até o dono retomar. | [13/11 tarde](#2026-11-13-tarde--decisões-do-dono-frequência-catálogo-editorial-revisão-de-prs-verbas-e-frente-de-conteúdo) |
| Verbas de teste | **Piloto do motion (07/12): até 250 créditos do Higgsfield**, com aprovação em cada etapa que gasta. As verbas antigas (Frente 1 US$ 15, conteúdo US$ 2) não valem para o motion. | [07/12](#2026-12-07--motion-graphics-para-qualquer-empresa) |
| VPS e Telegram | **Telegram desligado** (decidido em 13/11, ligado no banco em 16/11; interruptor `feature_flags.telegram_enabled`, **sem apagar**: dá para religar). A aba "Notificações" de Configurações saiu da tela em 19/11 (código e preferências ficam). Alertas da plataforma por **e-mail**. A A3 precisa ser avisada. **VPS sai (23/11, substitui "VPS fica até a Frente 2"):** o mesmo estúdio de vídeo passa a rodar no GitHub Actions (modo fila, `studio_queue`); o dono cancela a VPS **depois** de ver o vídeo de teste. | [13/11 noite](#2026-11-13-noite-2--telegram-desligado-hoje-vps-depois-campanha-volta-com-anúncio-pago-grupo-pro-no-menu) · [23/11 (5)](#2026-11-23-5--vps-desligada-estúdio-de-vídeo-no-github) |
| Menu Pro | **Substituído em 30/11:** "Pro" deixa de ser só um menu de Boosts. O plano pago é a mensalidade; o que estava abaixo de Pro (Tour virtual, Campanha) vira **Additional Services**. Business Progress fica no painel do cliente. A lista dos adicionais continua sendo do dono. | [30/11](#2026-11-30--três-níveis-grátis-plano-pago-e-additional-services) |
| Modelo da IA | **Por tipo de tarefa** (`_shared/aiModels.ts`): **escrita** (legenda, estratégia, oportunidades, mercado) no Claude Sonnet 5.5; **apoio** (nota de qualidade, lições, checagens) no Claude Haiku 5.5. Os dois sem raciocínio estendido. A API da Claude continua sendo o motor (qualidade do texto vende); recarga automática recomendada. | [23/11 (6)](#2026-11-23-6--frente-de-fechamento-e-modelo-mais-barato-nas-tarefas-de-apoio) |
| Relatórios dos clientes | Chegam ao **e-mail do dono**, prontos para encaminhar (passo 1); só contas em `report_config.email_owner_companies`. Envio direto ao cliente só no passo 2, com autorização. | [24/11 (3)](#2026-11-24-3--relatórios-dos-clientes-enviados-pelo-dono-por-e-mail) |
| Pagamento | Assinatura em dia libera os agentes; **atraso tem 7 dias de tolerância**, depois só visualização. Contas criadas antes de 06/10 e liberadas à mão continuam sempre liberadas. | [24/11 (2)](#2026-11-24-2--plano-dos-5-pontos-pagamento-lead-qualificado-e-ciclo-da-a3) |
| Custo do grátis | **30/11:** o grátis não gera posts; roda só a inteligência e o planejamento (~US$ 1 a 3 por mês por conta, medido). Agendamentos caros que não são inteligência (insights, menções, avaliações, redes dos concorrentes, diagnóstico do site) ficam só no pago. O custo é recuperado pela mensalidade. Substitui o teto de US$ 8 e "o post do dia nunca é cortado" do grátis (13/11 noite, 3). | [30/11](#2026-11-30--três-níveis-grátis-plano-pago-e-additional-services) |
| Jornada do cliente | O cliente é **guiado desde a 1ª entrada**. O upsell é **contextual**: aparece quando o cliente acabou de ver valor, só com dado real, e leva ao Pro com a função certa aberta. Conteúdo descobre o imóvel que interessa; o tour aprofunda esse imóvel até a visita. Código só depois de o dono aprovar o [JORNADA-DO-CLIENTE](JORNADA-DO-CLIENTE.md), 1 PR por item. | [13/11 noite, 3](#2026-11-13-noite-3--jornada-do-cliente-custo-do-grátis-onboarding-guiado-upsell-contextual-e-menu-pro) |
| Responsável legal | **Operado por Luan Soares Ribeiro, pessoa física** (06/12): sem CNPJ no site, na Política de Privacidade nem nos Termos. | [06/12](#2026-12-06--virada-apresentação-comercial-em-vídeo-grátis-por-questionário) |
| Liga dos Sonhos | **Apagada pelo dono em 09/12 (10)** (cópia da linha em `deleted_companies_backup`). Antes: nunca tocar, nem ler (13/11 — substituído em 09/12 (10)). | [09/12 (10)](#2026-12-09-10--só-a-a3-fica-testes-na-a3-fazer-muito-com-pouco) · antes [13/11](#2026-11-13--decisões-do-dono-identidade-mercado-modelo-d1-autonomia-e-documentação) |
| Testes na A3 | **09/12 (10): a A3 é a única conta e todos os testes são nela.** Produto e vídeos de teste **podem aparecer para a A3** ("Pode aparecer"). Continua: nenhuma mensagem, e-mail ou post para a A3 ou clientes dela; custo dentro das verbas. Antes (28/11 — substituído em 09/12 (10)): **A3 é conta de teste**, junto com a Teste Zero e a Tespon: backup antes de cada teste; nada é apagado (no máximo arquivado); peça de teste nasce arquivada (a A3 não vê nem publica); nenhuma mensagem, e-mail ou post para a A3 ou clientes dela; custo avisado antes, dentro das verbas. Teste que estraga dado continua só na Teste Zero. | [09/12 (10)](#2026-12-09-10--só-a-a3-fica-testes-na-a3-fazer-muito-com-pouco) · antes [28/11](#2026-11-28--a3-vira-conta-de-teste-e-hermes-daily-scan-desligado) |
| Evolução da plataforma | Auditoria das 7 áreas entregue em 22/11, **execução só com o OK do dono**; 2 posts/dia **não agora** (tem custo); verba de teste US$ 5. | [22/11 (2)](#2026-11-22-2--evolução-inteligente-da-plataforma-auditoria-primeiro-2-postsdia-não-agora) |
| Pontos fortes do imóvel | Marcas de pontos fortes no cadastro (e por cômodo) decidem imóvel, formato, foto, lugares perto e gancho; sem marca = como antes; IA por cômodo **não agora**; correção rápida da legenda primeiro. | [22/11](#2026-11-22--pontos-fortes-do-imóvel-c6-aprovados) |
| Respostas ao dono | **Curtas, em linguagem de negócio** (~8 linhas): o que foi feito, o que mudou e o que melhorou **para o cliente e para a empresa** · em andamento · **Falta de você** (sempre no fim). Sem nome de arquivo, tabela, função ou código; o detalhe técnico fica no PR. Atualiza a de 23/11 (3). | [29/11](#2026-11-29--respostas-em-linguagem-de-negócio) |
| Documentação | Todo pedido de direção atualiza os docs no mesmo trabalho (DECISIONS → PENDENCIAS → CLAUDE.md → doc da área → histórico). | [13/11](#2026-11-13--decisões-do-dono-identidade-mercado-modelo-d1-autonomia-e-documentação) |

## 2026-12-11 (29) — Marca d'água Sales Boost, foco do ICP com agências, manual aprovado
- **Marca Sales Boost no whitelabel:** "Sim mas meio transparente, mais como uma marca d'água" (resposta a "a marca aparece em algum lugar, por exemplo no rodapé?").
  🔬 Dúvida: só na plataforma (rodapé) ou também nos vídeos entregues?
- **ICP:** o dono pediu a análise de foco e "todos os tipos de agência que a gente pode atacar". Feito em
  `pitch/icp/01-prioridade.md` (resumo do foco) e `pitch/icp/04-agencias.md`.
- **Preço do whitelabel e assinaturas em dólar:** o dono perguntou "como fica?". Proposta do agente em
  `pitch/comercial/05` §2b (empresa sem custo a mais; plano de agência em atacado; assinaturas US$ 149/299/599).
  **Não vigente:** espera a decisão do dono (regra comercial = 🔴).
- **Manual dos agentes (PR #349):** aprovado pelo dono ("Eu aprovo") e juntado.

## 2026-12-11 (28) — Whitelabel: como funciona para o cliente e para a agência
- **Dono:** "para o cliente, ele vai botar o logo dele na plataforma e os vídeos vão ser white label para ele. Em casos de agências, a gente também pode vender para agências essa tecnologia… eles revenderiam com a marca deles".
- **Empresa cliente:** coloca o logo dela na plataforma, e os vídeos saem whitelabel, com a marca dela.
- **Agência:** pode comprar a tecnologia e revender aos clientes dela com a marca da agência.
- **Ainda em aberto (W1):** domínio próprio; se a marca Sales Boost aparece em algum lugar; preço e contrato (do cliente
  e da agência).
- Completa a 11/12 (27). Nada implementado: espera as respostas acima e a aprovação da frente.

## 2026-12-11 (27) — Plataforma whitelabel, parte dos processos da empresa
- **Dono:** "Eu não quero te vender, eu quero fazer parte dos processos da empresa. A plataforma vai ser whitelabel".
- **O que muda:** a venda deixa de ser "comprar um vídeo" e passa a ser **entrar no processo comercial da empresa**. A
  plataforma vira uma ferramenta da própria empresa, com a marca dela (whitelabel).
- **Nada implementado ainda:** whitelabel em código é frente nova (🔴) e espera as respostas do dono (PENDENCIAS W1).
- **Dúvidas (registradas sem suposição):**
  - Para quem é o whitelabel: a empresa cliente usa com a marca dela (os vendedores dela usam a plataforma), ou agências e
    parceiros revendem com a marca deles?
  - O cliente usa o domínio próprio dele?
  - A marca Sales Boost aparece em algum lugar (por exemplo um "powered by" no rodapé)?
  - Qual o preço e o contrato do whitelabel? Como ficam o avulso e as assinaturas?

## 2026-12-11 (26) — Só 2 vídeos à venda (produto e espaço), bônus do vídeo da empresa, ICP e cartão no cadastro
- **Dono:** "vamos retirar os dois tipos de vídeos, não apagar em si, mas somente retirar e guardar no código, o vídeo de
  apresentação e o de comercial… a gente foca em só 2 tipos de vídeos que vão ser o do produto e do espaço."
- **Bônus:** "se a pessoa comprar… mais de 3 vídeos… ou se fechar o plano mensal… ela ganha um vídeo de apresentação de
  graça." Aviso em "Gerar meus vídeos" e no site.
- **Como ficou:** os cartões do vídeo da empresa e do comercial saem da tela e do site. Código, preços e pedidos antigos
  ficam guardados (`LINES_FOR_SALE` em `presentationFlow`; religar = pôr a linha de volta). O servidor não cobra tipo
  guardado. Pedido novo sem tipo cai no vídeo do produto.
- **Dúvidas registradas (o dono decide):** "mais de 3" foi lido como **4 ou mais**; se conta **compra de uma vez ou
  somada no tempo**; e se o vídeo grátis é entregue à mão pelo dono (por enquanto sim, sem controle automático).
- **Pitch:** frase do dono "o vídeo custa apenas 3,33% do valor da venda gerada", usada com a conta do ticket do cliente.
- **ICP:** pasta nova `pitch/icp/` com a pesquisa do dono e a prioridade do agente (marmoraria, remodelação/design-build,
  cozinhas e marcenaria, pisos e revestimentos primeiro).
- **Cartão no cadastro:** o dono pediu a recomendação ("eu preciso saber de você qual forma você acha melhor").
  Ainda não decidido: mexe em cadastro e preço (🔴). Recomendação em PENDENCIAS B18.
- **Substitui:** a venda do vídeo da empresa (06/12) e do comercial (10/12 (4)).

## 2026-12-11 (25) — Preços novos em R$ e US$, conforme o idioma
- **Dono** (com 2 tabelas de referência): "realmente vamos utilizar esse preço, vamos adaptar… Os que não tem ali a gente
  vai fazer uma estimativa e colocar. Esse deve ser o preço em real e em dólar, e dependendo da seleção do idioma na
  plataforma, deve cobrar real ou dólar." Na pergunta: **"Só preço por vídeo agora"**.
- **Tabela (⚠️ = estimativa nossa, não estava na referência):**

  | Vídeo | 30 s | 60 s | 90 s |
  |---|---|---|---|
  | Vídeo do seu produto | R$ 490 · US$ 149 | R$ 690 · US$ 199 | ⚠️ R$ 990 · US$ 299 |
  | Comercial | ⚠️ R$ 490 · US$ 149 | ⚠️ R$ 690 · US$ 199 | ⚠️ R$ 990 · US$ 299 |
  | Vídeo da sua empresa | ⚠️ R$ 690 · US$ 199 | R$ 990 · US$ 299 | R$ 1.490 · ⚠️ US$ 449 (meio de 399–499) |

  Passeio pelo espaço: até 8 ambientes R$ 790 · US$ 249; ⚠️ 9–15 R$ 990 · US$ 299; 16+ R$ 1.190 · US$ 399. ⚠️ Mobiliar
  R$ 49 · US$ 15 por ambiente.
- **Regra das estimativas:** o comercial segue o produto (mesma base de fotos); os 90 s de produto e comercial sobem um
  degrau; a empresa em 30 s fica um degrau abaixo dos 60 s.
- **Moeda:** português = real, inglês = dólar. O preço cobrado é sempre o do servidor. O pedido guarda a moeda; a margem
  converte a venda em dólar para real pelo dólar oficial do dia do pagamento. Real e dólar nunca são somados juntos.
- **Stripe:** a conta é americana e tem o dólar como moeda padrão, então cobra nas duas moedas.
- **Assinaturas aprovadas como preço, implementação é o próximo item:** Starter R$ 497/mês (2 vídeos), Growth R$ 997/mês
  (5), Business R$ 1.997/mês (12).
- **Substitui:** 06/12 (2) (30 s R$ 490 · 60 s R$ 550 · 90 s R$ 590) e 07/12 (3) (tour R$ 97, mobiliar R$ 19).

## 2026-12-11 (24) — Passeio pelo espaço no mesmo "Gerar meus vídeos"
- **Dono:** "quando a gente clica em gerar vídeo no tour virtual, está levando para a aba espaços. E não deveria… deve abrir a
  mesma tab que abre para todos os outros e aparecer a opção de qual imóvel ele quer fazer. Da mesma forma que… os meus
  produtos".
- **Como fica:** o cartão do passeio tem o botão **"Gerar meus vídeos"** e abre a mesma tela dos outros vídeos, com
  **"Qual espaço?"** (os espaços cadastrados) e "Continuar" para o assistente do tour daquele espaço. Sem espaço, o atalho
  leva ao cadastro. Essa tela não abre pedido de vídeo.

## 2026-12-11 (23) — Vários vídeos por empresa e botão "Gerar meus vídeos"
- **Dono:** "o botão laranja deve ser 'Gerar meus vídeos'… quando eu clico nele eu devo ver a tab… não estou conseguindo
  acessar". Na pergunta: **"Vários vídeos ao mesmo tempo"**.
- **Causa:** só 1 pedido aberto por empresa (pago e em produção contavam); a A3 tinha um pedido de teste "em produção" desde
  06/12, então "Gerar" levava para "Meus vídeos".
- **Como fica:**
  - **Rascunho:** 1 por vez por empresa; vídeos pagos, em produção e entregues convivem, porque o índice do banco passou a
    valer só para rascunho (nenhum dado mudou).
  - **Botão:** nos cartões de vídeo ele se chama **"Gerar meus vídeos"** e sempre abre o pedido, com o atalho "Ver meus
    vídeos" embaixo.
  - **"Meus vídeos":** lista todos os pedidos.
  - **Revisão:** vale para o vídeo escolhido.
- **Pitch:** a abertura do dono entrou em `pitch/comercial` (02, 03, 07): "Vocês trabalham com materiais de alto valor.
  Como vocês fazem seus clientes perceberem esse valor antes de comprar?"

## 2026-12-11 (22) — Pitch comercial para qualquer empresa
- **Dono:** pediu a pasta "Sales Boost — Commercial Pitch & Positioning", "não… exclusivamente para marmorarias,
  imobiliárias ou qualquer setor"; o central é "um vídeo premium vira um ativo comercial reutilizável em vários canais";
  "Higgsfield e IA são tecnologia de produção, não a proposta de valor"; sem estatística, depoimento ou resultado inventado.
- **Feito:** `pitch/comercial/` com 8 documentos. O pitch de imobiliária (`pitch/PITCH.md`) vira histórico. Fatos ✅,
  hipóteses 🔬 e recomendações 👉 separados.
- **Propostas que esperam o dono** (regra comercial, 🔴): pacotes e descontos por volume, programas mensal/trimestral/anual,
  taxa de organização de catálogo, condição de piloto e demonstração grátis.
- **Riscos registrados:** sem CNPJ para contratos com empresas; capacidade de produção ainda não medida; só 9:16 por enquanto.

## 2026-12-11 (21) — Material ≠ peça pronta: ambientes de aplicação
- **Dono:** "uma pedra não é uma bancada… 95 opções de materiais… diferentes acabamentos (polido, leathered, honed),
  espessuras, lotes… a mesma pedra em cozinha, banheiro, backsplash, mesa, lareira, cozinha externa… Devemos botar um botão
  onde a pessoa escolhe o ambiente?". Aprovou o plano.
- **Como fica:**
  - **Cadastro:** o item é "Peça pronta" ou "Material".
  - **Dados do material:** família, acabamento, espessura e lote, só o que o cliente informar, mais os ambientes onde ele
    pode ser aplicado (o cliente marca).
  - **Pedido:** botão **"Em qual ambiente?"** com até 3 ambientes, só os permitidos. Sem escolher, o sistema varia o
    ambiente de um vídeo para outro.
  - **"Versatilidade":** com mais de um ambiente, a mesma pedra aparece em cada um no mesmo filme.
- **Os 4 tipos de vídeo do produto ficam** (Hero, Lifestyle, Features & Details, Reveal) e valem para peça e material.
- **Fidelidade de material:** reprova na hora o veio inventado ou repetido, o acabamento errado e a espessura diferente.
- **Ficha "materiais"** (`vertical_playbooks`): famílias, acabamentos e aplicações são dados, não código. Cada aplicação
  tem um ambiente pronto no motor.
- **Depois:** cadastro em lote de catálogo grande; 1º vídeo real de um material (com aprovação).

## 2026-12-11 (20) — Motor do vídeo do produto ligado ao Higgsfield (sem gasto até o dono autorizar)
- **Dono:** aprovou o plano "O que falta no sistema", com o item 1 "ligar o motor do vídeo do produto ao Higgsfield
  de verdade… sem gasto até o dono aprovar o 1º vídeo real".
- **Como fica:** o estado do motor mora no pedido. O agente começa a ficha, avança e registra os portões A/B/C (olhando
  os quadros). **O envio ao Higgsfield só acontece com o botão "Autorizar produção (até US$ 8)" do dono no pedido**, e
  ainda passa pelo livro (teto do dia e total) e fica ligado ao pedido (margem). "Pausar o gasto" para na hora.
- A montagem final ainda é feita pelo agente no estúdio (receita pronta no motor); o avanço é feito pelo agente (sem
  rotina automática nova).

## 2026-12-10 (19) — Margem por vídeo: dólar oficial do dia, vídeos e passeios
- **Dono:** "Pode fazer a margem por vídeo agora"; nas perguntas: **"Dólar oficial do dia"** e **"Vídeos e passeios"**.
- **Como fica:** preço pago (R$) − custo de IA do pedido (US$ × PTAX venda do Banco Central do dia do gasto; fim de
  semana usa o último dia útil; o dono pode corrigir um dia). Dia sem cotação = "sem câmbio", nunca inventado.
- Gasto sem pedido (testes e benchmark) aparece à parte como "Testes sem venda". O passeio entra com o custo do motor do
  tour; a venda do passeio (R$ 97) ainda não existe na tela (P3), então ele aparece como "sem venda" até lá.
- O custo em créditos do app Higgsfield (produção à mão do vídeo da empresa) não é dólar e não entra na conta.

## 2026-12-10 (18) — Teto de US$ 8 por vídeo do produto confirmado; margem por vídeo
- **Dono:** "pode confirmar o limite de $8… A gente está indo pela qualidade" e "a gente já tem um traqueamento de custos
  dentro da plataforma, senão a gente precisa ter, para a gente saber a nossa margem".
- **Teto:** US$ 8 por vídeo do produto (custo esperado US$ 6,10–7,00; o resto cobre 1–2 refações). Teto diário de US$ 15
  e total de US$ 40 continuam.
- **Por que subiu em relação à 1ª conta (~US$ 4–5):** o preço de cada peça não mudou; mudaram as regras de qualidade —
  tomada nunca reaproveitada (10/12 (11)), movimento só no Kling (MiniMax saiu, 10/12 (11)) e 7–9 planos por filme.
- **Margem por vídeo:** hoje o gasto de IA é gravado por chamada (livro do Higgsfield), mas não ligado ao pedido nem
  comparado com o preço. Item novo B12 (plano a aprovar).

## 2026-12-10 (17) — Benchmark fechado e motor do vídeo do produto (F3), em simulação
- **Dono:** "Vamos continuar à frente nossa… no produto em si" e aprovou o plano do F3, que dizia "aprovar este plano =
  o dono aceita o resultado do benchmark e libera o F3".
- **Benchmark (F1.5) fechado:** foto do cenário no Seedream 5.0 Pro edit (US$ 0,108); movimento só no Kling 3.0 Pro
  (US$ 0,72 por 5 s); MiniMax só em quadro parado; Kling O3 por referência reprovado.
- **Motor:** do pedido à entrega, sem pular portão, 2 pedidos ao mesmo tempo, refação no máximo 1 vez por pedido; filme
  reprovado no portão C, alto risco ou teto → segura com o dono. Cenários sem receita ainda ("estúdio claro",
  "industrial", "manter o fundo") seguram sem gastar.
- **Teto por vídeo — depende do dono:** o plano propôs US$ 6, mas a conta real mostrou que um filme de 8 a 9 planos
  custa US$ 6,08 a 7,02 só na 1ª passada (uma tomada por plano, nunca reaproveitada). O código usa **US$ 8 como proposta**
  (cabe 1 refação); o teto diário de US$ 15 continua no livro.
- Nada é enviado ao Higgsfield nesta etapa: o 1º vídeo real ponta a ponta pede aprovação.

## 2026-12-10 (16) — "Antes e Depois" do passeio pelo espaço
- **Dono:** "esse mesmo tipo de vídeo… pro tour virtual… as fotos que o cliente tinha me mandado… cards… espalhados,
  jogados… na tela."
- **Feito:** 2ª peça de exemplo, 34,2 s, sem marca do cliente, sem gasto: as 16 fotos reais caem como cards com contador
  → faixas laranja varrem → o tour de exemplo → "Suas fotos. / Um passeio de cinema.". Receita em
  `agents/diretor-criativo/tour-antes-depois/`; as fotos da casa ficam fora do repositório (objetos pessoais da família).
- **Ajuste do dono:** "acelerar em algumas partes… mas cortar não" → o passeio entra inteiro (46,6 s), só o trecho de
  passagem acelerado 1,6×. Regra para as peças de tour: nunca cortar o passeio.
- **Uso público:** só com a aprovação do dono e a autorização do dono da casa.

## 2026-12-10 (15) — Pasta do Diretor Criativo e a peça "Antes e Depois"

- **Dono:** "crie talvez uma pasta no projeto, diretor criativo… garantir que está certo, na mesma direção que estamos
  indo, do vídeo premium para empresas… vai ser mais um produto para dar exemplos do nosso trabalho… um vídeo do antes e
  depois um vídeo do depois. Preciso que tenha nossa identidade visual, cores e tipografias e um motion design maneiro."
- **O que vale:** pasta `agents/diretor-criativo/` com a direção em vigor resumida, a identidade visual da Sales Boost
  (laranja #FF6D29, fundo #0E0B0A, Bricolage Grotesque + Plus Jakarta Sans, logo "S") e as peças de exemplo. Primeira
  peça: **Antes e Depois** da bancada Manuel Maia (30,5 s, 9:16: abertura → vídeo do cliente → transição laranja → nosso
  filme → fechamento), com o modelo para repetir com outros clientes.
- **Antes de publicar:** aprovação do dono e autorização do cliente; efeitos sonoros entram quando o custo do download for
  conferido.

## 2026-12-10 (14) — Sem música; efeitos sonoros ligados à câmera em todo vídeo; 3 cérebros em todos os tipos

- **Dono:** "eu não quero que você escolha a música em si. A música pode ser colocada pela pessoa depois no Instagram…
  Mas com efeitos sonoros conectados com toda o fluxo da câmera e todo o vídeo em si, a gente precisa ter, mesmo que a
  pessoa bote música depois" · "E pode levar os 3 cérebros para os outros tipos de vídeo também."
- **O que vale:** o vídeo sai **sem música** (o cliente põe a dele no Instagram) e **sempre com efeitos sonoros**: um por
  movimento de câmera (no começo do movimento), impacto leve nos cortes rápidos, realce no hero, fechamento no logo, ar do
  ambiente por baixo; mixagem baixa (efeitos −16 dB, nada acima de −12 dB) para a música caber por cima. Vídeo da empresa:
  swish no texto, pop no ícone. Efeitos do catálogo Epidemic Sound via Higgsfield; a licença vale **por vídeo** (cada
  vídeo baixa os seus; guardamos só os IDs escolhidos). Custo do download a conferir na conta antes do primeiro uso.
- **3 cérebros de etapa nos 4 tipos:** cada tipo tem arco, hero, Criativo/Fotografia/Pós e efeitos próprios (comercial:
  gancho → desejo → ação → prova → oferta → chamada; passeio: chegada → percurso → destaque → saída; empresa: abertura →
  quem somos → o que fazemos → prova → chamada).
- **Substitui:** 10/12 (2) na parte da música, e o "som desenhado, não gerado" de 10/12 (12)/(13).

## 2026-12-10 (13) — Portões, critérios objetivos e custo do som

- **Dono (melhorias à 2.0):** "Bloqueio pré-geração de vídeo… nenhuma tomada de US$ 0,72 arranca sem a foto-base aprovada
  no ângulo e na luz definidos pelo Diretor de Fotografia" · "Regra anti-repetição e duração mínima na montagem" ·
  "Formalizar critérios objetivos no Motion QC e Visual QC… o que reprova automaticamente" · "Fechar os custos pendentes do
  som" · e melhorias na página (portões separados das estações, métrica explicada, prompt identificado, semântica).
- **O que vale:** 3 portões entre as 6 estações — **A** foto-base aprovada (fidelidade, ângulo que saiu de verdade, luz),
  **B** Motion QC (1 − SSIM: total ≥ 0,12, média por 0,5 s ≥ 0,07, janela ≤ 1,45× a média, parada ≤ 0,06), **C** Visual QC
  (grade de 5/3/1 por critério + **reprovação automática**: forma, peça, cor/material, marca/logo, deformação, reflexo
  impossível, texto da IA, brilho de plástico, movimento impossível). Montagem: quadro parado e luz varrendo ≥ 1,8 s, hero
  ≥ 1,8 s, nenhuma tomada 2×, trecho dentro da tomada.
- **Som (pesquisa, sem gasto):** biblioteca licenciada ≈ US$ 0,55–3 por vídeo (Envato ≈ US$ 16,50/mês anual, Epidemic
  Business US$ 30/mês anual, Artlist Pro ≈ US$ 25/mês anual; efeito por IA ≈ centavos). Sites oficiais bloqueados neste
  ambiente: conferir página e licença para trabalho de clientes antes de assinar. Continua sem gerar até o dono escolher.

## 2026-12-10 (12) — Arquitetura 2.0: três cérebros de etapa, duas checagens, som desenhado

- **Dono (avaliação do fluxo):** "vocês estão construindo uma boa máquina de produção, mas precisam transformá-la em um
  verdadeiro estúdio de comerciais" · "separar três cérebros: Creative Director AI… Director of Photography AI…
  Post-Production Director AI… Cada cérebro deve receber informações estruturadas do anterior" · "criaria duas
  avaliações diferentes: Motion QC… Visual QC… Uma não substitui a outra" · faltava design de luz (key/fill/rim), linguagem
  de planos com hero shot, narrativa, color grading e som.
- **Respostas do dono:** "3 etapas para todos (Recomendado)" — o cérebro de cada tipo (01–04) vira o manual do Diretor
  Criativo; "Vídeo do produto primeiro (Recomendado)"; som: "Me explique melhor? Algum preço envolvido?" (em aberto).
- **O que vale:** 6 etapas (pedido → direção criativa → desenvolvimento visual → produção do vídeo → estúdio de pós →
  controle de qualidade). Diretor Criativo entrega conceito, sensação, arco em 4 batidas com **1 hero shot com tempo na
  tela**, look e função de cada plano; Diretor de Fotografia entrega por plano movimento aprovado, lente, **design de luz**,
  composição, foto-base e os 2 pedidos; Pós-Produção entrega ritmo, cortes secos, **uma receita de cor nomeada** para o
  filme todo, símbolo/logo e o **plano de som**. Entrega só com Motion QC ok e Visual QC (média ≥ 4, nada < 3,
  fidelidade 5).
- **Som:** desenhado, não gerado. Opções levadas ao dono: biblioteca licenciada (recomendada; custo da licença a levantar),
  som gerado com o vídeo (≈ US$ 0,11 a mais por tomada no Kling O3, não casa entre cortes) e ambiente/efeitos (preço a
  conferir). Substitui em parte 10/12 (2) ("música fora de foco"): continua sem gerar até o dono decidir.

## 2026-12-10 (11) — Câmera sob controle: cenário livre, câmera só com movimentos aprovados

- **Dono:** "São duas variáveis… os movimentos de câmera diversos e também os possíveis cenários" · "adorei o terceiro
  vídeo, o cenário em si, mas os movimentos de câmera estão horrorosos… A gente precisa garantir, controlar o resultado" ·
  "me mandar como todo o fluxo tá… o fluxo de mandar para o Higgsfield… criar um prompt… a eficiência".
- **Diagnóstico do filme 3:** 5 de 8 tomadas no MiniMax (movimento parado, flutuando ou aos trancos); movimentos novos e
  nunca testados (câmera "decidida", dois movimentos por pedido); fotos-base num ângulo diferente do pedido; cortes de
  0,6 s com tomadas lentas e uma tomada usada 2 vezes.
- **Regra:** o **cenário** varia à vontade (é foto, conferida antes); a **câmera** só usa a **biblioteca de movimentos
  aprovados** (texto exato que funcionou, só Kling 3.0 Pro, foto-base no ângulo certo, um movimento por pedido). A
  "energia" muda a montagem, nunca a velocidade da câmera. Toda tomada passa pela **checagem automática de movimento**
  (calibrada nos 3 filmes: as 12 tomadas dos filmes 1 e 2 passam; 4 das 8 do filme 3 caem). Pedido ao Higgsfield numa
  **receita fixa** (preservação → 1 movimento → lente → luz → não parece IA → proibições).
- **Fluxo explicado ao dono:** página "Fluxo do Vídeo do Produto" (Artifact, privada).

## 2026-12-10 (10) — Sem teste atrás de teste: agora cérebro e estrutura, para todos os tipos

- **Dono:** "a gente não precisa ficar fazendo teste atrás de teste para gastar dinheiro… A gente primeiro vai entender
  como ele funciona e vai indo olhando e melhorando. Precisamos ter um critério próprio nosso… analisar o cérebro de todos
  os agentes… no sentido de não ter vídeos iguais" · "formatos que o cliente escolhe, mas… o vídeo nem sempre sair da
  mesma forma… podem até ficar parecidos, mas eles têm que ficar diferentes… eu não quero ser uma tecnologia que gera os
  mesmos vídeos."
- **Regra:** o 3º filme da bancada (banheiro à noite) é o último teste pago por enquanto. Gerar vídeo de teste só com um
  motivo claro e aprovação; o aprendizado vem do que já sabemos do Higgsfield.
- **Estrutura:** **formato = o cliente escolhe** (tipo, duração, onde aparece) e fica fixo; **direção = o sistema escolhe**
  (abordagem, look, planos) e muda a cada vídeo, com memória por cliente e produto; "outra versão" = outra direção.
- **Próximo:** revisão sem gasto dos 4 cérebros (produto, empresa, comercial, espaço): o que sai sempre igual, o que pode
  variar e o critério próprio de "parecido demais" de cada um. Resumo ao dono antes de mudar.

## 2026-12-10 (9) — Variedade de verdade: muda o "mundo" do filme, não só os planos

- **Dono (ao ver os 2 filmes da bancada):** "achei que os vídeos ficaram muito parecidos ainda e que as cenas ainda são
  parecidas, o movimento da câmera" · "Pode sim, porque está tão caro?" · escolheu **banheiro à noite** e **custo misto**
  para o 3º filme ("Eu queria fazer no estilo do banheiro só que diferente (então não quero estúdio escuro no teste agora)").
- **Por quê:** o diretor de variedade de 10/12 (7) só variava a lista de planos; os 2 filmes usavam o mesmo banheiro, a
  mesma luz, a mesma câmera lenta, 1,8 s por plano e 3 tomadas reaproveitadas.
- **O que muda:** cada filme tem um **look** de 6 dimensões — cenário, luz, lente (grande-angular/normal/teleobjetiva),
  energia da câmera (calma/decidida), ritmo (constante/acelerando/pulsado, dentro do critério de corte) e cor. O filme
  novo muda **pelo menos 4 das 6** em relação aos 3 últimos filmes do mesmo produto, divide no máximo 25% dos planos com
  eles (50% com os antigos) e **nunca reaproveita tomada gerada**. Cenário novo "banheiro à noite" no prompt-mestre.
- **Custo (explicado ao dono):** Kling 3.0 Pro = US$ 0,72 por tomada de 5 s (≈ R$ 30 por filme de 7 tomadas, ~6% do preço
  de R$ 490). **Misto:** Kling Pro só nos planos de destaque; MiniMax H3 (US$ 0,30 por tomada) nos simples.

## 2026-12-10 (8) — Dois logos por conta: símbolo no canto, logo completo no fim

- **Dono:** "a gente vai ter dois tipos diferentes de logo. O logo do canto inferior direito, que é só realmente o desenho,
  e no fim do vídeo o logo com escritas possivelmente. E se não tiver escrita, tranquilo." · ao ver a proposta: "Sim,
  pode registrar sim, gostei."
- **Regra (vale depois dos testes, junto com a 10/12 (6)):**
  - no cadastro, dois envios opcionais: **Símbolo** (só o desenho) e **Logo completo**;
  - veio só o logo completo: o sistema separa o símbolo e o cliente confirma com um clique;
  - logo só de escrita (sem desenho): **nada no canto** (escrita pequena fica ilegível), logo só no fim;
  - logo só de desenho: o mesmo desenho no canto e, maior, no fim;
  - fundo sempre removido pelo estúdio; no canto, sombra leve para ler em cena clara ou escura.

## 2026-12-10 (7) — Diferenciação: vídeo que não parece IA e nunca dois vídeos iguais

- **Dono:** "A nossa diferenciação vai ser o seguinte: vídeos que não parecem ser AI e vídeos que são variados sobre o
  mesmo produto com approaches diferentes. Então a gente não pode fazer vídeos iguais."
- **Por quê:** o filme da bancada foi dirigido à mão pelo agente; o código só conferia o critério de edição, não variava a
  abordagem. Sem isso, um motor repetiria o mesmo filme.
- **O que muda:** o Showcase ganha um **diretor de variedade**: 6 abordagens (Revelação, Material, Ritual de uso,
  Arquitetura, Luz do dia, Ambiente), catálogo de planos e memória dos filmes anteriores do mesmo produto/conta (abordagem
  diferente da última, abertura diferente das 3 últimas, no máximo 40% dos planos em comum), e o checklist **"não pode
  parecer IA"** na checagem (física de câmera real, nada se deforma, lente e luz reais, imperfeições reais, produto da
  foto real). O mesmo vale depois para Comercial, Tour e vídeo da empresa.

## 2026-12-10 (6) — Logo do cliente no fechamento do filme (por agora, só no teste)

- **Dono:** "por agora eu quero que somente por agora você pegue o logo que eu te mande e inclua no vídeo da pia com as
  cubas… Pra fechar o filme com a marca dele. RETIRE O FUNDO DO LOGO" · "quando tudo for testado… uma vez que um logo for
  uploadado numa conta, esse logo deve aparecer em todos os vídeos."
- **Agora:** o logo da Manuel Maia (cliente da bancada) foi recortado sem fundo e entra só no filme de teste da bancada,
  no plano final (painel claro sobre o banheiro, logo aparece e o filme escurece). Não vai a outra peça nem à conta A3.
- **Regra futura (depois dos testes):** o logo enviado numa conta aparece no fechamento de **todos** os vídeos dela,
  colocado pelo nosso estúdio (a IA nunca desenha o logo), sem fundo. Ainda não está no código.
- **Complemento (dono, 10/12):** "ainda durante o vídeo precisamos adicionar o logo pequeno na direita inferior". O logo
  fica pequeno no canto direito de baixo durante o filme, sobre um fundo claro arredondado (assim é legível em cena clara
  ou escura), e sai quando entra o logo grande do fechamento. Vale para o teste agora e para a regra futura.
- **Ajuste (dono, 10/12):** "Eu prefiro somente o símbolo MM no canto inferior direito… no final, quando aparecer todo o
  logo, pode aparecer o escrito… não precisa botar o fundo branco". No canto vai **só o símbolo** da marca, sem fundo,
  com uma sombra leve para ler em cena clara ou escura; o logo completo (com o nome) só no fechamento. Substitui o fundo
  claro do complemento acima.

## 2026-12-10 (5) — Cérebro 04 aceito por enquanto; bancada como exemplo; site com os 4 vídeos
- **Dono:** "1 por enquanto sim 2 sim 3 sim".
- **Vale:**
  - **Cérebro 04:** o texto do agente fica valendo por enquanto e aparece no Fluxo como "aceito por enquanto".
  - **Exemplo do produto:** o filme v3 da bancada é o exemplo do "Vídeo do seu produto" em "Gerar meus vídeos", **só dentro
    da plataforma**.
  - **Site público:**
    - mostra os 4 vídeos com o nome simples e o técnico;
    - o botão vira "Pedir meu vídeo";
    - os pacotes mostram 30/60/90 s (empresa, produto e comercial) e o passeio pelo espaço a R$ 97.
- **Não entra:** o exemplo da bancada no site público, porque é produto de cliente.

## 2026-12-10 (4) — Nomes simples + técnico, linha Comercial e HDR
- **Dono:** "adicionar um novo tipo de geração de vídeo, que vai ser o comercial" · "o melhor nome para descrever de forma
  mais simples… o nome principal, e embaixo o nome mais técnico". Escolhas: "Os da minha tabela" · Comercial = "Anúncio para
  vender" com "Mesmo preço do vídeo da empresa" · HDR em "Tour e Showcase". Perguntou o nome da tecnologia "que faz a foto com
  luz do sol… um vidro que tem um sol e tem reflexo": é **HDR** (High Dynamic Range).
- **Vale:**
  - **Nomes** (o simples em cima, o técnico embaixo):

    | Nome simples | Nome técnico |
    |---|---|
    | Vídeo da sua empresa | Motion Graphics |
    | Vídeo do seu produto | Product Showcase · HDR |
    | Comercial | Anúncio cinematográfico |
    | Passeio pelo seu espaço | Tour virtual · HDR |

    O tipo antigo "Apresentação comercial" virou "Apresentação para propostas".
  - **Comercial:** nova linha com 3 tipos (anúncio de produto ou serviço, de oferta, da marca), nos pacotes de 30/60/90 s pelo
    mesmo preço.
    - É feito das fotos reais do cliente, com direção de cinema e corte seco.
    - Não usa atores nem rostos criados pela IA.
    - Tem o Cérebro 04, escrito pelo agente como **rascunho para o dono revisar**.
  - **HDR:** padrão nos pedidos de imagem do Showcase e na luz do Tour (janela, sol e reflexo no vidro visíveis, sem estourar
    nem escurecer).
  - **Exemplos em "Gerar meus vídeos":** tocam sozinhos, sem som e em loop; os controles ficam só dentro do vídeo de verdade.
    O dono disse que já tinha pedido isso; não estava registrado.
- **Não vale:** chamar o tour de "imagens com drone", porque prometeria vista aérea que não fazemos.
- **Fica para depois:** o site público com os nomes novos; exemplo em vídeo para o Showcase e o Comercial.

## 2026-12-10 (3) — Pergunta "Onde o seu produto aparece?" no Product Showcase
- **Dono:** "pode colocar a pergunta no formulário do Showcase".
- **Vale:**
  - no pedido de Hero, Features & Details e Reveal, a pergunta tem estas opções: "Deixe com a gente" (recomendado, já
    marcado), ambiente de uso, estúdio claro, estúdio escuro, showroom industrial ou manter o fundo da foto;
  - há também um campo opcional para descrever o ambiente;
  - o Lifestyle continua com a pergunta própria ("Onde o produto aparece aplicado?");
  - "Deixe com a gente" = o Cérebro 01 escolhe o cenário pelo tipo de produto;
  - o produto nunca muda, só o fundo.
- **Motivo:** quem gera sozinho pelo site não precisa entender de direção, mas pode escolher se quiser.

## 2026-12-10 (2) — Filme v3 como referência de direção; música fora de foco
- **Dono:** "Gostei muito do vídeo, eu não quero aprovar para não dizer que é desse jeito é o melhor… mas eu gostei da forma
  como foi tocado e direcionado… nessa mesma perspectiva, não igual, idêntico… para os outros vídeos… Por enquanto vamos
  deixar assim." · Música: "não acho que a gente precisa se preocupar com isso." · Logo do cliente: manda depois.
- **Vale:** o filme v3 da bancada é a **referência de direção** dos próximos Showcases (ritmo, cortes secos, variedade de
  planos), não um modelo a copiar e não um "aprovado final". Música fica fora de foco por enquanto (filmes sem trilha).
- **Pendente:** logo do cliente da bancada para o fechamento.

## 2026-12-10 — Cortes secos, mais direções e critério mais alto no Cérebro 01
- **Dono:** "os cortes… devem ser secos e não transicionais… Tipo corte… Plum." · "devem ter mais direções. Senão não tem
  motivo de uma pessoa pagar um preço mais caro por um vídeo. A gente tem que fazer esse vídeo merecer." · "E também o
  critério melhorar… do agente da Product Showcase."
- **Adendo ao Cérebro 01** (o texto do dono não muda; o adendo fica em `showcaseEdit.ts` e no card do Fluxo):
  - corte seco entre os planos; escurecer só no começo e no fim;
  - 7 a 9 planos em ~15 s, cada um com até 2,5 s (o último até 3 s, para o logo);
  - pelo menos 4 escalas, 3 ângulos e 4 movimentos, sem plano repetido;
  - pelo menos 2 planos que o celular não faz;
  - cortes numa grade de 100 BPM.

  Filme que não cumpre é reprovado na checagem de direção.
- **Feito:** o filme v3 da bancada (14,6 s, 7 planos) passou na lista. Ele usa 3 ângulos novos gerados com fidelidade
  (de cima, rente à borda, 3/4).
- **Motivo:** o vídeo pago precisa ter direção que o cliente não consegue fazer sozinho.

## 2026-12-09 (12) — Um cérebro para cada tipo de vídeo
- **Dono:** "eu preciso que você crie um cérebro para cada um dos tipos de vídeo… numa apresentação… um cérebro de um
  profissional de motion design. E assim, a gente vai conseguir ter um critério muito mais elevado." Colou o texto "SALES BOOST
  — PRODUCTION ENGINE · THREE CREATIVE INTELLIGENCE SYSTEMS" (cérebros 01 Showcase, 02 Apresentação, 03 Tour + diretiva
  universal) e pediu que entre "no mesmo lugar onde já temos o fluxo" e que "as melhores informações que já tínhamos se
  mantêm, as que não precisam a gente tira".
- **Feito:**
  - os 3 cérebros e a diretiva entram, palavra por palavra, em `brains.ts`;
  - a aba Fluxo mostra o cérebro no topo de cada tipo;
  - o agente segue o cérebro do tipo no storyboard e na checagem;
  - as receitas perderam o Higgsedit e os créditos, que estavam desatualizados, e o Showcase ganhou os 2 passos do teste
    e o custo em dólar.

  Receitas, blueprint, notas, direções, aprendizados e biblioteca continuam.
- **Depois (pedido do dono):** o Cérebro 01 avaliou os 2 filmes da bancada.
  - Fidelidade 5/5, direção 3/5: ainda não entregaria.
  - 6 lições ficaram no Fluxo esperando a confirmação do dono.
- **Motivo:** critério de direção mais alto e igual em todos os vídeos do mesmo tipo.

## 2026-12-09 (11) — Prompt-mestre do Showcase; produção em 2 passos; filme de ~15 s com 4 movimentos
- **Dono:** colou o prompt-mestre "SALES BOOST — CINEMATIC PRODUCT SHOWCASE" (7 partes: preservação absoluta do produto,
  troca do fundo, câmera A–F, luz, movimento, qualidade, proibições; "CINEMATIC BEAUTY WITH ABSOLUTE PRODUCT FIDELITY").
  Escolheu **banheiro de luxo** e **estúdio escuro**; câmera: "todos e o video deve ser de uns 15 segundos".
- **Adotado:** o texto do dono vive em `showcasePrompt.ts` (foto: partes 1, 2, 4 e 7; movimento: 1, 3, 5 e 7; versão curta para
  modelos com limite).
- **Produção em 2 passos** (achado da rodada 1: vídeo não troca o fundo; o modelo que troca muda o produto): 1) IA de imagem
  troca o fundo → checagem de fidelidade na foto (barata); 2) só a foto aprovada vira vídeo. O macro sai de um recorte da
  própria foto aprovada.
- **Resultado (09/12):** Seedream 5.0 Pro passou nos 2 cenários; Kling Image 4.0 mudou o ângulo e tirou a lateral (reprovado);
  Qwen exige reescrever o prompt sozinho (não usado). As 10 tomadas (MiniMax H3 e Kling 3.0 Pro) mantiveram a bancada.
  2 filmes de 14,5 s montados no nosso estúdio, sem narração. Gasto total do benchmark: US$ 5,88 de 40.

## 2026-12-09 (10) — Só a A3 fica; testes na A3; fazer muito com pouco
- **Palavras do dono:** "por agora eu quero que voce exclua todas as outras e que tenhamos somente a a3 imoveis, e entao
  facamos os testes dentro dela". Sobre a Liga dos Sonhos: "Eu apago a Liga também". Sobre as outras 6: "Sim, apagar as 6".
  Sobre o produto e os testes aparecerem para a A3: "Pode aparecer".
- **Feito (09/12):** apagadas Liga dos Sonhos, Sales Boost, Tespon, Ana Souza, Teste Zero Imóveis, Tim Reyes Realtor e
  "TESTE (agente)", com os logins delas (login de dono/admin nunca é apagado). Antes, cópia da linha de cada empresa e dos
  produtos em `deleted_companies_backup` (só o servidor lê). Fotos e vídeos guardados no storage **não** têm cópia.
- **Substitui:** "Liga dos Sonhos: nunca tocar, nem ler" (13/11); "testes na Tespon" (09/12 (8)); as condições de teste na
  A3 de 28/11 que escondiam a peça de teste dela. Fica: nada é enviado à A3 nem aos clientes dela.
- **Lista de clientes:** a aba **Clientes** volta ao painel do dono (lista, ficha e exclusão), pedido do dono ("onde eu
  encontro a lista dos meus clientes e cadastros?").
- **Fazer muito com pouco:** "esse video foi mandado por um cliente, entao devemos conseguimos fazer muito com pouco as
  vezes". O produto do benchmark é o material real de um cliente (vídeo comprimido 464x832 + 1 foto); o sistema precisa
  render com esse tipo de entrada, e o benchmark mede isso em vez de pedir material melhor.
- **Motivo:** contas paradas geram custo e confusão; um cliente real dá os testes mais úteis.
- **Depois (dono: "sim para tudo"):** apagados também os arquivos das contas apagadas (649: 625 fotos e 24 vídeos;
  conferido 0 restante). Criada a **senha interna** do benchmark: a função `bench-higgsfield` só abre para quem mostra a
  senha; o banco guarda só a impressão digital dela (`bench_access`); desligar = desativar a linha. A bancada do cliente foi
  cadastrada nos Produtos da A3 (1 foto + 4 quadros do vídeo; o vídeo original guardado como referência de fidelidade).

## 2026-12-09 (9) — Orçamento da API aprovado; benchmark adaptativo; fidelidade eliminatória

**O dono disse:**
- "Orçamento aprovado: US$ 15/dia e US$ 40 acumulados";
- "os US$ 40 são um teto, não uma meta de consumo";
- "Um vídeo cinematográfico que modifica o produto não pode ser considerado vencedor".

**Decidido:**
- **Tetos da API do Higgsfield:** US$ 15 por dia e US$ 40 no total, gravados no banco. Nenhuma ultrapassagem automática.
- **Benchmark (F1.5):**
  - adaptativo: para quando a evidência basta, sem obrigação de gerar 12 clipes;
  - preço exato consultado antes de cada geração, com reserva aceita no banco;
  - no máximo 2 gerações ao mesmo tempo.
- **Avaliação:** a **qualidade visual** e a **fidelidade comercial** têm notas separadas.
  - A fidelidade avalia identidade, geometria, materiais, cores, detalhes e contexto (+ marca quando houver logo).
  - **Só vence quem passa na fidelidade.**
- **Áudio:** a API não tem modelo só de música ou de efeitos. O caminho do som fica para depois do benchmark.
- **F3 (motor):** só depois do relatório do benchmark e da decisão do dono.
- **Referências (09/12):** o dono aprovou as 40 propostas: "pode aprovar todas as novidades que você botou no fluxo das referências". O produto do benchmark pode vir de um **vídeo** do dono; os quadros mais nítidos de cada ângulo viram as fotos do cadastro.

## 2026-12-09 (8) — Production Engine: Higgsfield (API) no visual, nosso estúdio na pós; testes na Tespon; sem cadeado

**Contexto:** o dono recarregou a conta de **API** do Higgsfield (cobrança separada do app, saldo em dólares). Depois de três
rodadas de revisão (dele com o ChatGPT), aprovou a arquitetura.

**O dono disse:**
- "tudo deve ser testado na conta principal que é a tespon";
- "no dashboard do owner não existe mais esse negócio de cadeado. Eu consigo deletar qualquer conta que eu quiser" →
  "Tirar o cadeado de todas" (confirmado depois de ver a regra 2);
- "Higgsfield visual, estúdio finaliza";
- "não autorizar o F3 antes de concluir o benchmark".

**Decidido:**
- **Arquitetura em 4 blocos:**
  1. Creative Intelligence: briefing → preparação dos materiais → identidade do produto → direção criativa → blueprint;
  2. AI Production Engine (Higgsfield API): escolha do modelo → geração → avaliação → seleção do take;
  3. Post-production Studio (nosso ffmpeg + `render-format`): montagem, motion graphics, tipografia, som e cor;
  4. Quality Assurance: fidelidade, continuidade, qualidade comercial e aprovação final.
  - **Substitui o "Higgsedit no centro" de 07/12.** A IA continua sem escrever texto ou logo (regra 4).
- **Regras:**
  1. não existe modelo universal;
  2. nada é gerado sem orçamento, inclusive as novas tentativas;
  3. beleza não basta para aprovar;
  4. nada é montado sem escolher o take;
  5. não se troca qualidade por economia sem o dono;
  6. 3 takes por cena é o padrão, não o teto: se nenhum passa, para e pede autorização, sem escolher "o menos ruim";
  7. a IA não é a autoridade final sobre fidelidade: comparação com as fotos + continuidade + revisão humana.
- **Ordem:** F0 (decisões e segurança) → F1 (investigação da API) → F2 (referências) → **F1.5 (benchmark por função: hero,
  detalhe, sequência e transição; 3 candidatos, mesmos insumos)** → F3 (motor, só depois do benchmark) → F4 tour,
  F5 Showcase, F6 apresentação.
- **Testes:** na Tespon.
- **Orçamento:** 250 créditos com teto de 100 por dia, convertidos para dólar da API depois do F1.
  - O controle fica no servidor: reserva atômica com ID único, job do provedor único (não cobra duas vezes), estimado ×
    cobrado separados, e "aceito" ≠ "concluído" (a reserva conta até a conciliação).
  - Os tetos ficam em **0 até o dono aprovar os valores em dólar**.
- **Cadeado:** o dono exclui qualquer empresa. Só o login de dono/admin não é apagado. Empresa com assinatura no Stripe
  gera um aviso para cancelar a cobrança lá. O agente segue sem ler nem tocar a Liga dos Sonhos.
- **Em aberto (depois dos testes):** a revisão humana final contraria a entrega automática de 09/12 (3).
  - Durante os testes, o dono revê tudo.
  - A decisão volta a ele com os resultados.

**Motivo:** o objetivo é um vídeo que pareça feito por um estúdio de publicidade e seja fiel ao produto real. As decisões
se baseiam em evidência (benchmark), não em suposição sobre a API.

## 2026-12-09 (7) — Produção v2: direção de arte, blueprint, som sem narração, checagem criativa

**Contexto:** o dono levou o fluxo dos 3 vídeos ao ChatGPT. Diagnóstico: o fluxo gera um vídeo *correto*, ainda não um
vídeo *dirigido, cinematográfico e premium*. A proposta é sair do "prompt por cena" para "direção de arte → sistema visual
→ cenas". Ela tem seis peças: direções visuais, biblioteca de referências, Production Blueprint, prompts de cinematografia
por cena, checagem criativa com nota e som como camada.

**O dono disse:**
- "a direção, no final das contas, que esse prompt dá é muito bom";
- "a única coisa que eu não sei se eu quero ter é a narração em si";
- "a gente dar ênfase nos sounds em si, na música… but no one narrating".

**Respostas do dono:**
- "Tirar narração de vez";
- direção visual: "Sistema escolhe";
- referências: "Agente propõe, você aprova";
- entrega sozinho com "Média 4 e nada abaixo de 3".

**Decidido:**
- **Sem narração em nenhum vídeo.**
  - O som é música + ambiente + efeitos do material ou mecânicos + transições, e "o áudio reforça a imagem, não compete".
  - A pergunta "Narração" sai do briefing e entra "Sons que combinam com o seu negócio" (opcional).
  - A "Legenda na tela" sai junto, porque só existia para a narração. Substitui essas duas perguntas de 09/12 (2).
- **Direção visual:** são 8 direções. O sistema escolhe e justifica, e o cliente não vê.
- **Referências:** o agente propõe links públicos (inspiração, sem gasto) e o dono aprova no Fluxo.
- **Production Blueprint:** substitui o storyboard simples e é validado automaticamente antes de gerar. Continua sem
  aprovação humana (09/12 (3)).
- **Checagem criativa:** 8 critérios de 1 a 5.
  - Entrega sozinho com média ≥ 4 e nenhum critério abaixo de 3.
  - Abaixo disso, refaz só as cenas fracas dentro do teto. Se ainda não passar, segura e avisa o dono.
  - Cena de alto risco (produto girando, modelo 3D) sempre vai para o dono.
- **Tour:** prompt em 7 partes (preservação, plano, câmera, movimento, luz, tratamento, restrições) e mais tipos de plano.
- **Product Showcase:** 3 níveis (preso às fotos · reconstrução por várias vistas · CAD do fabricante), mapa de fotos por
  cena e giro só dentro das vistas que existem.

**Motivo:** o resultado tem que parecer dirigido, não gerado por IA; a vantagem da Sales Boost é o sistema criativo em
volta do Higgsfield.

## 2026-12-09 (6) — Biblioteca dentro do Fluxo; aprendizado dos testes; documentos alinhados

**O dono disse:**
- "a tab biblioteca que temos no dashboard do Owner talvez deva entrar em cada um dos tipos de vídeos dentro de fluxo";
- "a gente precisa atualizar os documentos da empresa nessa direção. Mas antes de atualizar, a gente precisa analisar se elas já estão nesse direcionamento";
- "preciso que a gente tenha inteligência suficiente de analisar os testes e ver o que a gente acertou, o que a gente errou, e que esse aprendizado vá aparecendo no fluxo".

**Respostas do dono:** "Sim, dentro do Fluxo"; aprendizado vira regra quando "Você confirma".

**Decidido:**
- **Biblioteca no Fluxo:** cada família de vídeo tem a sua biblioteca. Apresentação = os motions atuais. Product
  Showcase = movimentos de produto. Tour = movimentos de câmera e passagens. Itens novos entram como lista "a criar",
  sem gastar crédito. A aba Biblioteca sai do menu e fica guardada no código.
- **Aprendizado dos testes:** cada teste registra o pedido, o resultado, o custo e a análise do agente. O agente
  **propõe** o aprendizado (acertou/errou); vira **regra da receita** só quando o dono confirma.
- **Documentos:** a análise mostrou SALES-BOOST, PRODUCT, ROADMAP e LEARNING ainda no produto imobiliário (só com notas
  por cima). Foram reescritos para a direção atual; o texto antigo foi para `docs/historico/`. O site ainda fala só do
  vídeo de apresentação (pendência).

**Motivo:** uma tela por tipo de vídeo (receita, biblioteca, aprendizados) e controle do resultado teste a teste.

## 2026-12-09 (5) — Aba "Fluxo" no painel do dono; cartões do "Gerar" iguais e com exemplo

**O dono disse:**
- "no dashboard do owner, eu preciso que você crie uma tab que se chama fluxo… o nome de cada tipo de vídeo… com o tipo de estrutura que eles usam… não vai estar exposto para o cliente";
- no vídeo de produto, "o produto sendo o centro", com "inteligência 3D do produto" que mantenha "o volume, a consistência";
- "No tour virtual, o produto em si é a experiência";
- no "Criar": "botar os quadradinhos de uma forma mais proporcional, igual… botar vídeos já demonstrativos antes da pessoa clicar em gerar vídeo".

**Decidido:**
- **Aba "Fluxo"** (só o dono vê): três famílias (apresentação, Product Showcase, tour). Cada uma mostra o centro do vídeo,
  o que precisa antes de gerar, as etapas, o que sempre e nunca acontece, a checagem automática, o que fazer quando
  falha e o custo. Cada tipo mostra a sua estrutura de cenas.
- **Product Showcase:** o produto é o mesmo objeto em todas as cenas (volume, proporção, cor, veio, acabamento, escala).
  Cada cena parte de uma foto real. Quando preciso, testar um modelo 3D feito das fotos.
- **Tour:** o centro é a experiência do espaço, só com fotos reais e ligações reais.
- **"Gerar meus vídeos":** os três cartões têm o mesmo tamanho, e cada um mostra um vídeo de exemplo. Apresentação usa o
  vídeo da Sales Boost; tour usa o tour da Tespon (exemplo público autorizado em 20/11); Product Showcase mostra
  "Exemplo em breve" até haver um.

**Motivo:** o storyboard automático e a checagem seguem uma receita escrita por tipo; o cliente vê o resultado antes de pedir.

## 2026-12-09 (4) — Aba Produtos; cada geração escolhe só o que é dela

**O dono disse:** "devemos criar a tab de produtos… quando a gente clica em gerar o vídeo dos produtos, só vai aparecer
o produto para a gente escolher. E clicar no tour virtual… só vai aparecer os espaços. A apresentação de empresa… não vai
ter ninguém". Resposta: "Sim, nessa ordem".

**Decidido:**
- **Aba Produtos:** o cliente cadastra cada produto uma vez, com nome, descrição, especificações reais e no mínimo 3 fotos
  reais (frente, detalhe, uso).
- **Na hora de gerar:**
  - o Product Showcase mostra só os produtos para escolher; nome, fotos e especificações vêm do cadastro, e o servidor confere;
  - o tour mostra só os espaços;
  - a apresentação usa só a ficha.
- **Próximo:** a "receita" de cada tipo de vídeo (cenas, recursos, regras e checagem), com o mesmo controle do tour.

## 2026-12-09 (3) — Geração e entrega automáticas com checagem; ficha curta + perguntas por vídeo

**O dono disse:**
- "a gente não vai mais precisar ter a tab produção no dashboard do owner. A gente vai confiar que o produto seja gerado e entregue na hora";
- "eu pessoalmente acho que é melhor ter algumas perguntas antes de gerar cada vídeo";
- "o logo da empresa deve sempre ter o fundo removido".

**Respostas do dono:** "Automático + checagem"; "Sim, pode construir"; "Teto por vídeo + por dia".

**Decidido** (substitui em 09/12 a regra de 07/12 "aprovação humana só no storyboard e no vídeo final"):
- **Produção:**
  - o vídeo é gerado e **entregue ao cliente sem aprovação do dono**;
  - uma **checagem automática** (texto letra por letra, logo, quadro preto ou congelado) segura só o vídeo com problema e avisa o dono;
  - **teto por vídeo** (1,5× a estimativa) e **teto por dia**: passou, para e avisa.
- **Painel do dono:** a aba Produção sai do menu e fica guardada no código.
- **Ficha da empresa curta** (3 etapas, 12 perguntas): nome, segmento, cidade, idioma, site, Instagram, o que vende (numa frase),
  cliente ideal, diferenciais, logo, cores e contato.
- **Perguntas por vídeo**, antes de gerar: este vídeo (tipo, objetivo, chamada), conteúdo opcional e som e estilo.
- **Painel do cliente:** "Criar" vira **"Gerar meus vídeos"**.
- **Logo:** sempre com o **fundo removido** (automático na produção).

**Motivo:** entrega rápida sem depender do dono; menos perguntas para o cliente; controle pela estrutura e pela checagem.

## 2026-12-09 (2) — Logo no canto de todo vídeo e perguntas de som e estilo

**O dono perguntou** se a ficha tem o necessário e se todo vídeo terá "a logo da empresa pequena no canto inferior
direito".

**O dono respondeu:**
- logo no canto: "**Sim, mas o cliente pode desligar**";
- perguntas novas: "Música e narração, Vídeo de referência, O que evitar, Legenda na tela".

**Decidido:**
- **Logo:** obrigatório na ficha da empresa. Por padrão, todo vídeo leva o logo pequeno no canto inferior direito (some na
  abertura e no final), e o cliente pode desligar.
- **Briefing do vídeo:** ganha a etapa "Som, estilo e marca":
  - música e narração, obrigatórias;
  - legenda (padrão: sim), vídeo de referência e o que evitar, opcionais.

**Motivo:** a marca vai junto quando o vídeo é repostado, e a equipe não precisa adivinhar música, voz e estilo, o que
evita refação.

**Detalhe:** [MOTION §7b2](MOTION.md).

## 2026-12-09 — Product Showcase (4 tipos) e tour imersivo

**O dono disse:** "adicione mais um formato de vídeo… Product Showcase… Hero Product Film… Lifestyle Product Film…
Features and Details… [revelação] de um novo lançamento… português e inglês". E sobre o tour: "Virtual Tour 360… e o outro
Virtual Tour, que é um vídeo".

**Respostas do dono:**
- o 4º tipo chama **Product Reveal**;
- o Showcase usa **os mesmos pacotes** do vídeo (o preço fica por último);
- o tour imersivo segue a opção **"Interativo + 360 opcional"**.

**Decidido:**
- **Product Showcase:** nova linha de vídeo com 4 tipos (Hero Product Film, Lifestyle Product Film, Features & Details,
  Product Reveal), em PT e EN.
  - O produto vem sempre das fotos reais do cliente, com no mínimo 3.
  - No Lifestyle, só o ambiente em volta pode ser criado.
  - Detalhe em [MOTION §7c](MOTION.md).
- **Tour imersivo:**
  - fotos normais **não** viram 360 sem a IA inventar o ambiente (fere a regra 4), e o Higgsfield não tem 360;
  - por isso o tour **interativo** é navegável com as fotos normais, com setas só onde há ligação real;
  - quem enviar foto 360 de um ambiente ganha o giro completo nele;
  - o 3D a partir de vídeo fica para um teste futuro, com verba.
- **Preço:** o do tour interativo é definido por último.

## 2026-12-08 (3) — Tour longo sai em partes; produção cena a cena

**O dono disse:** "Pode construir, e divide em partes como você recomendou."

**Decidido:**
- **Um roteiro para o espaço inteiro.** Passou de 1 minuto, o sistema divide sozinho em partes de até ~50 s, separadas
  pela área (social, íntima, lazer). Isso mantém a regra de 20/11 (D3).
- **A caminhada entre partes não é gerada** (vira corte).
- **Produção cena a cena** pelo motor de tour que já existe:
  - sem cron novo;
  - "Produzir" e "Refazer cena" no painel do dono;
  - teto de gasto por tour;
  - cena que falha não é refeita sozinha (11/11).

**Motivo:** vídeos de até ~50 s são o formato que se assiste e se posta. Tours de 2 minutos num vídeo só cansam e
custam mais para refazer.

**Detalhe:** [TOUR-INTAKE §5](TOUR-INTAKE.md).

## 2026-12-08 (2) — Preço por último

**O dono disse:** "Preço vai ser a última coisa a ser definida… pode juntar o PR."

**Decidido:**
- Os preços que faltam ("um ambiente", "passagem", "abertura com vista") ficam para o fim. Não travam nenhum trabalho e
  saem da lista do que se cobra do dono até lá.
- O PR #294 foi aprovado para juntar.

## 2026-12-08 — Tour virtual: coleta estruturada antes de gerar

**O dono disse:** "Considere este prompt para o tour virtual… analise como está atualmente… entenda a melhor forma e
implemente… para que garantamos que o fluxo do tour virtual esteja ultramente eficiente". O prompt é a especificação "AI
Virtual Property Tour Intake System".

**Decidido:**
- **Coleta guiada antes de gastar:** visão geral, ambientes, ligações físicas, fotos por ambiente, sequência e estilo, revisão.
- **A ordem do vídeo é guardada separada da ligação física.** Caminhada só onde o **cliente informou** uma passagem real;
  troca de andar só por escada ou elevador; o resto é corte declarado.
- **A ligação sugerida por IA ou planta só vale depois que o cliente confirma.** Isso segue a regra de 19/11: "melhor deixar
  desconhecida do que criar uma conexão errada". A informação do cliente conta como fato; a proximidade, não.
- **Validação antes do Higgsfield:** o que impede gerar, avisos e sugestões. A nota nunca compensa um bloqueio.
- **Roteiro cena a cena:** separa fato, inferido, faltando e preferência. Nada é inventado: porta, janela, piso, cor,
  móvel, vista.
- **Escopo:** vale para qualquer espaço físico (07/12 (3)); campos de imóvel só aparecem quando cabem. Não é vendido como 3D/360°.

**Motivo:** o motor antigo deduzia tudo das fotos e gerava passagens não confirmadas. A coleta reduz falha e gasto.

**Fases:**
- **T1 e T2:** coleta e assistente, no ar ([#298](https://github.com/luansoaresribeiro/sales-boost/pull/298)).
- **T3:** pagamento e geração. Gasta, então espera verba.
- **T4:** IA para tipo de ambiente e planta. Paga, então espera teto.
- **T5:** inglês.

**Detalhe:** [TOUR-INTAKE.md](TOUR-INTAKE.md).

## 2026-12-07 (3) — Plataforma: formulário único da empresa + "o que criar" (vídeo de apresentação e tour virtual) + Espaços + guia

**O dono disse:** "ao invés de deixar um pré-formulário para depois ser aprovado, para depois ir para um formulário… eu
quero que a gente faça só um formulário direto… sobre a empresa, os objetivos da empresa… e no futuro… esse formulário
deve ser melhorado"; "dentro da plataforma ele vai conseguir escolher o que ele quer criar… vídeo de apresentação… e o
fluxo do tour virtual… pegue somente esse fluxo do tour virtual… que está no código guardado"; "dentro do dashboard… uma
área… espaços… a pessoa cadastra o espaço… pegar isso do código antigo"; "desde que ela cadastre e entre na plataforma,
que ela seja guiada… escurecida… e clarear onde ela tem que tocar". Respostas: tour para **qualquer espaço físico**;
formas: tour completo, um ambiente, passagem entre dois ambientes, abertura com a vista + mobiliar vazio; **preço do tour
liberado: tour completo R$ 97, mobiliar R$ 19 por ambiente**; perguntas do vídeo (duração, tipo, chamada) **na hora de
criar**. "Pode seguir!"

**Decidido:**
- **Cadastro = formulário único da empresa** (o que faz, objetivos, público, diferenciais, marca, materiais): vira a
  **ficha da empresa**, base de todos os produtos; cresce quando entrarem recursos novos. Substitui o "cadastro curto +
  briefing do vídeo" de 06/12 (2) (pedidos antigos aproveitados, nada apagado).
- **"O que você quer criar?"** dentro da plataforma: **vídeo de apresentação** (fluxo atual: perguntas rápidas → pagamento
  → storyboard → produção → aprovação → entrega) e **tour virtual** (motor guardado do produto antigo, generalizado para
  qualquer espaço: imóvel, Airbnb, hotel, restaurante, loja, clínica…; foto sempre real; mobiliado com aviso).
- **Aba "Espaços"**: cadastro dos espaços e das fotos dos ambientes, a partir do antigo "Meus imóveis".
- **Guia na primeira entrada**: tela escurece e destaca onde tocar, passo a passo.
- **Preço do tour (sai do "bloqueado até a validação comercial" de 13/11):** tour completo R$ 97 · mobiliar R$ 19 por
  ambiente. Um ambiente, passagem e abertura com vista: **sem preço ainda** (não vendidos até o dono definir).
- **Em aberto:** verba para testar o tour no Higgsfield.

**Por quê:** uma ficha da empresa reaproveitada por todos os produtos, menos barreira para entrar e uma plataforma que
cresce por produtos (vídeo, tour…), com o cliente guiado desde o primeiro acesso.

## 2026-12-07 (2) — Tipos de vídeo, revisões, 90 s mantido, entrega direto da produção

**O dono disse:** sobre os tipos de vídeo, o pacote de 90 s, a regra de revisões e o nome — "sim para tudo"; sobre o
vídeo pronto — "eu não deveria ter que enviar o vídeo, o vídeo já seria gerado dentro da plataforma"; e confirmou a
ordem proposta ("Sim sim e sim").

**Decidido:**
- **Tipos de vídeo** (o preço continua pela duração; o cliente escolhe para que serve o vídeo). **30 s:** Produto ou
  serviço em destaque · Oferta ou lançamento · Convite (evento ou inauguração). **60 s:** Apresentação da empresa ·
  Apresentação comercial (para clientes, propostas, WhatsApp) · Pitch para patrocinadores ou parceiros. Cada tipo tem
  perguntas próprias no briefing, estrutura de cenas pronta e estilos recomendados.
- **90 s continua à venda** (R$ 590). Usa os tipos de 60 s, na versão completa (detalhe a confirmar com o dono).
- **Revisões:** 1 rodada incluída — ajustes de texto, cor ou troca de imagem — entregue em até 2 dias úteis. Mudar o
  roteiro (storyboard) é pedido novo.
- **Estilos do piloto (confirmado depois, mesmo dia):** tipografia cinética, 2D flat e premium minimalista — "Os estilos ficam assim, pode seguir".
- **Biblioteca (mesmo dia):** "ao invés de elementos visuais, o certo seriam os motions" → a biblioteca guarda estilos e motions (18 tipos × 3 estilos), gerados aos poucos e com custo aprovado antes; "os storyboards… vão ser gerados ali, dentro da produção" → o storyboard vive no pedido.
- **Motions essenciais (mesmo dia):** "começa pelos 10 mais usados" → 10 tipos × 3 estilos = 30, gerados depois do M0 (custo do render informado antes); os outros só quando um storyboard pedir. A IA **escolhe** motions prontos (texto, sem crédito do Higgsfield) em vez de gerar tudo a cada vídeo.
- **Produção automática (mesmo dia):** "quando eu clico em produção, já comece a produzir no Higgsfield" → fila + agente automático (escolha do dono); "tirar… o maisinho para eu subir o vídeo… manter a caixinha que vai mandar mensagem para o cliente"; cadastro: cartões sem preço e sem descrição (preço na revisão, antes de pagar — mantém "preço e escopo antes de pagar" de 06/12 (2)); tipo "Outro" com caixa de texto.
- **Nome:** continua "Premium Motion Graphics" (a sugestão "Premium Commercial Presentations" não foi adotada).
- **Entrega:** o vídeo sai da produção direto para o cofre (sem o dono baixar e enviar): no piloto, o agente produz no
  Higgsfield e o resultado é copiado para o cofre; o dono só assiste e aprova. Envio manual e link ficam de reserva.
  Produção automática (cliente paga → vídeo sai) só depois do piloto medir custo e tempo.
- **Ordem:** registrar → "Usar como vídeo final" → revisões → tipos de vídeo. Sem gasto.
- **Fora por agora:** upsells, departamentos/permissões (quando houver contratação), histórico do cliente e indicadores
  (depois de ~10 vídeos).

**Por quê:** vender pelo problema do cliente (tipo de vídeo) sem perder a simplicidade do preço por duração; limitar o
retrabalho de um vídeo de R$ 490; e tirar do dono o trabalho manual da entrega.

## 2026-12-07 — Motion graphics para qualquer empresa

**O dono disse:** "Tenho uma empresa de motion graphics. Quero um sistema que produz vídeos de motion para qualquer tipo de
empresa, sem relação com imóveis, usando o Higgsfield. Ainda não comece a construir: primeiro registre esta direção e me
traga o plano do piloto, com o custo estimado."

**Decidido:** Higgsedit no centro (**substituído em 09/12 (8)**: Higgsfield pela API no visual + nosso estúdio na pós) (texto, logo, ícones e gráficos sempre nele); IA de imagem/vídeo só em cenas ilustradas
ou realistas; Katana só para "igual a este vídeo" ou filmagem do cliente · catálogo de estilos (referência + ficha +
modelo Higgsedit nosso; inspiração, não cópia) · 4 responsabilidades (Briefing, Diretor Criativo, Produção, Controle de
Qualidade com refação de no máximo 2 tentativas e teto de custo) · aprovação humana só no storyboard e no vídeo final ·
piloto com 3 estilos e 1 empresa fictícia.

**Respostas do dono (07/12):** fica **dentro do Sales Boost** (as regras de imóvel e as verbas antigas não valem para o
motion) · **Higgsedit no centro** · os **4 robozinhos** da fábrica guardada voltam só como tela, com os nomes Briefing ·
Diretor Criativo · Produção · Controle de Qualidade, andando e trabalhando na tela do cliente durante os 5 dias úteis ·
**teto do piloto: 250 créditos**. Em aberto: referências, os 3 estilos, o briefing final e a cobrança. Detalhe e plano:
[MOTION.md](MOTION.md).

## 2026-12-06 (2) — Jornada paga: pacotes, prazo de 5 dias úteis e CRM

**O dono disse:** "30 segundos de vídeo vão ser R$490, 60 vão ser 550" (90 s = R$ 590, dito antes); "o pagamento deve ser
efetuado"; "depois o vídeo é até 5 dias úteis"; "a pessoa solicita e já recebe uma mensagem… do robô"; "CRM: absolutamente
necessário"; "Primeiro, cadastro, recuperação de briefing, pagamento e CRM. Depois, prévia visual e automações mais
sofisticadas"; "não vale a pena preencher com IA a partir do site". Ajustes do dono: cadastro sem senha (link por e-mail),
e-mail "Sua solicitação foi iniciada. Continue de onde parou", preço e escopo antes de pagar. **Substitui** "pedido
grátis" (06/12). Fase 1: PR #277.

## 2026-12-06 — Virada: apresentação comercial em vídeo, grátis por questionário

> **Atualizado em 06/12 (2)** (pedido passa a ser pago, por pacote) e **identidade substituída em 07/12** pelo motion graphics.

**O dono disse:** "não tenho mais o CNPJ"; a landing "precisa estar mais voltada para vender uma apresentação comercial
que ajuda uma empresa a comunicar seu valor, apresentar seus produtos e despertar interesse"; título da hero "com
copywriting interessante, mas com texto não tão grande"; "dentro da plataforma… pegue tudo isso e guarde… a gente não vai
perder isso ainda"; "uma nova página focada em ter um questionário para entender as informações da empresa, tudo
gratuito… ela vai solicitar uma apresentação comercial".

**Respostas do dono (06/12):** substitui a direção de 02/12 e pausa os PRs #270 e #273 · a entrega é um **vídeo de
apresentação da empresa** · público: **qualquer empresa** · responsável legal "operado por Luan Soares Ribeiro", sem
documento · o pedido cai numa **fila que o dono aprova** (nada é gerado sozinho) · o cliente **cria conta e responde lá
dentro**.

**O que muda:** site novo (hero "Sua empresa, impossível de ignorar."); `/comecar` com o questionário de 7 etapas;
"Minha apresentação" é a única tela do cliente; aba "Pedidos" no painel do dono; todo o painel anterior guardado
(código, funções e dados intactos). **Por quê:** validar a demanda com custo zero de IA; o gasto de cada vídeo é
decidido pelo dono, pedido a pedido. **Substitui:** identidade de 30/11 (5), direção de 02/12, modelo de 30/11 (6) na tela.

## 2026-12-02 — Avatar incluso no plano e nomes novos da aba Inteligência

- **Avatar (dono, 02/12):** a exclusividade do plano pago inclui o avatar grátis até certo ponto — escolha do dono: **1 vídeo
  com avatar por mês (até 15 s) incluso para o assinante**; do 2º em diante paga o preço de assinante (R$ 34). Regra pronta
  em `INCLUDED_FOR_MEMBERS` (`_shared/addonCredit.ts`); o avatar entra na venda quando a geração existir (V11).
- **Nomes da aba Inteligência (dono pediu a mudança; proposta do agente no plano aprovado):** Inteligência de Mercado →
  **Radar do Mercado**; Motor de Oportunidades → **Oportunidades**; Agente de Estratégia → **Pauta de Vendas**; Ativação →
  **Diretor de Criação**; Resultados e Aprendizado → **Aprendizado**. As descrições passam a falar de vídeo e do Estúdio.
- **Painel do dono:** reorganizar para o modelo novo (receita, vídeos, nível, saúde essencial). Monitor: **manter só o
  essencial** (IA com crédito, Higgsfield com saldo, site e funções); Hermes, VPS, Telegram e Meta saem da tela; o aviso por
  e-mail continua.

## 2026-11-30 (8) — Preços das gerações novas e regra do avatar

- Dono (respostas de 30/11): preços **"Recomendado"** e avatar **"Foto real do corretor + voz escolhida"**.
- **Preços (qualquer conta compra; assinante paga menos; o nível tira mais, teto de 40%):**
  - **Criativo de oferta (imagem):** R$ 9. Assinante tem **1 por semana incluso** (é o criativo da Pauta de vendas) e paga **R$ 6** nos extras.
  - **Reel de oferta:** R$ 39 (assinante R$ 27).
  - **Vídeo de apresentação da empresa:** R$ 147 (assinante R$ 97).
  - **Avatar falando (até 15 s):** R$ 49 (assinante R$ 34).
- **Avatar:** o corretor sobe uma **foto real dele**, confirma o **consentimento de uso da imagem**, escolhe uma **voz pronta** e escreve o texto. A IA nunca escreve texto na imagem (regra 4).
- **Motivo:** cada geração tem preço próprio, abaixo do custo de contratar produtora, e o assinante sente o desconto em tudo.
- **Aplicado em 30/11:** o criativo de oferta já está no Estúdio (foto real + dados do cadastro, na marca da imobiliária, para baixar). Reel, apresentação e avatar só entram na venda quando a geração existir.

## 2026-11-30 (7) — Adaptar tudo à geração: painel, XP com desconto, avatar, Apify e Relatórios fora

- Dono: "dashboard com o que vale a pena ser mostrado da geração de vídeo, talvez a quantidade de XP também do business game… o avatar deve estar como opção no fluxo da geração do Higgsfield… no business progress, quanto mais vídeos mais XP… e mais desconto… pop ups inteligentes deve estar funcionando de forma certa. Podemos apagar o reports… o Flow dos agentes deve ser conectado ao Higgsfield então podemos desligar o webscraper… o documento da empresa, a hero do site… tudo."
- Respostas do dono (30/11):
  - **Coleta da web:** desligar **só a raspagem Apify** (Instagram, avaliações, menções, concorrentes), sem apagar; as **notícias do mercado (Tavily) ficam** (alimentam a Pauta de vendas).
  - **Relatórios:** **tirar do menu e desligar, sem apagar dados** (tabelas guardadas).
  - **XP e desconto:** cada vídeo gerado e baixado dá XP; o nível dá desconto extra — Bronze 0%, Prata +5%, Ouro +10%, Diamante +15% — somado ao de assinante, **teto de 40%**; vale para todos; assinante ganha XP em dobro.
  - **Avatar:** opção no fluxo de geração do Higgsfield (o agente confere modelo e custo antes; consentimento de imagem obrigatório).
- **Site e documento:** hero e seções do site e o SALES-BOOST reescritos para "vídeos profissionais do seu imóvel, prontos para baixar — e a inteligência que diz qual fazer" (30/11).

## 2026-11-30 (6) — Produto de geração: desconto do assinante, Pauta de vendas e Meta desligada

- Dono: "eu quero vídeos de apresentação da empresa comercial, tour virtual, criativos bonitos de oferta mas tem que ser bonito!! … se você paga a mensalidade tem desconto em todas essas gerações e mais alguma coisa … então não utilizaríamos conexão Meta mais e nada que saia da plataforma, o cliente simplesmente salva a geração … mas aproveitaríamos todo o fluxo de aprendizado dentro da plataforma para melhorar a inteligência de geração de vídeo e do prompt para o Higgsfield."
- Respostas do dono (30/11):
  - **Mensalidade = desconto em todas as gerações** ("Sim, desconto"). **Substitui** os créditos de vídeo de [30/11 (5)](#2026-11-30-5--virada-vender-a-tecnologia-vídeos-profissionais-automáticos-não-o-resultado). Referência atual: ~30% (tour R$ 97 → 67; mobiliado R$ 19 → 12).
  - **"Mais alguma coisa" = Pauta de vendas semanal** (recomendação do agente, aceita): toda segunda, 3 imóveis para empurrar e por quê (mercado, oportunidades, imóvel parado) + 1 criativo de oferta pronto por semana, incluso. Custo estimado ~US$ 1–2/mês por cliente.
  - **Meta: desligar tudo, sem apagar** — conectar Instagram, publicação, respostas automáticas e Campanha/Meta Ads saem da tela e param; conexões e código ficam guardados.
  - **Gerações:** vídeo de apresentação da empresa; tour virtual + mobiliado; criativo de oferta (imagem); reel de oferta (vídeo curto). "Tem que ser bonito": qualidade antes de quantidade.
- **Aprendizado:** cada geração baixada, refeita ou descartada alimenta a melhoria das instruções (prompts) do Higgsfield e da escolha de peça, dentro da plataforma.
- Regras que continuam: foto do imóvel sempre real; a IA de imagem/vídeo nunca escreve texto (texto só pelo nosso modelo de arte); nunca inventar número.

## 2026-11-30 (5) — Virada: vender a tecnologia (vídeos profissionais automáticos), não o resultado

> **Substituído em 06/12** pela [apresentação comercial em vídeo](#2026-12-06--virada-apresentação-comercial-em-vídeo-grátis-por-questionário).

- Dono: "ao invés de ter esses posts diários soltos, fazer a dependência do Higgsfield maior e começar a fazer vídeos ultra profissionais e automatizados… talvez eu deva fazer algo sem pensar em ser agência e depender do resultado mas em vender a tecnologia em si… não teríamos mais o post sendo aprovado e indo para o Instagram."
- Respostas do dono (30/11):
  - **Posts diários e publicação no Instagram: desligar, sem apagar** (interruptor; dá para religar, como o Telegram).
  - **Inteligência de mercado: fica, como diferencial** — passa a dizer qual vídeo fazer, de qual imóvel e por quê.
  - **Cobrança: mensalidade com créditos de vídeo** — os R$ 199/mês incluem X vídeos no mês (X proposto pelo agente com a margem, decisão do dono); o que passar é compra avulsa (já no ar).
  - **Vídeos, nesta ordem de prova:** tour do imóvel inteiro, mobiliar (vídeo vazio → mobiliado), reel curto do imóvel, vídeo de oportunidade.
- **Substitui:**
  - a medida de sucesso "visita ao imóvel" (13/11, 23/11) → **vídeo entregue e usado**;
  - os "posts diários a partir das oportunidades" no plano pago ([30/11](#2026-11-30--três-níveis-grátis-plano-pago-e-additional-services));
  - o fluxo aprovação → publicação no Instagram (o código fica guardado);
  - a "Frente de conteúdo" (13/11) → **frente "Vídeo como produto"** (V1–V6 na PENDENCIAS).
- **Motivo (agente, com dado):** o caminho post → aprovação → Instagram é o mais frágil (A3: 12 peças paradas, 4 publicadas; publicação presa na Meta; 0 lead e 0 visita). O vídeo pronto é algo que nós controlamos.
- **Cuidado registrado:** a fidelidade do vídeo precisa estar provada antes de virar o produto (tour: 5 de 7 passagens fiéis no teste grande; prova final V1 na A3).
- **Verba de teste da frente nova: aprovada pelo dono em 30/11 ("verba aprovada"): até US$ 10** (V1 até US$ 5; V4/V5 até US$ 5).

## 2026-11-30 (4) — Preços: R$ 199 por mês e adicionais para qualquer conta

- Dono: "os preços devem ser 199 reais por mês para os posts e etc.. e para os serviços adicionais eu vou deixar com você para me dar sua opinião. Lembre-se que as pessoas podem usar os serviços adicionais sem pagar a mensalidade."
- Respostas do dono (30/11):
  - adicionais para qualquer conta: "Sim, qualquer um compra". **Substitui** o "só para quem tem o plano pago" de [30/11](#2026-11-30--três-níveis-grátis-plano-pago-e-additional-services);
  - plano: "R$ 199/mês, preço único". **Substitui** os preços por tipo de negócio de 11/10 (Imobiliária R$ 2.449 / R$ 1.449 anual; Corretor R$ 797 / R$ 597) e o anual com fidelidade. O cupom do 1º mês sai;
  - adicionais: "com desconto para assinante", pela recomendação do agente: tour do imóvel inteiro R$ 97 (assinante R$ 67); mobiliar R$ 19 por cômodo (assinante R$ 12); campanha "em breve" até criar anúncio existir de verdade.
- Base da recomendação (custo medido): tour de 8 fotos US$ 3,53 (~R$ 20); média dos 27 tours prontos US$ 0,78; mobiliar ~US$ 0,11 por cômodo.
- Stripe (30/11): preço novo `sb_monthly_199` criado (R$ 199, mensal). Os 4 preços antigos são arquivados (não apagados) depois que o código novo estiver no ar. Avisos `invoice.payment_failed` e `invoice.paid` ligados no webhook.
- Contas liberadas à mão (testes e A3) continuam com a plataforma completa, como já valia.

## 2026-11-30 (3) — Tim Reyes mantido, Ana Souza bloqueada

- Dono, ao responder a revisão semanal: Tim Reyes "manter"; Ana Souza "bloquear".
- **Tim Reyes:** segue liberado (`manual_access=true`), na ficha dos EUA, com o automático ligado.
- **Ana Souza:** bloqueada em 30/11 (`access_blocked_at`, motivo "Bloqueado a pedido do dono (30/11)", registro em `access_audit_log`) e com o automático desligado (`auto_strategy=false`), para não gerar custo em segundo plano. Nada foi apagado. Desfazer: botão "Liberar" na ficha da empresa no Owner.
- O preço dos serviços adicionais (N4) chega depois que o dono reconectar o Stripe.

## 2026-11-30 (2) — Contas de teste com o automático desligado
- **Dono:** "estou pensando em bloquear todas as outras (pois eram de teste) e deixar só a A3, se elas ficam ativas elas rodam e tem custo em segundo plano". Escolheu a opção 1: **desligar só o automático** da Tespon e da Teste Zero, sem bloquear.
- **Feito:** `auto_strategy=false` nas duas, o que para notícias, oportunidades e estratégia automáticas. Os posts da semana passam a respeitar a mesma chave. As contas continuam abertas para teste manual.
- **Medido (30 dias):** cada conta de teste custava ~US$ 3 a 4 por mês só no automático.
- **Desfazer:** `auto_strategy=true`.
- **Em aberto:** Tim Reyes (corretor real, custo zero) e Ana Souza (cadastro sem plano) ficam como estão até o dono decidir.

## 2026-11-30 — Três níveis: Grátis, Plano pago e Additional Services
- **Dono:** "Quando o cliente entra na plataforma e ainda não pagou… a única coisa que ele vai ter acesso vai ser planejamento, toda a inteligência… quando ele pagar a mensalidade, ele vai receber ainda mais… com mais inteligência, mais análises e posts diários com base nas oportunidades captadas… E por último, o Additional Services… tudo aquilo que está abaixo de Pro no menu, ou seja, tours virtuais, campanhas pagas… A gente também precisa pensar em toda a jornada do cliente para que no plano gratuito ele já veja que vale a pena comprar o plano pago e os Additional Services."
- **Respostas do dono (30/11):**
  - substitui as decisões de 13/11 (grátis com 1 post por dia, "Pro não é plano", tour pagando o grátis);
  - no grátis a semana aparece em temas e ideias, cada post com o motivo (a oportunidade) e bloqueado ("com o plano, este post sai pronto");
  - preço do plano: o do checkout atual, por enquanto;
  - Additional Services só para quem tem o plano pago, cobrados à parte; preço a definir ("pedir orçamento" até lá).
- **Contas liberadas à mão** (A3, Tim, Tespon, Teste Zero) e contas antigas continuam com tudo, como pagas.
- **Motivo:** o grátis precisa mostrar valor de verdade (hoje só mostra a tela borrada), e o custo dele fica baixo sem os posts.
- **Substitui:** "Modelo em validação: grátis + tour pago" (10/11, 13/11), "Pro não é plano" (13/11 noite, 3), "Custo do grátis" (13/11 noite, 3), modo vitrine "vê tudo, não roda nada" (13/10), aviso neutro "grátis + Boosts em breve" (J-d, 16/11).

## 2026-11-29 — Respostas em linguagem de negócio
- **Dono:** "preciso que você use uma linguagem um pouco mais de negócios, um pouco mais clara comigo, não uma linguagem tão técnica… A parte técnica eu confio em você… quando você me dá os resumos, eu preciso entender o que foi feito, o que foi mudado, o que foi melhorado."
- **Regra:** os resumos ao dono falam do **efeito no negócio** (o que o cliente ganha, que risco saiu, quanto custa), não do código. Sem nome de arquivo, tabela, função, status técnico ou sigla sem explicação. A prova vem em 1 linha simples ("testado na conta de teste: funcionou"). O detalhe técnico continua no PR.
- **Motivo:** o dono precisa decidir com eficiência; o técnico fica com o agente.
- **Atualiza** a de 23/11 (3) (respostas curtas): o tamanho e o "Falta de você" continuam.

## 2026-11-28 — A3 vira conta de teste e hermes-daily-scan desligado
- **Palavras do dono:** "precisamos a partir de agora usar a conta A3 como conta de teste.. com a garantia de não perder o
  que existe. Porque eles estão de fato utilizando a plataforma, e será uma conta com melhores dados reais". Às regras
  propostas: "Sim e sim".
- **Substitui** a entrada de 20/11 (tarde) sobre testes na A3 (só leitura/análise e rascunho).
- **Regras da A3 como conta de teste:**
  1. Backup antes de cada teste. Nada é apagado: no máximo arquivado.
  2. Peça de teste nasce arquivada: a A3 nunca a vê em Aprovações e ela nunca é publicada.
  3. Nenhuma mensagem, e-mail ou post para a A3 ou para os clientes dela.
  4. Custo avisado antes, dentro das verbas que já existem.
  5. Teste que estraga dado (apagar, mudar configuração) continua só na Teste Zero.
- **Motivo:** a A3 usa a plataforma de verdade; é a conta com dados reais mais úteis para testar.
- **hermes-daily-scan:** o agendamento foi **desligado** (não apagado) a pedido do dono. Ele chamava a VPS cancelada em
  23/11 e falhava todo dia sem custo. Desfazer: `cron.alter_job(..., active := true)`.

## 2026-11-24 (3) — Relatórios dos clientes enviados pelo dono, por e-mail
- **Palavras do dono:** "Os relatórios devem ser enviados pelo dono por e-mail" e "sim, para os clientes, começa pelo passo 1".
- **Passo 1 (agora):**
  - o relatório periódico (semanal na segunda, mensal, anual) de cada cliente da lista `report_config.email_owner_companies`
    (hoje só a A3) chega ao **e-mail do dono**, pronto para encaminhar;
  - o dono revisa e encaminha;
  - o cliente não recebe nada direto.
- **O relatório passa a usar os números reais do produto:** posts publicados, peças criadas e esperando aprovação,
  vencidas, oportunidades, leads e visitas. Ele é escrito para o cliente e assinado "Equipe Sales Boost".
- **Passo 2 (depois, com autorização):** botão "Aprovar e enviar ao cliente", com o domínio getsaleboost.com
  verificado no Resend. Mexe no DNS, então é 🔴.
- **Contas fora da lista:** o dono decidiu "pode parar de gerar relatório para as outras contas". A função lê e gera só
  as contas da lista, e a Liga dos Sonhos não é mais lida. Antes, gerava para todas as contas ativas.

## 2026-11-24 (2) — Plano dos 5 pontos: pagamento, lead qualificado e ciclo da A3
- **Palavras do dono:** "devemos criar um plano de execução com isso". Escolhas nas perguntas de 24/11:
  - pagamento atrasado: **"7 dias"**;
  - contas antigas: **"manter liberadas"**;
  - lead qualificado: **"proposta do doc"**.
- **Plano:**
  - P1 testes no GitHub (#231);
  - P2 ciclo da A3: lembrete ao dono (#232) + bloco "Passou da data" em Aprovações;
  - P3 lead e visita medidos;
  - P4 pagamento em dia;
  - P5 créditos (dono).
- **Substitui:** a proposta de lead de 10/11 deixa de ser proposta. Os 30 e 7 dias passam a valer.

## 2026-11-24 — Alertas do Hermes desligados
- **Palavras do dono:** "pode desligar os alertas do hermes".
- **Motivo:** o Hermes (`HERMES_URL`) roda na VPS `srv1824556`, cancelada na Hostinger em 23/11. O produto não depende
  dele:
  - nenhuma das 7 contas tem o módulo antigo "Agentes" ligado;
  - nenhum agendamento chama o Hermes;
  - o `run_strategy` do Marketing AI já registra "Hermes fora do ar" e segue.
- **O que foi feito:** `platform_services.enabled = false` em `hermes_vps` e `edge_hermes_proxy`, e o incidente aberto
  desses serviços foi fechado. Nada foi apagado: código, funções e dados continuam.
- **Desfazer:** `enabled = true` nos 2 serviços.

## 2026-11-23 (6) — Frente de fechamento e modelo mais barato nas tarefas de apoio
- **Palavras do dono:** "vamos planejar uma frente eficiente para fechar todos estes pontos" e "sim gostei do fato de usar o
  modelo mais barato em coisas menos importantes".
- **Frente de fechamento.** Uma onda por vez, 1 PR por item:
  - onda 0: economia de IA e Hermes;
  - onda 1: conteúdo C3/C9 → C10 → C11;
  - onda 2: tour 1.4/1.5;
  - onda 3: oportunidade → ação, tela "O que fazer esta semana" e jornada.

  O que só depende do dono anda em paralelo (créditos, conversas com imobiliárias, decisões D5/D7/DA/E2).
- **Modelo da IA por tarefa.**
  - **Escrita:** Claude Sonnet 5.5, que substitui o Sonnet 4.6 e é mais barato por token.
  - **Apoio** (nota de qualidade, lições, checagens): Claude Haiku 5.5.
  - Funções com conversa e ferramentas (chat, Telegram, WhatsApp) ficam como estão até medir.
- **Motivo:**
  - o texto é o que o cliente vê, então a escrita continua no modelo forte;
  - o apoio não aparece ao cliente e custa ~20x menos no Haiku;
  - meta de −30% no custo por post, medido depois da recarga de créditos.

## 2026-11-23 (5) — VPS desligada; estúdio de vídeo no GitHub
- **Dono:** "quero desligar agora, mas quero que depois de eu desligar a gente ainda consiga testar e validar o tour
  virtual e depois de pronto que ele funcione somente com as nossas funcionalidades da mesma forma que hoje funciona".
- **Substitui** (13/11 noite): "VPS fica até o motor próprio de vídeo (Frente 2)".
- **Como:** o estúdio (`public/vps/worker.mjs`, código nosso) roda no GitHub Actions a cada ~10 min (`video-studio.yml`),
  com o mesmo acabamento (9:16, transições, encerramento). Modo fila ligado por `feature_flags.studio_queue`. Custo US$ 0
  (minutos grátis do GitHub). O tour pode levar até ~10 min a mais.
- **Ordem:** secret `WORKER_TOKEN` no GitHub → teste com um tour pronto da Tespon → o dono vê o vídeo → liga o modo fila →
  o dono cancela a VPS na Hostinger. Desfazer: desligar `studio_queue` enquanto a VPS existir.

## 2026-11-23 (4) — Auditoria do conteúdo aprovada: objetivo comercial, proprietários e C3 ampliado
- **Dono:** "tudo sim" à [AUDITORIA-CONTEUDO](AUDITORIA-CONTEUDO.md), respondendo às perguntas: (1) conteúdo para
  proprietários entra; (2) organizar o conteúdo por objetivo comercial em vez de pilares; (3) as etapas 1 a 3 da auditoria
  entram como parte do C3.
- **Motivo:** a auditoria (116 peças reais, Teste Zero e Tespon) achou texto fixo vazio publicado, 57% de educativo, ~60% das
  peças com o mesmo CTA, carrossel do imóvel sem argumento e zero conteúdo para proprietários ou de confiança.
- **O que vale:**
  - O conteúdo passa a ser organizado por **6 objetivos comerciais** (levar à visita, criar desejo, provar que conhece o
    bairro, destravar a decisão, captar imóvel, gerar confiança), na ficha (regra 6). Os pilares da ficha e a família viram
    detalhe do objetivo; o pilar de Social Selling continua no diagnóstico.
  - **Proprietários** (quem quer vender ou alugar) passam a ser público do agente de conteúdo, com no máximo 1 peça por
    semana no início, usando o tour como argumento. Nunca prometer prazo de venda nem preço.
  - O C3 inclui as etapas 1 a 3 da auditoria (fim do texto vazio, teto do educativo, CTA por objetivo, honestidade
    ampliada, carrossel do imóvel por ponto forte, "custo de morar", biblioteca do setor, nota comercial). Formatos e
    arquiteturas da auditoria **complementam** o catálogo editorial aprovado em 16/11; os cards "trend" e "problem" saem do
    setor imóveis.
  - Continua valendo: 1 post por dia, só com foto real, nenhum número sem fonte, nada publicado sem aprovação.
- **Respondido no mesmo dia (dono: "sim pode seguir"):** as 4 perguntas do [CATALOGO-EDITORIAL](CATALOGO-EDITORIAL.md)
  ficam com as recomendações: **1a** todos os formatos; **2a** o Guia do bairro cita o nome dos lugares, sem avaliar;
  **3a** o "Isso ou aquilo" mostra o preço quando o cadastro tem; **4a** "A pé daqui"/"Vida a pé" usa a distância em linha
  reta com o aviso "em linha reta" agora, rota a pé de verdade depois, nunca "minutos a pé" sem rota.
  Itens C7 a C11 na [PENDENCIAS](PENDENCIAS.md).

## 2026-11-23 (3) — Respostas curtas, sempre com o que falta do dono
- **Dono:** "a partir de agora me dê respostas mais curtas e objetivas deixando claro o que ainda falta de mim".
- **Motivo:** o dono se perdeu entre muitos itens e relatórios longos.
- **Regra:** cada resposta tem até ~8 linhas, em 3 blocos: **feito** (com a prova em 1 linha), **em andamento** e
  **Falta de você** (lista numerada, sempre no fim, mesmo vazia: "nada"). Custo só quando houver gasto. O detalhe técnico
  fica no PR. Substitui o tamanho "~15 linhas" do relatório de 13/11 (o resto do formato continua).

## 2026-11-23 (2) — SALES-BOOST.md é a fonte oficial de verdade; princípio orientador

**O dono (23/11):** "Eu usaria esse documento como a fonte oficial de verdade da empresa. A partir dele, deveriam derivar
três outros materiais: 1. Website: como apresentamos e vendemos o Sales Boost. 2. Product Documentation: como o produto
realmente funciona. 3. Sales Strategy: como adquirimos imobiliárias e monetizamos a solução. Assim, evitamos que o site
venda uma coisa, o produto entregue outra e a documentação descreva uma terceira." E manter como princípio orientador:
"We don't just help real estate agencies create content. We help them identify opportunities and turn them into action."

- **[SALES-BOOST.md](SALES-BOOST.md) é a fonte oficial de verdade.** Em conflito, ele vale; mudança de posicionamento,
  produto ou modelo entra nele primeiro (regra 6 do CLAUDE.md: DECISIONS → SALES-BOOST → material derivado).
- **Três materiais derivados:** Website (apresentar e vender), Product Documentation (como funciona), Sales Strategy
  (aquisição e monetização). Cada um cita o SALES-BOOST e não promete além dele.
- **Princípio orientador** (em inglês, como o dono escreveu), no topo do SALES-BOOST.
- **Estado hoje:** site com o slogan antigo; documentação de produto só interna; pitch desatualizado e estratégia comercial
  ainda não escrita. Itens D7 (pitch → Sales Strategy) e D7b (site) na PENDENCIAS. Nada de site muda sem o dono aprovar o texto.

## 2026-11-23 — Posicionamento: Real Estate Opportunity & Growth Platform

**O dono (23/11):** "Estamos consolidando e refinando o posicionamento estratégico do Sales Boost." "O Sales Boost é uma
plataforma de inteligência e execução comercial desenvolvida para imobiliárias." "Sales Boost — Real Estate Opportunity &
Growth Platform. 'Identificamos oportunidades comerciais para imobiliárias e ajudamos a transformá-las em ações.'"

- **Posicionamento:** a definição nova **substitui** o "Technology Partner for Real Estate" (13/11) **e** o slogan
  "gerando mais visitas para o seu imóvel" (10/11) — resposta do dono à pergunta de conflito, 23/11. A visita continua sendo
  a medida de sucesso.
- **Pergunta central:** "Quais oportunidades comerciais existem e o que devemos fazer para aproveitá-las?" Conteúdo, tour e
  vídeo são instrumentos de execução; o Sales Boost não é agência, gerador de posts nem só plataforma de tour.
- **Cinco etapas preservadas:** Market Intelligence → Opportunity Engine → Strategy Agent → Activation → Results & Learning.
- **Produtos:** Sales Boost Platform (principal) · Property Studio / Virtual Tours (inclui o mobiliado; fonte transacional
  em estudo) · AI-Powered Activation (instrumento).
- **Modelo de negócio:** "tudo como hipóteses" (resposta do dono). Continuam em validação plataforma grátis + tour pago +
  lead; entram como hipóteses novas assinatura recorrente, planos com limites e pacotes premium. **Nenhum preço decidido.**
- **Público:** imobiliárias com equipe (pequenas e médias, equipes independentes, especializadas); identidade sem limite de
  região.
- **Documento:** novo [SALES-BOOST.md](SALES-BOOST.md) (resposta do dono: documento novo). Os textos do site (`src/i18n.ts`,
  hero "geramos mais visitas") ainda usam o slogan antigo: pendência de tela, com texto a aprovar pelo dono.

## 2026-11-22 (2) — Evolução inteligente da plataforma: auditoria primeiro; 2 posts/dia não agora

- **O dono:** pediu a evolução em 7 áreas (frequência, memória, formatos, funil, frontend/upsell, dashboard honesto,
  custos no Owner), com "auditoria primeiro, depois executo" e diretrizes de inteligência, economia e governança
  (decidir em vez de só executar; 5 memórias; custo incremental antes de qualquer IA nova; interface simples; reaproveitar
  a arquitetura; justificativa, custo, risco, aceite e como desfazer em cada item). Verba de teste: **US$ 5** ("o recomendado").
- **2 posts por dia:** "a geração de posts tem custo para a gente? se ela não tiver eu quero 2 posts por dia mas só se
  não tiver custo". **Tem custo** (~US$ 0,068 por post, medido em `agent_performance`, 7 dias). Então **continua 1 por
  dia** (a decisão de 13/11 vale). A alternativa de um 2º post sem IA fica para o dono decidir depois da medição de custos.
- **Documento:** [AUDITORIA-EVOLUCAO](AUDITORIA-EVOLUCAO.md), que espera a aprovação para executar.

## 2026-11-22 — Pontos fortes do imóvel (C6) aprovados

- **O dono:** "aprovado" (22/11), sobre o documento [PONTOS-FORTES](PONTOS-FORTES.md) e as 3 recomendações dele.
- **Vale:**
  - a lista de marcas da seção 3, como está (localização, imóvel, para quem é), e os pontos fortes por cômodo;
  - as marcas passam a **decidir** imóvel da semana, formato, foto de abertura, lugares perto e gancho; sem marca,
    tudo continua como antes; nada é afirmado sem o corretor ter marcado ou escrito;
  - **IA sugerindo pontos fortes por cômodo: não agora** (começa manual, custo zero);
  - **correção rápida primeiro:** vista, lazer, andar, vagas e o detalhe entram na legenda do pacote do imóvel.
- **Ordem:** a da seção 8 do documento, 1 PR por item.
- **Motivo:** o cliente real (A3) já informa os diferenciais e o sistema não usava a maior parte.

## 2026-11-20 (tarde) — Testes do tour primeiro na A3 (com condições), D3, D2, trava do mobiliado e ritmo de trabalho
- *A parte "testes na A3" foi substituída em 28/11 (A3 vira conta de teste).*

- **Palavras do dono:** "a partir de agora os testes que fazemos [...] vamos fazer sempre primeiro na conta A3 imóveis
  considerando o cuidado de não perdermos nenhum dado". Mostrei a regra em vigor (CLAUDE.md regra 2, 13/11: "Testes só
  nas contas de teste"; semáforo: ação direta na A3 é 🔴) e o dono confirmou a mudança com condições.
- **Autorizado na A3 (🟢 dentro destas condições):** ler e analisar os imóveis; identificar cômodos; mapear passagens;
  listar fotos que faltam; gerar tours e peças **experimentais em rascunho, sem publicar**.
- **Condições (todas obrigatórias):**
  1. Informar **antes** o custo de cada operação com IA.
  2. Só a verba da Frente 1, dentro do teto de US$ 15.
  3. **Backup** dos dados originais antes de qualquer alteração, com como restaurar.
  4. Não excluir, sobrescrever nem modificar dados e fotos originais.
  5. Não enviar mensagem, não publicar, não alterar configurações nem dados da conta da A3.
  6. **Não pôr material experimental em Aprovações visível à A3** sem antes confirmar que a A3 sabe e concorda.
- **Continua 🔴:** qualquer outra ação direta na A3 exige autorização específica.
- **D3 ✅:** tour em partes **social, íntima e lazer**, até ~8 passagens e ~50 s por parte; "a divisão deve respeitar a
  arquitetura e a organização real de cada imóvel".
- **D2 ✅:** o teste final (1.5) pode usar **um imóvel da A3**, nas condições acima.
- **Trava do mobiliado (1.3c) ✅ na Frente 1:** "a regra de não inventar arquitetura é obrigatória".
- **Foto de referência do mobiliado:** pode esperar.
- **Ritmo de trabalho:** um PR por item (código + docs), avisos só no fim, na falha ou quando depende do dono; decisões
  juntas com recomendação; custo e teto antes de começar.
- **Vale quando o dono juntar este PR** ("Não faça alterações nas regras em vigor antes da minha aprovação do PR").

## 2026-11-20 — Dúvidas do 1.1 fechadas; exemplos do Tour virtual (B); chave do Supabase sem vencimento

- **1.1 (fotos da Tespon):** o dono respondeu "concordo com as 3": #7 e #33 são um closet só; a #27 faz parte do
  salão; #35/#36 são o "Quarto 4 / escritório". Com isso, o mapa do 1.2 deixa de ser provisório.
- **B (exemplos no topo do Tour virtual):** o 2º exemplo é o **Mobiliar cômodo vazio**. O dono autorizou ("sim, pode
  usar") o **tour da Tespon de 13/11** como exemplo para todos os clientes.
  - **Achado:** não há foto mobiliada boa para exemplo. A de 14/10 expirou no fornecedor. A gerada em 20/11 inventou
    teto e parede num terraço (item 1.3c). O exemplo do mobiliado espera uma foto real de cômodo vazio e a trava do 1.3c.
- **Chave do Supabase no GitHub:** trocada em 20/11, **sem vencimento** (escolha do dono). Permissões mínimas: só o
  projeto, Edge Functions com leitura e escrita.

## 2026-11-19 — Revisão do plano do 1.2; 3 necessidades novas (pontos fortes, exemplos no Tour, sem a aba Notificações)

- **Palavras do dono (revisão do 1.2):** "É melhor deixar uma passagem desconhecida do que criar uma conexão errada";
  "o mapa de ligações deve ser considerado provisório enquanto existirem dúvidas sobre a identificação dos ambientes";
  "não crie uma segunda lógica de classificação"; teto de ~US$ 1 para a prova, "sem novas tentativas pagas".
  - Registrado: ligação **confirmada / provável / desconhecida**; confirmada só quando a foto mostra o outro ambiente
    pela passagem. Feito no #189 sobre o `passageCheck` existente. Verba: D4 (13/11, até US$ 15).
  - Sequência: o 1.3 só começa com o 1.2 validado; o 1.4 só com o 1.3 + D3.
- **Necessidades novas e onde entraram:**
  - **C. Tirar a aba "Notificações" de Configurações** ("não utilizamos mais o Telegram"). Feito logo depois do 1.2.
    Sai só da tela, junto com os dois links que levavam a ela e a pendência "conectar o Telegram". **Não apaga** o
    componente, as preferências (`notification_prefs`) nem as funções: religar continua possível, como no C0.
  - **B. Exemplos no topo do Tour virtual** (tour do imóvel × "apresentação do imóvel por uma imobiliária"). Depois
    do 1.2. Não há vídeo de exemplo salvo no código; há tours prontos das contas de teste.
    - **Em aberto (dono):** qual é a 2ª opção e se o tour da Tespon pode aparecer para todos os clientes.
  - **A. Pontos fortes do imóvel guiando as referências de localização.** Etapa futura da Frente de conteúdo (C6),
    com proposta em documento primeiro e código só depois da aprovação da lista.
- **Motivo:** "essas novas necessidades [não podem] desviar a atenção da prioridade atual".

## 2026-11-17 — Mercado dos EUA aberto agora; Tim Reyes liberado

- **Pedido do dono:** "liberemos o acesso ao último novo cadastro feito, que foi do Tim Reyes". O Tim é corretor em
  Boynton Beach, Florida.
- **Conflito mostrado ao dono:** a decisão de [13/11](#2026-11-13--decisões-do-dono-identidade-mercado-modelo-d1-autonomia-e-documentação)
  dizia "Brasil agora; EUA depois, só com a revisão jurídica". Na pergunta, **o dono escolheu "Abrir os EUA agora"**.
  - A linha Mercado de 13/11 fica **substituída em 17/11**.
- **Feito em 17/11** (SQL, conta `48f9dede`):
  - acesso liberado à mão (`manual_access=true`);
  - conteúdo em inglês (`language='en'`);
  - **agendamentos automáticos desligados só para ele** (`auto_strategy=false`) até existir a ficha dos EUA. **Religados no mesmo dia**, depois da ficha `imoveis_us` (E1, #185) e da prova. Sem isso, a
    pesquisa de notícias, as oportunidades e a estratégia rodariam com a ficha do Rio.
  - **Desfazer:** voltar os 3 campos.
- **O que falta: a ficha dos EUA (item E1 da PENDENCIAS).** Hoje "Corretor(a) de imóveis" leva sempre à ficha
  `imoveis_rio`, que tem bairros do Rio, temas brasileiros (ITBI) e o CRECI, que trava a publicação.
- **Risco aceito pelo dono:** a revisão jurídica dos EUA não foi feita. Os pontos são Fair Housing, a licença estadual do
  corretor e as regras de divulgação. Até lá, nada é publicado sem a aprovação do próprio corretor, como em todas as contas.

## 2026-11-16 (noite, 2) — Idioma dos posts escolhido no cadastro

- **Pergunta do dono:** "a legenda que eles criam para os post quando eles selecionam brazil ou us no cadastro?" Na
  escolha, ficou **"Idioma dos posts"**: o cadastro pergunta o **idioma**, não o país.
- **Como fica:** a última etapa do diagnóstico pergunta "Em que idioma seus posts devem sair?" (Português / English).
  - O padrão é o idioma da tela.
  - A escolha grava `companies.language`, que muda em Configurações.
  - Estratégia, pacote do imóvel (legenda, CTA, hashtags) e insights passam a respeitar esse idioma, como já faziam os
    posts do calendário, as notícias e as oportunidades.
- **Não muda:** o mercado continua Brasil agora; perguntar o país abriria mercado novo e seria 🔴. O texto dos slides
  do carrossel do imóvel vem dos campos do imóvel e segue no idioma em que foi cadastrado.

## 2026-11-16 (noite) — Respostas da jornada, A3 completada, inglês em tudo, mobiliado no conteúdo

- **Jornada (respostas do dono):**
  - J-b: conta parada = **7 dias** sem abrir nem aprovar;
  - J-c: **pausar as notícias** enquanto a conta estiver parada;
  - J-d: **esconder** os avisos antigos de plano, sem apagar;
  - J-e: "em breve" no Pro = **Criativos de anúncio e Avatar do corretor**;
  - J-f: **criar a conta de teste nova** (até US$ 0,60).
- **A3:** "pode fazer" — completar os dias sem post da semana de 17 a 22/11.
- **Idioma:** "tudo da plataforma deve estar em inglês no modo inglês, analise e corrija" (item I1). O conteúdo que a IA
  escreve para o negócio continua no idioma da conta.
- **Mobiliado:** "a versão mobiliada também deve ir para o agente de conteúdo" — reforça o D8: o cômodo mobiliado vira
  post extra pelo agente de conteúdo (C5), com o aviso "Imagem ilustrativa – mobiliado virtualmente".
- **Perguntas do dono, respondidas na conversa:** "já dá para retirar a VPS?" (ainda não; depende da Frente 2) e "já
  começamos o front-end?" (o J2 é o próximo).

## 2026-11-16 — Aprovações do dono; tradução PT/EN em todas as telas; A3 avisada

- **Palavras do dono:** "preciso que você garanta que no diagnóstico a gente também tem a opção de traduzir para o
  inglês… A gente precisa garantir que em tudo tem a opção de tradução para inglês e português."
  - **Regra nova:** toda tela tem a troca PT/EN, e texto novo nasce nos dois idiomas (inclusive o da ficha).
  - **Feito:** botão PT/EN nas páginas sem a troca (diagnóstico, entrada, cadastro, senha, páginas legais, página
    pública do imóvel); inglês nas 193 frases do diagnóstico que só tinham português (ficha `imoveis_rio`); tipos de
    negócio traduzidos.
  - **Fica igual:** o resultado do diagnóstico é escrito pelo servidor no idioma da conta; traduzir isso é outro item.
- **Aprovações ("pode"):**
  - #175 (decisões de 13/11 à noite) e #176 (jornada do cliente, **J0 aprovado**) juntados;
  - #171 (**catálogo editorial, C2 aprovado**) juntado. As 4 perguntas do fim do catálogo continuam sem resposta.
- **D5:** "Avisar a A3 que o Telegram foi desligado — feito" (o dono avisou).

## 2026-11-13 (noite, 3) — Jornada do cliente: custo do grátis, onboarding guiado, upsell contextual e menu Pro

> Pedido do dono de 13/11, recebido de novo em 16/11. Registrado em 16/11, junto com o documento para aprovação
> [JORNADA-DO-CLIENTE.md](JORNADA-DO-CLIENTE.md). **Nenhum código** antes da aprovação; depois, 1 PR por item, na ordem
> da seção 6 do documento.

- **A ideia central, nas palavras do dono:**
  - "A plataforma é grátis, mas cada conta tem custo para nós (estratégia, inteligência de mercado, posts)."
  - "O grátis precisa ter custo controlado. O custo é recuperado pelo que é pago: hoje, principalmente o tour virtual,
    pago com Boosts dentro do menu 'Pro'."
  - "'Pro' NÃO é um plano. É um menu que reúne as funções pagas com Boosts. Quem entra no Pro eu estou definindo; não
    mexa nessa lista."
  - "O cliente é guiado em todo o processo desde a primeira entrada."
  - "O upsell é CONTEXTUAL: aparece no momento em que o cliente acabou de ver valor, com dado real, e leva ao Pro com a
    função certa já aberta."
  - "O conteúdo e o tour conversam entre si: o conteúdo descobre qual imóvel desperta interesse, e o tour aprofunda esse
    imóvel até a visita."
- **Valores do dono** (vieram marcados para ajuste; ficam como ele mandou): teto de **US$ 8/mês** por conta grátis;
  estratégia completa **1×/semana**; "agora não" silencia a oferta por **7 dias**.
- **Boost continua em aberto:** o Pro mostra e explica, **não cobra**. Nenhum código de cobrança de Boosts.
- **Conflitos esclarecidos com o dono antes de registrar:**
  - **Campanha:** o pedido dizia "a aba Campanha sai do menu". O dono confirmou que **vale a decisão de 13/11 (noite,
    2)**: a Campanha **fica** no menu Pro, com anúncio pago. Essa frase do pedido não vale.
  - **Tour como post:** o pedido perguntava "tour pronto pode virar o post do dia?". O dono confirmou que **vale o D8**:
    tour pronto vira **post extra**, sem ocupar o post do dia.
  - **"Business Game"** = a página **Business Progress**, que já existe no Pro.
- **O que é direção (atualiza docs):** o Pro como menu e não plano, o custo do grátis como regra, o onboarding guiado e
  o upsell contextual. Tudo o mais é proposta no documento, à espera da aprovação.

## 2026-11-13 (noite, 2) — Telegram desligado hoje, VPS depois; Campanha volta com anúncio pago; grupo Pro no menu

- **Palavras do dono:** "Hoje, já podemos apagar o VPS e o Telegram… a gente vai no menu da esquerda juntar o tour virtual
  à campanha… criar o menu campanha… under Pro e Business Progress… quando a gente clica no agente 3D… já entra direto."
- **Conflito mostrado antes de agir** (regra de 13/11): apagar contrariava "ficam intactos até o substituto". Estava em
  jogo: o tour (a VPS monta o vídeo), a A3 (avisos no Telegram) e os alertas da plataforma.
- **Escolha do dono:** **"Desligar o Telegram hoje, VPS depois"**:
  - hoje, desligo os avisos do Telegram **sem apagar dados** (dá para religar), aviso a A3 e passo os alertas da
    plataforma para e-mail;
  - a VPS só sai depois do motor próprio de vídeo (Frente 2), para o tour não parar.
  - **Substitui, em 13/11 (noite):** "VPS e Telegram ficam intactos até o substituto" (só para o Telegram; para a VPS,
    continua valendo).
- **Menu (escolha do dono):** um grupo **"Pro"** no menu da esquerda, com **Tour virtual**, **Campanha** e **Business
  Progress**, cada um separado. "Campanha volta, com tudo… anúncio pago."
  - **Substitui, em 13/11 (noite):** "anúncios pagos fora do modelo" e "a aba Campanha sai do menu" (13/11, tarde). A
    Campanha volta como página própria.
  - **Em aberto (pergunta registrada, sem suposição):** o anúncio pago entra no modelo comercial e no preço? Hoje a
    tela de anúncios mostra só a leitura do Meta Ads, e criar ou impulsionar anúncio pelo Sales Boost ainda não existe.
- **Agente 3D:** tocar no robô abre o agente direto, sem o painel. É pedido pontual de tela, não de direção (#173).
- **Feito:**
  - #173: menu Pro + Campanha + robô 3D;
  - #174: interruptor do Telegram + alertas por e-mail.
  - O flag é ligado depois do merge do #174.

## 2026-11-13 (noite) — D8: tour pronto e cômodo mobiliado viram post extra

- **Palavras do dono:** "E sobre o D8, aprovado também. O tour pronto pode virar… E mobiliar o cômodo também, pode."
- **Na pergunta de esclarecimento** (como ele entra no calendário?), o dono escolheu: **"Extra, além do post do dia"**.
- **O que vale:**
  - um tour pronto, ou um cômodo mobiliado virtualmente, pode virar post;
  - entra como **post a mais** naquele dia, igual ao "Gerar agora";
  - **não ocupa** a vaga do plano: o calendário continua com exatamente 1 post por dia;
  - sempre **com a aprovação** do dono;
  - o mobiliado leva o aviso "Imagem ilustrativa – mobiliado virtualmente".
- **Na PENDENCIAS:** item C5 da Frente de conteúdo.

## 2026-11-13 (tarde) — Decisões do dono: frequência, catálogo editorial, revisão de PRs, verbas e frente de conteúdo

Pedido do dono: "Registre tudo no PR #169, antes do merge."

1. **Frequência.** "o plano automático tem EXATAMENTE 1 post por dia, 7 por semana."
   - DM, "Comente QUERO", stories e mensagens não contam como post.
   - Se faltar material para um dia, usar um formato que não depende de imóvel. Nunca deixar o dia vazio nem repetir peça.
   - O "Gerar agora" é extra e continua permitido.
   - **Por quê:** a auditoria de 13/11 achou dias sem post. A Teste Zero e a Tespon tinham ~6 posts por semana, porque o
     mix da estratégia conta a DM e vídeos que saíram do plano, e o `weekSlots` deixa um dia vazio quando há menos de 7
     peças.
2. **Carrosséis.** "não quero só mais templates."
   - Antes de qualquer código: um **Catálogo editorial** em `docs/`, com 8 a 10 formatos realmente diferentes, para o
     dono aprovar.
   - Cada formato traz: objetivo; momento do caminho até a visita; gancho; estrutura slide a slide; dados reais que usa;
     o que o torna visualmente diferente; quando não usar; regra de rodízio.
   - Comparação ou análise só com dado real nosso. Nunca preço ou número de mercado inventado.
3. **Separação.** O agente de conteúdo cuida só dos posts e da estratégia editorial. O tour do imóvel inteiro é um produto
   à parte, com fluxo e modelo comercial próprios.
   - **(Respondido em 13/11, noite: sim, como post extra; ver a entrada D8 acima.) Em aberto (D8):** "Um tour pronto pode virar post e ocupar o post do dia, sempre com a minha aprovação: SIM / NÃO".
     O dono deixou as duas opções na mensagem; nada foi presumido.
4. **Revisão.**
   - Todo PR que mude `CLAUDE.md`, `.claude/agents/` ou `ORCHESTRATION` espera a revisão do dono.
   - Mudança nas instruções da IA do produto segue o fluxo normal com testes, salvo se mudar a direção.
   - O resumo para o dono tem no máximo 6 linhas: o que mudou, por quê, impacto e o que ele precisa decidir. Os detalhes
     técnicos ficam no PR.
5. **Decisões pedidas ao dono:** sempre explicar o que falta, por que precisamos e as alternativas (com custo e prazo), e
   dizer qual o agente recomenda.
   - **D2:** as etapas 1.1 a 1.4 seguem com a Tespon. Para a 1.5, o dono vai indicar um imóvel menor, que dê para
     fotografar com a lista de fotos de ligação.
   - **Pedido junto:** a lista de fotos para um apartamento de 2 quartos, em linguagem simples (ver
     [PLANO-TOUR-COMPLETO.md](PLANO-TOUR-COMPLETO.md#24-lista-de-fotos-para-um-apartamento-de-2-quartos-para-quem-vai-fotografar)).
6. **Validação comercial.**
   - Sai o prazo de 17/11, e ela não bloqueia nenhum trabalho técnico aprovado.
   - Continuam bloqueados até ela acontecer: preço do tour, Boosts, preço de lead e a Fase 4.
   - Não citar o assunto nos relatórios até o dono retomar.
   - **Substitui, em 13/11 (tarde):** "Até 17/11, a validação comercial continua sendo a prioridade do negócio", da entrada
     da manhã.
7. **Frentes.**
   - Abre a **"Frente de conteúdo"** em paralelo com a Frente 1, porque o tour estava esperando a D2 e a D4.
   - **Ordem dentro dela:**
     1. exatamente 1 post por dia;
     2. catálogo editorial para o dono aprovar;
     3. construção dos formatos aprovados;
     4. tela do agente de conteúdo simplificada, junto com a Frente 4.
   - A aba "Campanha", que fala de anúncios, sai do menu: escondida, sem apagar o código.
   - **Substitui, em 13/11 (tarde):** "uma frente por vez". Agora são 2 frentes abertas.
8. **Verbas.** D4 aprovado: até US$ 15 para a Frente 1. Verba de teste da frente de conteúdo: até US$ 2. Registrar o
   gasto acumulado em cada relatório.

## 2026-11-13 — Decisões do dono: identidade, mercado, modelo, D1, autonomia e documentação

Motivo (dono): "reorganizar a documentação do Sales Boost para que qualquer agente entenda, sem eu explicar de novo,
quatro coisas: a empresa, a direção atual, o que ele pode fazer sozinho e qual é a próxima tarefa."

**Identidade.**
- **Definição operacional** (a que os agentes usam): "sistema de inteligência e geração de demanda comercial para
  imobiliárias". A medida de sucesso é a visita ao imóvel.
- **Posicionamento comercial (substituído em 23/11):** "Technology Partner for Real Estate", só no site e no pitch. Não substitui a definição
  operacional.
- **Slogan (substituído em 23/11):** "Sales Boost — gerando mais visitas para o seu imóvel". Nunca prometer visita garantida.
- **Substituído em 13/11:** "growth engine de IA pra pequenos negócios" (CLAUDE.md antigo) deixa de ser a definição atual.

**Mercado.**
- **Agora:** Brasil, principalmente o Rio de Janeiro, em português.
- **EUA:** depois, só com a revisão jurídica resolvida. A ficha dos EUA continua sem comercialização.
- **Divergência:** a entrada de 27/10 ("EUA inteiro, inglês como idioma principal") fica **substituída em 13/11**. Vale
  "Brasil agora, EUA depois".

**Modelo de negócio (em validação).**
- **Plataforma:** grátis.
- **Tour:** pago. US$ 15 por tour é **hipótese, não decisão**, com o alerta de custo (um imóvel grande custa ~US$ 14,
  estimado).
- **Lead qualificado:** sem preço até haver definição e medição.
- **Boosts:** continuam **em aberto**. Não confundir com o preço do tour. A unidade comercial será validada nas conversas
  com imobiliárias.
- **Anúncios pagos (impulsionar publicação):** **fora do modelo atual.** Nenhum agente promete, documenta como plano ou
  constrói isso sem decisão nova.

**Prioridade.**
- **Estratégica, acima de tudo:** construir o sistema de inteligência e geração de demanda comercial. As 4 frentes são
  prioridades de produto e infraestrutura a serviço dessa direção. Não a substituem.
- **D1 APROVADO (13/11).** As frentes, uma por vez **(a regra "uma por vez" foi substituída em 13/11, tarde: Frente 1 +
  Frente de conteúdo em paralelo)**:
  1. Tour do imóvel inteiro;
  2. Motor próprio de vídeo;
  3. Sair da VPS e do Telegram (só depois do substituto, sem apagar);
  4. Experiência do usuário.
- **Até 17/11, a prioridade do negócio continua sendo a validação comercial.** A Frente 1 avança em paralelo, sem tomar a
  atenção da validação. **(Substituído em 13/11, tarde: sem prazo, não bloqueia trabalho técnico; ver a entrada acima.)**

**Autonomia.** Substitui a nota de 29/10 do CLAUDE.md e a lista "Alterações arriscadas" (**substituídas em 13/11**).
O semáforo completo está no [CLAUDE.md](../CLAUDE.md).
- 🟢 **Faz sozinho:**
  - ler código;
  - ler o banco (só leitura, contas de teste);
  - escrever código e testes;
  - abrir PR;
  - juntar o próprio PR com todas as checagens verdes, dentro da frente aprovada;
  - migrations que só acrescentam;
  - atualizar documentação.
- 🟡 **Faz e informa:**
  - tela dentro do item;
  - ajuste da ficha que não muda regra comercial;
  - correção pequena achada no caminho.
  - Na dúvida, é 🔴.
- 🔴 **Para e pede antes:**
  - qualquer gasto externo (US$ 0 sem aprovação) **(em 13/11, tarde: verbas aprovadas de US$ 15 para a Frente 1 e US$ 2
    para a frente de conteúdo)**;
  - direção, preço ou regra comercial;
  - publicar ou enviar em conta real;
  - apagar ou desligar funcionalidade, infraestrutura, dado ou credencial;
  - migration que altera ou apaga dado, ou que muda RLS;
  - autenticação, secrets, domínio, DNS, painel da Meta, crons;
  - ação direta na A3;
  - começar frente nova.
- **Liga dos Sonhos:** nunca tocar, nem ler.
- **Respostas do dono no planejamento (13/11):**
  - **A3:** mudança de **código geral** com testes verdes, dentro da frente, é 🟢, mesmo indo ao ar para a A3 depois do
    merge. O 🔴 vale para **ação direta** na A3 (dados, mensagens, conta).
  - **IA de visão da etapa 1.2** (mapa de ligações, ~US$ 0,30–0,80 por imóvel, estimado): é 🔴 e entra na verba do **D4**.

**Continuidade.**
- **Ao validar um item:** o agente começa sozinho o próximo da **mesma** frente aprovada, desde que os testes tenham
  passado e o item não dependa do dono.
- **Para e reporta quando:** há bloqueio, o item é do dono, a frente acabou ou o pedido está fora do escopo.

**Relatório final (sempre).**
- Português simples, ~15 linhas.
- **Conteúdo:**
  - o que foi feito;
  - a prova (link, print, SQL, teste);
  - os custos;
  - o que falta;
  - o que depende do dono;
  - uma linha sobre a validação comercial.
- **Nunca** dizer "pronto" sem prova.

**Documentação sempre atualizada (regra permanente).**
- Todo pedido do dono que mude a direção atualiza os documentos no mesmo trabalho e no mesmo PR.
- **Ordem:** DECISIONS → PENDENCIAS → CLAUDE.md → doc da área → histórico.
- Pedido que contradiz uma decisão em vigor é 🔴: mostrar a decisão antiga e perguntar.
- Detalhe completo no [CLAUDE.md](../CLAUDE.md).

## 2026-11-13 — Tour do imóvel INTEIRO, motor próprio e saída de VPS/Telegram (planejamento; nada implementado)

> **Atualização (13/11):** o roadmap desta entrada foi **aprovado (D1)**. Ver a entrada "Decisões do dono" acima.

**Decisões do dono:**
- **Tour pronto = imóvel inteiro.** Um tour só está pronto para clientes se representa o imóvel inteiro de forma confiável.
  - Pode sair em várias partes, organizadas por área, desde que nenhum ambiente fique de fora sem aviso.
  - Nada de inventar porta, corredor ou escada. Se faltar foto, o sistema diz qual foto tirar e de qual ângulo.
- **4 frentes, uma por vez:**
  1. tour completo;
  2. motor próprio de vídeo;
  3. infraestrutura (VPS/Telegram);
  4. experiência do usuário.
- **VPS e Telegram ficam intactos** até o substituto estar construído e testado e o dono autorizar a desativação.
- **Independência ≠ não usar ferramenta externa.** ffmpeg, as APIs de vídeo e a nuvem continuam valendo. O que precisa
  ser nosso é a arquitetura, o fluxo, os dados, as regras e a experiência.
- **Gestão:** uma etapa só é concluída com a validação definida. A lista central fica em [PENDENCIAS.md](PENDENCIAS.md)
  e é consultada antes de cada etapa.

**Auditoria (agente, só leitura, sem gasto):**
- **Cobertura:** o tour de 13/11 cobriu 8 dos 22 ambientes da Tespon.
- **Causa:** o sistema agrupa por *tipo* de cômodo e não por ambiente físico, e não tem mapa de ligações.
- **Fotos:** as 50 fotos não bastam para o imóvel inteiro sem inventar passagens. Faltam cerca de 15 a 17 fotos de ligação.
- **VPS:** faz um só tipo de trabalho (o acabamento com ffmpeg). O código é nosso (`public/vps/worker.mjs`).
- **Telegram:** a A3 (cliente real) usa, e os alertas da plataforma para o dono também.
- **Detalhe e roadmap proposto:** [PLANO-TOUR-COMPLETO.md](PLANO-TOUR-COMPLETO.md). **Aguardando aprovação do dono (D1).**

**Correção do que registrei antes:** no ROADMAP e no MEDIA-ENGINE de 13/11 eu tinha escrito que o gate técnico "passou".
Isso vale só para o trecho social. Pelo critério novo, o tour não está pronto.

## 2026-11-12 — O site já é publicado sozinho (correção)

O agente dizia que o site só ia ao ar com `npm run build` + `npx wrangler deploy` rodados pelo dono. **Não é mais
assim:** a integração Git da Cloudflare (Workers Builds, `sales-boost-restaurants`) faz o build de produção e publica a
cada merge no main. Conferido em 12/11: a mudança de tela do #156 já estava no getsaleboost.com sem ninguém rodar
nada. Junto com as funções (`deploy-functions.yml`), o dono não precisa mais rodar comando de publicação. O agente
continua conferindo o bundle no ar antes de escrever "Site publicado em getsaleboost.com ✅". A entrada abaixo, que
dizia "o site fica de fora", fica como histórico.

## 2026-11-11 (noite, 5) — Funções publicadas sozinhas depois do merge

Dono: "tá chato eu ter que rodar isso toda vez". O workflow `.github/workflows/deploy-functions.yml` publica no Supabase,
depois de cada merge no main, só as funções afetadas:
- o próprio `index.ts` mudou, ou algum `_shared` que ela importa (`scripts/affected-functions.py`);
- cada função mantém o `verify_jwt` que já tem em produção (lido da API antes);
- função nova nasce com o `verify_jwt` ligado.

Precisa do secret `SUPABASE_ACCESS_TOKEN` no GitHub, colocado uma vez pelo dono. Também roda à mão (Actions → Deploy
functions). Os comandos `npx supabase functions deploy …` continuam valendo como plano B. O site (`wrangler deploy`)
fica de fora por enquanto.

## 2026-11-11 (noite, 4) — Ordem de trabalho e direção do produto

**Ordem:**
1. finalizar o Tour;
2. validar tecnicamente;
3. painel novo;
4. abas e fluxos;
5. Telegram e aprovações;
6. remover o Painel-resumo.

Detalhe e critério de pronto no [ROADMAP.md](ROADMAP.md).

**Regras:**
- O painel não depende de cliente: só da definição de lead qualificado e da decisão de privacidade.
- Boosts e monetização dependem da validação comercial com imobiliárias.
- Nenhuma frente nova antes de concluir a atual, salvo dependência real.

**Direção:** o Sales Boost evolui de ferramenta de marketing para sistema de inteligência e geração de demanda comercial. O painel gira em torno do resultado comercial (visualizações → interessados → leads qualificados → visitas), não de quantos posts foram gerados.

## 2026-11-11 (noite, 3) — Sai o formato "Quanto você pagaria?"

Dono: "não existe postarmos uma foto perguntando quanto você pagaria nesse imóvel. Isso é um formato que não deveríamos
estar tendo mais." O formato `stories_enquete_pagaria` vai para `content_rules.disabled_formats` da ficha imoveis_rio
(migration `20261111220000_sem_enquete_pagaria.sql`). Também sai:
- do pacote do imóvel;
- da receita de "mercado";
- da peça "story" de oportunidade, que passa a usar o formato de texto.

As estratégias ativas da A3, da Teste Zero e da Tespon tiram a linha da enquete do mix da semana. A enquete da A3
gerada em 11/11 foi arquivada. Divergência com a entrada abaixo, que só tirava o bairro da frase.

## 2026-11-11 (noite, 2) — Eu junto os PRs; conferência de ligação v2; enquete sem bairro na frase

**Merge pelo agente** (dono: "a partir de agora você trabalha num PR e quando estiver pronto e garanta que esteja
mergeable vc já aprova por mim"):
- o agente junta o próprio PR depois de todos os `scripts/test-*.mjs`, build, tsc, lint e `deno check` verdes e do PR
  estar juntável;
- se o GitHub Actions travar na fila (aconteceu no #147), junta com as mesmas checagens rodadas localmente e diz isso no
  PR;
- continua precisando do dono: gasto novo, direção do produto e publicação em conta real. Publicar as funções e o site
  continua com o dono (comandos prontos).

**Conferência de ligação v2:** a v1 errou o caso que mais importa no 1º uso real (ver MEDIA-ENGINE). Troca para
Sonnet 5.5 (~US$ 0,01 por par, uma vez por par) com uma pergunta que descreve as fotos antes de decidir. Divergência
com a entrada abaixo, que dizia Haiku 4.5 a ~US$ 0,005.

**Conferência de ligação v3 (mesma noite):** a v2 saiu rígida demais nas fotos da Tespon (ver MEDIA-ENGINE). Na v3 a
IA relata só fatos das fotos e uma regra fixa, testada, decide — mesmo andar dentro de casa passa; troca de andar e
fora → dentro precisam da escada/porta visível.

**Enquete "pagaria":** a frase sai sem o bairro ("Quanto você pagaria por um apartamento assim?"). Com o bairro saía
"assim em Barra da Tijuca" (o "em/na" errado que o dono pediu para tirar) e cortava no card; o bairro continua no selo
"Enquete · Barra da Tijuca".

## 2026-11-11 (noite) — Título "Tipo Bairro" e fotos de ligação no tour

**Título do imóvel** (dono: "vai ser sempre apartamento e lugar depois… sem o em ou sem o na"):
- vale para o cadastro (`titleFromFields`), a capa e o fecho do carrossel (`offerHeadline`) e as legendas (regra nos prompts de `catalog-package` e `creative-generate`);
- no resto do texto, português normal ("morar na Barra");
- títulos já salvos corrigidos em A3, Teste Zero e Tespon (12 imóveis; backup no scratchpad da sessão). Liga dos Sonhos não tocada.

**Fotos de ligação do tour.** Antes de gerar, uma IA de visão confere cada par de fotos vizinhas
(`_shared/passageCheck.ts`, ~US$ 0,005 por par, guardado no imóvel). Ela diz se a ligação aparece: porta, vão ou
escada. Se não aparecer:
- a tela mostra "⚠️ falta foto da escada / da porta de entrada";
- o "Gerar" só libera com o "gerar mesmo assim" do dono;
- o servidor recusa a passagem sem ligação se não houver confirmação (`code: 'unlinked'`).

## 2026-11-11 (noite) — Agente de conteúdo só com FOTO; vídeo do imóvel só no Tour virtual; avatar "em breve"

**Pedido do dono:** "o agente de tour virtual está sincronizado com o de conteúdo, não deve ter vídeo no agente de
conteúdo, somente foto… o avatar entra na tab do tour virtual como em breve".

**Agora:**
- **"Gerar agora"** (`creative-generate` `make_now_options`/`make_now`) não oferece nem aceita vídeo do imóvel.
- **O card do imóvel** (Catálogo) não tem mais a caixa de vídeos curtos. Ela deu lugar a um link para o menu Tour virtual.
- **O plano da semana** já não tinha vídeo desde o #140.
- **O Tour virtual** ganhou o botão desligado "🧑 Avatar apresentando · EM BREVE". Nada é gerado nem cobrado.
- **Divergência registrada:** em 10/11 eu tinha mantido de propósito os vídeos curtos do card (entrada do #140). Essa regra foi substituída por esta.
- **Peças de vídeo já criadas** continuam em Aprovações e no calendário; nada foi apagado.

## 2026-11-11 (tarde) — Tour do IMÓVEL INTEIRO, zero cortes, câmera entrando de fora + gates antes dos Boosts

**Pedido do dono (depois do teste da Tespon):** "o tour precisa ser feito do imóvel inteiro e não pode ter cortes…
como se fosse um vídeo de um drone passando dentro da casa… se tivermos uma foto do exterior, o drone vem de fora e
entra no cômodo."

**Agora:**
- **Zero cortes:** com 2 fotos ou mais, todo trecho é caminhada da foto i até a i+1 (`tourSegments`).
  - Saem o corte automático `enter` (#144, entrada abaixo) e o ✂️ do dono (#142).
  - As duas regras ficam registradas como histórico.
- **Foto de fora → 1º cômodo:** a câmera entra pela abertura visível, com a instrução `pair_in`. A passagem é `walk_in`, amarela, e o dono confere no vídeo antes de aprovar.
- **Imóvel inteiro:** a ordem sugerida põe 1 foto de cada cômodo antes de qualquer 2ª foto, com até 15 fotos (era 10). A tela avisa o cômodo que ficou de fora.
- **Instrução de câmera:** "drone" orienta só o movimento. A IA não pode inventar geometria, arquitetura, cômodos, móveis nem paisagem que as fotos não sustentem (regra 4).
- **Orçamento:**
  - o tour completo não refaz trecho sozinho;
  - se falhar, `cost_usd` = soma dos trechos prontos;
  - teste real com verba nova aprovada pelo dono: até +US$ 5, além dos US$ 4,62 já gastos.
- **Revisão do dono incorporada** ([ROADMAP.md](historico/ROADMAP-ate-2026-11-12.md#foco-e-gates-do-tour-virtual-e-dos-boosts-dono-2026-11-11)):
  - gate técnico + gate comercial antes de qualquer Boost ou cobrança;
  - markup ≠ margem;
  - no máximo 1 frente de produto com código por vez.

## 2026-11-11 — Tour virtual, Etapa 3: abertura aérea de fora, só a partir de foto real

**Pedido do dono (10/11):** a câmera vem de fora, em imagem de drone cinematográfica. **Regra:** aérea só a
partir de foto real (regra 4).

**Achado ao começar:** com a caminhada contínua (entrada abaixo), a foto de fachada ou vista caminhava até a
foto seguinte (vista → hall). A IA teria que inventar o caminho de fora até a porta.

**Agora:**
- **Foto de fora** (`opening_rooms` da ficha: fachada, vista) é sempre um trecho próprio de 5 s (`opening`). A
  passagem seguinte é um corte automático (`enter`), que o dono não desliga com ✂️ (`tourSegments`, servidor e
  tela).
- **Instrução de câmera da abertura** (`clip_prompts.opening` na ficha + padrão no código): drone estabilizado,
  subida lenta com aproximação lenta, sem nunca mostrar nada além da borda da foto. Migration
  `20261111160000_tour_abertura_aerea.sql` (rollback comentado).
- **Por dentro,** continua a caminhada contínua.
- **Sem foto de fora,** a tela continua dizendo que o tour começa dentro. A IA nunca cria o prédio nem a vista.
- **O dono escolhe a foto de abertura** (achado no teste da Tespon, 11/11): a IA chamou de "varanda" a foto real da
  piscina da cobertura com a Pedra da Gávea. Agora:
  - se a 1ª foto for de um ambiente da lista `tour.opening_candidates` da ficha (hoje só `varanda`), a tela
    oferece "🏙️ Abrir de fora com a 1ª foto";
  - o servidor confere de novo (`withOutsideFirst`) e nunca aceita um quarto ou outro ambiente fora da lista;
  - migration `20261111170000_tour_opening_candidates.sql`.

## 2026-11-11 — Tour virtual em caminhada CONTÍNUA (dono: "a câmera fez movimentos contínuos… cinematográfico")

**Por que mudou.** O 1º tour completo (Teste Zero, 11/11) saiu com cortes e movimentos estranhos. As causas:
- corte entre cômodos não vizinhos e entre 2 fotos do mesmo tipo;
- trecho de foto sozinha no começo.

O tour antigo de que o dono gostou era em caminhada: cada trecho começa numa foto e termina na seguinte.

**Agora:**
- **Padrão:** caminhada contínua da foto 1 até a última, sem corte (`tourSegments` em `_shared/tourOrder.ts` e
  cópia em `src/lib/tourOrder.ts`). Substitui a regra de 10/11 de "corte entre cômodos não vizinhos", que fica
  como histórico acima.
- **Passagem que a ficha não confirma** (cômodos não vizinhos em `adjacent_rooms`, ou o mesmo tipo de cômodo) =
  `walk_unconfirmed`:
  - a tela pinta de amarelo;
  - o post avisa quantas são, para conferir no vídeo se a câmera não mostrou um espaço que não existe;
  - o dono assiste antes de aprovar.
- **Corte só quando o dono pede** (✂️ na passagem). Foto que fica sozinha vira trecho próprio: abertura se for
  fachada ou vista, senão cômodo.
- **A ordem continua vindo da ficha** (`walk_order`), com cômodos vizinhos em sequência, o que reduz as
  passagens não confirmadas.
- **Custo:** N fotos = N−1 caminhadas de 6 s (5 fotos ≈ US$ 2,02).
## 2026-11-11 — N1: segurança das conexões (Instagram, WhatsApp, Anúncios da Meta e Google) — dono: "sim"

**O buraco:**
- **Meta (Instagram, WhatsApp/Business, Anúncios):** o "Conectar" era um link sem login
  (`*-oauth-start?company_id=`), e o `state` era só `btoa({company_id, ts})`, sem assinatura, dono nem validade.
  Quem soubesse o id de uma empresa ligava o **próprio** Instagram, WhatsApp ou conta de anúncios nela.
- **Google (Meu Negócio, Search Console):** exigia login, mas não conferia se a empresa era de quem estava logado.
- Não há sinal de uso indevido: o id é longo e aleatório.

**O que mudou** (`_shared/oauthState.ts` + `src/lib/oauthStart.ts`):
1. **Início da conexão Meta:** a tela faz `POST { company_id }` com o login. O servidor confere que a empresa é do
   usuário e devolve o link da Meta com um `state` assinado pelo servidor (HMAC-SHA256). O `state` fica preso à
   empresa, ao usuário e ao provedor, tem um número único e **vale 15 minutos**. O link antigo (GET) responde
   "atualize a página".
2. **Volta da Meta:** confere assinatura, provedor, prazo e se a empresa ainda é do mesmo usuário. Qualquer falha
   = não conecta e explica na tela.
3. **Google:** só grava na empresa de quem está logado (403 se não for).
4. **Instagram:** início e volta usam o mesmo endereço de retorno (`INSTAGRAM_REDIRECT_URI`, com o endereço padrão
   da função como reserva).

**Não muda:** o painel da Meta, os segredos, o `verify_jwt` das funções e as contas já conectadas.

**Teste:** `scripts/test-oauth-state.mjs` (13 verificações, com os ataques: trocar a empresa no `state`, `state`
antigo sem assinatura, outro segredo, outro provedor, vencido).

**Depois de publicar:**
- link para a própria empresa ✅;
- id de outra empresa → 403;
- link antigo → 400;
- `state` adulterado → erro na tela.

## 2026-11-11 — Tour virtual, Etapa 1: teste real comprovado (Teste Zero)

- **Imóvel:** "Cobertura em Leblon", 5 fotos reais, nenhuma de fora (então sem abertura de fora, como manda a
  regra).
- **Ordem da ficha:** hall → quarto → quarto → banheiro → banheiro.
- **Trechos:** 4, sendo 1 caminhada (quarto → banheiro) e 3 cortes. Nenhuma nova tentativa.
- **Vídeo:** 21,7 s, 1080×1920, com encerramento da marca (bairro + preço do cadastro + "Me chama no direct").
- **Quadros conferidos:** nenhum cômodo inventado. O corte entre os 2 quartos e entre os 2 banheiros funcionou.
- **Custo medido:** US$ 1,764 (`video_tours.cost_usd`), dentro do limite de teste de US$ 5. É o 1º custo real
  de um tour completo e alimenta a Etapa 4 (Boosts).
- **Post:** criado em Aprovações, sem dia, com a legenda pelas travas (tirou 1 hashtag sem base) e os avisos do
  tour. Nada foi publicado (a Teste Zero não tem Instagram).

## 2026-11-11 — Tour virtual, Etapa 2: mobiliar cômodo vazio no menu + aviso garantido ao publicar

**O que já existia** (conferido no código em 11/11):
- `virtual-staging` + `VirtualStaging.tsx` mobiliam a foto real com IA. A instrução proíbe mexer em parede,
  janela, piso e vista.
- A foto mobiliada fica separada (`meta.staged_photos`).
- O carrossel de oferta usa até 2 fotos mobiliadas, junto das reais e com o aviso da ficha.

**O que mudou:**
1. **No menu Tour virtual,** "Mobiliar cômodo vazio" abre a mesma ferramenta, já na escolha da foto
   (`startOpen`). A tela explica as regras.
2. **Aviso garantido na hora de publicar** (`agent-actions` → `execute`, `_shared/stagingDisclosure.ts`).
   - Se alguma mídia do post é foto mobiliada do imóvel, o aviso da ficha entra na legenda uma vez só, mesmo
     que a legenda tenha sido editada.
   - Se o texto passar do limite, corta o texto da legenda e nunca o aviso.
   - É o mesmo padrão do rodapé do CRECI.
   - **Falha fechada:** erro ao conferir, ou ficha sem aviso, recusa a publicação.
3. **Não muda:** custo, teto mensal (10 fotos e o limite de US$ 40) e a regra de que foto mobiliada nunca entra
   no tour nem na página pública.

## 2026-11-10 — Tour virtual com menu próprio (Etapa 1): tour completo e plano da semana sem tour

**Pedido do dono.** O tour vira um menu próprio, "Tour virtual". O dono escolhe o imóvel e gera um tour completo, com a
câmera vindo de fora e passando pelos cômodos na ordem certa. A geração da semana para de fazer tour e fica com os
outros formatos. Depois vêm, cada um num PR: mobiliar cômodo vazio (Etapa 2), abertura aérea melhorada (Etapa 3) e a
moeda Boosts (Etapa 4).

1. **Tour fora do plano da semana.**
   - Vale para a estratégia, o calendário de domingo, o "resto da semana" e a tela do calendário.
   - É uma regra de produto em código (`OUT_OF_WEEKLY_PLAN = ['item_video']` em `_shared/formatCatalog.ts`, com
     cópia em `src/lib/weekSlots.ts`). Não depende de setor.
   - **Substitui a decisão de 14/10** ("mínimo de 3 vídeos por semana"). O mínimo passa a valer 0, e plano antigo
     com tour perde o tour na hora de planejar.
   - Os vídeos curtos no card do imóvel continuam. As peças de vídeo já planejadas também.
2. **Volta o tour completo** (estava suspenso desde 09/10, quando o vídeo virou "isca").
   - A IA de visão já dá o cômodo de cada foto (`photoScore`).
   - A ordem segue a ficha: `config.tour.walk_order`, até `tour_per_room` fotos por cômodo e `tour_max_photos` por
     tour (padrões 2 e 10).
   - O dono confere e pode mudar a ordem antes de gerar.
   - O tour pronto vira um post **sem dia** em Aprovações. Nada sai sem o dono.
3. **Caminhada só entre cômodos vizinhos** (pela ficha, `adjacent_rooms`). Entre os outros, o vídeo faz **corte**: se a
   câmera "andasse" entre cômodos que não se ligam, a IA inventaria o corredor (regra 4).
   - Duas fotos do **mesmo tipo** (ex.: 2 quartos) também levam corte, porque podem ser cômodos diferentes.
4. **De fora só com foto real.** A abertura existe só com foto real de fachada ou vista. Sem ela, o tour começa
   dentro e a tela explica o porquê. A IA nunca cria o prédio nem a vista (dono, 10/11: "sim").
5. **Custo:** até a Etapa 4, o tour conta no teto atual de US$ 40 por mês por cliente. O teste da Etapa 1 tem
   teto de US$ 5, só na Teste Zero (autorizado pelo dono).
6. **Achado, para a Etapa 2:** o "Mobiliar virtualmente" que já existe (`VirtualStaging`, "usar no imóvel") troca a
   foto do imóvel **sem** o aviso "Imagem ilustrativa – mobiliado virtualmente". As regras do projeto
   ([MEDIA-ENGINE.md](MEDIA-ENGINE.md#regras)) exigem esse aviso. A correção entra na Etapa 2.
   - **Correção (11/11):** esse achado estava **errado**.
     - "Usar no imóvel" grava a foto em `meta.staged_photos` e **nunca** troca `meta.photos`.
     - O carrossel de oferta (`catalog-package`) já põe a foto mobiliada junto das reais e acrescenta o aviso da
       ficha (`virtual_staging.disclosure`) na legenda.
     - A página pública e o tour nunca usam foto mobiliada.
     - O que faltava de verdade está na entrada de 11/11 abaixo.
## 2026-11-10 — Aba Agentes só com os robôs (sem cortina, sem cartões) e site mais leve com o logo nos carregamentos (dono)
Pedido do dono: "todo o fluxo deve ser leve, responsivo e a logo deve aparecer em momentos de carregar" + "na tab de agentes não devem existir mais os cards, só os robozinhos sem cortina".
- **Aba Agentes:** a cortina (C.2.1, 07/11) e os 5 cartões saíram. A cena 3D abre direto ao entrar na aba (`FactorySection.tsx`), ocupa a tela abaixo do título (`OPEN_H = clamp(340px, calc(100svh - 230px), 820px)` — nunca maior que a tela, porque no celular o dedo na cena gira a câmera) e tocar num robô abre o painel da estação, cujo "Abrir" leva à aba do agente (as mesmas de antes). Continuam: checagem do aparelho → versão leve 2D com "tentar o 3D mesmo assim", escada de desempenho, "Visão inicial". Enquanto o 3D baixa aparece a prévia estática + o logo. Substitui os itens "Cortina" e "Cartões dos agentes" da decisão de 07/11 abaixo (o texto antigo ficou como histórico).
- **Leveza:** cada página do site virou um pedaço à parte (`src/lib/lazyPage.ts` + `main.tsx`). O JS baixado ao abrir caiu de ~2,4 MB (707 kB comprimido) para ~0,7 MB (215 kB). Com o painel aberto, as outras páginas do painel são pré-baixadas quando o navegador fica ocioso (não com economia de dados), então trocar de aba continua instantâneo. Pedaço antigo sumido depois de deploy → a página recarrega uma vez sozinha (ver PITFALLS).
- **Logo nos carregamentos:** `src/components/BrandLoader.tsx` (logo pulsando + barrinha, só CSS, parado com movimento reduzido). Usado na tela cheia (entrar, checar login/conta) e na área de conteúdo do painel ao trocar de página (o menu lateral fica). Os textos "Carregando…" de dentro das páginas (~45 arquivos) ainda não foram trocados.
- **Rollback:** reverter o commit (não há banco nem function envolvidos).

## 2026-11-10 — Central do dono e "Aprovar a semana"

**Pedido do dono.** Aprovações e Relatórios ficam num menu só, e dá para aprovar no domingo os posts da semana
inteira, para que saiam sozinhos sem um clique por post.

1. **Menu "Central do dono"** (nome escolhido pelo dono) com **Aprovações** e **Relatórios**.
   - "Relatórios" saiu do topo do menu.
   - "Business Progress" continua na seção Progresso.
   - Nenhum endereço de página mudou.
2. **Aprovar a semana = ver e aprovar** (o dono escolheu isso, e não "liberar sem ver").
   - O dono vê os posts planejados de hoje até +7 dias, tira os que não quiser e aprova todos com 1 clique.
   - Cada post fica **aprovado por ele** e **agendado para o seu dia, às 18h**.
   - Na hora de sair valem as travas de sempre: imóvel disponível, CRECI e texto público.
   - Dá para cancelar um ou a semana inteira até a hora de sair.
   - A regra nº 1 continua: nada vai ao ar sem o dono ver.
   - Post de hoje só entra se ainda faltarem 15 min para as 18h.
   - Vídeo ainda sem arquivo fica de fora.
3. **Aviso de domingo.** O plano semanal passa a avisar "Sua semana está pronta", com o link para a Central do dono.
   Antes o aviso dizia "Aprove em Posts".
4. **Exceção ao foco até 17/11.** Até 17/11 a regra é trabalhar só na validação comercial. Esta implementação é
   uma exceção, porque o dono pediu diretamente. O resto do foco não muda.

## 2026-11-10 — Fase 4: direcionamentos do dono (preparação aprovada, implementação não)

A preparação documental (#135) foi aprovada. **A Fase 4 não é implementada agora.**

1. **Lead qualificado.**
   - Os 7 critérios ficam como **proposta**.
   - Os prazos de **30 dias** (duplicidade) e **7 dias** (contestação) são **hipóteses a validar com imobiliárias**.
2. **Estados separados:**
   - **lead válido** (contato + consentimento, sem spam);
   - **lead qualificado** (critérios objetivos, a única base de cobrança futura);
   - **em conversa**;
   - **visita realizada**, além de visita agendada e contestado.

   A etapa manual **"Qualificado" do Funil nunca conta para cobrança** e não pode ser confundida com a qualificação objetiva.
3. **Sem rastreamento persistente no celular na 1ª versão.** Vale:
   - a origem rastreável (link, conteúdo e canal);
   - o identificador do lead;
   - o imóvel, quando houver;
   - o acompanhamento do estado.
4. **Sem preço de lead** antes dos dados reais do piloto.
5. **Tours e leads continuam como receitas separadas** no simulador.

**Até 17/11:** foco na **validação comercial**.
- Conversar com imobiliárias sobre volume de imóveis, frequência de compra de tours e o que é um bom lead (ficha em [PILOTO.md](PILOTO.md), seção 2.2).
- Sem implementação e sem escopo novo.
- Depois da medição de custos e das conversas, voltam os 3 portões da Fase 4.
## 2026-11-10 — Slogan "gerando mais visitas" e aviso de visita no Telegram (dono)

> **Slogan substituído em 23/11** pelo posicionamento "Real Estate Opportunity & Growth Platform" ([23/11](#2026-11-23--posicionamento-real-estate-opportunity--growth-platform)).

**Slogan.**
- O novo slogan é **"Sales Boost — gerando mais visitas para o seu imóvel"**, em inglês "more viewings for your property".
- **Onde aparece:**
  - no topo do site: selo, título "Você cuida dos imóveis. Nós geramos mais visitas.", texto de apoio e rodapé;
  - em `CLAUDE.md`;
  - em `PRODUCT.md`.
- **Regra que continua valendo:** não prometer visita garantida.
- **O texto de apoio diz só o que existe hoje:** leitura do mercado, estratégia, conteúdo e a página de cada imóvel. **O agendamento ainda não é citado**, porque ainda não existe.

**Telegram avisa cada visita agendada pelo link.**
- **O que é:** um requisito do agendamento de visita da Fase 4, registrado em [CONVERSION.md](CONVERSION.md).
- **Quando entra:** junto com o agendamento. Até lá, nenhum código.

## 2026-11-10 — Novo modelo: cenários de tour, lead sem preço e portões da Fase 4 (dono)

**Tours.**
- São 3 cenários: **1, 3 e 5** tours por imobiliária por mês.
- A **hipótese-base é 3**, mas ela é **hipótese a validar** com conversas e pilotos, não demanda comprovada.

**Leads.**
- **Sem preço por enquanto.**
- **Ordem:**
  1. a definição objetiva de lead qualificado;
  2. o acompanhamento da origem até a conversa e a visita;
  3. o preço, com os dados medidos.
- A proposta da definição e o que falta medir estão em [CONVERSION.md](CONVERSION.md).

**Simulador.**
- Tours e leads são **duas linhas de receita separadas**. O resultado do mês considera só os tours até haver preço de lead.
- Fica em um artifact privado do dono ("Simulador Sales Boost").

**Conferência pedida pelo dono (10 imobiliárias, 1 tour).**
- O resultado de **US$ 49,60** está certo com os custos informados:
  - custos: 65 + 19,20 − 8,00 (créditos grátis da Tavily) + 20 = **96,20**;
  - margem dos tours: 150 − 4,20 = **145,80**.
- **De onde vem a diferença.** O cartão "custo por imobiliária" (US$ 8,42) não desconta os créditos grátis; a tabela desconta. Daí os US$ 8,00 de diferença para quem multiplica 10 × 8,42.
- **Correção no simulador v2:** o desconto aparece numa linha própria e o cartão diz que não o inclui.
- **Ressalva:** os créditos grátis são da conta inteira (todas as imobiliárias dividem), então quase somem em escala.

**Fase 4.**
- **Preparada, não implementada.**
- Só começa depois de **3 portões**:
  1. custos medidos (17/11);
  2. demanda validada (perguntas no [PILOTO.md](PILOTO.md); 1 piloto ou 3 conversas);
  3. critérios de qualificação aprovados.

**Objetivo (dono).** Descobrir se o Sales Boost gera demanda comercial de forma consistente e se as imobiliárias pagam por esse resultado.

## 2026-11-10 — Reaproveitamento de prompt sem mudar o texto (passo 3 da economia de custos; dono)

**Regra.** O texto enviado à IA continua **idêntico, palavra por palavra**. Só passa a ser enviado em 2 pedaços:
1. o começo que se repete entre chamadas, marcado para a Anthropic reaproveitar por 5 minutos;
2. o resto.

Como o texto não muda, a qualidade não muda por construção. Por isso **não houve reorganização de prompt**: as oportunidades, cujo texto começa por dados variáveis, ficaram como estavam.

**Onde se aplica.**
- **Peças** (`creative-generate`): a apresentação da empresa + ficha (`preamble`) é o mesmo começo do Diretor, da execução, da refação e do plano B de cada peça, e das peças seguintes da mesma conta.
- **Estratégia, partes 2 e 3** (`strategy-generate`): o contexto da empresa + a tese (`tacticalCtx.stable`).

**Regras de uso** (`_shared/aiCost.ts` → `cachedContent`).
- **Começo curto:** abaixo de cerca de 3.000 caracteres (aproximadamente o mínimo de 1.024 tokens do Sonnet), nada é marcado.
- **Começo que não bate:** se o começo não for igual ao início do prompt, o pedido vai como antes.

**Custo do reaproveitamento.**
- **1ª chamada:** paga 1,25× pelo começo.
- **Chamadas seguintes, dentro de 5 minutos:** pagam 0,1× por ele.

**Como conferir.** Depois de publicar, as colunas `cache_read_tokens` / `cache_write_tokens` (passo 1) mostram se o reaproveitamento aconteceu.

## 2026-11-10 — Pesquisa de mercado compartilhada por bairro (passo 2 da economia de custos; dono)

**Ponto de partida.** As buscas de notícias (Tavily) são montadas só com tema × bairro × cidade da ficha, sem nada de uma imobiliária específica. Duas imobiliárias com imóveis no Leblon faziam a mesma busca duas vezes.

**O que muda.**
- **Reaproveitamento no mesmo dia.** O resultado de cada busca fica guardado por dia em `market_search_cache`, sem `company_id` (é notícia pública). A 2ª imobiliária que fizer a mesma busca no mesmo dia reaproveita o resultado: não gasta crédito e grava custo 0, marcado "reaproveitada" em `agent_performance`.
- **Cada imobiliária continua com o seu.** O filtro de qualidade, a deduplicação e os próprios sinais (`market_signals`) continuam por empresa. Nada de uma imobiliária passa para outra.
- **Falha do cache = busca normal.** Se o cache der erro, a busca acontece como antes: nunca fica sem notícia.
- **No dia seguinte busca de novo**, para trazer notícia nova.

**Arquivos.**
- Código: `_shared/marketNewsRun.ts` (`searchCacheKey`, `dbSearchCache`).
- Migration: `20261110130000_pesquisa_mercado_compartilhada.sql` (tabela nova, RLS ligado e só o servidor acessa).

## 2026-11-10 — Medição completa do custo da IA (passo 1 da economia de custos; dono)

**Contexto.** O dono aprovou os passos 1 a 3 da auditoria de custos (`docs/AUDITORIA-CUSTOS.md`):
1. medição completa;
2. pesquisa de mercado compartilhada por bairro;
3. reaproveitamento de prompt (prompt caching).

**O que este passo grava em `agent_performance`:**
- **Tokens separados:** `input_tokens`, `output_tokens`, `cache_write_tokens`, `cache_read_tokens`.
- **Origem da chamada:** `call_origin` = `cron` (agendamento) ou `manual` (clique de uma pessoa). Serve para separar operação de teste e uso manual.
  - Vale para as oportunidades, os planos de oportunidade e as peças.
  - Na estratégia fica vazio, porque as etapas 2 e 3 são encadeadas pelo próprio sistema e não carregam essa informação.
- **Dólares das oportunidades e dos planos:** antes só gravavam tokens.
- **Preço do cache** (`_shared/aiCost.ts`): escrita a 1,25× a entrada (5 min) ou 2× (1 h); leitura a 0,1×. Sem cache, o valor é igual ao de antes.

**Migration** `20261110120000_agent_performance_custo_detalhado.sql`: só acrescenta colunas. Se ainda não estiver aplicada, o código grava sem as colunas novas (`insertPerf`).

## Decisões anteriores (histórico)

- 01/11 a 09/11/2026: [historico/DECISIONS-2026-11-01-a-09.md](historico/DECISIONS-2026-11-01-a-09.md)
- setembro e outubro de 2026: [historico/DECISIONS-2026-09-a-10.md](historico/DECISIONS-2026-09-a-10.md)
