// "Passeio pelo seu espaço" no mesmo "Gerar meus vídeos" dos outros vídeos (dono, 11/12 (24): "deve abrir a mesma tab… e
// aparecer a opção de qual imóvel ele quer fazer. Da mesma forma que… os meus produtos"). Escolhe o espaço cadastrado e
// segue para o assistente do tour daquele espaço. Sem espaço, leva ao cadastro (aba Espaços).
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useCompany } from '../../contexts/CompanyContext'
import { readSpace } from '../../lib/spaces'
import { SPACES_PATH } from '../../lib/productMode'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.1)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
interface Row { id: string; title: string; image_url: string | null; meta: Record<string, unknown> | null }
const TX = {
  pt: { title: 'Passeio pelo seu espaço', sub: 'A partir de R$ 790 (até 8 ambientes) · mobiliar um ambiente R$ 49. Feito com as fotos reais dos ambientes.', which: 'Qual espaço?', loading: 'Carregando…', none: 'Você ainda não cadastrou nenhum espaço.', add: 'Cadastrar meu espaço →', addMore: '＋ Cadastrar outro espaço', photos: (n: number) => `${n} foto${n === 1 ? '' : 's'}`, go: 'Continuar →', pick: 'Escolha um espaço.' },
  en: { title: 'Walk through your space', sub: 'From US$ 249 (up to 8 rooms) · furnish a room US$ 15. Made from real photos of each room.', which: 'Which space?', loading: 'Loading…', none: "You haven't added a space yet.", add: 'Add my space →', addMore: '＋ Add another space', photos: (n: number) => `${n} photo${n === 1 ? '' : 's'}`, go: 'Continue →', pick: 'Pick a space.' },
} as const

export default function TourSpacePicker({ lang }: { lang: 'pt' | 'en' }) {
  const tx = TX[lang]
  const { company } = useCompany()
  const navigate = useNavigate()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  useEffect(() => {
    if (!company?.id) return
    void supabase.from('marketing_ai_knowledge').select('id, title, image_url, meta').eq('company_id', company.id).eq('module', 'visual').eq('kind', 'product').order('created_at', { ascending: false })
      .then(({ data }) => setRows((data ?? []) as Row[]))
  }, [company?.id])
  return (
    <>
      <h1 style={{ fontFamily: D, fontSize: 'clamp(1.8rem,5vw,2.6rem)', fontWeight: 900, letterSpacing: '-0.03em', margin: '0 0 8px' }}>{tx.title}</h1>
      <p style={{ color: MUTED, fontSize: 14.5, lineHeight: 1.55, margin: '0 0 22px' }}>{tx.sub}</p>
      <div style={{ fontSize: 14, fontWeight: 700, color: 'white', marginBottom: 8 }}>{tx.which}<span style={{ color: ORANGE }}> *</span></div>
      {rows === null ? <div style={{ color: MUTED, fontSize: 13 }}>{tx.loading}</div> : rows.length === 0 ? (
        <div style={{ color: MUTED, fontSize: 14 }}>{tx.none} <Link to={SPACES_PATH} style={{ color: ORANGE, fontWeight: 800 }}>{tx.add}</Link></div>
      ) : (<>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
          {rows.map(r => { const s = readSpace(r); const on = sel === r.id; return (
            <button key={r.id} type="button" aria-pressed={on} onClick={() => setSel(r.id)} style={{ textAlign: 'left', padding: 0, borderRadius: 11, overflow: 'hidden', cursor: 'pointer', border: `2px solid ${on ? ORANGE : BORDER}`, background: 'transparent', color: 'white' }}>
              {r.image_url ? <img src={r.image_url} alt="" style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }} /> : <div style={{ aspectRatio: '4 / 3', background: '#0B0704' }} />}
              <div style={{ padding: '8px 10px', fontSize: 13, fontWeight: 800 }}>{on ? '✓ ' : ''}{s.name || r.title}<div style={{ color: MUTED, fontWeight: 500, fontSize: 11.5 }}>{tx.photos(s.photos.length)}</div></div>
            </button>) })}
        </div>
        <Link to={SPACES_PATH} style={{ display: 'inline-block', marginTop: 10, color: ORANGE, fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>{tx.addMore}</Link>
        <div style={{ marginTop: 22 }}>
          <button type="button" disabled={!sel} onClick={() => sel && navigate(`/dashboard/espacos/${sel}/tour`)} style={{ padding: '13px 22px', borderRadius: 10, border: 'none', background: sel ? ORANGE : 'rgba(255,109,41,0.35)', color: '#000', fontWeight: 800, fontSize: 15, cursor: sel ? 'pointer' : 'default', minWidth: 150 }}>{tx.go}</button>
          {!sel && <span style={{ marginLeft: 12, color: MUTED, fontSize: 13 }}>{tx.pick}</span>}
        </div>
      </>)}
    </>
  )
}
