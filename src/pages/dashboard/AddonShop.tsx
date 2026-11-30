// Serviços adicionais avulsos (dono, 30/11 (4)): qualquer conta compra 1 tour (R$ 97; assinante R$ 67) ou 1 cômodo
// mobiliado (R$ 19; assinante R$ 12), com ou sem a mensalidade. O pagamento é no Stripe (create-checkout, addon) e o uso
// é gravado pelo stripe-webhook em addon_purchases. Contas liberadas à mão (testes, A3) não pagam por uso e não veem
// este bloco. O servidor confere tudo de novo (_shared/addonCredit.ts); a tela só mostra e abre o pagamento.
import { useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useLang } from '../../contexts/LanguageContext'
import { supabase } from '../../lib/supabase'
import { setAddonCredits } from '../../lib/showcaseGuard'
import { finalPriceCents, videoXp } from '../../lib/videoXp'
import { CARD, MUTED, BORDER, ORANGE, SUPABASE_URL } from './marketingAi/shared'

export type AddonKind = 'tour' | 'staging' | 'creative'
// Criativo de oferta (dono, 30/11 (8)): R$ 9; assinante R$ 6 nos extras (1 por semana já vem no plano).
export const ADDON_PRICE: Record<AddonKind, { full: number; member: number }> = { tour: { full: 97, member: 67 }, staging: { full: 19, member: 12 }, creative: { full: 9, member: 6 } }
const NEW_FLOW_FROM = '2026-10-06T00:00:00Z'

export type AddonState = { loading: boolean; exempt: boolean; member: boolean; tour: number; staging: number; creative: number; xp: number }

export function useAddonCredits(reloadKey = 0): AddonState {
  const { user } = useAuth()
  const [st, setSt] = useState<AddonState>({ loading: true, exempt: false, member: false, tour: 0, staging: 0, creative: 0, xp: 0 })
  useEffect(() => {
    if (!user) return
    let off = false
    void (async () => {
      const { data: co } = await supabase.from('companies').select('id, created_at, manual_access, subscription_status').eq('user_id', user.id).maybeSingle()
      if (!co || off) return
      const created = co.created_at ? new Date(co.created_at as string).getTime() : NaN
      const exempt = co.manual_access === true || (Number.isFinite(created) && created < new Date(NEW_FLOW_FROM).getTime())
      const member = ['active', 'trialing'].includes(String(co.subscription_status ?? ''))
      const [{ data: rows }, tours, staging, dl] = await Promise.all([
        supabase.from('addon_purchases').select('kind').eq('company_id', co.id).eq('status', 'paid'),
        supabase.from('video_tours').select('id', { count: 'exact', head: true }).eq('company_id', co.id).eq('kind', 'plan').eq('status', 'completed'),
        supabase.from('virtual_staging').select('id', { count: 'exact', head: true }).eq('company_id', co.id).eq('video_status', 'completed'),
        supabase.from('progress_events').select('id', { count: 'exact', head: true }).eq('company_id', co.id).eq('event_type', 'video_downloaded'),
      ])
      const list = (rows ?? []) as { kind: AddonKind }[]
      const xp = videoXp((tours.count ?? 0) + (staging.count ?? 0), dl.count ?? 0, member)
      const next = { loading: false, exempt, member, tour: list.filter(r => r.kind === 'tour').length, staging: list.filter(r => r.kind === 'staging').length, creative: list.filter(r => r.kind === 'creative').length, xp }
      if (!off) { setSt(next); setAddonCredits({ tour: next.tour, staging: next.staging }) }
    })()
    return () => { off = true }
  }, [user, reloadKey])
  return st
}

const TX = {
  pt: {
    tag: 'SERVIÇOS ADICIONAIS · COMPRA AVULSA', note: (m: boolean) => m ? 'Preço de assinante. Pagamento único, sem mensalidade extra.' : 'Pagamento único — não precisa assinar a mensalidade. Assinantes pagam menos.',
    tour: 'Tour do imóvel inteiro', tourD: 'Caminhada contínua só com as fotos reais.', staging: 'Mobiliar 1 cômodo', stagingD: 'Móveis ilustrativos na foto de um cômodo vazio.', creative: 'Criativo de oferta', creativeD: 'Imagem de oferta do imóvel na sua marca. Assinante: 1 por semana incluso.',
    have: (n: number) => n > 0 ? `Você tem ${n} disponível${n === 1 ? '' : 'is'}` : '', buy: 'Comprar', opening: 'Abrindo…', err: 'Não consegui abrir o pagamento.', paid: 'Pagamento recebido. Seu serviço já está disponível.',
  },
  en: {
    tag: 'ADDITIONAL SERVICES · ONE-OFF', note: (m: boolean) => m ? 'Subscriber price. One-time payment, no extra monthly fee.' : 'One-time payment — no subscription needed. Subscribers pay less.',
    tour: 'Whole-property tour', tourD: 'A continuous walk made only from the real photos.', staging: 'Furnish 1 room', stagingD: 'Illustrative furniture on an empty room photo.', creative: 'Offer creative', creativeD: 'An offer image of the listing in your brand. Subscribers: 1 per week included.',
    have: (n: number) => n > 0 ? `You have ${n} available` : '', buy: 'Buy', opening: 'Opening…', err: 'Could not open the payment.', paid: 'Payment received. Your service is ready to use.',
  },
} as const

const brl = (n: number) => `R$ ${n}`

export default function AddonShop({ state }: { state: AddonState }) {
  const { session } = useAuth()
  const { lang } = useLang()
  const t = TX[lang]
  const [busy, setBusy] = useState<AddonKind | null>(null)
  const [err, setErr] = useState('')
  const justPaid = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('addon') === 'ok'
  if (state.loading || state.exempt) return null

  const buy = async (addon: AddonKind) => {
    if (!session) return
    setBusy(addon); setErr('')
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/create-checkout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ addon, success_url: `${window.location.origin}/dashboard/tour-virtual?addon=ok`, cancel_url: `${window.location.origin}/dashboard/tour-virtual` }),
      })
      const d = await res.json() as { url?: string; error?: string }
      if (!res.ok || !d.url) throw new Error(d.error ?? t.err)
      window.location.href = d.url
    } catch (e) { setErr(e instanceof Error ? e.message : t.err); setBusy(null) }
  }

  const card = (k: AddonKind, title: string, desc: string, n: number) => {
    const p = ADDON_PRICE[k]
    // Preço com o desconto do nível (mesma regra do servidor); o checkout recalcula.
    const now = finalPriceCents(p.full * 100, p.member * 100, state.member, state.xp) / 100
    const fmt = (n: number) => `R$ ${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')}`
    return (
      <div key={k} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: '12px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'white' }}>{title}</div>
        <div style={{ fontSize: '12px', color: MUTED, lineHeight: 1.5 }}>{desc}</div>
        <div><span style={{ fontSize: '20px', fontWeight: 900, color: 'white' }}>{fmt(now)}</span>
          {!state.member && <span style={{ fontSize: '11.5px', color: MUTED }}> · {lang === 'en' ? 'subscriber' : 'assinante'} {brl(p.member)}</span>}</div>
        {n > 0 && <div style={{ fontSize: '12px', color: '#4ade80', fontWeight: 700 }}>✓ {t.have(n)}</div>}
        <button onClick={() => void buy(k)} disabled={!!busy}
          style={{ marginTop: 'auto', minHeight: 40, padding: '9px 16px', background: ORANGE, color: '#000', fontWeight: 800, fontSize: '13px', border: 'none', borderRadius: '10px', cursor: busy ? 'wait' : 'pointer', fontFamily: 'inherit' }}>
          {busy === k ? t.opening : `${t.buy} · ${fmt(now)}`}
        </button>
      </div>
    )
  }

  return (
    <div style={{ padding: '16px', marginBottom: '20px', background: 'rgba(255,109,41,0.06)', border: '1px solid rgba(255,109,41,0.3)', borderRadius: '12px' }}>
      <div style={{ fontSize: '10.5px', fontWeight: 800, color: ORANGE, letterSpacing: '0.06em', marginBottom: '4px' }}>{t.tag}</div>
      <div style={{ fontSize: '12.5px', color: MUTED, marginBottom: '12px' }}>{t.note(state.member)}</div>
      {justPaid && <div role="status" style={{ fontSize: '12.5px', color: '#4ade80', fontWeight: 700, marginBottom: '10px' }}>{t.paid}</div>}
      {err && <div style={{ fontSize: '12px', color: '#f87171', marginBottom: '10px' }}>{err}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
        {card('tour', t.tour, t.tourD, state.tour)}
        {card('staging', t.staging, t.stagingD, state.staging)}
        {card('creative', t.creative, t.creativeD, state.creative)}
      </div>
    </div>
  )
}
