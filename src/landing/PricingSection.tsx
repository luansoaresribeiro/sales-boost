// Preços no site (dono, 30/11: "Mostrar preços"). Valores = SALES-BOOST §7 / DECISIONS 30/11 (4) e (8). Reel, apresentação
// e avatar ainda não são vendidos: aparecem como "em breve", sem preço.
import { t, type Lang } from '../i18n'
import { L_D, L_ORANGE } from './examples'

const MUTED = '#BABABA'

export default function PricingSection({ lang, onStart }: { lang: Lang; onStart: () => void }) {
  const tx = t[lang].pricing
  const card: React.CSSProperties = { background: '#1A1008', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px', padding: '26px', display: 'flex', flexDirection: 'column', gap: 10 }
  const btn = (solid: boolean): React.CSSProperties => ({ marginTop: 'auto', minHeight: 48, borderRadius: 12, fontWeight: 800, fontSize: 15, cursor: 'pointer', border: solid ? 'none' : `1px solid ${L_ORANGE}`, background: solid ? L_ORANGE : 'transparent', color: solid ? '#000' : L_ORANGE, fontFamily: 'inherit' })
  return (
    <section id="pricing" className="relative overflow-hidden py-28 px-5 sm:px-6" style={{ background: '#100C0A' }}>
      <div className="relative z-10 max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <span className="inline-block mb-5 px-4 py-1.5 rounded-full text-xs font-semibold" style={{ border: `1px solid ${L_ORANGE}55`, color: L_ORANGE, background: 'rgba(255,109,41,0.08)' }}>{tx.badge}</span>
          <h2 style={{ fontFamily: L_D, fontSize: 'clamp(2.2rem,5vw,4rem)', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em', color: 'white' }}>
            {tx.title1} <span style={{ color: L_ORANGE }}>{tx.title2}</span>
          </h2>
          <p className="mt-4 text-sm max-w-xl mx-auto" style={{ color: MUTED, lineHeight: 1.6 }}>{tx.sub}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3" style={{ gap: 16 }}>
          <div style={card}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'white' }}>{tx.free.name}</div>
            <div style={{ fontFamily: L_D, fontSize: 40, fontWeight: 900, color: 'white', lineHeight: 1 }}>{tx.free.price}</div>
            <p style={{ fontSize: 14, color: MUTED, lineHeight: 1.55, marginBottom: 12 }}>{tx.free.desc}</p>
            <button onClick={onStart} style={btn(false)}>{tx.free.cta}</button>
          </div>
          <div style={{ ...card, border: `1px solid ${L_ORANGE}`, background: 'rgba(255,109,41,0.08)', position: 'relative' }}>
            <div style={{ position: 'absolute', top: -12, right: 20, padding: '4px 12px', borderRadius: 99, background: L_ORANGE, color: '#000', fontSize: 11, fontWeight: 800 }}>{tx.plan.tag}</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'white' }}>{tx.plan.name}</div>
            <div style={{ fontFamily: L_D, fontSize: 40, fontWeight: 900, color: 'white', lineHeight: 1 }}>{tx.plan.price}<span style={{ fontSize: 16, color: MUTED, fontWeight: 600 }}>{tx.plan.per}</span></div>
            <p style={{ fontSize: 14, color: MUTED, lineHeight: 1.55, marginBottom: 12 }}>{tx.plan.desc}</p>
            <button onClick={onStart} style={btn(true)}>{tx.plan.cta}</button>
          </div>
          <div style={card}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'white' }}>{tx.addons.name}</div>
            {tx.addons.rows.map(([name, full, member]) => (
              <div key={name} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '9px 0', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ fontSize: 14, color: 'white' }}>{name}</span>
                <span style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <span style={{ fontSize: 15, fontWeight: 800, color: 'white' }}>{full}</span>
                  <span style={{ display: 'block', fontSize: 11, color: L_ORANGE }}>{member} {tx.addons.memberLabel}</span>
                </span>
              </div>
            ))}
            <p style={{ fontSize: 12, color: MUTED, lineHeight: 1.5, marginTop: 6 }}>{tx.addons.soon}</p>
          </div>
        </div>
        <p className="text-center mt-8 text-sm" style={{ color: MUTED }}>⭐ {tx.level}</p>
      </div>
    </section>
  )
}
