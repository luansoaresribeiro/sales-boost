// Cérebro de cada família no Fluxo (dono, 09/12 (12)): quem dirige aquele tipo de vídeo, o que ele faz, o princípio e o
// texto completo do dono (em inglês, como o agente e a IA usam). Fonte: src/lib/brains.ts.
import { brainOf, brainSections, FINAL_TEST_PT, UNIVERSAL } from '../../lib/brains'
import type { FamilyKey } from '../../lib/videoRecipes'
import { EDIT_RULES_PT } from '../../lib/showcaseEdit'
import { APPROACHES, ENVIRONMENTS, LOOK_OPTIONS, NOT_AI_PT, VARIETY_RULES_PT } from '../../lib/showcaseVariety'
import { CAMERA, CAMERA_RULES_PT, REJECTED } from '../../lib/showcaseCamera'
import { STUDIO_PT, VISUAL_QC, QC_RULES, AUTO_FAIL, MOTION_QC_PT } from '../../lib/studioBrains'
import { STUDIO_FAMILIES } from '../../lib/studioFamilies'
import { SFX_CATALOG, SOUND_PT } from '../../lib/soundDesign'
import { ENGINE_PT, ENGINE_RULES, PRICES_USD } from '../../lib/showcaseEngine'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"

function Sections({ text }: { text: string }) {
  return (
    <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
      {brainSections(text).map((s, i) => (
        <div key={i}>
          {s.title && <div style={{ fontSize: 11.5, fontWeight: 800, color: ORANGE, letterSpacing: '0.04em' }}>{s.title}</div>}
          <div style={{ fontSize: 12.5, color: '#ddd', lineHeight: 1.55, marginTop: 3 }}>
            {s.lines.map((l, j) => l.startsWith('* ') ? <div key={j} style={{ paddingLeft: 12 }}>• {l.slice(2)}</div> : <div key={j}>{l}</div>)}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function FlowBrain({ family }: { family: FamilyKey }) {
  const b = brainOf(family)
  return (
    <div style={{ background: CARD, border: `1px solid rgba(255,109,41,0.5)`, borderRadius: 14, padding: '16px 18px' }}>
      <div style={{ fontSize: 11, fontWeight: 800, color: ORANGE, textTransform: 'uppercase', letterSpacing: '0.06em' }}>🧠 Cérebro {b.number} · quem dirige este vídeo</div>
      <div style={{ fontFamily: D, fontSize: 19, fontWeight: 900, margin: '4px 0 2px' }}>{b.pt.who}</div>
      <div style={{ color: MUTED, fontSize: 12.5 }}>{b.name} — {b.title}</div>
      {b.draft && <div style={{ display: 'inline-block', marginTop: 6, fontSize: 11.5, fontWeight: 800, color: '#FBBF24', border: '1px solid #FBBF24', borderRadius: 99, padding: '2px 8px' }}>{b.accepted ? `Texto do agente · aceito por enquanto (${b.accepted})` : 'Rascunho do agente — você revisa'}</div>}
      <div style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 10 }}>{b.pt.does}</div>
      <div style={{ marginTop: 10, padding: '10px 12px', borderLeft: `3px solid ${ORANGE}`, background: 'rgba(255,109,41,0.07)', borderRadius: 6 }}>
        <div style={{ fontWeight: 800, fontSize: 14 }}>{b.pt.principle}</div>
        <div style={{ color: MUTED, fontSize: 12, marginTop: 3, fontStyle: 'italic' }}>{b.principle}</div>
      </div>
      <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Teste final de cada tomada (todas "sim")</div>
      <ol style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.6 }}>{FINAL_TEST_PT.map(q => <li key={q}>{q}</li>)}</ol>
      {(() => { const st = STUDIO_FAMILIES[family]; return <>
        <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Os 3 cérebros de etapa neste tipo (dono, 10/12)</div>
        <div style={{ fontSize: 13, lineHeight: 1.6 }}><b>Arco:</b> {st.beats.map(b => b.pt).join(' → ')} · <b>Hero:</b> {st.hero.pt} (mín. {st.hero.minSeconds} s)</div>
        <div style={{ fontSize: 13, lineHeight: 1.6 }}><b style={{ color: ORANGE }}>Diretor Criativo:</b> {st.creative}.</div>
        <div style={{ fontSize: 13, lineHeight: 1.6 }}><b style={{ color: ORANGE }}>Diretor de Fotografia:</b> {st.photography}.</div>
        <div style={{ fontSize: 13, lineHeight: 1.6 }}><b style={{ color: ORANGE }}>Pós-Produção:</b> {st.post}.</div>
        <div style={{ fontSize: 13, lineHeight: 1.6, marginTop: 4 }}><b>Efeitos sonoros (sempre; música é do cliente):</b> {st.sfx.map(x => `${x.what} → ${SFX_CATALOG[x.kind].pt}`).join(' · ')}</div>
        <div style={{ fontSize: 12.5, color: MUTED, marginTop: 4 }}>Checagem extra deste tipo: {st.qcExtra.join(' · ')}</div>
      </> })()}
      {family === 'showcase' && <>
        <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Motor do vídeo do produto — do pedido à entrega (10/12)</div>
        <div style={{ display: 'grid', gap: 6 }}>
          {ENGINE_PT.map((e, i) => <div key={e.stage} style={{ fontSize: 13, lineHeight: 1.55 }}><b style={{ color: ORANGE }}>{i + 1}. {e.stage}</b> — {e.what}. <span style={{ color: MUTED }}>Barra: {e.gate}.</span></div>)}
        </div>
        <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>Custo: foto-base US$ {PRICES_USD.still.toFixed(3).replace('.', ',')} e tomada de 5 s US$ {PRICES_USD.take.toFixed(2).replace('.', ',')}; um filme de 8 a 9 planos fica entre US$ 6 e 7. Teto por vídeo US$ {ENGINE_RULES.videoCapUsd} (confirmado pelo dono); refaz no máximo {ENGINE_RULES.retries} vez cada pedido; {ENGINE_RULES.parallel} pedidos ao mesmo tempo. Hoje roda só em simulação: nada é enviado ao Higgsfield.</div>
        <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Material ≠ peça pronta (11/12)</div>
        <div style={{ fontSize: 13, lineHeight: 1.55 }}>Peça pronta (bancada, móvel): o vídeo preserva a própria peça. <b>Material</b> (pedra, porcelanato, madeira): o vídeo mostra o material aplicado no ambiente, só nos ambientes que o cliente marcou no cadastro — {Object.values(ENVIRONMENTS).map(e => e.pt).join(' · ')}. O cliente escolhe até 3 em "Em qual ambiente?" (com mais de um, o filme é "Versatilidade": a mesma pedra em cada ambiente); sem escolher, o sistema varia o ambiente de um vídeo para outro. Reprova na hora: veio inventado ou repetido, acabamento errado, espessura diferente.</div>
        <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Som do filme</div>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 12.5, lineHeight: 1.55, color: '#ddd' }}>{SOUND_PT.map(r => <li key={r}>{r}</li>)}</ul>
        <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Arquitetura 2.0 — os 3 cérebros de etapa (dono, 10/12)</div>
        <div style={{ display: 'grid', gap: 8 }}>
          {STUDIO_PT.map((b, i) => <div key={b.who} style={{ fontSize: 13, lineHeight: 1.55 }}><b style={{ color: ORANGE }}>{i + 1}. {b.who}</b> — entrega {b.gives}. <span style={{ color: MUTED }}>Segue {b.follows}.</span></div>)}
        </div>
        <div style={{ fontSize: 12.5, fontWeight: 800, margin: '10px 0 4px' }}>Controle de qualidade: Motion QC (checagem de movimento) + Visual QC (notas de 1 a 5)</div>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 12.5, lineHeight: 1.55, color: '#ddd' }}>{Object.values(VISUAL_QC).map(r => <li key={r}>{r}</li>)}</ul>
        <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>Entrega sozinho só com média ≥ {QC_RULES.minAvg}, nenhuma nota abaixo de {QC_RULES.minEach} e fidelidade {QC_RULES.fidelityMin}.</div>
        <div style={{ fontSize: 12.5, fontWeight: 800, margin: '10px 0 4px' }}>Reprova na hora, mesmo com nota alta</div>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 12.5, lineHeight: 1.55, color: '#ddd' }}>{Object.values(AUTO_FAIL).map(r => <li key={r}>{r}</li>)}</ul>
        <div style={{ fontSize: 12.5, fontWeight: 800, margin: '10px 0 4px' }}>Motion QC em números</div>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 12.5, lineHeight: 1.55, color: '#ddd' }}>{MOTION_QC_PT.map(r => <li key={r}>{r}</li>)}</ul>
        <div style={{ fontSize: 12.5, lineHeight: 1.55, marginTop: 8 }}><b>Portões:</b> nenhuma tomada começa sem a foto-base aprovada no ângulo e na luz pedidos · na montagem, quadro parado e luz varrendo têm no mínimo 1,8 s, o hero shot também, e nenhuma tomada entra duas vezes.</div>
        <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Critério de direção e edição (adendo do dono, 10/12)</div>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.6 }}>{EDIT_RULES_PT.map(r => <li key={r}>{r}</li>)}</ul>
        <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Abordagens e variedade — nunca dois vídeos iguais (dono, 10/12)</div>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.6 }}>{VARIETY_RULES_PT.map(r => <li key={r}>{r}</li>)}</ul>
        <div style={{ display: 'grid', gap: 4, marginTop: 8 }}>
          {([['Cenário', 'setting'], ['Luz', 'light'], ['Lente', 'lens'], ['Câmera', 'energy'], ['Ritmo', 'rhythm'], ['Cor', 'grade']] as const).map(([t, k]) => <div key={k} style={{ fontSize: 12.5, lineHeight: 1.5 }}><b style={{ color: ORANGE }}>{t}:</b> <span style={{ color: '#ddd' }}>{Object.values(LOOK_OPTIONS[k]).join(' · ')}</span></div>)}
        </div>
        <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
          {APPROACHES.map(a => <div key={a.key} style={{ fontSize: 12.5, lineHeight: 1.5 }}><b style={{ color: ORANGE }}>{a.pt}:</b> <span style={{ color: '#ddd' }}>{a.idea}</span></div>)}
        </div>
        <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Câmera sob controle — só movimentos aprovados (dono, 10/12)</div>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.6 }}>{CAMERA_RULES_PT.map(r => <li key={r}>{r}</li>)}</ul>
        <div style={{ display: 'grid', gap: 4, marginTop: 8 }}>
          {Object.values(CAMERA).map(c => <div key={c.move} style={{ fontSize: 12.5, lineHeight: 1.5 }}><b style={{ color: c.status === 'aprovado' ? '#34D399' : c.status === 'ruim' ? '#F87171' : '#FBBF24' }}>{c.status === 'aprovado' ? '✓' : c.status === 'ruim' ? '✗' : '?'} {c.pt}</b> <span style={{ color: MUTED }}>— {c.proof}</span></div>)}
        </div>
        <div style={{ fontSize: 12, color: MUTED, margin: '8px 0 2px', fontWeight: 800 }}>Nunca mais (visto no filme 3):</div>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 12.5, lineHeight: 1.55, color: '#ddd' }}>{REJECTED.map(r => <li key={r}>{r}</li>)}</ul>
        <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Não pode parecer IA (checagem)</div>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.6 }}>{NOT_AI_PT.map(r => <li key={r}>{r}</li>)}</ul>
      </>}
      <details style={{ marginTop: 12, borderTop: `1px solid ${BORDER}`, paddingTop: 10 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 800, fontSize: 13, color: ORANGE }}>Ver o cérebro completo (texto do dono)</summary>
        <Sections text={b.text} />
      </details>
      <details style={{ marginTop: 8 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 800, fontSize: 13, color: ORANGE }}>Diretiva universal (vale para os 3 cérebros)</summary>
        <Sections text={UNIVERSAL} />
      </details>
    </div>
  )
}
