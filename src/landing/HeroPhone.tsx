// Celular do hero (dono, 30/11): toca um tour de verdade feito só com fotos — o produto em ação, não um relatório.
import ExampleVideo from './ExampleVideo'
import { L_BG, L_ORANGE } from './examples'

type Tx = { phoneTag: string; phoneTitle: string; phoneSub: string; phoneCta: string }

export default function HeroPhone({ tx }: { tx: Tx }) {
  return (
    <div className="relative">
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '380px', maxWidth: '120vw', height: '480px', background: 'radial-gradient(ellipse,rgba(175,60,0,0.55) 0%,rgba(210,95,0,0.28) 45%,transparent 72%)', pointerEvents: 'none', zIndex: -1 }} />
      <div style={{ width: '234px', height: '468px', borderRadius: '50px', background: '#100600', border: '2.5px solid rgba(255,255,255,0.1)', boxShadow: '0 50px 120px rgba(0,0,0,0.65),inset 0 1px 0 rgba(255,255,255,0.07)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: '3px', borderRadius: '47px', background: L_BG, overflow: 'hidden' }}>
          <ExampleVideo />
          <div style={{ position: 'absolute', top: 12, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
            <div style={{ width: '76px', height: '20px', borderRadius: '12px', background: '#100600' }} />
          </div>
          <div style={{ position: 'absolute', top: 42, left: 14, padding: '4px 9px', borderRadius: '99px', background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)', fontSize: '8px', fontWeight: 700, letterSpacing: '0.06em', color: 'white', textTransform: 'uppercase' }}>● {tx.phoneTag}</div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '40px 16px 18px', background: 'linear-gradient(180deg,transparent,rgba(0,0,0,0.85))' }}>
            <div style={{ fontSize: '14px', fontWeight: 800, color: 'white' }}>{tx.phoneTitle}</div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>{tx.phoneSub}</div>
            <div style={{ marginTop: 10, padding: '8px', borderRadius: '11px', background: L_ORANGE, textAlign: 'center', fontSize: '10px', fontWeight: 800, color: '#000' }}>⬇ {tx.phoneCta}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
