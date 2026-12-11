// "Minha apresentação" (fase 1, dono 06/12): a tela do cliente. Linha do tempo (Briefing → Pago → Em produção → Pronto),
// prazo de 5 dias úteis depois do pagamento, atalho para continuar o briefing ou pagar, e o vídeo para baixar no fim.
// Só lê (presentation-request `get`); volta do pagamento (?pago=1) espera o Stripe confirmar.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useLang } from '../../contexts/LanguageContext'
import { ALL_FIELDS, type Answers } from '../../lib/presentationForm'
import RevisionBox from './RevisionBox'
import MotionStudio from './motionStudio/MotionStudio'
import { videoType } from '../../lib/videoTypes'
import { businessDaysLeft, currencyFor, money, priceOf, type Currency, DELIVERY_BUSINESS_DAYS, deliveryInfo, isPaidStage, type PackageKey, PACKAGES, type Stage, viewStage } from '../../lib/presentationFlow'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

interface Req { id: string; status: Stage; answers: Answers; package: PackageKey | null; price_cents: number | null; currency?: Currency; video_url: string | null; owner_note: string | null; paid_at: string | null; due_at: string | null; in_production_at?: string | null; production_step?: string | null; created_at: string
  video_play_url?: string | null; video_file_url?: string | null; video_file_name?: string | null; video_bytes?: number | null; video_meta?: { width?: number; height?: number; duration?: number } | null
  revision_requested_at?: string | null; revision_text?: string | null; revision_due_at?: string | null; revision_delivered_at?: string | null }

const TX = {
  pt: {
    title: 'Meus vídeos', sub: 'Acompanhe aqui cada vídeo que você pediu.', newReq: 'Gerar meus vídeos', video: 'Vídeo', loading: 'Carregando…', fail: 'Não consegui carregar. Tente de novo.',
    none: 'Você ainda não começou o seu pedido.', start: 'Começar meu pedido', cont: 'Continuar o briefing', pay: 'Revisar e pagar', again: 'Fazer um novo pedido',
    steps: ['Briefing', 'Pago', 'Em produção', 'Pronto'], answers: 'Seu briefing', ready: 'Seu vídeo está pronto', watch: 'Abrir / baixar o vídeo', note: 'Mensagem da equipe', original: 'Baixar em qualidade original', originalSub: 'O arquivo original, sem compressão.', iphone: 'No iPhone: o vídeo vai para o app Arquivos → abra, toque em Compartilhar → Salvar vídeo.',
    confirming: 'Pagamento recebido! Estamos confirmando com o banco — isso leva poucos segundos.',
    due: (d: string, n: number) => n > 0 ? `Pronto até ${d} · faltam ${n} ${n === 1 ? 'dia útil' : 'dias úteis'}` : n === 0 ? `Pronto até hoje (${d})` : `Estamos finalizando o seu vídeo (previsto para ${d}).`,
    explain: {
      started: 'Seu pedido foi iniciado. Responda o briefing quando quiser — tudo fica salvo.',
      briefing_done: 'Briefing completo! Falta só revisar e pagar para o prazo começar.',
      paid: `Pagamento confirmado. Seu vídeo entra em produção e fica pronto em até ${DELIVERY_BUSINESS_DAYS} dias úteis.`,
      in_production: 'Seu vídeo está sendo produzido.',
      delivered: 'Pronto para usar no site, nas redes, no WhatsApp ou nas suas propostas.',
      cancelled: 'Este pedido foi cancelado. Veja a mensagem da equipe abaixo.',
    } as Partial<Record<Stage, string>>,
    yes: 'Sim',
  },
  en: {
    title: 'My videos', sub: 'Follow every video you ordered here.', newReq: 'Create my videos', video: 'Video', loading: 'Loading…', fail: "Couldn't load. Please try again.",
    none: "You haven't started your request yet.", start: 'Start my request', cont: 'Continue the briefing', pay: 'Review and pay', again: 'Make a new request',
    steps: ['Briefing', 'Paid', 'In production', 'Ready'], answers: 'Your briefing', ready: 'Your video is ready', watch: 'Open / download the video', note: 'Message from our team', original: 'Download in original quality', originalSub: 'The original file, no compression.', iphone: 'On iPhone: the video goes to the Files app → open it, tap Share → Save Video.',
    confirming: "Payment received! We're confirming it with the bank — this takes a few seconds.",
    due: (d: string, n: number) => n > 0 ? `Ready by ${d} · ${n} business ${n === 1 ? 'day' : 'days'} left` : n === 0 ? `Ready by today (${d})` : `We're finishing your video (planned for ${d}).`,
    explain: {
      started: 'Your request has started. Answer the briefing whenever you like — everything is saved.',
      briefing_done: 'Briefing done! Just review and pay to start the clock.',
      paid: `Payment confirmed. Your video goes into production and is ready within ${DELIVERY_BUSINESS_DAYS} business days.`,
      in_production: 'Your video is being produced.',
      delivered: 'Ready to use on your website, social media, WhatsApp or proposals.',
      cancelled: "This request was cancelled. See our team's message below.",
    } as Partial<Record<Stage, string>>,
    yes: 'Yes',
  },
} as const
const ORDER: Stage[] = ['briefing_done', 'paid', 'in_production', 'delivered']

export default function PresentationPage() {
  const { session } = useAuth()
  const { lang } = useLang()
  const tx = TX[lang]
  const navigate = useNavigate()
  const [reqs, setReqs] = useState<Req[]>([])
  const [sel, setSel] = useState<string | null>(null)
  const [first, setFirst] = useState<Req | null | undefined>(undefined)
  const req = first === undefined ? undefined : (reqs.find(r => r.id === sel) ?? first)
  const [err, setErr] = useState('')
  const justPaid = new URLSearchParams(window.location.search).get('pago') === '1'

  const load = useCallback(async () => {
    if (!session) return null
    const d = await fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'get' }) })
      .then(r => r.json()).catch(() => ({ error: 'x' })) as { request?: Req | null; requests?: Req[]; error?: string }
    if (d.error) { setErr(tx.fail); return null }
    // Vários vídeos por empresa (dono, 11/12 (23)): a lista de todos; o selecionado começa no mais recente.
    const list = d.requests ?? (d.request ? [d.request] : [])
    setReqs(list); setFirst(list[0] ?? d.request ?? null); return list[0] ?? d.request ?? null
  }, [session, tx.fail])

  useEffect(() => {
    let alive = true, tries = 0
    const tick = async () => {
      const r = await load()
      // Voltou do pagamento e o Stripe ainda não avisou: tenta de novo por até ~1 minuto.
      if (alive && justPaid && r && !isPaidStage(r.status) && tries++ < 12) setTimeout(() => { void tick() }, 5000)
    }
    void tick()
    return () => { alive = false }
  }, [load, justPaid])

  const btn = (label: string, to: string, primary = true) => (
    <button onClick={() => navigate(to)} style={{ padding: '12px 18px', borderRadius: 10, border: primary ? 'none' : `1px solid ${BORDER}`, background: primary ? ORANGE : 'transparent', color: primary ? '#000' : 'white', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>{label}</button>
  )
  const show = (v: Answers[string]): string => (v === true ? tx.yes : Array.isArray(v) ? v.join(' · ') : String(v))
  const stage = req ? viewStage(req.status) : null
  const at = stage ? (stage === 'started' ? -1 : ORDER.indexOf(stage)) : -1
  const dueTxt = req?.due_at ? new Date(req.due_at).toLocaleDateString(lang === 'en' ? 'en-US' : 'pt-BR') : ''

  return (
    <div style={{ padding: '28px 20px 60px', maxWidth: 860, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
      <h1 style={{ fontFamily: D, fontSize: '1.8rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', margin: 0 }}>{tx.title}</h1>
      <p style={{ color: MUTED, fontSize: 14, margin: '6px 0 22px' }}>{tx.sub}</p>
      {err && <div role="alert" style={{ color: '#f87171', fontSize: 14 }}>{err}</div>}
      {justPaid && req && !isPaidStage(req.status) && <div role="status" style={{ padding: 14, borderRadius: 12, border: '1px solid rgba(74,222,128,0.4)', color: '#4ade80', fontSize: 14, marginBottom: 16 }}>✓ {tx.confirming}</div>}
      {reqs.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
          {reqs.length > 1 && reqs.map((r, i) => { const on = r.id === req?.id; const t = videoType(r.answers.video_type); return (
            <button key={r.id} aria-pressed={on} onClick={() => setSel(r.id)} style={{ padding: '8px 12px', borderRadius: 10, cursor: 'pointer', textAlign: 'left', border: `1px solid ${on ? ORANGE : BORDER}`, background: on ? 'rgba(255,109,41,0.12)' : 'transparent', color: 'white', fontSize: 12.5, maxWidth: 230 }}>
              <div style={{ fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t ? t.name[lang].split(' — ')[0] : `${tx.video} ${reqs.length - i}`}</div>
              <div style={{ color: MUTED, fontSize: 11.5 }}>{(r.package ? `${r.package} s · ` : '')}{new Date(r.created_at).toLocaleDateString(lang === 'en' ? 'en-US' : 'pt-BR')}</div>
            </button>) })}
          <button onClick={() => navigate('/dashboard/criar')} style={{ padding: '9px 14px', borderRadius: 10, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>＋ {tx.newReq}</button>
        </div>)}
      {req === undefined && !err ? <div style={{ color: MUTED }}>{tx.loading}</div> : req === null ? (
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24 }}>
          <div style={{ color: 'white', fontSize: 15, marginBottom: 16 }}>{tx.none}</div>
          {btn(tx.start, '/comecar')}
        </div>
      ) : req && stage && (
        <>
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24, marginBottom: 18 }}>
            {stage !== 'cancelled' && (
              <div style={{ display: 'flex', gap: 6, marginBottom: 18, flexWrap: 'wrap' }}>
                {ORDER.map((st, i) => { const done = at >= i; return (
                  <div key={st} style={{ flex: '1 1 120px' }}>
                    <div style={{ height: 5, borderRadius: 4, background: done ? ORANGE : 'rgba(255,255,255,0.1)' }} />
                    <div style={{ fontSize: 12, marginTop: 6, color: done ? 'white' : MUTED, fontWeight: at === i ? 800 : 500 }}>{tx.steps[i]}</div>
                  </div>) })}
              </div>
            )}
            {req.package && <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 6 }}>{PACKAGES[req.package].name[lang]} · {req.price_cents ? money(req.price_cents, req.currency ?? 'brl') : money(priceOf(req.answers.line, req.package, currencyFor(lang)), currencyFor(lang))}</div>}
            <p style={{ color: 'white', fontSize: 15, lineHeight: 1.55, margin: 0 }}>{tx.explain[stage]}</p>
            {req.due_at && (stage === 'paid' || stage === 'in_production') && <div style={{ marginTop: 10, fontSize: 14, fontWeight: 700, color: ORANGE }}>⏱ {tx.due(dueTxt, businessDaysLeft(new Date(req.due_at), new Date()))}</div>}
            {/* Vídeo pronto (dono, 07/12): o arquivo ORIGINAL do cofre, com download sem recompressão; link externo = plano B. */}
            {stage === 'delivered' && (req.video_play_url || req.video_url) && (
              <div style={{ marginTop: 18 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#4ade80', marginBottom: 10 }}>✓ {tx.ready}</div>
                {req.video_play_url ? (
                  <>
                    <video src={req.video_play_url} controls playsInline preload="metadata" style={{ width: '100%', maxHeight: 520, borderRadius: 12, background: '#000', marginBottom: 12 }} />
                    <a href={req.video_file_url ?? req.video_play_url} download={req.video_file_name ?? true} style={{ display: 'inline-block', padding: '12px 18px', borderRadius: 10, background: ORANGE, color: '#000', fontWeight: 800, fontSize: 14, textDecoration: 'none' }}>⬇ {tx.original}</a>
                    <div style={{ fontSize: 12.5, color: '#BABABA', marginTop: 8 }}>{tx.originalSub}{deliveryInfo(req.video_bytes ?? null, req.video_meta ?? null) ? ` ${deliveryInfo(req.video_bytes ?? null, req.video_meta ?? null)}.` : ''}</div>
                    <div style={{ fontSize: 12, color: '#BABABA', marginTop: 4 }}>{tx.iphone}</div>
                  </>
                ) : (
                  <>
                    {/\.(mp4|webm|mov)(\?|$)/i.test(req.video_url!) && <video src={req.video_url!} controls playsInline style={{ width: '100%', maxHeight: 480, borderRadius: 12, background: '#000', marginBottom: 12 }} />}
                    <a href={req.video_url!} target="_blank" rel="noreferrer" style={{ display: 'inline-block', padding: '12px 18px', borderRadius: 10, background: ORANGE, color: '#000', fontWeight: 800, fontSize: 14, textDecoration: 'none' }}>⬇ {tx.watch}</a>
                  </>
                )}
                {session && <RevisionBox req={req} lang={lang} token={session.access_token} onChange={() => void load()} />}
              </div>
            )}
            {/* Os 4 robozinhos (07/12): a equipe trabalhando enquanto o vídeo é feito; o destaque segue a etapa real. */}
            {(stage === 'paid' || stage === 'in_production' || stage === 'delivered') && <MotionStudio stage={stage} inProductionAt={req.in_production_at} dueAt={req.due_at} step={req.production_step} note={req.owner_note} lang={lang} />}
            {/* Com os robozinhos na tela, a mensagem da equipe vai no balão deles (dono, 07/12); fora disso, aqui. */}
            {req.owner_note && !['paid', 'in_production', 'delivered'].includes(stage) && <div style={{ marginTop: 16, padding: 14, borderRadius: 10, border: `1px solid ${BORDER}`, color: 'white', fontSize: 14 }}><b>{tx.note}:</b> {req.owner_note}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              {stage === 'started' && btn(tx.cont, '/comecar')}
              {stage === 'briefing_done' && btn(tx.pay, '/comecar')}
              {stage === 'cancelled' && btn(tx.again, '/comecar')}
            </div>
          </div>
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: 'white', marginBottom: 12 }}>{tx.answers}</div>
            {ALL_FIELDS.filter(f => req.answers[f.key] !== undefined).map(f => (
              <div key={f.key} style={{ padding: '9px 0', borderTop: `1px solid ${BORDER}` }}>
                <div style={{ fontSize: 11.5, color: MUTED }}>{f.label[lang]}</div>
                {f.type === 'image' || f.type === 'images'
                  ? <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>{([] as string[]).concat(req.answers[f.key] as string | string[]).map(u => <img key={u} src={u} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} />)}</div>
                  : <div style={{ fontSize: 14, color: 'white', whiteSpace: 'pre-wrap', marginTop: 2 }}>{f.options ? ([] as string[]).concat(req.answers[f.key] as string | string[]).map(v => f.options!.find(o => o.value === v)?.label[lang] ?? v).join(' · ') : show(req.answers[f.key])}</div>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
