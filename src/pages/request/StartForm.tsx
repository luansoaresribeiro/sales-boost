// Cadastro curto da jornada (fase 1, dono 06/12): nome, e-mail, WhatsApp, empresa e pacote — sem senha. Conta nova entra
// na hora (o servidor devolve o token do link de acesso); e-mail que já tem conta recebe o link por e-mail.
import { useState } from 'react'
import { typeFits, typesFor } from '../../lib/videoTypes'
import { useLang } from '../../contexts/LanguageContext'
import { supabase } from '../../lib/supabase'
import { DELIVERY_BUSINESS_DAYS, type PackageKey, PACKAGE_KEYS, PACKAGES } from '../../lib/presentationFlow'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.1)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string

const TX = {
  pt: {
    title: 'Sua apresentação comercial em vídeo', sub: `Escolha o vídeo, conte sobre a sua empresa e receba em até ${DELIVERY_BUSINESS_DAYS} dias úteis depois do pagamento.`,
    pick: '1. Escolha o seu vídeo', you: '2. Seus dados', name: 'Seu nome', email: 'E-mail', whats: 'WhatsApp (com DDD)', company: 'Nome da empresa',
    go: 'Começar o briefing →', going: 'Criando seu acesso…', noPass: 'Sem senha: enviamos um link de acesso para o seu e-mail.',
    pay: 'Você só paga no final, depois de revisar tudo.', type: 'Para que é o vídeo? (pode escolher depois)', otherQ: 'Conte para que é o vídeo', otherPh: 'Ex.: apresentar nosso novo cardápio de inverno',  fix: 'Confira os campos marcados.', fail: 'Não consegui agora. Tente de novo.',
    sent: (e: string) => `Enviamos um link de acesso para ${e}. Abra o e-mail para continuar de onde parou.`, has: 'Já começou?', login: 'Entrar',
    errs: { 'obrigatório': 'obrigatório', 'e-mail inválido': 'e-mail inválido', 'WhatsApp inválido': 'WhatsApp inválido', 'escolha um pacote': 'escolha um pacote', 'tipo não combina com o pacote': 'tipo não combina com o pacote', 'conte para que é o vídeo': 'conte para que é o vídeo' } as Record<string, string>,
  },
  en: {
    title: 'Your business presentation video', sub: `Choose the video, tell us about your business and get it within ${DELIVERY_BUSINESS_DAYS} business days after payment.`,
    pick: '1. Choose your video', you: '2. Your details', name: 'Your name', email: 'Email', whats: 'WhatsApp (with area code)', company: 'Business name',
    go: 'Start the briefing →', going: 'Creating your access…', noPass: 'No password: we email you an access link.',
    pay: 'You only pay at the end, after reviewing everything.', type: 'What is the video for? (you can choose later)', otherQ: 'Tell us what the video is for', otherPh: 'E.g. present our new winter menu',  fix: 'Check the highlighted fields.', fail: "Couldn't do it now. Please try again.",
    sent: (e: string) => `We sent an access link to ${e}. Open the email to pick up where you left off.`, has: 'Already started?', login: 'Sign in',
    errs: { 'obrigatório': 'required', 'e-mail inválido': 'invalid email', 'WhatsApp inválido': 'invalid WhatsApp', 'escolha um pacote': 'choose a package', 'tipo não combina com o pacote': 'type does not match the package', 'conte para que é o vídeo': 'tell us what the video is for' } as Record<string, string>,
  },
} as const

const input: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: 10, color: 'white', fontSize: 15, padding: '12px 14px', fontFamily: 'inherit' }

export default function StartForm({ onReady }: { onReady: () => void }) {
  const { lang } = useLang()
  const tx = TX[lang]
  const params = new URLSearchParams(window.location.search)
  const pre = params.get('pacote') as PackageKey | null
  const [f, setF] = useState({ name: '', email: '', whatsapp: '', company: '', package: (pre && PACKAGE_KEYS.includes(pre) ? pre : '60') as PackageKey, video_type: '', video_type_other: '', website_hp: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setMsg(''); setErrors({})
    const origin = Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign'].map(k => [k, params.get(k) ?? '']).filter(([, v]) => v))
    if (document.referrer) (origin as Record<string, string>).referrer = document.referrer.slice(0, 200)
    const r = await fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${ANON}`, apikey: ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'start', ...f, origin, lang }) }).catch(() => null)
    const d = await r?.json().catch(() => ({})) as { status?: string; token_hash?: string | null; fields?: Record<string, string>; error?: string } | undefined
    if (!r?.ok) { setBusy(false); if (d?.fields) setErrors(d.fields); setMsg(d?.fields ? tx.fix : d?.error ?? tx.fail); return }
    if (d?.status === 'ready' && d.token_hash) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: d.token_hash, type: 'email' })
      if (!error) { onReady(); return }
    }
    setBusy(false); setSentTo(f.email.trim())
  }

  const field = (k: 'name' | 'email' | 'whatsapp' | 'company', label: string, type = 'text', auto = '') => (
    <div style={{ marginBottom: 14 }}>
      <label htmlFor={`s-${k}`} style={{ display: 'block', fontSize: 13.5, fontWeight: 700, color: 'white', marginBottom: 6 }}>{label}</label>
      <input id={`s-${k}`} type={type} autoComplete={auto} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} style={{ ...input, borderColor: errors[k] ? '#f87171' : BORDER }} />
      {errors[k] && <div role="alert" style={{ fontSize: 12, color: '#f87171', marginTop: 5 }}>{tx.errs[errors[k]] ?? errors[k]}</div>}
    </div>
  )

  if (sentTo) return (
    <div style={{ padding: 24, borderRadius: 16, border: `1px solid ${BORDER}`, background: 'rgba(255,255,255,0.03)', color: 'white', fontSize: 15, lineHeight: 1.6 }}>✉️ {tx.sent(sentTo)}</div>
  )

  return (
    <form onSubmit={submit} noValidate>
      <h1 style={{ fontFamily: D, fontSize: 'clamp(1.8rem,5vw,2.6rem)', fontWeight: 900, letterSpacing: '-0.03em', margin: '0 0 8px', color: 'white' }}>{tx.title}</h1>
      <p style={{ color: MUTED, fontSize: 15, margin: '0 0 26px', lineHeight: 1.5 }}>{tx.sub}</p>
      <div style={{ fontSize: 13, fontWeight: 800, color: 'white', marginBottom: 10 }}>{tx.pick}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginBottom: 8 }}>
        {PACKAGE_KEYS.map(k => { const p = PACKAGES[k]; const on = f.package === k; return (
          <button key={k} type="button" aria-pressed={on} onClick={() => setF({ ...f, package: k, video_type: typeFits(f.video_type, k) ? f.video_type : '' })} style={{ textAlign: 'left', padding: '14px 16px', borderRadius: 12, cursor: 'pointer', border: `1.5px solid ${on ? ORANGE : BORDER}`, background: on ? 'rgba(255,109,41,0.12)' : 'transparent', color: 'white' }}>
            {/* Sem preço e sem descrição aqui (dono, 07/12): o preço aparece na revisão, antes de pagar. */}
            <div style={{ fontFamily: D, fontSize: 22, fontWeight: 900 }}>{p.seconds} s</div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: MUTED, marginTop: 2 }}>{p.name[lang]}</div>
          </button>) })}
      </div>
      <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 18 }}>{tx.pay}</div>
      {/* Tipo de vídeo (dono, 07/12 (2)): as opções mudam com a duração; opcional aqui, obrigatório no briefing. */}
      <div style={{ fontSize: 13, fontWeight: 700, color: 'white', marginBottom: 8 }}>{tx.type}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8, marginBottom: 24 }}>
        {typesFor(f.package).map(t => { const on = f.video_type === t.key; return (
          <button key={t.key} type="button" aria-pressed={on} onClick={() => setF({ ...f, video_type: on ? '' : t.key })} style={{ textAlign: 'left', padding: '11px 13px', borderRadius: 11, cursor: 'pointer', border: `1.5px solid ${on ? ORANGE : BORDER}`, background: on ? 'rgba(255,109,41,0.12)' : 'transparent', color: 'white' }}>
            <div style={{ fontSize: 13.5, fontWeight: 800 }}>{on ? '✓ ' : ''}{t.name[lang]}</div>
            <div style={{ fontSize: 12, color: MUTED, lineHeight: 1.4, marginTop: 3 }}>{t.desc[lang]}</div>
          </button>) })}
      </div>
      {f.video_type === 'outro' && (
        <div style={{ margin: '-14px 0 22px' }}>
          <label htmlFor="s-other" style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'white', marginBottom: 6 }}>{tx.otherQ}</label>
          <textarea id="s-other" rows={3} maxLength={300} value={f.video_type_other} onChange={e => setF({ ...f, video_type_other: e.target.value })} placeholder={tx.otherPh} style={{ ...input, borderColor: errors.video_type_other ? '#f87171' : BORDER }} />
          {errors.video_type_other && <div role="alert" style={{ fontSize: 12, color: '#f87171', marginTop: 5 }}>{tx.errs[errors.video_type_other] ?? errors.video_type_other}</div>}
        </div>)}
      {errors.video_type && <div role="alert" style={{ fontSize: 12, color: '#f87171', margin: '-16px 0 16px' }}>{tx.errs[errors.video_type] ?? errors.video_type}</div>}
      <div style={{ fontSize: 13, fontWeight: 800, color: 'white', marginBottom: 10 }}>{tx.you}</div>
      {field('name', tx.name, 'text', 'name')}
      {field('email', tx.email, 'email', 'email')}
      {field('whatsapp', tx.whats, 'tel', 'tel')}
      {field('company', tx.company, 'text', 'organization')}
      {/* campo invisível: pessoas não veem; robôs preenchem */}
      <input aria-hidden tabIndex={-1} autoComplete="off" value={f.website_hp} onChange={e => setF({ ...f, website_hp: e.target.value })} style={{ position: 'absolute', left: '-9999px', width: 1, height: 1 }} />
      {msg && <div role="alert" style={{ color: '#f87171', fontSize: 14, margin: '6px 0 12px' }}>{msg}</div>}
      <button type="submit" disabled={busy} style={{ width: '100%', padding: '15px', borderRadius: 12, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 16, cursor: busy ? 'default' : 'pointer', marginTop: 6 }}>{busy ? tx.going : tx.go}</button>
      <div style={{ fontSize: 12.5, color: MUTED, marginTop: 10, textAlign: 'center' }}>{tx.noPass} · {tx.has} <a href="/login" style={{ color: ORANGE }}>{tx.login}</a></div>
    </form>
  )
}
