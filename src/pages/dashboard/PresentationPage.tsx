// "Minha apresentação" (dono, 06/12): a única tela do painel do cliente enquanto o painel antigo está guardado. Mostra o
// pedido (status, respostas), deixa editar enquanto está em análise e entrega o vídeo quando fica pronto. Só lê; gravar é
// pela função presentation-request.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useLang } from '../../contexts/LanguageContext'
import { ALL_FIELDS, type Answers, clientCanEdit, type RequestStatus, STATUS_LABEL } from '../../lib/presentationForm'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

interface Req { id: string; status: RequestStatus; answers: Answers; video_url: string | null; owner_note: string | null; created_at: string; updated_at: string }

const TX = {
  pt: {
    title: 'Minha apresentação', sub: 'Acompanhe aqui o seu pedido de apresentação comercial em vídeo.', loading: 'Carregando…', fail: 'Não consegui carregar. Tente de novo.',
    none: 'Você ainda não pediu a sua apresentação.', start: 'Responder o questionário', edit: 'Editar respostas', again: 'Fazer um novo pedido',
    answers: 'Suas respostas', sentAt: 'Enviado em', ready: 'Seu vídeo está pronto', watch: 'Abrir / baixar o vídeo', note: 'Mensagem da equipe',
    steps: ['Recebido', 'Aprovado', 'Em produção', 'Pronto'],
    explain: {
      submitted: 'Recebemos seu pedido. Nossa equipe vai analisar e o próximo passo aparece aqui. Enquanto isso, você ainda pode editar as respostas.',
      approved: 'Pedido aprovado! Vamos começar a produção do seu vídeo.',
      in_production: 'Seu vídeo está sendo produzido. Avisamos aqui quando ficar pronto.',
      delivered: 'Pronto para usar no site, nas redes, no WhatsApp ou nas suas propostas.',
      declined: 'Desta vez não conseguimos produzir a sua apresentação. Veja a mensagem da equipe abaixo.',
    } as Record<RequestStatus, string>,
    yes: 'Sim',
  },
  en: {
    title: 'My presentation', sub: 'Follow your business presentation video request here.', loading: 'Loading…', fail: "Couldn't load. Please try again.",
    none: "You haven't requested your presentation yet.", start: 'Answer the questionnaire', edit: 'Edit answers', again: 'Make a new request',
    answers: 'Your answers', sentAt: 'Sent on', ready: 'Your video is ready', watch: 'Open / download the video', note: 'Message from our team',
    steps: ['Received', 'Approved', 'In production', 'Ready'],
    explain: {
      submitted: 'We received your request. Our team will review it and the next step will show up here. Meanwhile, you can still edit your answers.',
      approved: "Request approved! We're starting production of your video.",
      in_production: "Your video is being produced. We'll let you know here when it's ready.",
      delivered: 'Ready to use on your website, social media, WhatsApp or proposals.',
      declined: "This time we couldn't produce your presentation. See our team's message below.",
    } as Record<RequestStatus, string>,
    yes: 'Yes',
  },
} as const
const ORDER: RequestStatus[] = ['submitted', 'approved', 'in_production', 'delivered']

export default function PresentationPage() {
  const { session } = useAuth()
  const { lang } = useLang()
  const tx = TX[lang]
  const navigate = useNavigate()
  const [req, setReq] = useState<Req | null | undefined>(undefined)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!session) return
    void fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'get' }) })
      .then(r => r.json()).then((d: { request?: Req | null; error?: string }) => { if (d.error) setErr(tx.fail); else setReq(d.request ?? null) })
      .catch(() => setErr(tx.fail))
  }, [session]) // eslint-disable-line react-hooks/exhaustive-deps

  const btn = (label: string, primary = true) => (
    <button onClick={() => navigate('/comecar')} style={{ padding: '12px 18px', borderRadius: 10, border: primary ? 'none' : `1px solid ${BORDER}`, background: primary ? ORANGE : 'transparent', color: primary ? '#000' : 'white', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>{label}</button>
  )
  const show = (v: Answers[string]): string => (v === true ? tx.yes : Array.isArray(v) ? v.join(' · ') : String(v))

  return (
    <div style={{ padding: '28px 20px 60px', maxWidth: 860, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
      <h1 style={{ fontFamily: D, fontSize: '1.8rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', margin: 0 }}>{tx.title}</h1>
      <p style={{ color: MUTED, fontSize: 14, margin: '6px 0 22px' }}>{tx.sub}</p>
      {err && <div role="alert" style={{ color: '#f87171', fontSize: 14 }}>{err}</div>}
      {req === undefined && !err ? <div style={{ color: MUTED }}>{tx.loading}</div> : req === null ? (
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24 }}>
          <div style={{ color: 'white', fontSize: 15, marginBottom: 16 }}>{tx.none}</div>
          {btn(tx.start)}
        </div>
      ) : req && (
        <>
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24, marginBottom: 18 }}>
            {req.status !== 'declined' && (
              <div style={{ display: 'flex', gap: 6, marginBottom: 18, flexWrap: 'wrap' }}>
                {ORDER.map((st, i) => { const done = ORDER.indexOf(req.status) >= i; return (
                  <div key={st} style={{ flex: '1 1 120px' }}>
                    <div style={{ height: 5, borderRadius: 4, background: done ? ORANGE : 'rgba(255,255,255,0.1)' }} />
                    <div style={{ fontSize: 12, marginTop: 6, color: done ? 'white' : MUTED, fontWeight: req.status === st ? 800 : 500 }}>{tx.steps[i]}</div>
                  </div>) })}
              </div>
            )}
            <div style={{ fontFamily: D, fontSize: 20, fontWeight: 800, color: req.status === 'declined' ? '#f87171' : 'white' }}>{STATUS_LABEL[req.status][lang]}</div>
            <p style={{ color: MUTED, fontSize: 14, lineHeight: 1.55, margin: '6px 0 0' }}>{tx.explain[req.status]}</p>
            {req.status === 'delivered' && req.video_url && (
              <div style={{ marginTop: 18 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#4ade80', marginBottom: 10 }}>✓ {tx.ready}</div>
                {/\.(mp4|webm|mov)(\?|$)/i.test(req.video_url) && <video src={req.video_url} controls playsInline style={{ width: '100%', maxHeight: 480, borderRadius: 12, background: '#000', marginBottom: 12 }} />}
                <a href={req.video_url} target="_blank" rel="noreferrer" style={{ display: 'inline-block', padding: '12px 18px', borderRadius: 10, background: ORANGE, color: '#000', fontWeight: 800, fontSize: 14, textDecoration: 'none' }}>⬇ {tx.watch}</a>
              </div>
            )}
            {req.owner_note && <div style={{ marginTop: 16, padding: 14, borderRadius: 10, border: `1px solid ${BORDER}`, color: 'white', fontSize: 14 }}><b>{tx.note}:</b> {req.owner_note}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              {clientCanEdit(req.status) && btn(tx.edit, false)}
              {req.status === 'declined' && btn(tx.again)}
            </div>
          </div>
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: 'white', marginBottom: 4 }}>{tx.answers}</div>
            <div style={{ fontSize: 12, color: MUTED, marginBottom: 14 }}>{tx.sentAt} {new Date(req.created_at).toLocaleDateString(lang === 'en' ? 'en-US' : 'pt-BR')}</div>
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
