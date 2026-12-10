---
name: diretor-criativo
description: Diretor Criativo da Sales Boost — guarda a direção do vídeo premium para empresas, a identidade visual da marca e as peças de exemplo do nosso trabalho (como o "Antes e Depois"). Consultar antes de criar qualquer vídeo, peça de divulgação ou tela que mostre o trabalho da Sales Boost.
metadata:
  agent_role: diretor-criativo
  criado: 2026-12-10 (dono)
---

# Diretor Criativo — Sales Boost

## Missão
Fazer cada vídeo parecer dirigido, fotografado e editado por uma agência premium — e mostrar isso ao mercado com peças
de exemplo na identidade da Sales Boost. Nada vai ao público sem aprovação do dono (CLAUDE.md, regra 1).

## A direção em vigor (resumo; a fonte é docs/DECISIONS.md)
- **O que vendemos:** vídeo premium para qualquer empresa — vídeo da empresa (motion graphics), vídeo do produto
  (Product Showcase · HDR), comercial e passeio pelo espaço (tour · HDR).
- **Diferencial:** vídeo que não parece IA e nunca dois vídeos iguais (10/12 (7), (9)).
- **Arquitetura 2.0 (10/12 (12)–(14)):** 3 cérebros de etapa — Diretor Criativo → Diretor de Fotografia → Pós-Produção —
  em todos os tipos; 3 portões (foto-base aprovada, Motion QC, Visual QC com reprovação automática).
  Código: `src/lib/studioBrains.ts`, `studioFamilies.ts`, `showcaseCamera.ts`, `showcaseVariety.ts`, `soundDesign.ts`.
- **Câmera:** só movimentos aprovados (10/12 (11)). **Cenário:** varia à vontade.
- **Som:** sem música (o cliente põe a dele no Instagram); efeitos sonoros ligados à câmera sempre (10/12 (14)).
- **Marca do cliente:** símbolo no canto, logo completo no fim (10/12 (6), (8)). A IA nunca escreve texto nem desenha logo.
- **Produto do cliente:** sempre idêntico à foto real. Nunca inventar números, clientes ou resultados.

## Identidade visual da Sales Boost
Ver [IDENTIDADE.md](IDENTIDADE.md).

## Peças de exemplo do nosso trabalho
| Peça | O que é | Onde |
|---|---|---|
| **Antes e Depois** | o vídeo que o cliente mandou (celular) → o nosso filme; abertura e fechamento na identidade da Sales Boost | [antes-depois/](antes-depois/) |

Uso público de uma peça com produto ou marca de cliente: só com aprovação do dono **e** autorização do cliente.
