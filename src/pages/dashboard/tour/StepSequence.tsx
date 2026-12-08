// Passo 5 — ordem do tour (separada das ligações). Arrastar no computador, setas no celular. Entre dois ambientes aparece
// o que o vídeo vai fazer: "caminha" (há ligação real) ou "corte" (com o motivo e, se houver, o ambiente de passagem sugerido).
import { useState } from 'react'
import { isOutdoor, tourRooms, transitionFor, type TourDraft } from '../../../lib/tourIntake'
import { BORDER, Btn, card, Chip, Hint, MUTED, ORANGE } from './ui'

export default function StepSequence({ draft, setDraft, goto }: { draft: TourDraft; setDraft: (f: (d: TourDraft) => TourDraft) => void; goto: (s: string) => void }) {
  const [drag, setDrag] = useState<string | null>(null)
  const list = tourRooms(draft)
  const out = draft.rooms.filter(r => !list.some(x => x.id === r.id))
  const name = (id: string) => draft.rooms.find(r => r.id === id)?.name ?? '?'
  const reorder = (ids: string[]) => setDraft(d => ({ ...d, rooms: d.rooms.map(r => { const i = ids.indexOf(r.id); return i >= 0 ? { ...r, order: i + 1 } : r }) }))
  const moveTo = (id: string, to: number) => {
    const ids = list.map(r => r.id).filter(x => x !== id)
    ids.splice(Math.max(0, Math.min(to, ids.length)), 0, id)
    reorder(ids)
  }
  const exclude = (id: string) => setDraft(d => ({ ...d, rooms: d.rooms.map(r => r.id === id ? { ...r, included: false } : r) }))
  const include = (id: string) => setDraft(d => ({ ...d, rooms: d.rooms.map(r => r.id === id ? { ...r, included: true, order: list.length + 1 } : r), prefs: { ...d.prefs, include_outdoor: isOutdoor(d.rooms.find(r => r.id === id)!.category) ? true : d.prefs.include_outdoor } }))

  return (
    <div>
      <Hint>Esta é a ordem em que os ambientes aparecem no vídeo. Ela pode ser diferente da planta: onde dois ambientes seguidos não se ligam de verdade, o vídeo faz um corte.</Hint>
      <div style={{ display: 'grid', gap: 0 }}>
        {list.map((r, i) => {
          const next = list[i + 1]
          const t = next ? transitionFor(draft, r, next) : null
          return (
            <div key={r.id}>
              <div draggable onDragStart={() => setDrag(r.id)} onDragOver={e => e.preventDefault()} onDrop={() => { if (drag && drag !== r.id) moveTo(drag, i); setDrag(null) }}
                style={{ ...card, display: 'flex', alignItems: 'center', gap: 10, cursor: 'grab', borderColor: drag === r.id ? ORANGE : BORDER }}>
                <span style={{ color: ORANGE, fontWeight: 900, width: 22 }}>{i + 1}</span>
                <span style={{ color: 'white', fontWeight: 700, flex: 1 }}>{r.name || '?'}{i === 0 && <span style={{ color: MUTED, fontWeight: 400, fontSize: 12 }}> · começo</span>}{i === list.length - 1 && list.length > 1 && <span style={{ color: MUTED, fontWeight: 400, fontSize: 12 }}> · fim</span>}</span>
                <button type="button" aria-label="Subir" disabled={i === 0} onClick={() => moveTo(r.id, i - 1)} style={{ background: 'none', border: `1px solid ${BORDER}`, color: 'white', borderRadius: 7, padding: '6px 9px', cursor: 'pointer', opacity: i === 0 ? 0.3 : 1 }}>↑</button>
                <button type="button" aria-label="Descer" disabled={i === list.length - 1} onClick={() => moveTo(r.id, i + 1)} style={{ background: 'none', border: `1px solid ${BORDER}`, color: 'white', borderRadius: 7, padding: '6px 9px', cursor: 'pointer', opacity: i === list.length - 1 ? 0.3 : 1 }}>↓</button>
                <button type="button" aria-label="Tirar do tour" onClick={() => exclude(r.id)} style={{ background: 'none', border: 'none', color: MUTED, cursor: 'pointer' }}>✕</button>
              </div>
              {t && (
                <div style={{ padding: '6px 0 6px 34px', fontSize: 12.5, color: t.kind === 'caminhada' ? '#4ade80' : '#FBBF24' }}>
                  {t.kind === 'caminhada' ? `↓ caminha (${t.why.replace('ligação: ', '').toLowerCase()})` : `✂ corte — ${t.why}`}
                  {t.via?.length ? <span style={{ color: MUTED }}> · passando por {t.via.map(name).join(' → ')} fica contínuo</span> : null}
                  {t.kind === 'corte' && draft.prefs.transitions === 'ligadas' && <> · <Btn kind="link" onClick={() => goto('ligacoes')}>informar ligação</Btn></>}
                </div>
              )}
            </div>
          )
        })}
      </div>
      {out.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div style={{ color: MUTED, fontSize: 12.5, marginBottom: 6 }}>Fora do tour (toque para incluir):</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{out.map(r => <Chip key={r.id} on={false} onClick={() => include(r.id)}>＋ {r.name || '?'}</Chip>)}</div>
        </div>
      )}
    </div>
  )
}
