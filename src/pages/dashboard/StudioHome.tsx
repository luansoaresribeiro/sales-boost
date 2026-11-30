// Painel = Estúdio de vídeos (dono, 30/11 (7): "dashboard com o que vale a pena ser mostrado da geração de vídeo… XP").
// Mostra só o que existe de verdade: a Pauta da semana (oportunidades do mercado), os vídeos do mês (prontos, em produção,
// com falha) com o link para baixar, o nível/XP com o desconto atual e os atalhos de geração. Nada de post, lead ou Meta.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useLang } from '../../contexts/LanguageContext'
import { discountPct, levelOf, videoXp } from '../../lib/videoXp'
import { CARD, MUTED, BORDER, ORANGE, D } from './marketingAi/shared'

const GREEN = '#4ade80'
type Opp = { id: string; title: string; suggested_action: string | null; commercial_problem: string | null }
type Vid = { id: string; label: string; status: string; url: string | null; created_at: string }
type State = { opps: Opp[]; vids: Vid[]; month: { ready: number; producing: number; failed: number }; done: number; downloads: number; subscriber: boolean }

const TX = {
  pt: {
    pauta: 'Pauta da semana', pautaSub: 'Imóveis e oportunidades que merecem um vídeo agora, a partir do seu mercado.', pautaNone: 'Ainda sem oportunidade nova. A inteligência lê o seu mercado todo dia.',
    month: 'Vídeos do mês', ready: 'prontos', producing: 'em produção', failed: 'com falha', last: 'Últimos vídeos', none: 'Nenhum vídeo ainda. Comece pelo tour de um imóvel.', download: 'Baixar',
    level: 'Seu nível', xp: 'XP', discount: (p: number) => `${p}% de desconto nas gerações`, toNext: (n: number, l: string) => `Faltam ${n} XP para ${l}`, top: 'Nível máximo',
    make: 'Gerar agora', tour: '🎬 Tour do imóvel', staging: '🛋️ Mobiliar cômodo', soon: 'Em breve', presentation: '🏢 Apresentação da empresa', creative: '🖼️ Criativo de oferta', reel: '📱 Reel de oferta',
    generating: 'em produção', completed: 'pronto', failedOne: 'falhou', loading: 'Carregando…',
  },
  en: {
    pauta: 'This week\'s agenda', pautaSub: 'Listings and opportunities worth a video right now, from your market.', pautaNone: 'No new opportunity yet. The intelligence reads your market every day.',
    month: 'Videos this month', ready: 'ready', producing: 'in production', failed: 'failed', last: 'Latest videos', none: 'No videos yet. Start with a property tour.', download: 'Download',
    level: 'Your level', xp: 'XP', discount: (p: number) => `${p}% off generations`, toNext: (n: number, l: string) => `${n} XP to ${l}`, top: 'Top level',
    make: 'Generate now', tour: '🎬 Property tour', staging: '🛋️ Furnish a room', soon: 'Coming soon', presentation: '🏢 Agency presentation', creative: '🖼️ Offer creative', reel: '📱 Offer reel',
    generating: 'in production', completed: 'ready', failedOne: 'failed', loading: 'Loading…',
  },
} as const

// Baixar dá XP (1 vez por vídeo; o servidor confere que o vídeo é desta conta e está pronto).
export function markDownload(companyId: string, videoId: string) {
  return supabase.functions.invoke('business-progress', { body: { action: 'record_event', company_id: companyId, event_type: 'video_downloaded', entity_id: videoId, source: 'estudio' } }).catch(() => null)
}

export function useStudioData(companyId: string | undefined): State | null {
  const [st, setSt] = useState<State | null>(null)
  useEffect(() => {
    if (!companyId) return
    let off = false
    void (async () => {
      const since = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString()
      const [opps, tours, staging, co, dl] = await Promise.all([
        supabase.from('growth_opportunities').select('id, title, suggested_action, commercial_problem').eq('company_id', companyId).eq('status', 'suggested').order('priority_rank', { ascending: true, nullsFirst: false }).order('created_at', { ascending: false }).limit(3),
        supabase.from('video_tours').select('id, status, video_path, plan, created_at').eq('company_id', companyId).eq('kind', 'plan').order('created_at', { ascending: false }).limit(50),
        supabase.from('virtual_staging').select('id, video_status, video_url, created_at').eq('company_id', companyId).not('video_status', 'is', null).order('created_at', { ascending: false }).limit(50),
        supabase.from('companies').select('subscription_status').eq('id', companyId).maybeSingle(),
        supabase.from('progress_events').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('event_type', 'video_downloaded'),
      ])
      const pub = (p: string | null) => (p ? supabase.storage.from('videos').getPublicUrl(p).data.publicUrl : null)
      const tourVids: Vid[] = ((tours.data ?? []) as { id: string; status: string; video_path: string | null; plan: { label?: string } | null; created_at: string }[])
        .map(v => ({ id: v.id, label: v.plan?.label || 'Tour virtual', status: v.status === 'assembling' ? 'generating' : v.status, url: v.status === 'completed' ? pub(v.video_path) : null, created_at: v.created_at }))
      const stagingVids: Vid[] = ((staging.data ?? []) as { id: string; video_status: string; video_url: string | null; created_at: string }[])
        .map(v => ({ id: v.id, label: 'Mobiliado', status: v.video_status === 'processing' ? 'generating' : v.video_status, url: v.video_url, created_at: v.created_at }))
      const all = [...tourVids, ...stagingVids].sort((a, b) => b.created_at.localeCompare(a.created_at))
      const inMonth = all.filter(v => v.created_at >= since)
      if (off) return
      setSt({
        opps: (opps.data ?? []) as Opp[],
        vids: all.slice(0, 6),
        month: { ready: inMonth.filter(v => v.status === 'completed').length, producing: inMonth.filter(v => v.status === 'generating').length, failed: inMonth.filter(v => v.status === 'failed').length },
        done: all.filter(v => v.status === 'completed').length,
        downloads: dl.count ?? 0,
        subscriber: ['active', 'trialing'].includes(String((co.data as { subscription_status?: string } | null)?.subscription_status ?? '')),
      })
    })()
    return () => { off = true }
  }, [companyId])
  return st
}

export default function StudioHome({ companyId }: { companyId: string }) {
  const { lang } = useLang()
  const t = TX[lang]
  const navigate = useNavigate()
  const st = useStudioData(companyId)
  const box = { background: CARD, border: `1px solid ${BORDER}`, borderRadius: '14px', padding: '16px', minWidth: 0 }
  const h = { fontSize: '13px', fontWeight: 800, color: 'white', marginBottom: '6px', fontFamily: D }
  if (!st) return <div style={{ padding: '24px 32px', color: MUTED, fontSize: '13px' }}>{t.loading}</div>

  const xp = videoXp(st.done, st.downloads, st.subscriber)
  const lv = levelOf(xp)
  const pct = discountPct(st.subscriber, xp)
  const prog = lv.next ? Math.round(((xp - lv.level.minXp) / (lv.next.minXp - lv.level.minXp)) * 100) : 100
  const statusLabel = (s: string) => (s === 'completed' ? t.completed : s === 'failed' ? t.failedOne : t.generating)
  const statusColor = (s: string) => (s === 'completed' ? GREEN : s === 'failed' ? '#f87171' : '#FBBF24')
  const shortcut = (label: string, to: string | null) => (
    <button key={label} onClick={() => to && navigate(to)} disabled={!to} title={to ? undefined : t.soon}
      style={{ minHeight: 44, padding: '10px 14px', borderRadius: '12px', fontSize: '13px', fontWeight: 700, fontFamily: 'inherit', textAlign: 'left',
        background: to ? 'rgba(255,109,41,0.12)' : 'rgba(255,255,255,0.03)', border: `1px solid ${to ? 'rgba(255,109,41,0.45)' : BORDER}`, color: to ? 'white' : MUTED, cursor: to ? 'pointer' : 'not-allowed' }}>
      {label}{!to && <span style={{ display: 'block', fontSize: '10.5px', fontWeight: 600, color: MUTED }}>{t.soon}</span>}
    </button>
  )

  return (
    <div style={{ padding: '20px 32px 8px', display: 'grid', gap: '14px', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
      <section style={{ ...box, gridColumn: '1 / -1' }} aria-label={t.make}>
        <div style={h}>{t.make}</div>
        <div style={{ display: 'grid', gap: '8px', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
          {shortcut(t.tour, '/dashboard/tour-virtual')}
          {shortcut(t.staging, '/dashboard/tour-virtual')}
          {shortcut(t.presentation, null)}
          {shortcut(t.creative, null)}
          {shortcut(t.reel, null)}
        </div>
      </section>

      <section style={box} aria-label={t.pauta}>
        <div style={h}>📅 {t.pauta}</div>
        <div style={{ fontSize: '12px', color: MUTED, marginBottom: '10px', lineHeight: 1.5 }}>{t.pautaSub}</div>
        {st.opps.length === 0 ? <div style={{ fontSize: '12.5px', color: MUTED }}>{t.pautaNone}</div> : (
          <ol style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '8px' }}>
            {st.opps.map(o => (
              <li key={o.id} style={{ fontSize: '12.5px', color: 'white', lineHeight: 1.5 }}>
                <strong>{o.title}</strong>
                {(o.suggested_action || o.commercial_problem) && <div style={{ color: MUTED, fontSize: '12px' }}>{o.suggested_action || o.commercial_problem}</div>}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section style={box} aria-label={t.month}>
        <div style={h}>🎬 {t.month}</div>
        <div style={{ display: 'flex', gap: '16px', marginBottom: '12px', flexWrap: 'wrap' }}>
          {[[st.month.ready, t.ready, GREEN], [st.month.producing, t.producing, '#FBBF24'], [st.month.failed, t.failed, '#f87171']].map(([n, l, c]) => (
            <div key={String(l)}><div style={{ fontSize: '22px', fontWeight: 900, color: String(c) }}>{n}</div><div style={{ fontSize: '11.5px', color: MUTED }}>{l}</div></div>
          ))}
        </div>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'white', marginBottom: '6px' }}>{t.last}</div>
        {st.vids.length === 0 ? <div style={{ fontSize: '12.5px', color: MUTED }}>{t.none}</div> : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '6px' }}>
            {st.vids.map(v => (
              <li key={v.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: 'white' }}>
                <span style={{ width: 8, height: 8, borderRadius: 99, background: statusColor(v.status), flexShrink: 0 }} />
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.label} · <span style={{ color: MUTED }}>{statusLabel(v.status)}</span></span>
                {v.url && <a href={v.url} download target="_blank" rel="noreferrer" onClick={() => void markDownload(companyId, v.id)} style={{ color: ORANGE, fontWeight: 700, textDecoration: 'none' }}>{t.download}</a>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section style={box} aria-label={t.level}>
        <div style={h}>🏆 {t.level}: {lv.level.label[lang]}</div>
        <div style={{ fontSize: '12.5px', color: 'white', marginBottom: '8px' }}>{xp} {t.xp} · <strong style={{ color: GREEN }}>{t.discount(pct)}</strong></div>
        <div role="progressbar" aria-valuenow={prog} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.07)', overflow: 'hidden', marginBottom: '6px' }}>
          <div style={{ width: `${prog}%`, height: '100%', background: ORANGE }} />
        </div>
        <div style={{ fontSize: '11.5px', color: MUTED }}>{lv.next ? t.toNext(lv.toNext, lv.next.label[lang]) : t.top}</div>
      </section>
    </div>
  )
}
