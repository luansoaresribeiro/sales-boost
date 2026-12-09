// Storyboard de um pedido (dono, 07/12): cenas com tempo, texto, visual, movimento, transição, som e modo (Higgsedit ou IA),
// o estilo com a justificativa, os avisos da checagem (cenas e regra de ouro) e o custo estimado. Usado na linha de produção.
import { isBlueprint } from '../../../lib/blueprint'
import { SCENE_MODE, type Storyboard, storyboardCredits, storyboardIssues, STYLES } from '../../../lib/motionLibrary'
import { directionOf } from '../../../lib/visualDirections'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'

export default function StoryboardView({ sb }: { sb: Storyboard }) {
  const issues = storyboardIssues(sb)
  return (
    <div style={{ margin: '12px 0', fontSize: 13, color: 'white' }}>
      <div style={{ color: MUTED, fontSize: 12.5, marginBottom: 8 }}>{sb.client} · {sb.seconds} s · {sb.format} · estilo <b style={{ color: 'white' }}>{STYLES[sb.style]}</b>{sb.alt_style ? ` (alternativa: ${STYLES[sb.alt_style]})` : ''} · ~{storyboardCredits(sb)} créditos + render</div>
      <div style={{ marginBottom: 10 }}><b>Por que este estilo:</b> {sb.style_why}</div>
      {isBlueprint(sb) && (
        <div style={{ marginBottom: 10, padding: '8px 10px', border: '1px solid rgba(255,109,41,0.35)', borderRadius: 8, fontSize: 12.5, lineHeight: 1.5 }}>
          <b>Blueprint · {directionOf(sb.global.direction)?.name ?? sb.global.direction}</b> — {sb.global.direction_why}<br />
          <b>Conceito:</b> {sb.global.concept} · <b>Emoção:</b> {sb.global.emotion}<br />
          <b>Luz:</b> {sb.global.light} · <b>Contraste:</b> {sb.global.contrast} · <b>Câmera:</b> {sb.global.camera} · <b>Motion:</b> {sb.global.motion} · <b>Som:</b> {sb.global.sound}
          {sb.level ? <><br /><b>Nível do produto:</b> {sb.level}</> : null}
        </div>
      )}
      {issues.length > 0 && <div role="alert" style={{ color: '#FBBF24', marginBottom: 10 }}>⚠ {issues.join(' · ')}</div>}
      <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        {sb.scenes.map((s, n) => (
          <li key={n} style={{ padding: 10, borderRadius: 9, border: `1px solid ${BORDER}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <b>{n + 1}. {s.title}</b><span style={{ color: MUTED, fontSize: 12 }}>{s.from}–{s.to} s · {SCENE_MODE[s.mode]}</span>
            </div>
            {s.text && <div style={{ color: ORANGE, fontWeight: 700, margin: '4px 0' }}>“{s.text}”</div>}
            <div style={{ fontSize: 12.5, color: MUTED, lineHeight: 1.5 }}><b style={{ color: 'white' }}>Visual:</b> {s.visual} · <b style={{ color: 'white' }}>Movimento:</b> {s.motion} · <b style={{ color: 'white' }}>Transição:</b> {s.transition} · <b style={{ color: 'white' }}>Som:</b> {s.sound}</div>
          </li>))}
      </ol>
      <div style={{ marginTop: 10, fontSize: 12.5, color: MUTED }}><b style={{ color: 'white' }}>Música:</b> {sb.music}{sb.notes ? <><br /><b style={{ color: 'white' }}>Notas:</b> {sb.notes}</> : null}</div>
    </div>
  )
}
