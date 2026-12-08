// Estilos e peças pequenas do assistente do tour (mesma cara do painel: fundo escuro, laranja da marca).
import type { ReactNode } from 'react'

export const ORANGE = '#FF6D29'
export const CARD = '#150E08'
export const MUTED = '#BABABA'
export const BORDER = 'rgba(255,255,255,0.08)'
export const D = "'Bricolage Grotesque', system-ui, sans-serif"
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

export const input: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 9, border: `1px solid ${BORDER}`, background: '#0B0704', color: 'white', fontSize: 14, fontFamily: 'inherit' }
export const label: React.CSSProperties = { display: 'block', fontSize: 11, fontWeight: 800, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '12px 0 6px' }
export const card: React.CSSProperties = { background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 14 }

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" onClick={onClick} aria-pressed={on} style={{ padding: '8px 12px', borderRadius: 99, fontSize: 13, fontWeight: 700, cursor: 'pointer', border: `1px solid ${on ? ORANGE : BORDER}`, background: on ? 'rgba(255,109,41,0.15)' : 'transparent', color: on ? ORANGE : 'white' }}>{children}</button>
}

export function Btn({ onClick, children, kind = 'main', disabled }: { onClick: () => void; children: ReactNode; kind?: 'main' | 'ghost' | 'link'; disabled?: boolean }) {
  const st: React.CSSProperties = kind === 'main'
    ? { padding: '11px 18px', borderRadius: 10, border: 'none', background: disabled ? 'rgba(255,255,255,0.08)' : ORANGE, color: disabled ? MUTED : '#000', fontWeight: 800, fontSize: 14, fontFamily: D }
    : kind === 'ghost' ? { padding: '10px 14px', borderRadius: 10, border: `1px solid ${BORDER}`, background: 'transparent', color: 'white', fontSize: 13.5, fontWeight: 700 }
      : { padding: 0, border: 'none', background: 'none', color: ORANGE, fontWeight: 800, fontSize: 13 }
  return <button type="button" onClick={onClick} disabled={disabled} style={{ cursor: disabled ? 'not-allowed' : 'pointer', ...st }}>{children}</button>
}

export function Hint({ children }: { children: ReactNode }) {
  return <div style={{ color: MUTED, fontSize: 13, lineHeight: 1.55, margin: '4px 0 12px' }}>{children}</div>
}

export function Details({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details style={{ marginTop: 10 }}>
      <summary style={{ cursor: 'pointer', color: ORANGE, fontWeight: 800, fontSize: 13 }}>{title}</summary>
      <div style={{ marginTop: 6 }}>{children}</div>
    </details>
  )
}
