// P3 (dono 24/11): no cartão do lead, a qualificação (só o sistema marca) e os botões da imobiliária:
// Em conversa · Visita marcada · Visita realizada · Contestar (até 7 dias, motivo fechado). Cada estado guarda a data.
import { useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { canContestLead, CONTEST_REASONS, LEAD_TX, qualifyLine, type LeadQS } from '../../../lib/leadStatus'
import { MUTED, BORDER, D } from './shared'

const GREEN = '#4ade80'
const RED = '#f87171'
const ORANGE = '#FF6D29'
const fmt = (iso: string | null) => iso ? new Date(iso).toLocaleDateString(undefined, { day: '2-digit', month: '2-digit' }) : ''

export default function LeadStatusBar({ leadId, companyId, qs, lang, onChanged }: { leadId: string; companyId: string; qs: LeadQS; lang: 'pt' | 'en'; onChanged: (patch: Partial<LeadQS>) => void }) {
  const t = LEAD_TX[lang]
  const [mode, setMode] = useState<'visit' | 'contest' | null>(null)
  const [date, setDate] = useState('')
  const [reason, setReason] = useState<string>(CONTEST_REASONS[0])
  const [err, setErr] = useState(false)
  const line = qualifyLine(qs, lang)

  const save = async (patch: Partial<LeadQS>) => {
    setErr(false)
    const { error } = await supabase.from('leads').update(patch).eq('id', leadId).eq('company_id', companyId)
    if (error) { setErr(true); return }
    onChanged(patch); setMode(null)
  }
  const chip = (on: boolean) => ({ padding: '3px 8px', fontSize: '9.5px', borderRadius: '99px', border: `1px solid ${on ? 'rgba(74,222,128,0.4)' : BORDER}`, background: on ? 'rgba(74,222,128,0.1)' : 'transparent', color: on ? GREEN : MUTED, cursor: on ? 'default' : 'pointer', fontFamily: D })
  const box = { padding: '4px 6px', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: '6px', color: 'white', fontSize: '10px', fontFamily: D } as const

  return (
    <div style={{ margin: '6px 0 8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div style={{ fontSize: '10px', color: line.ok ? GREEN : MUTED, lineHeight: 1.4 }}>{line.text}</div>
      {qs.contested_at ? (
        <div style={{ fontSize: '10px', color: RED }}>{t.contestedAs} ({fmt(qs.contested_at)}): {t.reasons[qs.contest_reason ?? ''] ?? qs.contest_reason}</div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
          <button disabled={!!qs.in_conversation_at} onClick={() => save({ in_conversation_at: new Date().toISOString() })} style={chip(!!qs.in_conversation_at)}>
            {qs.in_conversation_at ? `✓ ${t.talk} ${fmt(qs.in_conversation_at)}` : t.talk}</button>
          <button disabled={!!qs.visit_at} onClick={() => setMode('visit')} style={chip(!!qs.visit_at)}>
            {qs.visit_at ? `✓ ${t.visit} ${fmt(qs.visit_at)}` : t.visit}</button>
          {qs.visit_at && (
            <button disabled={!!qs.visit_done_at} onClick={() => save({ visit_done_at: new Date().toISOString() })} style={chip(!!qs.visit_done_at)}>
              {qs.visit_done_at ? `✓ ${t.done} ${fmt(qs.visit_done_at)}` : t.done}</button>
          )}
          {canContestLead(qs) && <button onClick={() => setMode('contest')} title={t.contestHint} style={{ ...chip(false), color: RED }}>{t.contest}</button>}
        </div>
      )}
      {mode === 'visit' && (
        <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap' }}>
          <input type="date" aria-label={t.visitDate} value={date} onChange={e => setDate(e.target.value)} style={box} />
          <button disabled={!date} onClick={() => save({ visit_at: new Date(`${date}T12:00:00`).toISOString() })} style={{ ...box, background: ORANGE, color: '#000', fontWeight: 700, cursor: 'pointer' }}>{t.save}</button>
          <button onClick={() => setMode(null)} style={{ ...box, cursor: 'pointer' }}>{t.cancel}</button>
        </div>
      )}
      {mode === 'contest' && (
        <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select value={reason} onChange={e => setReason(e.target.value)} style={box}>
            {CONTEST_REASONS.map(r => <option key={r} value={r} style={{ color: '#000' }}>{t.reasons[r]}</option>)}
          </select>
          <button onClick={() => save({ contested_at: new Date().toISOString(), contest_reason: reason })} style={{ ...box, background: RED, color: '#000', fontWeight: 700, cursor: 'pointer' }}>{t.contest}</button>
          <button onClick={() => setMode(null)} style={{ ...box, cursor: 'pointer' }}>{t.cancel}</button>
        </div>
      )}
      {err && <div style={{ fontSize: '10px', color: RED }}>{t.fail}</div>}
    </div>
  )
}
