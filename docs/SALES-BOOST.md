# Sales Boost — Real Estate Opportunity & Growth Platform

> **"Identificamos oportunidades comerciais para imobiliárias e ajudamos a transformá-las em ações."**
>
> **Princípio orientador:** *"We don't just help real estate agencies create content. We help them identify opportunities
> and turn them into action."*
>
> **Fonte oficial de verdade da empresa** (dono, 23/11/2026). Para funcionários, parceiros, investidores, desenvolvedores e
> potenciais clientes. Consolida o posicionamento do Sales Boost; não descreve uma empresa nova. Decisões de origem:
> [posicionamento](DECISIONS.md#2026-11-23--posicionamento-real-estate-opportunity--growth-platform) ·
> [fonte de verdade](DECISIONS.md#2026-11-23-2--sales-boostmd-é-a-fonte-oficial-de-verdade-princípio-orientador). Quando outro material contradiz este documento, **este documento vale** e o outro
> é corrigido (ou a mudança é decidida pelo dono e entra aqui primeiro).
>
> **Três materiais derivam daqui** (o site não vende uma coisa, o produto entrega outra e a documentação descreve uma
> terceira):
>
> | Material | Responde | Onde está hoje | Estado |
> |---|---|---|---|
> | **Website** | Como apresentamos e vendemos o Sales Boost | site getsaleboost.com (`src/i18n.ts`, páginas públicas) | ✅ alinhado em 01/12: "Conteúdo imobiliário sem sair do escritório", tour de exemplo tocando no celular, Estúdio no computador e preços (§7) |
> | **Product Documentation** | Como o produto realmente funciona | [PRODUCT](PRODUCT.md), [ARCHITECTURE](ARCHITECTURE.md) e os docs de área | ✅ interno, para os agentes; versão para cliente ainda não existe |
> | **Sales Strategy** | Como adquirimos imobiliárias e monetizamos | [PILOTO](PILOTO.md), [PITCH](../pitch/PITCH.md) | ⚠️ pitch desatualizado (D7); estratégia comercial a escrever a partir daqui |
>
> **Legenda usada neste documento:** ✅ existe e está em uso · 🔨 em desenvolvimento · 🔭 visão (ainda não existe).

## 1. O que é o Sales Boost
> **Direção final (dono, 02/12 — [decisão](DECISIONS.md#2026-12-02-2--direção-final-do-imóvel-à-oportunidade-icp-imobiliárias-pequenas)):**
> substitui o texto de 30/11 (5) "tecnologia de vídeo como produto". O vídeo continua no produto, mas como uma das peças.

O Sales Boost é **o sistema que transforma o conhecimento do negócio imobiliário em estratégia, conteúdo e oportunidades
comerciais**, aprendendo com os resultados. **Não vendemos créditos de IA; vendemos resultados comerciais.**

A pergunta central que orienta o produto é:

> **"O que vale a pena comunicar sobre este imóvel, para quem, e como transformar isso em uma oportunidade de venda?"**

Para cada imóvel cadastrado, o Sales Boost monta uma **estratégia de divulgação** (ângulo, para quem, por quê — só com
fatos do cadastro e sinais de mercado com fonte), sugere as **peças** certas (criativo de oferta, carrossel, tour virtual,
mobiliado), produz as peças que o cliente escolher, e entrega tudo **pronto para revisar, aprovar e baixar**, com a legenda
e o link do imóvel. O cliente publica onde quiser; nada sai da plataforma sozinho. As **oportunidades** (visualizações,
contatos, visitas marcadas pelo corretor) voltam para o sistema e orientam a próxima estratégia. Visita garantida nunca é
prometida.

**Diferencial em 3 camadas:** inteligência de negócio (entende o imóvel, o público e o mercado) · execução especializada
(estratégia → formato → conteúdo, sem o cliente precisar saber IA ou prompt) · aprendizado comercial (o que gerou contato
orienta o próximo conteúdo). Não competimos com ferramentas de geração de vídeo; usamos elas como motor.

Em uma frase, o princípio que orienta a empresa: *"We don't just help real estate agencies create content. We help them
identify opportunities and turn them into action."*

O Sales Boost **não é** uma agência (não vende resultado nem publica por você). É a tecnologia na mão da imobiliária,
com uma camada de inteligência que nenhuma ferramenta genérica de vídeo tem.

## 2. O problema que resolvemos
Imobiliárias recebem informação o tempo todo: movimentos do mercado, novos empreendimentos e lançamentos, tendências
regionais, mudanças no comportamento de quem compra ou aluga, ações da concorrência, oportunidades em certas regiões,
imóveis e públicos.

Ter acesso à informação não é o mesmo que saber o que fazer com ela. Muitas imobiliárias não têm estrutura, tempo ou
processo para transformar informação em decisão comercial e decisão em ação. O resultado é oportunidade perdida e esforço
de divulgação sem direção.

O Sales Boost resolve essa desconexão entre **informação → oportunidade → estratégia → execução → resultado**.

## 3. Para quem é
**ICP inicial (dono, 02/12, substitui a ordem de 01/12):** imobiliárias independentes de **2 a 10 corretores** e **corretores autônomos com carteira ativa**, que divulgam imóveis toda semana por Instagram e WhatsApp, sem profissional de marketing. Não são o primeiro cliente: grandes imobiliárias com marketing próprio, corretores com 1–2 imóveis, quem busca só vídeo cinematográfico sob encomenda. Os segmentos abaixo ficam **para depois do piloto**.

**Segmentos (dono, 01/12):** o que une os clientes é vender algo **visual que já tem foto real** — um **espaço** ou um
**produto**. A abertura é **em ordem**, e o próximo segmento só abre quando o anterior tiver 1 cliente pagante:
1. **Imobiliárias** (hoje) e **hospedagem** — Airbnb / aluguel por temporada e hotel/pousada (mesmo tour, mobiliado e
   criativo de oferta; muda a ficha);
2. **e-commerce** (criativo e reel de produto; sem tour);
3. **fitness** e **turismo** (por último: fitness vende aula e pessoas, o tour ajuda menos).

Cada segmento tem a sua versão da plataforma (a ficha muda o catálogo: "Meus imóveis", "Minhas acomodações", "Meus
produtos"…) e a sua página no site.

Foco do segmento imobiliário: **imobiliárias com equipes de corretores e operação comercial** que precisam identificar oportunidades e
transformá-las em ações. Em especial:
- imobiliárias pequenas e médias;
- equipes de corretores independentes;
- imobiliárias especializadas em determinados mercados ou regiões;
- operações que precisam melhorar a presença digital e a captação de clientes.

A identidade da empresa **não é limitada a uma região**. Hoje a operação acontece no **Brasil** (principalmente o Rio de
Janeiro, em português) e nos **EUA** (aberto em 17/11/2026, em inglês, com ficha própria). O corretor autônomo também pode
usar a plataforma.

## 4. Como funciona: as cinco etapas
O produto é organizado em cinco etapas encadeadas. Cada uma alimenta a seguinte.

| Etapa | O que faz | Estado hoje |
|---|---|---|
| **1. Market Intelligence** | Monitora notícias e sinais do mercado da região da imobiliária, com fonte e data, e filtra o que é fraco (patrocinado, guia, ocorrência isolada). | ✅ coleta diária com fonte; sinais por empresa |
| **2. Opportunity Engine** | Avalia se um sinal é uma oportunidade comercial **real para aquela imobiliária**, cruzando com os imóveis dela. | ✅ oportunidades com evidência e trava contra afirmação sem fonte; 🔨 qualidade em validação |
| **3. Strategy Agent** | Transforma oportunidades e o contexto da imobiliária em estratégia: o que fazer, por que, para quem e com qual objetivo. | ✅ estratégia ativa por empresa, com mix semanal |
| **4. Estúdio de vídeo** | Gera o vídeo/criativo que a decisão pede, só com fotos reais, para baixar: tour do imóvel inteiro, mobiliado em vídeo, apresentação da empresa, criativo e reel de oferta. | ✅ tour contínuo (cobertura parcial) e mobiliado; 🔨 vídeo do mobiliado (pronto, sem prova), apresentação, criativo, reel. Posts e publicação desligados em 30/11 |
| **5. Aprendizado** | Cada vídeo baixado, refeito ou descartado melhora as instruções do próximo; mais vídeos = mais XP = mais desconto. | 🔨 em construção (30/11) |

**Sinal ≠ tendência ≠ oportunidade.** Um **sinal** é um fato com fonte (ex.: uma notícia de lançamento num bairro). Uma
**tendência** é um padrão que se repete em vários sinais. Uma **oportunidade comercial** só existe quando há contexto,
justificativa, relevância para o negócio, um público ou imóvel envolvido, uma ação possível e evidência que sustente a
recomendação. O Opportunity Engine não cria oportunidade sem essas partes.

**Regras que valem em todas as etapas:** nada sai da plataforma sozinho (o cliente baixa); foto de imóvel é sempre real e a
IA nunca escreve texto na imagem; nunca se inventa número (preço, metragem, mercado, resultado); o que é de cada setor vive
na ficha (`vertical_playbooks`), não no código.

## 5. Produtos: um ecossistema integrado

### Sales Boost Platform (o produto principal)
Inteligência de mercado, identificação de oportunidades, estratégia e execução comercial, com aprovação humana em cada
publicação. Inclui o cadastro de imóveis com pontos fortes marcados pelo corretor, que orientam o que cada peça mostra,
e uma visão honesta do resultado: cada número mostra a fonte e o que ainda não é medido aparece como "não medido".

### Property Studio / Virtual Tours
Produção e apresentação digital do imóvel: **tour virtual** feito só a partir das fotos reais (sem inventar passagem entre
cômodos), **mobiliado virtual** de cômodo vazio (sempre com o aviso de imagem ilustrativa) e materiais de apresentação.
- ✅ tour contínuo; ✅ indicador de cobertura do imóvel e lista das fotos que faltam; ✅ mobiliado com trava que recusa
  foto que mudaria a arquitetura.
- 🔨 tour do **imóvel inteiro**, em partes, com conferência de destino de cada passagem.
- É também uma **fonte de receita transacional** em estudo: serviço por imóvel ou por pacote de produção (seção 7).

### Criativos e vídeos de oferta (30/11)
Criativo de oferta (imagem com foto real, marca e preço pelo nosso modelo de arte), reel de oferta e vídeo de apresentação
da imobiliária. "Tem que ser bonito": qualidade antes de quantidade. 🔨 em construção. Os posts diários e a publicação no
Instagram foram desligados em 30/11 (código guardado).

## 6. Diferencial
O diferencial não é "usar IA". É **conectar cinco elementos** que normalmente ficam separados:
1. inteligência de mercado;
2. contextualização da oportunidade para cada imobiliária e seus imóveis;
3. decisão estratégica;
4. execução da ação recomendada;
5. aprendizado com o resultado.

Ferramentas tradicionais ajudam a criar conteúdo, gerenciar contatos ou apresentar imóveis. O Sales Boost responde a uma
pergunta anterior: **qual oportunidade comercial merece nossa atenção e como podemos aproveitá-la?**

O Sales Boost **não pretende substituir** CRMs nem ferramentas especializadas. Pode atuar como uma camada complementar de
inteligência e execução comercial ao lado delas (🔭 integrações com CRM ainda não existem).

## 7. Modelo de negócio (3 níveis, dono 30/11)
| Nível | Para quem | O que recebe |
|---|---|---|
| **Grátis** | Imobiliária nova, sem pagar | Inteligência de mercado e oportunidades. Pode comprar qualquer geração avulsa. |
| **Plano pago** (R$ 199/mês, sem fidelidade) | Quem assina | Tudo do grátis, **desconto em todas as gerações** e a **Pauta de vendas semanal** (3 imóveis para empurrar e por quê + 1 criativo de oferta pronto por semana). Posts diários, publicação e conexão com a Meta: desligados (30/11 (5) e (6)). |
| **Gerações avulsas** | Qualquer conta, com ou sem mensalidade | Tour do imóvel inteiro R$ 97 (assinante R$ 67) · mobiliar R$ 19 por cômodo, com vídeo (assinante R$ 12) · **criativo de oferta R$ 9** (assinante: 1 por semana incluso, extras R$ 6) · **reel de oferta R$ 39** (assinante R$ 27) · **vídeo de apresentação da empresa R$ 147** (assinante R$ 97) · **avatar falando, até 15 s, R$ 49** (assinante: **1 por mês incluso** (02/12), extras R$ 34; foto real do corretor com consentimento + voz escolhida) — dono, 30/11 (8). **Nível (XP) dá desconto extra:** Prata +5%, Ouro +10%, Diamante +15%, teto de 40% somado ao de assinante. |

- **Preço do plano (dono, 30/11):** R$ 199 por mês, preço único para imobiliária e corretor, sem fidelidade, sem anual e sem cupom.
- **Preço dos adicionais (dono, 30/11, pela recomendação do agente):** preço por serviço, com desconto para quem assina. Custo medido: tour do imóvel inteiro (8 fotos) ~US$ 3,53; mobiliar ~US$ 0,11 por cômodo.
- **Ainda em aberto:** preço de lead qualificado; Boosts.
- **Os números de preço não são promessa de resultado;** visita garantida nunca é prometida.

## 8. Visão de longo prazo
O Sales Boost pretende ser a **infraestrutura de inteligência e execução comercial** das imobiliárias: permitir que a
imobiliária entenda melhor o seu mercado, perceba oportunidades que passariam despercebidas, decida melhor e transforme
essas decisões em ações comerciais mensuráveis.

O objetivo não é produzir mais conteúdo por produzir. É ajudar a imobiliária a aproveitar melhor as oportunidades que já
existem no mercado dela.

🔭 Faz parte da visão, e **ainda não existe**: avatar do corretor apresentando o imóvel (a conferir no fornecedor de vídeo),
motor próprio de vídeo e integração com CRMs.

## 9. O que mudou neste documento
**30/11/2026 (5) e (6):** o produto passa a ser a tecnologia de vídeo + inteligência; posts diários, publicação e conexão
com a Meta desligados (sem apagar); medida de sucesso = vídeo entregue e usado; plano pago = desconto em todas as gerações
+ Pauta de vendas semanal; raspagem Apify e Relatórios desligados (as notícias do mercado ficam); XP por vídeo com desconto
por nível.

**23/11/2026:**
- **Posicionamento:** "Sales Boost — Real Estate Opportunity & Growth Platform" e a frase "Identificamos oportunidades
  comerciais para imobiliárias e ajudamos a transformá-las em ações" **substituem** o posicionamento "Technology Partner
  for Real Estate" (13/11) **e** o slogan "gerando mais visitas para o seu imóvel" (10/11). A visita continua sendo a
  medida de sucesso.
- **Centro do produto:** a pergunta "quais oportunidades existem e o que fazer" passa a ser o eixo; conteúdo, tour e vídeo
  são instrumentos de execução, não o produto em si.
- **Cinco etapas** (Market Intelligence → Opportunity Engine → Strategy Agent → Activation → Results & Learning) explícitas,
  com o estado de cada uma, e a distinção entre sinal, tendência e oportunidade.
- **Produtos como ecossistema:** Platform, Property Studio / Virtual Tours e AI-Powered Activation.
- **Modelo de negócio:** assinatura, planos com limites e pacotes premium entram como **hipóteses novas**, ao lado das
  que já estavam em validação; nada decidido.
- **Público:** imobiliárias com equipe como foco, sem limitar a identidade a uma região.
- **Governança (23/11, 2):** este documento é a **fonte oficial de verdade**; Website, Product Documentation e Sales Strategy
  derivam dele. Princípio orientador: *"We don't just help real estate agencies create content. We help them identify
  opportunities and turn them into action."*
