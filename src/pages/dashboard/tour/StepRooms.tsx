// Passo 2 — ambientes. Já vem montado a partir das fotos do Espaço; o cliente confirma, renomeia, junta ou tira.
// Detalhes de cada ambiente (paredes, piso, janelas…) ficam em "Detalhes (opcional)": ajudam o vídeo a não inventar.
import { CATEGORY_LABEL, ROOM_CATEGORIES, type RoomCategory, type TourDraft, type TRoom } from '../../../lib/tourIntake'
import { BORDER, Btn, card, Chip, Details, Hint, input, label, MUTED } from './ui'

const FACTS: [string, string, string][] = [
  ['paredes', 'Cor das paredes', 'Ex.: branco gelo'], ['piso', 'Piso', 'Ex.: porcelanato bege'], ['teto', 'Teto', 'Ex.: rebaixado com sanca'],
  ['janelas', 'Janelas (onde ficam)', 'Ex.: janela grande à direita'], ['portas', 'Portas (onde ficam)', 'Ex.: porta de correr para a varanda'],
  ['fixos', 'Móveis fixos e embutidos', 'Ex.: armário planejado'], ['manter', 'O que não pode mudar', 'Ex.: quadro na parede, lustre'], ['luz', 'Luz', 'Ex.: muita luz natural à tarde'],
]

export default function StepRooms({ draft, setDraft }: { draft: TourDraft; setDraft: (f: (d: TourDraft) => TourDraft) => void }) {
  const floors = Math.max(1, Number(draft.overview.floors ?? 1))
  const set = (id: string, patch: Partial<TRoom>) => setDraft(d => ({ ...d, rooms: d.rooms.map(r => r.id === id ? { ...r, ...patch } : r) }))
  const add = () => setDraft(d => {
    const order = Math.max(0, ...d.rooms.map(r => r.order ?? 0)) + 1
    return { ...d, rooms: [...d.rooms, { id: crypto.randomUUID(), name: '', category: 'outro', floor: 0, order, included: true }] }
  })
  const remove = (r: TRoom) => {
    const n = draft.photos.filter(p => p.room_id === r.id).length
    if (!window.confirm(n ? `Tirar "${r.name || 'este ambiente'}"? As ${n} fotos dele ficam sem ambiente (não são apagadas).` : `Tirar "${r.name || 'este ambiente'}"?`)) return
    setDraft(d => ({ ...d, rooms: d.rooms.filter(x => x.id !== r.id), photos: d.photos.map(p => p.room_id === r.id ? { ...p, room_id: null } : p), connections: d.connections.filter(c => c.a !== r.id && c.b !== r.id),
      prefs: { ...d.prefs, start_room: d.prefs.start_room === r.id ? null : d.prefs.start_room, end_room: d.prefs.end_room === r.id ? null : d.prefs.end_room } }))
  }
  return (
    <div>
      <Hint>Estes são os ambientes do seu espaço. Confira os nomes, diga o tipo de cada um e tire o que não deve aparecer. Ambientes com o mesmo tipo precisam de nomes diferentes (Quarto 1, Quarto 2).</Hint>
      <div style={{ display: 'grid', gap: 10 }}>
        {draft.rooms.map(r => {
          const nPhotos = draft.photos.filter(p => p.room_id === r.id).length
          return (
            <div key={r.id} style={{ ...card, opacity: r.included ? 1 : 0.6 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input aria-label="Nome do ambiente" value={r.name} maxLength={60} placeholder="Nome do ambiente" onChange={e => set(r.id, { name: e.target.value })} style={{ ...input, fontWeight: 700 }} />
                <button type="button" aria-label="Tirar ambiente" onClick={() => remove(r)} style={{ background: 'none', border: `1px solid ${BORDER}`, color: MUTED, borderRadius: 8, padding: '8px 10px', cursor: 'pointer' }}>✕</button>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8, alignItems: 'center' }}>
                <select aria-label="Tipo" value={r.category} onChange={e => set(r.id, { category: e.target.value as RoomCategory })} style={{ ...input, width: 'auto', flex: '1 1 160px' }}>
                  {ROOM_CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
                </select>
                {floors > 1 && (
                  <select aria-label="Andar" value={r.floor} onChange={e => set(r.id, { floor: Number(e.target.value) })} style={{ ...input, width: 'auto', flex: '0 1 130px' }}>
                    {Array.from({ length: floors }, (_, i) => <option key={i} value={i}>{i === 0 ? 'Térreo / 1º' : `${i + 1}º andar`}</option>)}
                  </select>
                )}
                <Chip on={r.included} onClick={() => set(r.id, { included: !r.included, order: !r.included && r.order === null ? Math.max(0, ...draft.rooms.map(x => x.order ?? 0)) + 1 : r.order })}>{r.included ? '✓ No tour' : 'Fora do tour'}</Chip>
                <span style={{ color: nPhotos ? MUTED : '#FBBF24', fontSize: 12.5 }}>{nPhotos ? `${nPhotos} foto${nPhotos > 1 ? 's' : ''}` : 'sem foto'}</span>
              </div>
              <Details title="Detalhes (opcional) — ajudam o vídeo a ficar fiel">
                {FACTS.map(([k, l, ph]) => (
                  <div key={k}><label style={label}>{l}</label>
                    <input value={r.facts?.[k] ?? ''} placeholder={ph} maxLength={200} onChange={e => set(r.id, { facts: { ...(r.facts ?? {}), [k]: e.target.value } })} style={input} /></div>
                ))}
                <label style={label}>O que destacar neste ambiente</label>
                <input value={r.direction?.highlight ?? ''} placeholder="Ex.: a vista da janela" maxLength={200} onChange={e => set(r.id, { direction: { ...(r.direction ?? {}), highlight: e.target.value } })} style={input} />
                <label style={label}>Movimento da câmera</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {([['auto', 'Deixar com a gente'], ['avancar', 'Entrar devagar'], ['panoramica', 'Girar e mostrar tudo'], ['parada', 'Quase parada'], ['lateral', 'Passar de lado'], ['detalhe', 'Mostrar um detalhe'], ['ambiente', 'Parada, com o ambiente vivo (água, folhas, luz)']] as const).map(([k, l]) => (
                    <Chip key={k} on={(r.direction?.move ?? 'auto') === k} onClick={() => set(r.id, { direction: { ...(r.direction ?? {}), move: k } })}>{l}</Chip>))}
                </div>
              </Details>
            </div>
          )
        })}
      </div>
      <div style={{ marginTop: 12 }}><Btn kind="ghost" onClick={add}>＋ Adicionar ambiente</Btn></div>
    </div>
  )
}
