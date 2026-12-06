// Vitrine da landing (dono, 06/12): o questionário como ele é no painel — as etapas e uma pergunta de exemplo.
// Ilustrativo: as etapas são as mesmas da página /comecar (src/lib/presentationForm.ts).
import { L_D, L_ORANGE } from './examples'
import { PRESENTATION_STEPS } from '../lib/presentationForm'

const TX = {
  pt: { head: 'Pedido de apresentação', stamp: 'Exemplo ilustrativo', q: 'O que a sua empresa vende?', ph: 'Ex.: consultoria financeira para pequenas empresas…', next: 'Continuar', free: 'Salvo automaticamente' },
  en: { head: 'Presentation request', stamp: 'Illustrative example', q: 'What does your business sell?', ph: 'E.g. financial consulting for small businesses…', next: 'Continue', free: 'Saved automatically' },
} as const

export default function QuestionnairePreview({ lang }: { lang: 'pt' | 'en' }) {
  const k = TX[lang]
  const steps = PRESENTATION_STEPS.map(s => s.title[lang])
  const at = 1
  return (
    <div style={{ background: 'linear-gradient(180deg,#232325 0%,#2C2C2E 100%)', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.09)', padding: 10, boxShadow: '0 -8px 60px rgba(0,0,0,0.7), 0 0 100px rgba(255,109,41,0.12)' }}>
      <div style={{ borderRadius: 8, background: '#0B0908', display: 'flex', minHeight: 360, overflow: 'hidden' }}>
        <div className="hidden sm:flex" style={{ width: 200, flexShrink: 0, borderRight: '1px solid rgba(255,255,255,0.05)', padding: '20px 14px', flexDirection: 'column', gap: 6 }}>
          {steps.map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: i === at ? 'white' : 'rgba(255,255,255,0.45)', fontWeight: i === at ? 800 : 500 }}>
              <span style={{ width: 18, height: 18, borderRadius: 99, display: 'grid', placeItems: 'center', fontSize: 9, fontWeight: 800, background: i < at ? L_ORANGE : i === at ? 'rgba(255,109,41,0.25)' : 'rgba(255,255,255,0.06)', color: i < at ? '#000' : 'white' }}>{i < at ? '✓' : i + 1}</span>{s}
            </div>
          ))}
        </div>
        <div style={{ flex: 1, padding: '22px 22px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: 'white' }}>{k.head}</div>
            <div style={{ fontSize: 9, padding: '3px 8px', borderRadius: 99, border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.55)' }}>{k.stamp}</div>
          </div>
          <div style={{ height: 4, borderRadius: 4, background: 'rgba(255,255,255,0.08)', marginTop: 14 }}><div style={{ width: `${((at + 1) / steps.length) * 100}%`, height: '100%', borderRadius: 4, background: L_ORANGE }} /></div>
          <div style={{ fontFamily: L_D, fontSize: 22, fontWeight: 900, color: 'white', marginTop: 28, letterSpacing: '-0.02em' }}>{k.q}</div>
          <div style={{ marginTop: 14, padding: '14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)', fontSize: 12, color: 'rgba(255,255,255,0.4)', minHeight: 80 }}>{k.ph}</div>
          <div style={{ marginTop: 'auto', paddingTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: '#4ade80', fontWeight: 700 }}>● {k.free}</span>
            <span style={{ padding: '9px 16px', borderRadius: 9, background: L_ORANGE, color: '#000', fontSize: 12, fontWeight: 800 }}>{k.next} →</span>
          </div>
        </div>
      </div>
    </div>
  )
}
