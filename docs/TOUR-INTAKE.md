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

## 5. Geração no Higgsfield (fase T3, depende de verba aprovada)
- **Modelo:** um trecho por cena, a partir do roteiro travado.
  - Cena de **ambiente**: foto principal como quadro inicial.
  - **Caminhada**: foto da passagem (ou principal) como quadro inicial e foto principal do próximo ambiente como quadro final (`last_image_url` do Kling 3.0, já usado em produção).
  - **Corte**: não gera trecho.
  - Sempre sem som e sem texto.
- **Cada cena tem situação própria** em `tour_scenes`:
  - cena que falha é refeita sozinha, sem refazer as que deram certo;
  - repetir o pedido não cria trabalho duplicado (chave: tour + versão + posição);
  - a montagem final reaproveita o trabalhador atual.
- **Antes de enviar:** revalida, confere o saldo e o teto da verba, e mostra o custo estimado. Hoje a estimativa é US$ 0,084/s, medida no extrato de 11/10.
- **Não é tour 3D nem 360°:** é um vídeo que passeia pelos ambientes. A tela diz isso.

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
| T3 | Pagamento (R$ 97) → painel do dono → geração cena a cena + montagem + entrega | Higgsfield: **pede verba ao dono** | ⏳ |
| T4 | IA opcional: sugerir o tipo do ambiente pela foto e ler a planta (sugestão, o cliente confirma) | IA paga: **pede teto ao dono** | ⏳ |
| T5 | Inglês no assistente (hoje só português) | 0 | ⏳ |

## 9. Testes
- `scripts/test-tour-intake.mjs` (31): semente do Espaço, ordem ≠ ligação, caminhada só com ligação, troca de andar,
  passagem sugerida, fotos ruins/repetidas/faltando, estúdio, externa, ordem repetida, ligação sugerida, preferência
  "cortes", fato × inferido × faltando, duração, sanitização.
- **Banco** (rollback): gravação, conflito de versão, remoção em cascata.
- **Navegador** (Playwright, celular e computador, dados de exemplo): os 7 passos, gravação automática (2 gravações; ligações e medidas das fotos gravadas), "Gerar roteiro". Sem rolagem lateral.
- **Ponta a ponta até o vídeo:** só na T3, com verba aprovada.

## 10. Limites conhecidos
- As fotos do Espaço já chegam recortadas em 4:5 e 1080×1350. Por isso "pequena demais" só é medida em foto enviada pelo assistente, onde se mede a original.
- O hash 8×8 pode confundir ambientes muito parecidos (é só aviso).
- Assistente só em português (T5).
