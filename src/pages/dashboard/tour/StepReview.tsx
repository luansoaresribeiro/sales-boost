// Passos 7 e 8 — revisão final e "Gerar tour". Mostra tudo agrupado, com "Editar" em cada parte; os problemas vêm
// separados em "impede gerar", "atenção" e "sugestão", cada um com o atalho para corrigir. Gerar trava esta versão e monta
// o roteiro cena a cena no servidor (que revalida tudo). Nada é gasto aqui.
import { useState } from 'react'
import { CATEGORY_LABEL, CONNECTION_LABEL, interactiveTour, planParts, tourRooms, type Readiness, type Severity, type TourDraft } from '../../../lib/tourIntake'
import { BORDER, Btn, card, MUTED, ORANGE } from './ui'

const SEV: Record<Severity, [string, string]> = { bloqueia: ['Impede gerar', '#f87171'], aviso: ['Atenção', '#FBBF24'], sugestao: ['Sugestão', MUTED] }
const STEP_NAME: Record<string, string> = { visao: 'Visão geral', ambientes: 'Ambientes', ligacoes: 'Ligações', fotos: 'Fotos', sequencia: 'Sequência', preferencias: 'Preferências' }

interface LockResult { ok: boolean; error?: string; scenes?: { position: number; kind: string; room_id: string; to_room_id: string | null; seconds: number }[]; seconds?: number }

export default function StepReview({ draft, readiness, goto, lock, locked, shareToken, publish }: { draft: TourDraft; readiness: Readiness; goto: (s: string) => void; lock: () => Promise<LockResult>; locked: boolean; shareToken: string | null; publish: (on: boolean) => Promise<{ ok: boolean; error?: string }> }) {
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<LockResult | null>(null)
  const name = (id: string | null) => draft.rooms.find(r => r.id === id)?.name ?? '?'
  const list = tourRooms(draft)
  const { parts, scenes } = planParts(draft)
  const secs = scenes.reduce((s, x) => s + x.seconds, 0)
  const section = (title: string, step: string, body: React.ReactNode) => (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ color: 'white', fontWeight: 800 }}>{title}</span>
        <Btn kind="link" onClick={() => goto(step)}>Editar</Btn>
      </div>
      <div style={{ color: MUTED, fontSize: 13, lineHeight: 1.6 }}>{body}</div>
    </div>
  )
  const itour = interactiveTour(draft)
  const [pubBusy, setPubBusy] = useState(false)
  const [pubMsg, setPubMsg] = useState<string | null>(null)
  const link = shareToken ? `${window.location.origin}/t/${shareToken}` : ''
  const doPublish = async (on: boolean) => { setPubBusy(true); setPubMsg(null); const r = await publish(on); setPubBusy(false); if (!r.ok) setPubMsg(r.error ?? 'Não consegui agora.') }
  const copy = (t: string) => { void navigator.clipboard?.writeText(t).then(() => setPubMsg('Copiado.')).catch(() => null) }
  const go = async () => { setBusy(true); const r = await lock(); setRes(r); setBusy(false) }
  const o = draft.overview

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ ...card, borderColor: readiness.ok ? 'rgba(74,222,128,0.5)' : 'rgba(248,113,113,0.5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ fontFamily: "'Bricolage Grotesque', system-ui", fontSize: 30, fontWeight: 900, color: readiness.ok ? '#4ade80' : '#f87171' }}>{readiness.score}</div>
          <div style={{ color: 'white', fontSize: 14 }}>{readiness.ok ? 'Pronto para gerar.' : `Faltam ${readiness.blocking} ${readiness.blocking > 1 ? 'coisas' : 'coisa'} para poder gerar.`}<div style={{ color: MUTED, fontSize: 12.5 }}>Nota de prontidão de 0 a 100. Com algo que impede, não gera, mesmo com nota alta nas outras partes.</div></div>
        </div>
        {readiness.issues.length > 0 && (
          <div style={{ display: 'grid', gap: 6, marginTop: 12 }}>
            {(['bloqueia', 'aviso', 'sugestao'] as Severity[]).flatMap(sev => readiness.issues.filter(i => i.sev === sev).map((i, k) => (
              <div key={sev + k} style={{ display: 'flex', gap: 8, alignItems: 'baseline', fontSize: 13, borderTop: `1px solid ${BORDER}`, paddingTop: 6 }}>
                <span style={{ color: SEV[sev][1], fontWeight: 800, whiteSpace: 'nowrap' }}>{SEV[sev][0]}</span>
                <span style={{ color: 'white', flex: 1 }}>{i.text}</span>
                <Btn kind="link" onClick={() => goto(i.step)}>{STEP_NAME[i.step] ?? 'Corrigir'} →</Btn>
              </div>)))}
          </div>
        )}
      </div>
      {section('Visão geral', 'visao', <>{o.name || 'Sem nome'}{o.area_m2 ? ` · ${o.area_m2} m²` : ''}{o.bedrooms ? ` · ${o.bedrooms} quartos` : ''}{o.bathrooms ? ` · ${o.bathrooms} banheiros` : ''}{o.features ? <><br />{o.features}</> : null}</>)}
      {section(`Sequência (${list.length} ambientes, ~${secs} s)`, 'sequencia', <ol style={{ margin: 0, paddingLeft: 18 }}>{list.map(r => <li key={r.id}><span style={{ color: 'white' }}>{r.name}</span> · {CATEGORY_LABEL[r.category]} · {draft.photos.filter(p => p.room_id === r.id && p.approved).length} foto(s)</li>)}</ol>)}
      {section(`Ligações (${draft.connections.length})`, 'ligacoes', draft.connections.length ? draft.connections.map(c => <div key={c.id}>{name(c.a)} ↔ {name(c.b)} · {CONNECTION_LABEL[c.kind]}{!c.shown ? ' · não mostrar' : ''}</div>) : 'Nenhuma ligação informada: o tour sai só com cortes.')}
      {section('Fotos', 'fotos', <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{list.map(r => { const p = draft.photos.find(x => x.room_id === r.id && x.role === 'principal') ?? draft.photos.find(x => x.room_id === r.id); return p ? <img key={r.id} src={p.url} alt={r.name} title={r.name} style={{ width: 56, height: 70, objectFit: 'cover', borderRadius: 6 }} /> : <div key={r.id} style={{ width: 56, height: 70, borderRadius: 6, border: '1px dashed #f87171', color: '#f87171', fontSize: 10, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{r.name}<br />sem foto</div> })}</div>)}
      {section('Preferências', 'preferencias', <>Estilo {draft.prefs.style} · ritmo {draft.prefs.pacing} · {draft.prefs.transitions === 'ligadas' ? 'caminha onde há passagem real' : 'sempre corta'}{draft.prefs.target_seconds ? ` · ~${draft.prefs.target_seconds} s` : ''}</>)}

      <div style={{ ...card, borderColor: 'rgba(255,109,41,0.4)' }}>
        <div style={{ color: 'white', fontWeight: 800, marginBottom: 6 }}>🧭 Tour interativo</div>
        <div style={{ color: MUTED, fontSize: 13, lineHeight: 1.6, marginBottom: 10 }}>
          A pessoa navega pelo espaço no celular ou no computador: cada ambiente em tela cheia, com botões para ir aos ambientes ligados de verdade.
          {itour ? ` ${itour.rooms.filter(r => r.panorama).length} de ${itour.rooms.length} ambientes com foto 360° (giram por completo).` : ''}
        </div>
        {!itour ? <div style={{ color: '#FBBF24', fontSize: 13 }}>Para publicar, cada ambiente do tour precisa de uma foto boa. <Btn kind="link" onClick={() => goto('fotos')}>Fotos →</Btn></div>
          : link ? (
            <div style={{ display: 'grid', gap: 8 }}>
              <div style={{ color: '#4ade80', fontSize: 13.5, fontWeight: 700 }}>✓ Publicado. Só quem tem o link abre.</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <a href={link} target="_blank" rel="noreferrer" style={{ color: ORANGE, fontWeight: 800, fontSize: 13 }}>Abrir o tour ↗</a>
                <Btn kind="link" onClick={() => copy(link)}>Copiar link</Btn>
                <Btn kind="link" onClick={() => copy(`<iframe src="${link}" width="100%" height="560" style="border:0;border-radius:12px" allowfullscreen></iframe>`)}>Copiar código para o site</Btn>
                <Btn kind="link" onClick={() => doPublish(false)} disabled={pubBusy}>Despublicar</Btn>
              </div>
              <div style={{ color: MUTED, fontSize: 12 }}>Mudanças que você fizer aqui aparecem no tour publicado.</div>
            </div>
          ) : <Btn onClick={() => doPublish(true)} disabled={pubBusy}>{pubBusy ? 'Publicando…' : 'Publicar tour interativo'}</Btn>}
        {pubMsg && <div style={{ color: MUTED, fontSize: 12.5, marginTop: 6 }}>{pubMsg}</div>}
      </div>

      <div style={{ ...card, borderColor: 'rgba(255,109,41,0.4)' }}>
        <div style={{ color: 'white', fontWeight: 800, marginBottom: 6 }}>🎬 Tour em vídeo — o que vai ser gerado</div>
        <div style={{ color: MUTED, fontSize: 13, lineHeight: 1.6, marginBottom: 10 }}>
          {parts.length > 1 ? <>Como passa de 1 minuto, o tour sai em <b style={{ color: 'white' }}>{parts.length} vídeos</b> de até ~50 s ({parts.map(p => p.label.replace(/^Parte \d+ — /, '')).join(', ')}), juntos cobrindo o espaço inteiro. </> : null}
          {parts.length > 1 ? 'No total, cerca de' : 'Um vídeo vertical de cerca de'} {secs} s, feito com as <b style={{ color: 'white' }}>fotos reais</b> de cada ambiente: {scenes.filter(s => s.kind === 'ambiente').length} cenas de ambiente e {scenes.filter(s => s.kind === 'caminhada').length} caminhadas entre ambientes ligados. Não é um tour 3D nem 360°: é um vídeo que passeia pelos ambientes na ordem escolhida. Nada de porta, janela, móvel ou vista que não esteja nas fotos é acrescentado.
        </div>
        {res?.ok || locked ? (
          <div style={{ color: '#4ade80', fontSize: 14, fontWeight: 700 }}>✓ Roteiro pronto e guardado ({(res?.scenes?.length ?? scenes.length)} cenas). Ele vai para a produção depois do pagamento.</div>
        ) : (
          <>
            <Btn onClick={go} disabled={!readiness.ok || busy}>{busy ? 'Conferindo…' : 'Gerar roteiro do tour'}</Btn>
            {res && !res.ok && <div style={{ color: '#f87171', fontSize: 13, marginTop: 8 }}>{res.error}</div>}
          </>
        )}
        {(res?.ok || locked) && (
          <ol style={{ color: MUTED, fontSize: 12.5, margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.6 }}>
            {scenes.map(s => <li key={s.order}>{parts.length > 1 && (s.order === 1 || scenes[s.order - 2]?.part !== s.part) ? <b style={{ color: 'white' }}>{parts[(s.part ?? 1) - 1]?.label}: </b> : null}{s.kind === 'ambiente' ? `${name(s.room)} — ${s.move === 'avancar' ? 'entra devagar' : s.move === 'panoramica' ? 'gira mostrando o ambiente' : 'quase parada'}` : `caminha de ${name(s.room)} para ${name(s.to_room ?? null)}`} · {s.seconds} s{s.transition_after === 'corte' ? <span style={{ color: ORANGE }}> · corte</span> : null}</li>)}
          </ol>
        )}
      </div>
    </div>
  )
}
