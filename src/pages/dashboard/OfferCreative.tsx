// Criativo de oferta no Estúdio (dono, 30/11 (8)): escolher feed ou story, gerar e baixar. Foto real do imóvel + dados do
// cadastro, na marca da imobiliária; nada sai da plataforma. Quem paga e quanto é decidido no servidor (offer-creative).
import { useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useLang } from '../../contexts/LanguageContext'
import { CARD, MUTED, BORDER, ORANGE, SUPABASE_URL } from './marketingAi/shared'

type Format = 'feed' | 'story'
type Status = { pay: 'exempt' | 'included' | 'addon' | 'need_purchase' | 'blocked'; included_left: number; credits: number; member: boolean }

const TX = {
  pt: {
    help: 'Uma imagem de oferta pronta para postar ou mandar no WhatsApp: a melhor foto real do imóvel com tipo, bairro, quartos, área e preço do cadastro, na sua marca. Nada é inventado.',
    feed: 'Feed (4:5)', story: 'Story (9:16)', gen: 'Gerar criativo', working: 'Desenhando…', dl: 'Baixar imagem', again: 'Gerar outro',
    pay: { exempt: 'Incluso na sua conta.', included: 'Incluso no seu plano: 1 por semana.', addon: (n: number) => `Usa 1 criativo comprado (você tem ${n}).`, need_purchase: 'Compre um criativo de oferta acima para gerar.', blocked: 'Conta sem acesso no momento.' },
    err: 'Não consegui gerar agora. Nada foi cobrado.',
  },
  en: {
    help: 'An offer image ready to post or send on WhatsApp: the best real photo of the property with type, neighborhood, bedrooms, area and price from your listing, in your brand. Nothing is made up.',
    feed: 'Feed (4:5)', story: 'Story (9:16)', gen: 'Generate creative', working: 'Drawing…', dl: 'Download image', again: 'Generate another',
    pay: { exempt: 'Included in your account.', included: 'Included in your plan: 1 per week.', addon: (n: number) => `Uses 1 purchased creative (you have ${n}).`, need_purchase: 'Buy an offer creative above to generate.', blocked: 'Account without access right now.' },
    err: 'Could not generate right now. Nothing was charged.',
  },
} as const

export default function OfferCreative({ itemId, onUsed }: { itemId: string; onUsed?: () => void }) {
  const { session } = useAuth()
  const { lang } = useLang()
  const t = TX[lang]
  const [format, setFormat] = useState<Format>('feed')
  const [st, setSt] = useState<Status | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [out, setOut] = useState<{ id: string | null; url: string } | null>(null)

  const call = async (body: Record<string, unknown>) => {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/offer-creative`, {
      method: 'POST', headers: { Authorization: `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
    return { ok: res.ok, data: await res.json().catch(() => ({})) as Record<string, unknown> }
  }
  const loadStatus = () => { if (session) void call({ action: 'status' }).then(r => { if (r.ok) setSt(r.data as unknown as Status) }) }
  useEffect(loadStatus, [session, itemId]) // eslint-disable-line react-hooks/exhaustive-deps

  const gen = async () => {
    setBusy(true); setErr(''); setOut(null)
    try {
      const r = await call({ action: 'create', item_id: itemId, format })
      if (!r.ok || typeof r.data.url !== 'string') throw new Error(typeof r.data.error === 'string' ? r.data.error : t.err)
      setOut({ id: (r.data.id as string | null) ?? null, url: r.data.url })
      loadStatus(); onUsed?.()
    } catch (e) { setErr(e instanceof Error ? e.message : t.err) } finally { setBusy(false) }
  }

  const download = async () => {
    if (!out) return
    try {
      const blob = await (await fetch(out.url)).blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob); a.download = `criativo-${format}.png`; a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    } catch { window.open(out.url, '_blank', 'noopener') }
    if (out.id) void call({ action: 'downloaded', id: out.id })
  }

  const chip = (on: boolean) => ({ minHeight: 38, padding: '8px 14px', borderRadius: '99px', fontSize: '12.5px', fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer',
    background: on ? 'rgba(255,109,41,0.14)' : 'rgba(255,255,255,0.03)', border: `1px solid ${on ? 'rgba(255,109,41,0.55)' : BORDER}`, color: on ? ORANGE : 'white' })
  const can = st && st.pay !== 'need_purchase' && st.pay !== 'blocked'
  const payLine = !st ? '' : st.pay === 'addon' ? t.pay.addon(st.credits) : t.pay[st.pay]

  return (
    <section style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: '14px', padding: '16px', maxWidth: 560 }}>
      <div style={{ fontSize: '12.5px', color: 'white', lineHeight: 1.55, marginBottom: '12px' }}>{t.help}</div>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <button onClick={() => setFormat('feed')} aria-pressed={format === 'feed'} style={chip(format === 'feed')}>{t.feed}</button>
        <button onClick={() => setFormat('story')} aria-pressed={format === 'story'} style={chip(format === 'story')}>{t.story}</button>
      </div>
      {payLine && <div style={{ fontSize: '12px', color: can ? '#4ade80' : MUTED, marginBottom: '10px' }}>{payLine}</div>}
      {err && <div role="alert" style={{ fontSize: '12px', color: '#f87171', marginBottom: '10px' }}>{err}</div>}
      {out ? (
        <div>
          <img src={out.url} alt="" style={{ width: '100%', maxWidth: format === 'story' ? 300 : 420, borderRadius: '10px', display: 'block', marginBottom: '12px' }} />
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button onClick={() => void download()} style={{ minHeight: 40, padding: '9px 16px', background: ORANGE, color: '#000', fontWeight: 800, fontSize: '13px', border: 'none', borderRadius: '10px', cursor: 'pointer', fontFamily: 'inherit' }}>⬇ {t.dl}</button>
            <button onClick={() => setOut(null)} style={{ ...chip(false) }}>{t.again}</button>
          </div>
        </div>
      ) : (
        <button onClick={() => void gen()} disabled={busy || !can}
          style={{ minHeight: 42, padding: '10px 18px', background: can ? ORANGE : 'rgba(255,255,255,0.08)', color: can ? '#000' : MUTED, fontWeight: 800, fontSize: '13px', border: 'none', borderRadius: '10px', cursor: busy ? 'wait' : can ? 'pointer' : 'not-allowed', fontFamily: 'inherit' }}>
          {busy ? t.working : `🖼️ ${t.gen}`}
        </button>
      )}
    </section>
  )
}
