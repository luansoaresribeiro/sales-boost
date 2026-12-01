// Computador da vitrine (dono, 30/11): mostra a nossa tecnologia — o Estúdio como ele é no painel: Pauta da semana, vídeo
// pronto para baixar (o mesmo tour de exemplo tocando), criativo de oferta e nível com desconto. Exemplo ilustrativo,
// sem número de mercado.
import logo from '../assets/logo.png'
import ExampleVideo from './ExampleVideo'
import { EXAMPLE_TOUR, L_ORANGE } from './examples'

const TX = {
  pt: {
    menu: ['Painel', 'Estúdio', 'Inteligência', 'Imóveis', 'Nível'], head: 'Estúdio de vídeos', stamp: 'Exemplo ilustrativo',
    agenda: 'Pauta da semana', rows: [['Apto. Leblon', 'Fazer o tour', 'lançamento no bairro'], ['Casa Barra', 'Criativo de oferta', 'novo no catálogo'], ['Cobertura Ipanema', 'Mobiliar a sala', 'sala vazia nas fotos']],
    ready: 'Pronto para baixar', tour: 'Tour virtual · Apto. Leblon', dl: 'Baixar',
    creative: 'Criativo de oferta', cTag: 'Para alugar', cTitle: 'Apartamento', cCta: 'Agende sua visita',
    level: 'Nível Prata', levelSub: '−5% em todas as gerações',
    gen: ['🎬 Tour', '🛋️ Mobiliar', '🖼️ Criativo'],
  },
  en: {
    menu: ['Dashboard', 'Studio', 'Intelligence', 'Listings', 'Level'], head: 'Video studio', stamp: 'Illustrative example',
    agenda: 'Weekly agenda', rows: [['Leblon apt.', 'Make the tour', 'new launch nearby'], ['Barra house', 'Offer creative', 'new in the catalog'], ['Ipanema penthouse', 'Furnish the living room', 'empty room in the photos']],
    ready: 'Ready to download', tour: 'Virtual tour · Leblon apt.', dl: 'Download',
    creative: 'Offer creative', cTag: 'For rent', cTitle: 'Apartment', cCta: 'Book a visit',
    level: 'Silver level', levelSub: '−5% on every generation',
    gen: ['🎬 Tour', '🛋️ Furnish', '🖼️ Creative'],
  },
} as const

const glass: React.CSSProperties = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '11px' }
const label: React.CSSProperties = { fontSize: '8px', color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }

export default function StudioLaptop({ lang }: { lang: 'pt' | 'en' }) {
  const k = TX[lang]
  return (
    <div style={{ transform: 'rotateX(3.5deg)', transformOrigin: 'bottom center' }}>
      <div style={{ background: 'linear-gradient(180deg,#232325 0%,#2C2C2E 100%)', borderRadius: '14px 14px 0 0', border: '1px solid rgba(255,255,255,0.09)', borderBottom: 'none', padding: '10px 10px 0', boxShadow: '0 -8px 60px rgba(0,0,0,0.7), 0 0 100px rgba(255,109,41,0.12)' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '7px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#0A0A0A', boxShadow: '0 0 0 1.5px rgba(255,255,255,0.1)' }} />
        </div>
        <div style={{ borderRadius: '7px', overflow: 'hidden', display: 'flex', background: '#0B0908', minHeight: 420 }}>
          {/* menu (some no celular para o painel caber) */}
          <div className="hidden sm:flex" style={{ width: '170px', flexShrink: 0, background: '#0D0D0F', borderRight: '1px solid rgba(255,255,255,0.05)', padding: '20px 12px', flexDirection: 'column', gap: '3px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '22px' }}>
              <img src={logo} alt="" style={{ width: 26, height: 26, borderRadius: 7, objectFit: 'cover' }} />
              <span style={{ fontWeight: 700, color: 'white', fontSize: '12px' }}>SalesBoost</span>
            </div>
            {k.menu.map((m, i) => (
              <div key={m} style={{ padding: '8px 11px', borderRadius: '8px', fontSize: '11px', color: i === 1 ? L_ORANGE : 'rgba(255,255,255,0.4)', background: i === 1 ? 'rgba(255,109,41,0.1)' : 'transparent', fontWeight: i === 1 ? 700 : 400 }}>{m}</div>
            ))}
          </div>
          {/* Estúdio */}
          <div style={{ flex: 1, padding: '18px', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              <div style={{ fontSize: '14px', fontWeight: 800, color: 'white' }}>{k.head}</div>
              <div style={{ fontSize: '8px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'white', background: 'rgba(255,255,255,0.08)', padding: '3px 8px', borderRadius: '5px' }}>{k.stamp}</div>
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
              {k.gen.map(g => <div key={g} style={{ padding: '6px 11px', borderRadius: '99px', fontSize: '10px', fontWeight: 700, color: L_ORANGE, background: 'rgba(255,109,41,0.1)', border: '1px solid rgba(255,109,41,0.35)' }}>{g}</div>)}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2" style={{ gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ ...glass, padding: '12px' }}>
                  <div style={label}>{k.agenda}</div>
                  {k.rows.map(([name, act, why]) => (
                    <div key={name} style={{ padding: '7px 0', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                      <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'white' }}>{name} · <span style={{ color: L_ORANGE }}>{act}</span></div>
                      <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.45)' }}>{why}</div>
                    </div>
                  ))}
                </div>
                <div style={{ ...glass, padding: '12px', background: 'rgba(255,109,41,0.08)', borderColor: 'rgba(255,109,41,0.25)' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: 'white' }}>🥈 {k.level}</div>
                  <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.6)', margin: '2px 0 8px' }}>{k.levelSub}</div>
                  <div style={{ height: 4, borderRadius: 99, background: 'rgba(255,255,255,0.08)' }}><div style={{ width: '62%', height: '100%', borderRadius: 99, background: L_ORANGE }} /></div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ ...glass, padding: '10px' }}>
                  <div style={label}>{k.ready}</div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <div style={{ width: 74, height: 110, borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}><ExampleVideo /></div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'white' }}>{k.tour}</div>
                      <div style={{ marginTop: 8, display: 'inline-block', padding: '5px 10px', borderRadius: 8, background: L_ORANGE, color: '#000', fontSize: '9.5px', fontWeight: 800 }}>⬇ {k.dl}</div>
                    </div>
                  </div>
                </div>
                <div style={{ ...glass, padding: '10px' }}>
                  <div style={label}>{k.creative}</div>
                  <div style={{ position: 'relative', height: 120, borderRadius: 8, overflow: 'hidden' }}>
                    <img src={EXAMPLE_TOUR.poster} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(0,0,0,0.85))' }} />
                    <div style={{ position: 'absolute', top: 8, left: 8, padding: '2px 8px', borderRadius: 99, background: L_ORANGE, color: '#000', fontSize: '8px', fontWeight: 800, textTransform: 'uppercase' }}>{k.cTag}</div>
                    <div style={{ position: 'absolute', left: 10, bottom: 9 }}>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: 'white' }}>{k.cTitle}</div>
                      <div style={{ marginTop: 4, display: 'inline-block', padding: '3px 9px', borderRadius: 99, background: 'white', color: '#000', fontSize: '8px', fontWeight: 800 }}>{k.cCta} →</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div style={{ background: 'linear-gradient(180deg,#2C2C2E 0%,#3A3A3C 50%,#2C2C2E 100%)', height: '4px', border: '1px solid rgba(255,255,255,0.06)', borderTop: 'none' }} />
      <div style={{ width: '108%', marginLeft: '-4%', background: 'linear-gradient(180deg,#2C2C2E 0%,#1C1C1E 100%)', borderRadius: '0 0 12px 12px', height: '22px', border: '1px solid rgba(255,255,255,0.07)', borderTop: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: '90px', height: '5px', borderRadius: '99px', background: 'rgba(255,255,255,0.07)' }} />
      </div>
    </div>
  )
}
