// Ficha do cliente no painel do dono (dono, 02/12): o que ele gerou, baixou e comprou no Estúdio — os mesmos dados que
// ele vê no painel dele. Vem do owner-company-activity (campo `studio`).
import { supabase } from '../../lib/supabase'

const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const ORANGE = '#FF6D29'

export interface StudioDetail {
  tours: { id: string; status: string; video_path: string | null; cost_usd: number | null; created_at: string }[]
  staging: { id: string; status: string; video_status: string | null; video_url: string | null; result_url: string | null; created_at: string }[]
  creatives: { id: string; format: string; url: string; paid_with: string; downloaded_at: string | null; created_at: string }[]
  addons: { id: string; kind: string; status: string; amount_cents: number; member_price: boolean; created_at: string; used_at: string | null }[]
}

const KIND: Record<string, string> = { tour: 'Tour', staging: 'Mobiliado', creative: 'Criativo', reel: 'Reel', presentation: 'Apresentação', avatar: 'Avatar' }
const STATUS: Record<string, string> = { completed: 'pronto', failed: 'falhou', processing: 'gerando', assembling: 'montando', pending: 'na fila', paid: 'disponível', used: 'usado', refunded: 'devolvido' }
const date = (s: string) => new Date(s).toLocaleDateString('pt-BR')
const pub = (p: string | null) => (p ? supabase.storage.from('videos').getPublicUrl(p).data.publicUrl : null)

export default function OwnerCompanyStudio({ studio }: { studio: StudioDetail | null }) {
  if (!studio) return null
  type Row = { key: string; what: string; status: string; when: string; link: string | null; extra?: string }
  const items: Row[] = [
    ...studio.tours.map(t => ({ key: `t${t.id}`, what: 'Tour virtual', status: STATUS[t.status] ?? t.status, when: t.created_at, link: t.status === 'completed' ? pub(t.video_path) : null, extra: t.cost_usd ? `custo US$ ${Number(t.cost_usd).toFixed(2)}` : undefined })),
    ...studio.staging.map(s => ({ key: `s${s.id}`, what: s.video_status ? 'Mobiliado (vídeo)' : 'Mobiliado (foto)', status: STATUS[s.video_status ?? s.status] ?? (s.video_status ?? s.status), when: s.created_at, link: s.video_url ?? s.result_url })),
    ...studio.creatives.map(c => ({ key: `c${c.id}`, what: `Criativo (${c.format})`, status: c.downloaded_at ? 'baixado' : 'gerado', when: c.created_at, link: c.url, extra: c.paid_with === 'included' ? 'incluso no plano' : c.paid_with === 'addon' ? 'avulso' : undefined })),
  ].sort((a, b) => b.when.localeCompare(a.when)).slice(0, 12)
  const paid = studio.addons.filter(a => a.status !== 'refunded')
  const total = paid.reduce((a, x) => a + x.amount_cents, 0)

  return (
    <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 22, marginBottom: 20 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: 'white', marginBottom: 4 }}>🎬 Estúdio e compras</div>
      <div style={{ fontSize: 11, color: MUTED, marginBottom: 14 }}>O que este cliente gerou, baixou e comprou — igual ao que ele vê no painel dele.</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Últimas gerações</div>
          {items.length === 0 ? <div style={{ fontSize: 12.5, color: MUTED }}>Nada gerado ainda.</div> : items.map(r => (
            <div key={r.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '7px 0', borderTop: `1px solid ${BORDER}`, fontSize: 12.5 }}>
              <span style={{ color: 'white' }}>{r.what} <span style={{ color: MUTED }}>· {r.status}{r.extra ? ` · ${r.extra}` : ''}</span></span>
              <span style={{ color: MUTED, whiteSpace: 'nowrap' }}>{date(r.when)}{r.link && <> · <a href={r.link} target="_blank" rel="noreferrer" style={{ color: ORANGE }}>ver</a></>}</span>
            </div>
          ))}
        </div>
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Avulsos comprados · R$ {(total / 100).toFixed(2).replace('.', ',')}</div>
          {studio.addons.length === 0 ? <div style={{ fontSize: 12.5, color: MUTED }}>Nenhuma compra avulsa.</div> : studio.addons.map(a => (
            <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '7px 0', borderTop: `1px solid ${BORDER}`, fontSize: 12.5 }}>
              <span style={{ color: 'white' }}>{KIND[a.kind] ?? a.kind} <span style={{ color: MUTED }}>· {STATUS[a.status] ?? a.status}{a.member_price ? ' · preço de assinante' : ''}</span></span>
              <span style={{ color: MUTED, whiteSpace: 'nowrap' }}>R$ {(a.amount_cents / 100).toFixed(2).replace('.', ',')} · {date(a.created_at)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
