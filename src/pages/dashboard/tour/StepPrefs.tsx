// Passo 6 — como o tour deve "parecer", em palavras simples. Já vem com o padrão recomendado.
import { estimateSeconds, type TourDraft, type TPrefs } from '../../../lib/tourIntake'
import { card, Chip, Hint, label, MUTED, ORANGE } from './ui'

const STYLE: [TPrefs['style'], string, string][] = [
  ['realista', 'Realista', 'Como se a pessoa estivesse andando pelo espaço. Cores fiéis. (recomendado)'],
  ['cinematografico', 'Cinematográfico', 'Movimento mais suave, cara de filme.'],
  ['luxo', 'Apresentação de luxo', 'Mais lento e elegante, valoriza acabamentos.'],
  ['minimalista', 'Minimalista', 'Enquadramento calmo e limpo.'],
]

export default function StepPrefs({ draft, setDraft }: { draft: TourDraft; setDraft: (f: (d: TourDraft) => TourDraft) => void }) {
  const p = draft.prefs
  const set = (patch: Partial<TPrefs>) => setDraft(d => ({ ...d, prefs: { ...d.prefs, ...patch } }))
  const secs = estimateSeconds(draft)
  return (
    <div>
      <Hint>Escolha o clima do vídeo. Se não tiver certeza, deixe como está — já vem no recomendado.</Hint>
      <label style={label}>Estilo</label>
      <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))' }}>
        {STYLE.map(([k, t, desc]) => (
          <button key={k} type="button" onClick={() => set({ style: k })} aria-pressed={p.style === k} style={{ ...card, textAlign: 'left', cursor: 'pointer', borderColor: p.style === k ? ORANGE : 'rgba(255,255,255,0.08)' }}>
            <div style={{ color: p.style === k ? ORANGE : 'white', fontWeight: 800 }}>{t}</div>
            <div style={{ color: MUTED, fontSize: 12.5, marginTop: 4 }}>{desc}</div>
          </button>
        ))}
      </div>
      <label style={label}>Ritmo</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {([['calmo', 'Calmo'], ['normal', 'Normal'], ['dinamico', 'Dinâmico']] as const).map(([k, l]) => <Chip key={k} on={p.pacing === k} onClick={() => set({ pacing: k })}>{l}</Chip>)}
      </div>
      <label style={label}>Câmera</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {([['auto', 'Escolher por ambiente (recomendado)'], ['avancar', 'Sempre entrando devagar'], ['panoramica', 'Girando para mostrar tudo'], ['parada', 'Quase parada']] as const).map(([k, l]) => <Chip key={k} on={p.move === k} onClick={() => set({ move: k })}>{l}</Chip>)}
      </div>
      <label style={label}>Entre um ambiente e outro</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Chip on={p.transitions === 'ligadas'} onClick={() => set({ transitions: 'ligadas' })}>Caminhar onde houver passagem real</Chip>
        <Chip on={p.transitions === 'cortes'} onClick={() => set({ transitions: 'cortes' })}>Sempre cortar</Chip>
      </div>
      <label style={label}>O que importa mais</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Chip on={p.priority === 'planta'} onClick={() => set({ priority: 'planta' })}>Mostrar como o espaço é organizado</Chip>
        <Chip on={p.priority === 'estetica'} onClick={() => set({ priority: 'estetica' })}>Mostrar os ambientes mais bonitos</Chip>
      </div>
      <label style={label}>Área externa</label>
      <div style={{ display: 'flex', gap: 8 }}>
        <Chip on={p.include_outdoor} onClick={() => set({ include_outdoor: true })}>Incluir</Chip>
        <Chip on={!p.include_outdoor} onClick={() => set({ include_outdoor: false })}>Deixar de fora</Chip>
      </div>
      <label style={label}>Duração desejada</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {([[null, 'Livre'], [30, '~30 s'], [45, '~45 s'], [60, '~60 s'], [90, '~90 s']] as const).map(([k, l]) => <Chip key={String(k)} on={p.target_seconds === k} onClick={() => set({ target_seconds: k })}>{l}</Chip>)}
      </div>
      <div style={{ color: MUTED, fontSize: 13, marginTop: 10 }}>Com os ambientes escolhidos, o tour fica com cerca de <b style={{ color: 'white' }}>{secs} s</b>.</div>
    </div>
  )
}
