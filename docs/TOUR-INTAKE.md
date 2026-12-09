# Tour virtual — coleta estruturada (dono, 08/12)

Pedido do dono: especificação "AI Virtual Property Tour Intake System" — antes de gerar, coletar, organizar e validar tudo o
que o vídeo precisa (ambientes, ligações reais, fotos por ambiente, preferências) e transformar num roteiro cena a cena.
Vale para **qualquer espaço físico** (decisão 07/12 (3)); campos de imóvel (quartos, suítes) só aparecem quando cabem.

## 1. Auditoria do que já existia (08/12)

| Peça | Onde | O que faz | Situação |
|---|---|---|---|
| Cadastro do espaço e fotos | aba Espaços (`SpacesPage`), `marketing_ai_knowledge` (`kind='product'`, `meta.photos`) | fotos 4:5 no bucket `post-images` | ✅ no ar (P2) |
| Geração no Higgsfield | `_shared/tourEngine.ts` | API `api.higgsfield.ai`, **Kling 3.0 Standard image-to-video**, `image_url` + `last_image_url` (foto final), duração por trecho, sem som; consulta de status; reenvio do que não foi aceito; motivo da falha em português | ✅ usado em produção no produto antigo: 6 tours completos (US$ 12,18) e 21 vídeos curtos, último em 13/11 |
| Montagem | `assembleStep` + trabalhador `studio_queue` (GitHub Actions) | junta os trechos em 9:16 com encerramento | ✅ |
| Ambientes por IA | `_shared/photoSpaces.ts` (Claude visão) | agrupa fotos do mesmo ambiente | ✅ existe; pago (centavos por espaço) |
| Mapa de ligações por IA | `_shared/spaceLinks.ts` | só aceita ligação com foto que a prove | ✅ existe; pago (US$ 0,72 no teste da Tespon) |
| Cobertura e tour em partes | `tourCoverage.ts`, `tourParts.ts`, `tourOrder.ts` | partes social/íntima/lazer, ≤ 8 passagens | ✅ puro, testado |
| Capacidades conferidas no Higgsfield (08/12) | catálogo de modelos | Kling 4.0, MiniMax H3 e FLUX 3 Video aceitam **quadro inicial e final**; Kling 3.0 Turbo só inicial | conferido, sem gerar |

**O que faltava:** a coleta guiada (ambientes, ligações informadas pelo cliente, fotos por ambiente, preferências), uma
validação antes de gastar e um roteiro estruturado. O motor antigo deduzia tudo das fotos e da ficha; agora o cliente
confirma e a IA só sugere.

## 2. Jornada do cliente
Espaços → **🎬 Montar tour virtual** → assistente em 7 passos, com gravação automática e retomada:
1. **Visão geral:** nome, área, andares, quartos, suítes e banheiros (só para imóvel), mobília, área externa e o que é especial. O resto fica em "Mais detalhes".
2. **Ambientes:** já vêm do Espaço (o "ambiente" de cada foto). O cliente confirma, renomeia, escolhe o tipo, o andar e se entra no tour. Detalhes opcionais: paredes, piso, teto, janelas, portas, fixos, o que não pode mudar, luz, destaque e movimento.
3. **Ligações:** mapa de bolinhas e linhas. Toca num ambiente e marca com quais ele se comunica (porta, passagem aberta, corredor, escada, elevador), e se a passagem deve aparecer.
4. **Fotos:** cada ambiente com a sua área. Tipos de foto: principal (★), outro ângulo, detalhe, porta/entrada e passagem. Dá para reordenar, mover de ambiente, deixar de fora ou enviar mais. Inclui o guia "Como fotografar" e o aviso "há fotos novas no Espaço".
5. **Sequência:** ordem do vídeo (arrastar no computador, setas no celular). Entre dois ambientes mostra **caminha** ou **corte**, com o motivo e o ambiente de passagem sugerido.
6. **Estilo:** realista (padrão), cinematográfico, luxo ou minimalista; ritmo; câmera; caminhar ou cortar; prioridade; área externa; duração desejada.
7. **Revisão:** nota de prontidão, problemas em três níveis com atalho para corrigir, resumo de cada parte com "Editar", e "O que vai ser gerado". O botão **Gerar roteiro do tour** trava a versão e grava o roteiro.

## 3. Regras (puras, `src/lib/tourIntake.ts` = `_shared/tourIntake.ts`, 31 testes)
- **Ordem ≠ ligação:** são guardadas separadas.
  - **Caminhada** só com ligação informada pelo cliente, confirmada, visível e acessível.
  - **Troca de andar** só por escada ou elevador.
  - Fora disso é **corte editorial**, declarado na tela e no roteiro.
  - Ligação vinda da IA ou da planta nasce "sugerida" e só vale depois que o cliente confirma. Isso segue a regra do dono de 19/11: "melhor deixar desconhecida do que criar uma conexão errada".
- **Validação antes de gastar:**
  - **Impede gerar:** sem ambiente, ambiente do tour sem foto ou só com foto escura/pequena, posição repetida, foto quebrada, ligação inválida.
  - **Atenção:** nome repetido, foto solta, repetida, tremida ou clara demais, ligação a confirmar, andar sem escada, sem ligações, duração acima da desejada.
  - **Sugestão:** ambiente com uma foto só, ambiente de passagem que deixaria o caminho contínuo.
  - A nota vai de 0 a 100 e **nunca passa de 49 com algo que impede**.
- **Roteiro cena a cena:** para cada cena, ambiente, foto inicial e final, segundos, movimento, prompt, restrições negativas fixas e o que preservar. Também separa **fatos do cliente**, o que foi **inferido pela regra** e o que está **faltando**. A preferência criativa fica à parte. A IA nunca preenche um fato.
- **Prompt em 7 partes (dono, 09/12 (7)):** PRESERVATION · SHOT · CAMERA · MOVEMENT · LIGHTING · VISUAL TREATMENT · ENDING,
  mais as restrições negativas fixas. A câmera fica separada do estilo (`MOVE_SPEC` × `TREATMENT`). A perspectiva é sempre
  a da foto, sem lente forçada, e a luz é a real das janelas.
  - **Planos:** avançar, panorâmica, quase parada, **lateral**, **detalhe** e **ambiente**.
  - **Automático com ritmo:** os ambientes sociais alternam avançar e lateral; vista e piscina = ambiente; externas = panorâmica.
- **Fotos:** medidas no navegador, sem IA e sem custo: tamanho, luz média, nitidez e hash 8×8 para achar repetidas.
  - Foto pequena ou escura conta como inutilizável.
  - "Tremida" é só aviso: a medida ainda não foi calibrada com fotos reais.

## 4. Dados (migration `20261209120000_tour_coleta`, só acrescenta)
- **Tabelas novas** (todas fechadas ao navegador; só a função `tour-intake` acessa, conferindo a empresa):
  - `tour_projects`: 1 por espaço; situação, passo, versão, versão travada, visão geral, preferências, prontidão.
  - `tour_rooms`.
  - `tour_connections`: par único por tour.
  - `tour_photos`: referência ao arquivo do bucket, sem duplicar.
  - `tour_scenes`: roteiro por versão travada, com situação, tentativas, `job_ref`, resultado e custo por cena.
- **`tour_save_draft`:** gravação atômica com conferência de versão. Outra aba gravou antes: devolve −1 e a tela avisa. Recusa um id de ambiente de outro tour. Testada no banco com rollback.
- **Fatos, preferências e geração ficam separados:** fatos em `overview`, `facts` e `tour_connections`; preferências em `prefs`; geração em `tour_scenes`.

## 5. Geração no Higgsfield (construída 08/12 (3); teste real espera verba)
- **Partes** (dono, 08/12 (3): "divide em partes como você recomendou"):
  - o roteiro cobre o espaço inteiro;
  - passou de 1 minuto, `planParts` divide em partes de até ~50 s, cortando de preferência onde muda a área (social, íntima, lazer, serviço, fachada), seguindo a regra de 20/11;
  - a caminhada que cruzaria de uma parte para outra não é gerada (vira corte e não se paga);
  - uma última parte com menos de 12 s junta com a anterior.
- **Motor:** é o mesmo que já produziu tours no produto antigo.
  - Cada parte vira uma linha em `video_tours` (`plan.kind='tour'`, `plan.tour_project_id`, `plan.part`), criada pela função `tour-produce`.
  - A rotina que já existe (`item-videos-tick-5min` → `creative-generate` → `item-videos` tick) manda cada cena ao Higgsfield:
    - Kling 3.0 Standard, sem som;
    - cena de ambiente com a foto principal como quadro inicial;
    - caminhada com o quadro inicial e a foto principal do próximo ambiente como quadro final (`last_image_url`);
    - as restrições vão junto no texto.
  - Acompanha a geração e, com as cenas prontas, entrega ao estúdio (fila do GitHub Actions), que monta o vídeo vertical da parte.
  - **Nenhum cron novo.**
- **Controle de gasto:**
  - o "Produzir" do dono só cria as partes; o envio começa no tick seguinte (até 5 min);
  - o dono define o teto do tour (padrão: 1,5 × estimativa; máximo US$ 60), e a estimativa precisa caber nele;
  - cena gerada que falha **não é refeita sozinha** (decisão de 11/11); o dono usa **"Refazer cena"**, que reabre só aquela cena e só se couber no teto;
  - o que foi gasto na tentativa anterior soma em `redo_usd`;
  - pedido que o Higgsfield nem aceitou (sem cobrança) é reenviado sozinho até 2 vezes;
  - sem crédito, a cena falha com "sem crédito no Higgsfield".
- **Idempotência:**
  - "Produzir" passa `ready/paid → producing` numa troca condicional (duas abas não criam partes em dobro);
  - "Refazer" é condicional na data da última mudança da parte;
  - criar as partes falhou: elas são canceladas e o tour volta.
- **Painel do dono** (Produção → 🏠 Tours virtuais): situação do tour, cada parte (na fila / gerando / montando / pronta / parou), cada cena (✓ … ✕ com o motivo), gasto × teto e o vídeo de cada parte.
  - Todas as partes prontas: o tour vai para `review`.
  - Sem pagamento ainda (P3), só sai "Produzir (teste)".
- **Não é tour 3D nem 360°**, e a tela diz isso.
- **Falta:** pagamento (P3), entrega ao cliente e o 1º teste real (verba).

## 6. Casos-limite
| Caso | Comportamento |
|---|---|
| Estúdio / ambiente único | 1 cena, sem caminhada |
| Sala e jantar integrados | um ambiente só ou dois ligados por "passagem aberta" |
| Duplex / vários andares | andar por ambiente; troca de andar só por escada ou elevador, senão corte com aviso |
| Várias entradas / várias portas | várias ligações por ambiente; a sequência escolhe a ordem |
| Sem luz natural, banheiro sem janela | sem bloqueio; o roteiro não inventa janela (restrição fixa) |
| Sem planta | tudo funciona à mão; a planta é opcional (T4) |
| Foto faltando | impede gerar para ambiente do tour; fora do tour, não |
| Foto repetida ou no ambiente errado | aviso de repetida; o cliente move a foto de ambiente |
| Vazio, em reforma | "Mobília: vazio" na visão geral; o tour mostra o que está nas fotos |
| Área externa, garagem, depósito, varanda | tipos próprios; externa pode ficar de fora numa escolha só |
| Ambiente que não deve aparecer | "Fora do tour"; continua nas ligações (pode ser passagem sugerida) |
| Tour fora da ordem da planta | permitido; vira corte onde não há ligação |
| Só alguns ambientes | marcar fora do tour |
| Envio interrompido | a foto só entra no rascunho depois de subir; falha avisa quantas não subiram |
| Sessão interrompida | rascunho gravado sozinho; volta no último passo |
| Duas abas | conferência de versão: a segunda é avisada, nada é sobrescrito |
| Fotos mudaram no Espaço depois | aviso "fotos novas no Espaço" com "Trazer para o tour"; editar depois do roteiro destrava (volta a rascunho) e pede gerar de novo |
| Tour já em produção | tela só de leitura; o servidor recusa gravar |

## 7. Segurança
- Tabelas sem acesso direto do navegador; a função confere o login e a empresa.
- O rascunho é sanitizado no servidor: ids, enums, tamanhos e https.
- A foto precisa estar no bucket da **própria** empresa.

## 8. Fases
| Fase | O que | Custo | Situação |
|---|---|---|---|
| T1 | Dados, regras, função `tour-intake`, testes | 0 | 🧪 este PR |
| T2 | Assistente de 7 passos, gravação automática, medida das fotos | 0 | 🧪 este PR |
| T3a | Partes + produção cena a cena pelo motor existente + painel do dono ("Produzir", "Refazer cena") | 0 | 🧪 08/12 |
| T3b | 1º tour de teste no Higgsfield | Higgsfield: **pede verba ao dono** | ⏳ |
| T3c | Pagamento (R$ 97) e entrega ao cliente | 0 | ⏳ |
| T4 | IA opcional: sugerir o tipo do ambiente pela foto e ler a planta (sugestão, o cliente confirma) | IA paga: **pede teto ao dono** | ⏳ |
| T5 | Inglês no assistente (hoje só português) | 0 | ⏳ |

## 9. Testes
- `scripts/test-tour-intake.mjs` (31): semente do Espaço, ordem ≠ ligação, caminhada só com ligação, troca de andar,
  passagem sugerida, fotos ruins/repetidas/faltando, estúdio, externa, ordem repetida, ligação sugerida, preferência
  "cortes", fato × inferido × faltando, duração, sanitização.
- **Banco** (rollback): gravação, conflito de versão, remoção em cascata.
- **Navegador** (Playwright, celular e computador, dados de exemplo): os 7 passos, gravação automática (2 gravações; ligações e medidas das fotos gravadas), "Gerar roteiro". Sem rolagem lateral.
- `scripts/test-tour-production.mjs` (13): trechos na ordem, foto final só na caminhada, nada enviado ao montar, gasto,
  situação das partes, refazer só a cena que falhou e só dentro do teto.
- `scripts/sim-tour-engine.ts` (10, `deno run --allow-env`): o motor que já existe, com um Higgsfield falso.
  - O 1º tick envia as 3 cenas com as fotos e durações certas.
  - Cena que falha não é reenviada.
  - "Refazer cena" reenvia só ela.
  - As URLs saem na ordem do roteiro para a montagem.
- **Ponta a ponta até o vídeo:** só no T3b, com verba aprovada.

## 10. Limites conhecidos
- As fotos do Espaço já chegam recortadas em 4:5 e 1080×1350. Por isso "pequena demais" só é medida em foto enviada pelo assistente, onde se mede a original.
- O hash 8×8 pode confundir ambientes muito parecidos (é só aviso).
- Assistente só em português (T5).

## 11. Tour interativo com 360 opcional (dono, 09/12)
- **Por quê:** o dono queria fazer o tour imersivo com fotos normais.
  - Foto normal não vira 360 sem a IA inventar paredes, cantos e portas que não aparecem, o que fere a regra 4.
  - O Higgsfield não tem modelo de 360; o 3D dele é para objetos (conferido em 09/12).
  - Escolha do dono: **"Interativo + 360 opcional"**.
- **Como é:**
  - usa os mesmos ambientes, fotos e ligações do assistente;
  - no link `/t/<código>`, cada ambiente aparece em tela cheia com a foto principal real;
  - os botões "Ir para…" aparecem **só para ligação física confirmada** (a mesma regra da caminhada do vídeo); os outros ambientes ficam no menu "Ambientes";
  - o ambiente com **foto 360** (equiretangular 2:1, de câmera 360 ou do modo panorama 360 do celular) gira por completo: arrastar para olhar em volta, roda ou pinça para aproximar.
- **Visualizador:** feito com o three.js que o projeto já usa (`src/pages/tour/PanoramaView.tsx`), sem biblioteca nova, e carregado só quando o ambiente tem foto 360.
- **Foto 360:**
  - botão "＋ 360°" em cada ambiente;
  - só aceita proporção 2:1 com 2000 px de largura ou mais (`isPanorama`); outra foto é recusada com uma explicação;
  - sobe **sem o recorte 4:5**, com no máximo 8192 px de largura (`tour_photos.role = 'panorama'`), uma por ambiente;
  - nunca vira cena do vídeo e não entra na aba Espaços;
  - um ambiente só com foto 360 não publica: precisa de uma foto normal.
- **Publicar:**
  - no passo Revisão: "Publicar tour interativo", com "Abrir", "Copiar link", "Copiar código para o site" (`<iframe>`) e "Despublicar";
  - exige foto boa em cada ambiente do tour;
  - o link é secreto (`tour_projects.share_token`) e o mesmo continua valendo se publicar de novo;
  - o que mudar no assistente aparece no publicado.
- **Página pública:**
  - não é indexada (`/t/*` com `noindex`) e não mostra o aviso de cookies, porque não usa cookie de análise;
  - o idioma é o da empresa, com troca PT/EN no cabeçalho.
- **`public_get`:** devolve só o nome do espaço, os ambientes, as fotos, as ligações e o idioma (pt/en); nada além disso da empresa.
- **Limites:**
  - não é 3D nem "andar livre": é navegação entre fotos reais, com giro onde houver foto 360;
  - se o tour já está em produção de vídeo, o assistente fica só de leitura, e publicar o interativo também fica travado ali (ajuste futuro);
  - preço do tour interativo: por último (PP).
- **Testes:**
  - `test-tour-intake` (+8): proporção 360, setas só em ligação confirmada, 360 fora do vídeo, precisa de foto normal;
  - navegador, celular e computador:
    - 360 gira ao arrastar;
    - "Ir para Cozinha" troca de ambiente;
    - link inválido mostra "não disponível";
    - foto comum recusada no "＋ 360°";
    - publicar mostra o link.
