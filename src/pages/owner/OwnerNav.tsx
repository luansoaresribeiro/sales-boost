// Menu fixo do painel do dono (dono, 02/12): as mesmas abas em todas as telas do dono, no modelo novo.
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { OWNER_LEGACY } from '../../lib/productMode'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"

// Painel do dono no modelo da apresentação (06/12): Visão geral, CRM e Fluxo (09/12). A Biblioteca vive dentro do Fluxo desde 09/12 (6) (rota guardada). As abas antigas ficam guardadas.
// 09/12 (10): a aba Clientes volta (lista de cadastros + exclusão), pedido do dono.
// 09/12 (3): a aba Produção saiu do menu — o vídeo é gerado e entregue sozinho, com checagem automática; a tela continua
// em /owner/producao (guardada, para quando a checagem segurar um vídeo).
const TABS: [string, string][] = OWNER_LEGACY ? [
  ['/owner', '📊 Visão geral'], ['/owner/clients', '🏢 Clientes'], ['/owner/costs', '💲 Receita e custos'],
  ['/owner/health', '🛡️ Saúde'], ['/owner/prospects', '🎯 Prospecção'], ['/owner/settings', '⚙️ Configurações'],
] : [['/owner', '📊 Visão geral'], ['/owner/crm', '🤝 CRM'], ['/owner/clients', '🏢 Clientes'], ['/owner/fluxo', '🧭 Fluxo']]

// Celular (dono, 07/12): logo + Sair numa linha; as abas embaixo, numa faixa só que rola de lado. Também guarda as regras
// de tela do painel inteiro (classes ow-*), porque o menu aparece em todas as telas do dono.
const CSS = `
.ow-bar{padding:12px 24px}
.ow-tabs{display:flex;gap:6px;flex:1;flex-wrap:wrap}
.ow-tabs a{white-space:nowrap}
.ow-page{padding:28px 24px}
@media (max-width:760px){
  .ow-bar{padding:10px 14px;gap:10px!important}
  .ow-brand{flex:1}
  .ow-tabs{order:3;flex:0 0 100%;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -14px;padding:0 14px}
  .ow-tabs::-webkit-scrollbar{display:none}
  .ow-tabs a{flex:1 0 auto;text-align:center}
  .ow-page{padding:18px 14px}
  .ow-h1{font-size:1.45rem!important}
  .ow-stat-v{font-size:1.5rem!important}
  .ow-stats{grid-template-columns:1fr 1fr!important}
  .ow-stats>:first-child{grid-column:1/-1}
  .ow-drawer{padding:18px 14px 60px!important;border-left:none!important}
  .ow-steps{grid-template-columns:1fr!important;gap:4px!important}
  .ow-steps li{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:6px 10px!important}
  .ow-steps li>div{margin:0!important}
  .ow-2col{grid-template-columns:1fr!important}
}`

export default function OwnerNav() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="ow-bar" style={{ borderBottom: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', background: '#0E0B0A', position: 'sticky', top: 0, zIndex: 20 }}>
      <style>{CSS}</style>
      <div className="ow-brand" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginRight: '8px' }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: ORANGE, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: 900, fontSize: 11 }}>SB</div>
        <span style={{ fontFamily: D, fontWeight: 800, color: 'white' }}>Painel do Dono</span>
      </div>
      <nav className="ow-tabs" aria-label="Painel do dono">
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
