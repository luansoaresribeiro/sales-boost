// Passo 4 — fotos por ambiente. Cada ambiente tem a sua área de fotos: principal (★), extras, detalhe, porta/entrada e
// passagem para o ambiente vizinho. A foto é medida no navegador (tamanho, luz, nitidez, repetida) e os problemas aparecem
// em palavras simples. Fotos novas vão para o mesmo lugar das fotos do Espaço (bucket post-images), sem duplicar.
import { useRef, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { useCompany } from '../../../contexts/CompanyContext'
import { processImageTo4x5 } from '../../../lib/imageProcessing'
import { isPanorama, LIMITS, PANO_MAX_WIDTH, photoFlags, type PhotoFlag, type PhotoRole, type TourDraft, type TPhoto } from '../../../lib/tourIntake'
import type { NewPhoto } from './useTourDraft'
import { measurePhoto } from './photoCheck'
import { BORDER, Btn, card, Details, Hint, input, MUTED, ORANGE } from './ui'

const ROLE: Record<PhotoRole, string> = { principal: '★ Principal', extra: 'Outro ângulo', detalhe: 'Detalhe', entrada: 'Porta / entrada', ligacao: 'Passagem p/ outro ambiente', panorama: '360°' }
const FLAG: Record<PhotoFlag, string> = { baixa_resolucao: 'pequena demais', borrada: 'parece tremida', escura: 'escura demais', estourada: 'clara demais', duplicada: 'repetida', vertical_em_externa: 'vertical' }

export default function StepPhotos({ draft, setDraft, newPhotos, clearNew }: { draft: TourDraft; setDraft: (f: (d: TourDraft) => TourDraft) => void; newPhotos: NewPhoto[]; clearNew: () => void }) {
  const { company } = useCompany()
  const fileRef = useRef<HTMLInputElement>(null)
  const target = useRef<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const flags = photoFlags(draft.photos)
  const patch = (id: string, p: Partial<TPhoto>) => setDraft(d => ({ ...d, photos: d.photos.map(x => x.id === id ? { ...x, ...p } : x) }))
  const setMain = (ph: TPhoto) => setDraft(d => ({ ...d, photos: d.photos.map(x => x.room_id === ph.room_id ? { ...x, role: x.id === ph.id ? 'principal' : x.role === 'principal' ? 'extra' : x.role } : x) }))
  const move = (ph: TPhoto, dir: -1 | 1) => setDraft(d => {
    const mine = d.photos.filter(x => x.room_id === ph.room_id).sort((a, b) => a.position - b.position)
    const i = mine.findIndex(x => x.id === ph.id), j = i + dir
    if (j < 0 || j >= mine.length) return d
    const a = mine[i].position, b = mine[j].position
    return { ...d, photos: d.photos.map(x => x.id === mine[i].id ? { ...x, position: b } : x.id === mine[j].id ? { ...x, position: a } : x) }
  })

  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, Math.max(0, LIMITS.photos - draft.photos.length))
    if (fileRef.current) fileRef.current.value = ''
    if (!files.length || !company) return
    const roomId = target.current
    setBusy(roomId ?? 'solto'); setMsg(null)
    const added: TPhoto[] = []
    let failed = 0
    for (const [k, file] of files.entries()) {
      setMsg(`Enviando ${k + 1} de ${files.length}…`)
      try {
        // mede a foto ORIGINAL (o recorte 4:5 sempre sai em 1080×1350 e esconderia foto pequena)
        const local = URL.createObjectURL(file)
        const quality = await measurePhoto(local)
        URL.revokeObjectURL(local)
        const blob = await processImageTo4x5(file)
        const path = `renders/${company.id}/catalog-${crypto.randomUUID()}.jpg`
        const { error } = await supabase.storage.from('post-images').upload(path, blob, { contentType: 'image/jpeg', upsert: false })
        if (error) { failed++; continue }
        const url = supabase.storage.from('post-images').getPublicUrl(path).data.publicUrl
        added.push({ id: crypto.randomUUID(), room_id: roomId, url, path, role: 'extra', position: Date.now() % 1e6 + k, approved: true, quality })
      } catch { failed++ }
    }
    setDraft(d => {
      const hasMain = (rid: string | null) => d.photos.some(p => p.room_id === rid && p.role === 'principal')
      const fixed = added.map((p, i) => i === 0 && p.room_id && !hasMain(p.room_id) ? { ...p, role: 'principal' as PhotoRole } : p)
      return { ...d, photos: [...d.photos, ...fixed] }
    })
    setBusy(null); setMsg(failed ? `${failed} foto${failed > 1 ? 's' : ''} não subiu. Tente de novo.` : null)
  }
  const pick = (roomId: string | null) => { target.current = roomId; fileRef.current?.click() }
  // Foto 360 (dono, 09/12): só aceita equiretangular de verdade (2:1); sobe SEM o recorte 4:5 (no máximo 8192 px de largura).
  const panoRef = useRef<HTMLInputElement>(null)
  const pickPano = (roomId: string) => { target.current = roomId; panoRef.current?.click() }
  const onPano = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (panoRef.current) panoRef.current.value = ''
    const roomId = target.current
    if (!file || !company || !roomId) return
    setBusy(roomId); setMsg('Conferindo a foto 360…')
    try {
      const local = URL.createObjectURL(file)
      const quality = await measurePhoto(local)
      if (!quality?.width || !quality.height || !isPanorama(quality.width, quality.height)) {
        URL.revokeObjectURL(local)
        setMsg('Esta foto não é 360°. A foto 360 é bem comprida (2 por 1), tirada com câmera 360 ou com o modo panorama 360 do celular.')
        return
      }
      let blob: Blob = file
      if (quality.width > PANO_MAX_WIDTH || !/jpe?g$/i.test(file.type)) {
        const img = new Image(); img.src = local; await img.decode()
        const w = Math.min(PANO_MAX_WIDTH, img.naturalWidth), h = Math.round(w / 2)
        const c = document.createElement('canvas'); c.width = w; c.height = h
        c.getContext('2d')!.drawImage(img, 0, 0, w, h)
        blob = await new Promise<Blob>((ok, fail) => c.toBlob(b => b ? ok(b) : fail(new Error('jpeg')), 'image/jpeg', 0.88))
      }
      URL.revokeObjectURL(local)
      const path = `renders/${company.id}/pano-${crypto.randomUUID()}.jpg`
      const { error } = await supabase.storage.from('post-images').upload(path, blob, { contentType: 'image/jpeg', upsert: false })
      if (error) { setMsg('A foto 360 não subiu. Tente de novo.'); return }
      const url = supabase.storage.from('post-images').getPublicUrl(path).data.publicUrl
      // uma foto 360 por ambiente: a nova substitui a anterior no tour (o arquivo antigo fica guardado)
      setDraft(d => ({ ...d, photos: [...d.photos.filter(p => !(p.room_id === roomId && p.role === 'panorama')), { id: crypto.randomUUID(), room_id: roomId, url, path, role: 'panorama' as PhotoRole, position: 999000, approved: true, quality }] }))
      setMsg('Foto 360 adicionada. No tour interativo este ambiente vai girar 360°.')
    } catch { setMsg('A foto 360 não subiu. Tente de novo.') }
    finally { setBusy(null) }
  }
  const bringNew = () => {
    const byName = new Map(draft.rooms.map(r => [r.name.trim().toLowerCase(), r.id]))
    setDraft(d => ({ ...d, photos: [...d.photos, ...newPhotos.map((p, i) => ({ id: crypto.randomUUID(), room_id: byName.get(p.ambiente.trim().toLowerCase()) ?? null, url: p.url, path: p.path, role: 'extra' as PhotoRole, position: 900000 + i, approved: true, quality: null }))] }))
    clearNew()
  }

  const photoCard = (ph: TPhoto) => {
    const f = flags[ph.id] ?? []
    return (
      <div key={ph.id} style={{ border: `1px solid ${ph.role === 'principal' ? ORANGE : BORDER}`, borderRadius: 10, overflow: 'hidden', background: '#0B0704' }}>
        <img src={ph.url} alt="" loading="lazy" style={{ width: '100%', aspectRatio: ph.role === 'panorama' ? '2 / 1' : '4 / 5', objectFit: 'cover', display: 'block' }} />
        <div style={{ padding: 8, display: 'grid', gap: 6 }}>
          {f.length > 0 && <div style={{ color: f.some(x => x === 'escura' || x === 'baixa_resolucao') ? '#f87171' : '#FBBF24', fontSize: 11.5 }}>⚠ {f.map(x => FLAG[x]).join(', ')}</div>}
          {ph.role === 'panorama' ? <div style={{ color: ORANGE, fontSize: 12, fontWeight: 800 }}>🔄 Foto 360° (tour interativo)</div> : (
          <select aria-label="Tipo da foto" value={ph.role} onChange={e => e.target.value === 'principal' ? setMain(ph) : patch(ph.id, { role: e.target.value as PhotoRole })} style={{ ...input, padding: '6px 8px', fontSize: 12 }}>
            {(Object.keys(ROLE) as PhotoRole[]).filter(r => r !== 'panorama').map(r => <option key={r} value={r}>{ROLE[r]}</option>)}
          </select>)}
          <select aria-label="Ambiente" value={ph.room_id ?? ''} onChange={e => patch(ph.id, { room_id: e.target.value || null, role: ph.role === 'panorama' ? 'panorama' : 'extra' })} style={{ ...input, padding: '6px 8px', fontSize: 12 }}>
            <option value="">Sem ambiente</option>
            {draft.rooms.map(r => <option key={r.id} value={r.id}>{r.name || '?'}</option>)}
          </select>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ display: 'flex', gap: 4 }}>
              <button type="button" aria-label="Mover para antes" onClick={() => move(ph, -1)} style={{ background: 'none', border: `1px solid ${BORDER}`, color: 'white', borderRadius: 6, cursor: 'pointer' }}>←</button>
              <button type="button" aria-label="Mover para depois" onClick={() => move(ph, 1)} style={{ background: 'none', border: `1px solid ${BORDER}`, color: 'white', borderRadius: 6, cursor: 'pointer' }}>→</button>
            </span>
            <button type="button" onClick={() => patch(ph.id, { approved: !ph.approved })} style={{ background: 'none', border: 'none', color: ph.approved ? MUTED : '#FBBF24', fontSize: 12, cursor: 'pointer' }}>{ph.approved ? 'Não usar' : 'Usar de novo'}</button>
          </div>
          {!ph.approved && <div style={{ color: MUTED, fontSize: 11.5 }}>Fora do tour (continua guardada no Espaço)</div>}
        </div>
      </div>
    )
  }
  const grid = (list: TPhoto[]) => <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>{list.sort((a, b) => a.position - b.position).map(photoCard)}</div>
  const loose = draft.photos.filter(p => !p.room_id)

  return (
    <div>
      <Hint>Cada ambiente precisa de pelo menos uma foto boa. A foto <b>★ principal</b> é o ponto de partida da cena. Outros ângulos ajudam o vídeo a ficar fiel ao ambiente real.</Hint>
      <Details title="Como fotografar para o tour sair bem">
        <ul style={{ color: MUTED, fontSize: 13, lineHeight: 1.7, margin: 0, paddingLeft: 18 }}>
          <li>Fotografe da porta ou de onde a pessoa entra no ambiente, mostrando o ambiente inteiro.</li>
          <li>Celular na altura do peito, reto (sem inclinar), na horizontal ou vertical — mas sempre igual.</li>
          <li>Sem zoom e sem lente "olho de peixe" exagerada.</li>
          <li>Luzes acesas e cortinas abertas; evite contraluz forte de janela.</li>
          <li>Para o vídeo caminhar de um ambiente ao outro, tire uma foto mostrando a porta ou a passagem entre eles.</li>
          <li>Se puder, uma segunda foto do canto oposto do mesmo ambiente.</li>
          <li><b>Opcional — foto 360°:</b> com câmera 360 (Insta360, Ricoh Theta) ou com o modo panorama 360 do celular, tirada do centro do ambiente. No tour interativo esse ambiente gira 360°. Use “＋ 360°”.</li>
        </ul>
      </Details>
      {newPhotos.length > 0 && (
        <div style={{ ...card, borderColor: 'rgba(255,109,41,0.4)', margin: '12px 0', display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ color: 'white', fontSize: 13.5 }}>Há {newPhotos.length} foto{newPhotos.length > 1 ? 's' : ''} nova{newPhotos.length > 1 ? 's' : ''} no Espaço que ainda não estão no tour.</span>
          <Btn kind="ghost" onClick={bringNew}>Trazer para o tour</Btn>
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/*" multiple onChange={onFiles} style={{ display: 'none' }} />
      <input ref={panoRef} type="file" accept="image/*" onChange={onPano} style={{ display: 'none' }} />
      {msg && <div style={{ color: '#FBBF24', fontSize: 13, margin: '10px 0' }}>{msg}</div>}
      {loose.length > 0 && (
        <div style={{ ...card, margin: '12px 0', borderColor: 'rgba(251,191,36,0.4)' }}>
          <div style={{ color: 'white', fontWeight: 800, marginBottom: 8 }}>Fotos sem ambiente ({loose.length}) — diga de onde é cada uma</div>
          {grid(loose)}
        </div>
      )}
      <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
        {draft.rooms.filter(r => r.included).map(r => {
          const mine = draft.photos.filter(p => p.room_id === r.id)
          return (
            <div key={r.id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <span style={{ color: 'white', fontWeight: 800 }}>{r.name || '?'} <span style={{ color: mine.length ? MUTED : '#f87171', fontWeight: 400, fontSize: 12.5 }}>· {mine.length ? `${mine.length} foto${mine.length > 1 ? 's' : ''}` : 'falta foto'}</span></span>
                <span style={{ display: 'flex', gap: 14 }}>
                  <Btn kind="link" onClick={() => pickPano(r.id)} disabled={!!busy}>＋ 360°</Btn>
                  <Btn kind="link" onClick={() => pick(r.id)} disabled={!!busy}>{busy === r.id ? 'Enviando…' : '＋ Fotos'}</Btn>
                </span>
              </div>
              {mine.length ? grid(mine) : <div style={{ color: MUTED, fontSize: 13 }}>Toque em “＋ Fotos” para enviar a foto deste ambiente.</div>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
