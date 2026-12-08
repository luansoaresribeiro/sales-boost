// Passo 3 — ligações físicas entre ambientes (independentes da ordem do vídeo). Um mapa simples de bolinhas e linhas
// mostra o que já foi ligado; para ligar, o cliente toca num ambiente e marca com quais ele se comunica de verdade.
import { useState } from 'react'
import { CONNECTION_KINDS, CONNECTION_LABEL, connectionBetween, type ConnectionKind, type TourDraft } from '../../../lib/tourIntake'
import { BORDER, card, Chip, Hint, input, MUTED, ORANGE } from './ui'

function RoomMap({ draft, sel, onPick }: { draft: TourDraft; sel: string | null; onPick: (id: string) => void }) {
  const rooms = draft.rooms
  const W = 320, H = 240, R = 95
  const pos = new Map(rooms.map((r, i) => {
    const a = (i / Math.max(1, rooms.length)) * Math.PI * 2 - Math.PI / 2
    return [r.id, { x: W / 2 + R * 1.35 * Math.cos(a), y: H / 2 + R * Math.sin(a) }] as const
  }))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Mapa das ligações entre ambientes" style={{ width: '100%', maxWidth: 520, display: 'block', margin: '0 auto 10px' }}>
      {draft.connections.map(c => {
        const a = pos.get(c.a), b = pos.get(c.b)
        if (!a || !b) return null
        return <line key={c.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c.confirmed ? ORANGE : '#FBBF24'} strokeWidth={c.kind === 'escada' || c.kind === 'elevador' ? 3 : 2} strokeDasharray={c.shown && c.accessible ? undefined : '4 4'} />
      })}
      {rooms.map(r => {
        const p = pos.get(r.id)!
        const on = sel === r.id
        return (
          <g key={r.id} onClick={() => onPick(r.id)} style={{ cursor: 'pointer' }}>
            <circle cx={p.x} cy={p.y} r={on ? 9 : 7} fill={on ? ORANGE : r.included ? '#fff' : '#555'} />
            <text x={p.x} y={p.y + (p.y < H / 2 ? -13 : 20)} textAnchor="middle" fontSize="10.5" fill={on ? ORANGE : '#ddd'}>{(r.name || '?').slice(0, 16)}</text>
          </g>
        )
      })}
    </svg>
  )
}

export default function StepConnections({ draft, setDraft }: { draft: TourDraft; setDraft: (f: (d: TourDraft) => TourDraft) => void }) {
  const [sel, setSel] = useState<string | null>(draft.rooms[0]?.id ?? null)
  const room = draft.rooms.find(r => r.id === sel) ?? null
  const toggle = (other: string) => setDraft(d => {
    const c = connectionBetween(d, sel!, other)
    return c ? { ...d, connections: d.connections.filter(x => x.id !== c.id) }
      : { ...d, connections: [...d.connections, { id: crypto.randomUUID(), a: sel!, b: other, kind: 'porta', shown: true, accessible: true, source: 'cliente', confirmed: true }] }
  })
  const patch = (id: string, p: Partial<TourDraft['connections'][number]>) => setDraft(d => ({ ...d, connections: d.connections.map(c => c.id === id ? { ...c, ...p } : c) }))
  return (
    <div>
      <Hint>Diga quais ambientes se comunicam <b>de verdade</b> (porta, passagem aberta, corredor ou escada). É isso que permite o vídeo "caminhar" de um ambiente para o outro. Onde não houver ligação, o vídeo faz um corte — nunca inventamos uma porta.</Hint>
      <RoomMap draft={draft} sel={sel} onPick={setSel} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        {draft.rooms.map(r => <Chip key={r.id} on={sel === r.id} onClick={() => setSel(r.id)}>{r.name || '?'}</Chip>)}
      </div>
      {room && (
        <div style={card}>
          <div style={{ color: 'white', fontWeight: 800, marginBottom: 8 }}>“{room.name}” se comunica com:</div>
          <div style={{ display: 'grid', gap: 8 }}>
            {draft.rooms.filter(r => r.id !== room.id).map(r => {
              const c = connectionBetween(draft, room.id, r.id)
              return (
                <div key={r.id} style={{ border: `1px solid ${c ? 'rgba(255,109,41,0.4)' : BORDER}`, borderRadius: 10, padding: 10 }}>
                  <label style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'white', fontSize: 14, cursor: 'pointer' }}>
                    <input type="checkbox" checked={!!c} onChange={() => toggle(r.id)} style={{ width: 18, height: 18, accentColor: ORANGE }} />
                    {r.name || '?'}{r.floor !== room.floor && <span style={{ color: MUTED, fontSize: 12 }}>(outro andar)</span>}
                    {c && !c.confirmed && <span style={{ color: '#FBBF24', fontSize: 12 }}>sugerida — confirme</span>}
                  </label>
                  {c && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                      <select aria-label="Tipo de ligação" value={c.kind} onChange={e => patch(c.id, { kind: e.target.value as ConnectionKind, confirmed: true })} style={{ ...input, width: 'auto' }}>
                        {CONNECTION_KINDS.map(k => <option key={k} value={k}>{CONNECTION_LABEL[k]}</option>)}
                      </select>
                      {!c.confirmed && <Chip on={false} onClick={() => patch(c.id, { confirmed: true })}>Confirmar</Chip>}
                      <Chip on={!c.shown} onClick={() => patch(c.id, { shown: !c.shown })}>Não mostrar esta passagem</Chip>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
