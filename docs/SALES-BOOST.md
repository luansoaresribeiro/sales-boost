# Sales Boost — Premium Motion Graphics

> **Fonte oficial de verdade da empresa** (dono, 23/11). Quando outro material contradiz este documento, **este vale** e o
> outro é corrigido (ou a mudança é decidida pelo dono e entra aqui primeiro).
> **Reescrito em 09/12 (6)** a partir das decisões de 06/12 a 09/12. O texto anterior (imobiliárias, Estúdio, Pauta, plano
> R$ 199) está guardado em [historico/SALES-BOOST-ate-2026-12-09.md](historico/SALES-BOOST-ate-2026-12-09.md) e descreve o
> produto antigo, que fica no código escondido (chave `LEGACY_DASHBOARD`).
>
> | Material | Responde | Onde está | Estado |
> |---|---|---|---|
> | **Website** | Como apresentamos e vendemos | getsaleboost.com (`src/i18n.ts`) | ✅ 10/12 (5): os 4 vídeos com os nomes novos e os pacotes; falta exemplo em vídeo de cada um no site |
> | **Documentação do produto** | Como o produto funciona | [MOTION](MOTION.md), [TOUR-INTAKE](TOUR-INTAKE.md), [ARCHITECTURE](ARCHITECTURE.md), aba **Fluxo** do painel do dono | ✅ |
> | **Estratégia comercial** | Como vendemos | a escrever | 🔭 (o [PITCH](../pitch/PITCH.md) é do produto antigo) |
>
> **Legenda:** ✅ existe e está em uso · 🔨 em desenvolvimento · 🔭 visão (ainda não existe).

## 1. O que é
O Sales Boost é um **sistema de vídeo premium para qualquer empresa**, produzido no **Higgsfield**. A empresa preenche a
ficha uma vez, escolhe o vídeo, responde poucas perguntas, paga, e o sistema gera, confere e entrega sozinho.

**11/12 (27): a plataforma vai ser whitelabel.** O objetivo não é vender um vídeo, é **fazer parte dos processos da
empresa** (palavras do dono). **Como funciona (11/12 (28)):** a empresa coloca o logo dela e os vídeos saem com a marca dela; **agências** podem comprar a
tecnologia e revender com a marca delas. A marca Sales Boost aparece só como marca d'água discreta (11/12 (29)). Domínio e preço ainda vão ser definidos: [DECISIONS 11/12 (28)](DECISIONS.md).

Em PT e EN. Responsável legal: Luan Soares Ribeiro, sem CNPJ.

## 2. Produtos ("Gerar meus vídeos")
| Produto | O que é | Centro do vídeo | Preço hoje | Estado |
|---|---|---|---|---|
| **Vídeo da sua empresa** (Motion Graphics; antes "Vídeo de apresentação") | motion graphics da empresa, produto ou oferta (7 tipos) | a mensagem e a marca | 30 s R$ 690 · 60 s R$ 990 · 90 s R$ 1.490 (US$ 199/299/449) | ✅ pedido e pagamento · 🔨 geração automática |
| **Vídeo do seu produto** (Product Showcase · HDR) | Hero, Lifestyle, Features & Details, Product Reveal | o produto, sempre o mesmo objeto (fotos reais) | 30 s R$ 490 · 60 s R$ 690 · 90 s R$ 990 (US$ 149/199/299) | ✅ pedido · 🔨 geração |
| **Comercial** (Anúncio cinematográfico, 10/12 (4)) | anúncio de produto/serviço, de oferta ou da marca, feito das fotos reais (sem atores de IA) | a venda: gancho, uma mensagem, prova real, chamada | igual ao vídeo do produto | ✅ pedido · 🔨 geração |
| **Passeio pelo seu espaço** (Tour virtual · HDR) | tour em vídeo + tour interativo (fotos reais, setas só em ligação real, 360° opcional) | a experiência do espaço | a partir de R$ 790 / US$ 249 (por nº de ambientes) · mobiliar R$ 49 / US$ 15 | ✅ coleta e interativo · 🔨 geração em vídeo |

Preços de 11/12 (25): em português cobra em real, em inglês em dólar.

**11/12 (26): à venda só o vídeo do produto e o passeio pelo espaço.** O vídeo da empresa e o comercial ficam guardados
no código; o vídeo da empresa vira bônus (mais de 3 vídeos ou plano mensal). Quem compramos primeiro: [pitch/icp](../pitch/icp/README.md).

Abas do cliente: **Gerar meus vídeos** · **Espaços** · **Produtos** · **Meus vídeos**. Guia na primeira entrada.

## 3. Como funciona
- **Arquitetura 2.0 (10/12):** pedido → direção criativa → desenvolvimento visual → produção do vídeo → estúdio de
  pós → controle de qualidade, com 3 cérebros de etapa (Diretor Criativo, Diretor de Fotografia, Pós-Produção) e 2
  checagens (movimento e visual), nos 4 tipos de vídeo. **Som (10/12 (14)):** o vídeo sai sem música (o cliente põe a dele no
  Instagram) e sempre com efeitos sonoros ligados à câmera.
1. **Ficha da empresa** (curta, 12 perguntas): nome, segmento, cidade, idioma, site, Instagram, o que vende, cliente
   ideal, diferenciais, logo, cores e contato.
2. **Perguntas por vídeo:** tipo, objetivo, chamada, conteúdo opcional, som e estilo. O Showcase escolhe entre os
   produtos cadastrados; o tour, entre os espaços.
3. **Pagamento** (Stripe).
4. **Produção** pela **receita do tipo** (aba Fluxo). Desde 09/12 (8), o **Higgsfield pela API** faz o visual e o **nosso estúdio** faz a pós-produção (texto, logo, som e cor); fluxo: direção visual escolhida pelo sistema → blueprint → cenas no Higgsfield (Higgsedit no centro;
   texto, logo e números sempre nele) → **checagem técnica e criativa (nota ≥ 4)** → entrega. **Sem narração:** o som é
   música, ambiente e efeitos que reforçam a imagem (09/12 (7)). Sem aprovação do dono (09/12 (3)); a
   checagem segura só o vídeo com problema e avisa. Teto de gasto por vídeo e por dia.
5. **Entrega** no painel, em qualidade original. Uma rodada de revisão.

## 4. Diferencial
- **O principal (dono, 10/12): vídeos que não parecem IA e nunca dois iguais.** Cada vídeo do mesmo produto sai com
  outra abordagem (Revelação, Material, Ritual de uso, Arquitetura, Luz do dia, Ambiente) e outros planos; a checagem
  reprova o que parece IA (câmera impossível, deformação, brilho plástico) e o que repete um vídeo anterior.
- **Receita escrita por tipo de vídeo** (centro, etapas, sempre/nunca, checagem, custo), visível ao dono na aba Fluxo.
- **Verdade do cliente:** foto de produto e de espaço sempre real; nada inventado (arquitetura, produto, números).
- **Aprendizado dos testes (09/12 (6)):** cada teste é analisado (o que acertou e o que errou); o aprendizado aparece no
  Fluxo e vira regra da receita quando o dono confirma. 🔨
- **Controle de resultado:** custo de cada vídeo medido; checagem antes da entrega.

## 5. Modelo de negócio
- Venda por vídeo (pacotes acima). Preços do Showcase e do tour interativo ficam **por último** (dono, 08/12 (2)).
- Guardados, sem valer hoje: plano R$ 199 e avulsos de 30/11; Boosts; preço de lead.

## 6. Regras que valem sempre
Nada vai ao público sem aprovação do dono (post, DM, anúncio) · foto real · a IA de vídeo nunca escreve texto · nunca
inventar números · respeitar o teto de custo. Lista completa: [CLAUDE.md §3](../CLAUDE.md).

## 7. Visão
Ser a plataforma de vídeo premium, whitelabel, que vive dentro do processo comercial das empresas (11/12 (27)): cada vídeo sai de uma receita testada, e cada teste
deixa a receita melhor. 🔭 Catálogo de estilos completo, modelo 3D do produto, vídeo em EN no tour.

## 8. O que mudou neste documento
- **11/12 (28):** whitelabel para a empresa (logo dela) e para agências (revenda com a marca delas).
- **11/12 (27):** whitelabel e "fazer parte dos processos da empresa" (§1 e §7).
- **10/12:** diferenciação no §4 (não parece IA + variedade por abordagem).
- **09/12 (6):** reescrito para a direção atual (06/12 a 09/12). O posicionamento imobiliário de 23/11 e o modelo de 30/11
  foram para o histórico.

> **11/12 (21):** o Product Showcase vale para **peça pronta** e para **material** (pedra, porcelanato, madeira…): o material aparece aplicado nos ambientes que o cliente escolhe ("Em qual ambiente?", até 3).
