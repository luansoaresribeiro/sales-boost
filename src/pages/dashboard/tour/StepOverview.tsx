// Passo 1 — visão geral do espaço. Só o essencial à vista; o resto em "Mais detalhes (opcional)".
import type { TourDraft, TOverview } from '../../../lib/tourIntake'
import { Chip, Details, Hint, input, label } from './ui'

const num = (v: string) => (v === '' ? null : Math.max(0, Number(v)))

export default function StepOverview({ draft, setDraft }: { draft: TourDraft; setDraft: (f: (d: TourDraft) => TourDraft) => void }) {
  const o = draft.overview
  const set = (patch: Partial<TOverview>) => setDraft(d => ({ ...d, overview: { ...d.overview, ...patch } }))
  const isHome = !o.space_kind || ['imovel', 'airbnb', 'hotel'].includes(o.space_kind)
  const n = (k: keyof TOverview, l: string) => (
    <div style={{ flex: '1 1 120px' }}>
      <label style={label}>{l}</label>
      <input inputMode="numeric" value={o[k] === null || o[k] === undefined ? '' : String(o[k])} onChange={e => set({ [k]: num(e.target.value.replace(/[^\d.]/g, '')) } as Partial<TOverview>)} style={input} />
    </div>
  )
  const t = (k: keyof TOverview, l: string, ph = '') => (
    <div><label style={label}>{l}</label><input value={String(o[k] ?? '')} placeholder={ph} maxLength={200} onChange={e => set({ [k]: e.target.value } as Partial<TOverview>)} style={input} /></div>
  )
  return (
    <div>
      <Hint>Conte o básico do espaço. Isso dá o contexto do tour. Nada aqui aparece escrito no vídeo.</Hint>
      {t('name', 'Nome do espaço', 'Ex.: Apartamento Centro')}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {n('area_m2', 'Área (m²)')}
        {n('floors', 'Andares')}
        {isHome && n('bedrooms', 'Quartos')}
        {isHome && n('suites', 'Suítes')}
        {n('bathrooms', 'Banheiros')}
      </div>
      <label style={label}>Mobília</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {([['sim', 'Mobiliado'], ['parcial', 'Parcialmente'], ['nao', 'Vazio']] as const).map(([k, l]) => <Chip key={k} on={o.furnished === k} onClick={() => set({ furnished: k })}>{l}</Chip>)}
      </div>
      <label style={label}>Tem área externa (varanda, jardim, piscina)?</label>
      <div style={{ display: 'flex', gap: 8 }}>
        <Chip on={o.outdoor === true} onClick={() => set({ outdoor: true })}>Sim</Chip>
        <Chip on={o.outdoor === false} onClick={() => set({ outdoor: false })}>Não</Chip>
      </div>
      {t('features', 'O que o espaço tem de especial?', 'Ex.: pé-direito duplo, vista para o mar, cozinha integrada')}
      <Details title="Mais detalhes (opcional)">
        <label style={label}>Está ocupado agora?</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <Chip on={o.occupied === true} onClick={() => set({ occupied: true })}>Ocupado</Chip>
          <Chip on={o.occupied === false} onClick={() => set({ occupied: false })}>Desocupado</Chip>
        </div>
        {t('ceiling', 'Altura do teto', 'Ex.: 2,70 m')}
        {t('flooring', 'Piso principal', 'Ex.: porcelanato claro')}
        {t('style', 'Estilo', 'Ex.: moderno, clássico, industrial')}
        {t('finishes', 'Materiais e acabamentos', 'Ex.: madeira, mármore branco')}
        {t('light', 'Luz natural', 'Ex.: sol da manhã na sala')}
        {t('orientation', 'Face do sol (se souber)', 'Ex.: norte')}
      </Details>
    </div>
  )
}
