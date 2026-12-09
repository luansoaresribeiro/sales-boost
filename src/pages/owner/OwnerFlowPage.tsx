// Fluxo (dono, 09/12 (5)): a receita interna de cada geração — família (apresentação, Product Showcase, tour) e cada tipo de
// vídeo, com o centro do vídeo, o que precisa entrar, as etapas, sempre/nunca, a checagem e o que acontece quando falha.
// Só o dono vê. A fonte é src/lib/videoRecipes.ts (a mesma que o storyboard automático segue).
import { useState } from 'react'
import { FAMILIES, TYPE_RECIPES, type FamilyKey } from '../../lib/videoRecipes'
import { videoType } from '../../lib/videoTypes'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const ICON: Record<FamilyKey, string> = { apresentacao: '🎬', showcase: '📦', tour: '🏠' }

const List = ({ title, items, color = 'white' }: { title: string; items: string[]; color?: string }) => (
  <div>
    <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>{title}</div>
    <ul style={{ margin: 0, paddingLeft: 18, color, fontSize: 13.5, lineHeight: 1.6 }}>{items.map(x => <li key={x}>{x}</li>)}</ul>
  </div>
)

export default function OwnerFlowPage() {
  const [open, setOpen] = useState<FamilyKey>('showcase')
  return (
    <div style={{ color: 'white' }}>
      <div className="ow-page" style={{ maxWidth: 1100, margin: '0 auto' }}>
        <h1 className="ow-h1" style={{ fontFamily: D, fontSize: '1.7rem', fontWeight: 900, letterSpacing: '-0.03em', marginBottom: 4 }}>Fluxo</h1>
        <p style={{ color: MUTED, fontSize: 13.5, marginBottom: 16 }}>Como cada vídeo é gerado e como a qualidade é garantida. Só você vê esta tela — o cliente vê apenas as perguntas.</p>
        <div role="tablist" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {FAMILIES.map(f => (
            <button key={f.key} role="tab" aria-selected={open === f.key} onClick={() => setOpen(f.key)} style={{ padding: '9px 14px', borderRadius: 99, border: `1px solid ${open === f.key ? ORANGE : BORDER}`, background: open === f.key ? 'rgba(255,109,41,0.15)' : 'transparent', color: open === f.key ? ORANGE : 'white', fontWeight: 800, fontSize: 13.5, cursor: 'pointer' }}>{ICON[f.key]} {f.name}</button>
          ))}
        </div>
        {FAMILIES.filter(f => f.key === open).map(f => (
          <div key={f.key} style={{ display: 'grid', gap: 12 }}>
            <div style={{ background: CARD, border: `1px solid rgba(255,109,41,0.35)`, borderRadius: 14, padding: '16px 18px' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: ORANGE, textTransform: 'uppercase', letterSpacing: '0.06em' }}>O centro do vídeo</div>
              <div style={{ fontFamily: D, fontSize: 17, fontWeight: 800, margin: '4px 0 8px', lineHeight: 1.4 }}>{f.center}</div>
              <div style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.6 }}>{f.approach}</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: 12 }}>
              <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '4px 18px 16px' }}>
                <List title="Precisa ter antes de gerar" items={f.inputs} />
                <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Etapas</div>
                <ol style={{ margin: 0, paddingLeft: 20, fontSize: 13.5, lineHeight: 1.6 }}>{f.pipeline.map(x => <li key={x}>{x}</li>)}</ol>
              </div>
              <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '4px 18px 16px' }}>
                <List title="✓ Sempre" items={f.always} color="#4ade80" />
                <List title="✕ Nunca" items={f.never} color="#f87171" />
              </div>
              <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '4px 18px 16px' }}>
                <List title="Checagem automática (antes de entregar)" items={f.qc} />
                <List title="Quando algo falha" items={f.failure} />
                <div style={{ fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '12px 0 6px' }}>Custo</div>
                <div style={{ fontSize: 13.5, lineHeight: 1.6 }}>{f.cost}</div>
              </div>
            </div>
            {TYPE_RECIPES.some(r => r.family === f.key) && (
              <div>
                <h2 style={{ fontSize: 13, fontWeight: 800, color: 'white', margin: '10px 0 8px' }}>Tipos e estrutura de cenas</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: 10 }}>
                  {TYPE_RECIPES.filter(r => r.family === f.key).map(r => (
                    <div key={r.type} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: '12px 14px' }}>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>{videoType(r.type)?.name.pt ?? r.type}</div>
                      <div style={{ color: ORANGE, fontSize: 12.5, margin: '3px 0 8px' }}>{r.focus}</div>
                      <ol style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: MUTED, lineHeight: 1.6 }}>{r.scenes.map(s => <li key={s.beat}><b style={{ color: 'white' }}>{s.beat}:</b> {s.how}</li>)}</ol>
                      {r.extra?.map(x => <div key={x} style={{ fontSize: 12, color: '#FBBF24', marginTop: 6 }}>⚠ {x}</div>)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
