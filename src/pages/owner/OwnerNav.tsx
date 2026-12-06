// Menu fixo do painel do dono (dono, 02/12): as mesmas abas em todas as telas do dono, no modelo novo.
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { OWNER_LEGACY } from '../../lib/productMode'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"

// Painel do dono no modelo da apresentação (06/12): só Visão geral, CRM e Produção. As abas antigas ficam guardadas.
const TABS: [string, string][] = OWNER_LEGACY ? [
  ['/owner', '📊 Visão geral'], ['/owner/clients', '🏢 Clientes'], ['/owner/costs', '💲 Receita e custos'],
  ['/owner/health', '🛡️ Saúde'], ['/owner/prospects', '🎯 Prospecção'], ['/owner/settings', '⚙️ Configurações'],
] : [['/owner', '📊 Visão geral'], ['/owner/crm', '🤝 CRM'], ['/owner/producao', '🎬 Produção']]

export default function OwnerNav() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  return (
    <div style={{ borderBottom: `1px solid ${BORDER}`, padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', background: '#0E0B0A', position: 'sticky', top: 0, zIndex: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginRight: '8px' }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: ORANGE, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: 900, fontSize: 11 }}>SB</div>
        <span style={{ fontFamily: D, fontWeight: 800, color: 'white' }}>Painel do Dono</span>
      </div>
      <nav style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', flex: 1 }}>
        {TABS.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/owner'}
            style={({ isActive }) => ({ padding: '7px 13px', borderRadius: 8, fontSize: 12.5, fontWeight: 700, textDecoration: 'none',
              color: isActive ? ORANGE : MUTED, background: isActive ? 'rgba(255,109,41,0.1)' : 'transparent', border: `1px solid ${isActive ? 'rgba(255,109,41,0.3)' : BORDER}` })}>
            {label}
          </NavLink>
        ))}
      </nav>
      <button onClick={async () => { await signOut(); navigate('/') }}
        style={{ padding: '7px 14px', background: 'transparent', border: `1px solid ${BORDER}`, borderRadius: 8, color: MUTED, fontSize: 12, cursor: 'pointer' }}>Sair</button>
    </div>
  )
}
