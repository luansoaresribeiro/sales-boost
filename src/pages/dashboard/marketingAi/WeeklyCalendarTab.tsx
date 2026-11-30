import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../../../lib/supabase'
import { useCompany } from '../../../contexts/CompanyContext'
import type { MixItem, WeekSlot } from '../../../lib/weekSlots'
import { buildFormatMeta, slotsByDay as groupSlotsByDay, openSlotsForDay, type FormatMeta } from './calendarSlots'
import PieceIntent from './PieceIntent'
import type { OppMap } from './activationType'
import { useAuth } from '../../../contexts/AuthContext'
import { useLang } from '../../../contexts/LanguageContext'
import { CARD, MUTED, BORDER, D, SUPABASE_URL, useSSNames, STATUS_META } from './shared'
import { templateLabel, type TestPost } from './TestingArea'
import CalendarPostModal from './CalendarPostModal'
import MakeNowPicker from './MakeNowPicker'
import { useRealtime } from '../../../lib/useRealtime'
import { PieceChips } from './PieceLabels'
import { useItemUsage } from './useItemUsage'
import { useFormatName } from '../../../lib/formatNames'
import { useNavigate } from 'react-router-dom'
import { useShowcase, PLANS_PATH } from '../../../contexts/ShowcaseContext'

const ORANGE = '#FF6D29'
const GREEN = '#4ade80'
const DAY_LABELS = {
  pt: ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
} as const
const STATUS_LABEL_EN: Record<string, string> = { draft: 'Evaluating', review: 'Low score — review', vault: 'Ready to approve', scheduled: 'Scheduled', adapt: 'Adapting' }
const TX = {
  pt: {
    errPlan: 'Erro ao planejar a semana', planned: (n: number) => `✅ ${n} peça(s) sendo criadas — aparecem no calendário em alguns minutos (atualize a página).`, todo: 'A estratégia também pede nesta semana (isso depende de você):', perWeek: (n: number) => `${n}x`, loading: 'Carregando...', empty: 'vazio',
    title: '🗓️ Calendário da Semana', introA: 'Cada dia já vem do ', introB: 'plano da sua estratégia', introC: ' (feed, stories e vídeos). No domingo o Sales Boost cria as peças de cada dia e dá uma nota pra cada uma. Clique numa peça pra ver a análise, aprovar ou agendar — nada vai ao ar sem a sua aprovação.',
    noPlanA: 'Ainda não há estratégia com plano semanal. ', noPlanB: 'Gere a estratégia', noPlanC: ' e o calendário se monta sozinho a partir dela.',
    autoTitle: 'Montar a semana sozinho todo domingo às 18h', autoDesc: 'Segue o plano da estratégia e cria as peças de cada dia — sem precisar clicar em nada.',
    slotAuto: 'Sales Boost cria', slotItem: 'no imóvel', slotVideo: 'Sales Boost cria o vídeo', alsoStory: '↻ Stories também',
    surf: { feed: 'Feed', stories: 'Stories', reels: 'Vídeo', dm: 'DM' } as Record<string, string>, also: 'Também nesta semana:',
    loose: 'Peças avulsas (fora do calendário)',
    planning: 'Criando as peças...', planNow: '🗓️ Criar as peças da próxima semana agora', thisWeek: 'Esta semana', nextWeek: 'Próxima semana',
    slotLocked: '🔒 Com o plano, sai pronto', freeTitle: 'Sua semana já está planejada', freeBody: 'No plano grátis você vê o que a sua estratégia planejou para cada dia: o tema e o objetivo de cada post. Com o plano pago, o Sales Boost cria cada post pronto, com foto real e nota de qualidade, para você só aprovar.', freeCta: 'Ver o plano pago',
  },
  en: {
    errPlan: 'Error planning the week', planned: (n: number) => `✅ ${n} piece(s) being created — they show up on the calendar in a few minutes (refresh the page).`, todo: 'The strategy also asks for this week (this depends on you):', perWeek: (n: number) => `${n}x`, loading: 'Loading...', empty: 'empty',
    title: '🗓️ Weekly Calendar', introA: 'Each day already comes from ', introB: 'your strategy plan', introC: ' (feed, stories and videos). On Sunday Sales Boost creates each day\'s pieces and scores each one. Click a piece to see the review, approve or schedule it — nothing goes live without your approval.',
    noPlanA: 'There is no strategy with a weekly plan yet. ', noPlanB: 'Generate the strategy', noPlanC: ' and the calendar builds itself from it.',
    autoTitle: 'Build the week automatically every Sunday at 6 PM', autoDesc: 'Follows the strategy plan and creates each day\'s pieces — no clicking needed.',
    slotAuto: 'Sales Boost creates', slotItem: 'on the listing', slotVideo: 'Sales Boost makes the video', alsoStory: '↻ Stories too',
    surf: { feed: 'Feed', stories: 'Stories', reels: 'Video', dm: 'DM' } as Record<string, string>, also: 'Also this week:',
    loose: 'Loose pieces (outside the calendar)',
    planning: 'Creating the pieces...', planNow: '🗓️ Create next week\'s pieces now', thisWeek: 'This week', nextWeek: 'Next week',
    slotLocked: '🔒 Ready-made on the plan', freeTitle: 'Your week is already planned', freeBody: 'On the free plan you see what your strategy planned for each day: the theme and goal of each post. On the paid plan, Sales Boost creates every post ready, with real photos and a quality score, so you only approve.', freeCta: 'See the paid plan',
  },
} as const
const KIND_ICON: Record<string, string> = { organico: '📝', stories: '📖', campanhas: '🎯' }

type Item = TestPost & { kind?: string; planned_for: string | null; item_id?: string | null; recipe?: string | null; story_worthy?: boolean | null; opportunity_id?: string | null }
// Formatos genéricos (não vêm da ficha) e a família que o servidor dá a eles (formatCatalog.ts).
const GENERIC_FAMILY: Record<string, string> = { post_card: 'eventual', carrossel_slides: 'educativo' }
const SURFACE_ICON: Record<string, string> = { feed: '📝', stories: '📖', reels: '🎬', dm: '💬' }

function startOfWeek(base: Date): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() - base.getDay())
}
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function WeeklyCalendarTab({ companyId }: { companyId: string }) {
  const { lang } = useLang()
  const { readOnly: freeTier } = useShowcase()
  const navigate = useNavigate()
  const t = TX[lang]
  const DAY_LABEL = DAY_LABELS[lang]
  const { session } = useAuth()
  const token = session?.access_token ?? ''
  const { company } = useCompany()
  const fmtName = useFormatName(company?.vertical_key)
  const ssNames = useSSNames(companyId)
  const usage = useItemUsage(companyId)
  const [items, setItems] = useState<Item[]>([])
  const [mix, setMix] = useState<MixItem[]>([])
  const [formatMeta, setFormatMeta] = useState<Record<string, FormatMeta>>({})
  const [autoPref, setAutoPref] = useState<boolean | null>(null)
  const [scheduledIds, setScheduledIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [autoLoaded, setAutoLoaded] = useState(false)
  const [planning, setPlanning] = useState(false)
  const [msg, setMsg] = useState('')
  const [todo, setTodo] = useState<{ format: string; name: string; per_week: number; purpose: string }[]>([])
  const [err, setErr] = useState('')
  const [open, setOpen] = useState<Item | null>(null)
  const [loose, setLoose] = useState<Item[]>([])
  const [oppById, setOppById] = useState<OppMap>({})

  const thisWeekStart = startOfWeek(new Date())
  const nextWeekStart = new Date(thisWeekStart.getFullYear(), thisWeekStart.getMonth(), thisWeekStart.getDate() + 7)
  const thisWeek = Array.from({ length: 7 }, (_, i) => new Date(thisWeekStart.getFullYear(), thisWeekStart.getMonth(), thisWeekStart.getDate() + i))
  const nextWeek = Array.from({ length: 7 }, (_, i) => new Date(nextWeekStart.getFullYear(), nextWeekStart.getMonth(), nextWeekStart.getDate() + i))

  const load = useCallback(async () => {
    const from = toIso(thisWeek[0]), to = toIso(nextWeek[6])
    const [{ data: posts }, { data: actions }, { data: cfg }, { data: strat }, { data: pb }, { data: avulsas }] = await Promise.all([
      supabase.from('marketing_ai_test_content').select('*').eq('company_id', companyId).gte('planned_for', from).lte('planned_for', to),
      supabase.from('agent_actions').select('ref_id').eq('company_id', companyId).eq('ref_type', 'marketing_ai_test_content').eq('execution_status', 'QUEUED').not('scheduled_at', 'is', null),
      supabase.from('marketing_ai_config').select('auto_weekly_calendar').eq('company_id', companyId).maybeSingle(),
      supabase.from('marketing_ai_strategies').select('content_plan').eq('company_id', companyId).eq('kind', 'main').eq('status', 'active').order('updated_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('vertical_playbooks').select('config').eq('key', company?.vertical_key ?? 'generico').maybeSingle(),
      // Peças sem dia (feitas à mão no Padrão visual, ou antigas): sem a aba
      // Vault, ficam aqui embaixo pra não sumirem.
      supabase.from('marketing_ai_test_content').select('*').eq('company_id', companyId).is('planned_for', null).in('status', ['vault', 'draft']).order('created_at', { ascending: false }).limit(12),
    ])
    const plan = (strat?.content_plan ?? null) as { weekly_mix?: MixItem[] } | null
    setMix(Array.isArray(plan?.weekly_mix) ? plan!.weekly_mix : [])
    setFormatMeta(buildFormatMeta(pb?.config))
    // Oportunidades das peças (uma consulta em lote). Falhou = null → "Não foi possível verificar" (não afirma tipo).
    const oppIds = [...new Set([...(posts ?? []), ...(avulsas ?? [])].map(p => (p as Item).opportunity_id).filter((x): x is string => !!x))]
    if (!oppIds.length) setOppById({})
    else {
      const { data: os, error: oe } = await supabase.from('growth_opportunities').select('id, title, status').eq('company_id', companyId).in('id', oppIds)
      setOppById(oe ? null : Object.fromEntries(((os ?? []) as { id: string; title: string; status: string }[]).map(o => [o.id, o])))
    }
    // Peças só entram na tela depois da resposta das oportunidades: o Tipo nunca aparece "não identificado" por falta de resposta.
    setLoose((avulsas ?? []) as Item[])
    setItems((posts ?? []) as Item[])
    setScheduledIds(new Set(((actions ?? []) as { ref_id: string }[]).map(a => a.ref_id)))
    // null = o dono nunca mexeu → liga sozinho quando há plano da estratégia
    // (mesma regra do cron de domingo no creative-generate).
    setAutoPref(typeof cfg?.auto_weekly_calendar === 'boolean' ? cfg.auto_weekly_calendar : null)
    setAutoLoaded(true)
    setLoading(false)
  }, [companyId, company?.vertical_key]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load() }, [load])
  // Peças nascem em segundo plano (e a nota chega depois): atualiza sozinho.
  useRealtime('marketing_ai_test_content', companyId, load, { key: 'cal' })

  // Mesma regra do cron: liga sozinho só com estratégia + pagamento de verdade.
  const paid = !!company?.stripe_subscription_id || company?.manual_access === true
  const autoOn = autoPref ?? (mix.length > 0 && paid)
  const toggleAuto = async () => {
    const next = !autoOn
    setAutoPref(next)
    // upsert, não update: empresa pode ainda não ter linha em marketing_ai_config.
    await supabase.from('marketing_ai_config').upsert({ company_id: companyId, auto_weekly_calendar: next }, { onConflict: 'company_id' })
  }

  const planNow = async () => {
    setPlanning(true); setErr(''); setMsg('')
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/creative-generate`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'plan_week' }),
      })
      const r = await res.json().catch(() => ({})) as { error?: string; planned?: number; todo?: { format: string; name: string; per_week: number; purpose: string }[] }
      if (!res.ok) throw new Error(r.error ?? t.errPlan)
      setMsg(t.planned(r.planned ?? 0))
      setTodo(Array.isArray(r.todo) ? r.todo : [])
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : t.errPlan)
    }
    setPlanning(false)
  }

  if (loading) return <div style={{ fontSize: '12px', color: MUTED }}>{t.loading}</div>

  const today = new Date()
  const todayIso = toIso(today)
  // Vagas do plano da estratégia: só a PRÓXIMA janela (seg–dom), que é a que
  // o domingo e o botão "Criar as peças" geram de fato (nextWeekDates no
  // creative-generate) — a tela não promete vaga que o servidor não preenche.
  const slotsByDay = groupSlotsByDay(mix, todayIso, today)
  const dmItems = mix.filter(m => m.producer === 'dm')
  const openSlots = (iso: string, dayItems: Item[]): WeekSlot[] => openSlotsForDay(slotsByDay[iso], dayItems, formatMeta)
  // Três níveis (30/11): no grátis o dia mostra o tema planejado e o cadeado (o post pronto é do plano pago).
  const slotWho = (sl: WeekSlot) => freeTier ? t.slotLocked : sl.producer === 'post' ? t.slotAuto
    : sl.producer === 'item_video' ? t.slotVideo
    : formatMeta[sl.format]?.recipe ? `${t.slotAuto} · ${t.slotItem}` : t.slotItem

  const Week = ({ label, days }: { label: string; days: Date[] }) => (
    <div style={{ marginBottom: '20px' }}>
      <div style={{ fontSize: '11px', fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>{label}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(120px, 1fr))', gap: '9px', overflowX: 'auto' }}>
        {days.map((d, i) => {
          const iso = toIso(d)
          const dayItems = items.filter(it => it.planned_for === iso)
          const open = openSlots(iso, dayItems)
          const isToday = sameDay(d, today)
          return (
            <div key={i} style={{ background: CARD, border: `1px solid ${isToday ? 'rgba(255,109,41,0.4)' : BORDER}`, borderRadius: '11px', padding: '10px', minHeight: '120px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '10px', fontWeight: 800, color: isToday ? ORANGE : MUTED, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {DAY_LABEL[i]} <span style={{ fontWeight: 600, color: 'rgba(255,255,255,0.35)' }}>{d.getDate()}/{d.getMonth() + 1}</span>
              </div>
              {dayItems.length === 0 && open.length === 0 ? (
                <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.25)', fontStyle: 'italic' }}>{t.empty}</div>
              ) : dayItems.map(it => {
                const status = scheduledIds.has(it.id) ? 'scheduled' : it.status === 'draft' && it.quality_score != null ? 'review' : it.status
                const sm = STATUS_META[status] ?? STATUS_META.draft
                return (
                  <button key={it.id} onClick={() => setOpen(it)} style={{ textAlign: 'left', width: '100%', cursor: 'pointer', fontFamily: D, padding: '6px 8px', background: 'rgba(255,255,255,0.03)', border: `1px solid ${BORDER}`, borderRadius: '8px' }}>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {it.recipe === 'video_imovel' ? (it.video_url ? '▶' : '⏳') : KIND_ICON[it.kind ?? 'organico'] ?? '📝'} {it.idea ?? 'Post'}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '3px' }}>
                      <span style={{ fontSize: '8.5px', fontWeight: 700, color: sm.color }}>● {lang === 'en' ? STATUS_LABEL_EN[status] ?? sm.label : sm.label}{it.quality_score != null ? ` · ${it.quality_score}` : ''}</span>
                      {it.brief?.template && <span style={{ fontSize: '8.5px', color: MUTED }}>· {templateLabel(it.brief.template, lang)}</span>}
                    </div>
                    {it.item_id && usage.data.items[it.item_id] && (
                      <div title={usage.data.items[it.item_id].title} style={{ fontSize: '9px', color: 'rgba(255,255,255,0.7)', marginTop: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>🏠 {usage.data.items[it.item_id].title}</div>
                    )}
                    <PieceIntent mode="compact" piece={it} intent={it.intent} oppById={oppById} />
                    <div style={{ marginTop: '4px' }}><PieceChips familia={it.familia} pilarSs={it.pilar_ss} tema={it.pillar} ssNames={ssNames} /></div>
                    {it.story_worthy && it.kind !== 'stories' && <div style={{ fontSize: '8.5px', color: '#A78BFA', marginTop: '2px' }}>{t.alsoStory}</div>}
                  </button>
                )
              })}
              {open.map((sl, k) => {
                const surface = formatMeta[sl.format]?.surface ?? (sl.producer === 'item_video' ? 'reels' : 'feed')
                return (
                  <div key={`slot-${k}`} title={sl.purpose} style={{ padding: '6px 8px', border: `1px dashed ${BORDER}`, borderRadius: '8px' }}>
                    <div style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(255,255,255,0.75)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {SURFACE_ICON[surface] ?? '📝'} {fmtName(sl.format, sl.name)}
                    </div>
                    <div style={{ fontSize: '8.5px', color: MUTED, marginTop: '2px' }}>{t.surf[surface] ?? surface} · {slotWho(sl)}</div>
                    <div style={{ marginTop: '4px' }}><PieceChips familia={sl.familia ?? formatMeta[sl.format]?.family ?? GENERIC_FAMILY[sl.format] ?? (sl.producer === 'item_video' ? 'tour' : 'eventual')} pilarSs={sl.pilar_ss} tema={sl.tema ?? formatMeta[sl.format]?.pillar ?? sl.pillar} ssNames={ssNames} /></div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )

  return (
    <div>
      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '15px', fontWeight: 800, color: 'white', marginBottom: '3px' }}>{t.title}</div>
        <div style={{ fontSize: '11.5px', color: MUTED, lineHeight: 1.55, maxWidth: '760px' }}>
          {t.introA}<strong style={{ color: 'white' }}>{t.introB}</strong>{freeTier ? '.' : t.introC}
        </div>
        {mix.length === 0 && (
          <div style={{ fontSize: '11.5px', color: MUTED, marginTop: '8px' }}>
            {t.noPlanA}<a href="/dashboard/marketing-ai/estrategia" style={{ color: ORANGE, fontWeight: 700 }}>{t.noPlanB}</a>{t.noPlanC}
          </div>
        )}
        {dmItems.length > 0 && (
          <div style={{ fontSize: '11px', color: MUTED, marginTop: '8px' }}>
            {t.also} {dmItems.map(m => `💬 ${fmtName(m.format, m.name)}`).join(' · ')}
          </div>
        )}
      </div>

      {/* A sub-aba Ideias (CreativeAgent) saiu em 2026-10-14: o calendário
          vem da estratégia, não de ideia solta (pedido do dono). */}
      {(
        <>
          {freeTier ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', padding: '12px 14px', background: 'rgba(255,109,41,0.08)', border: '1px solid rgba(255,109,41,0.3)', borderRadius: '10px', marginBottom: '18px' }}>
            <div style={{ flex: '1 1 260px' }}>
              <div style={{ fontSize: '12.5px', fontWeight: 800, color: 'white', marginBottom: '3px' }}>{t.freeTitle}</div>
              <div style={{ fontSize: '11px', color: MUTED, lineHeight: 1.55 }}>{t.freeBody}</div>
            </div>
            <button onClick={() => navigate(PLANS_PATH)} style={{ padding: '9px 16px', background: ORANGE, color: '#000', fontWeight: 700, fontSize: '12px', borderRadius: '9px', border: 'none', cursor: 'pointer', fontFamily: D }}>{t.freeCta}</button>
          </div>
          ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px', padding: '10px 14px', background: 'rgba(255,255,255,0.02)', border: `1px solid ${BORDER}`, borderRadius: '10px', marginBottom: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
              <button onClick={toggleAuto} disabled={!autoLoaded}
                style={{ width: '36px', height: '20px', borderRadius: '99px', border: 'none', background: autoOn ? ORANGE : 'rgba(255,255,255,0.15)', position: 'relative', cursor: 'pointer', flexShrink: 0, padding: 0 }}>
                <span style={{ position: 'absolute', top: '2px', left: autoOn ? '18px' : '2px', width: '16px', height: '16px', borderRadius: '50%', background: 'white', transition: 'left 0.15s' }} />
              </button>
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'white' }}>{t.autoTitle}</div>
                <div style={{ fontSize: '10px', color: MUTED }}>{t.autoDesc}</div>
              </div>
            </div>
            <button onClick={planNow} disabled={planning || !token}
              style={{ marginLeft: 'auto', padding: '9px 16px', background: ORANGE, color: '#000', fontWeight: 700, fontSize: '12px', borderRadius: '9px', border: 'none', cursor: planning ? 'default' : 'pointer', fontFamily: D, opacity: planning ? 0.7 : 1 }}>
              {planning ? t.planning : t.planNow}
            </button>
          </div>
          )}
          {err && <div style={{ color: '#f87171', fontSize: '11.5px', marginBottom: '12px' }}>{err}</div>}
          {msg && <div style={{ color: GREEN, fontSize: '11.5px', marginBottom: '12px' }}>{msg}</div>}
          {todo.length > 0 && (
            <div style={{ fontSize: '11.5px', color: MUTED, marginBottom: '12px', lineHeight: 1.6 }}>
              {t.todo}
              <ul style={{ margin: '4px 0 0', paddingLeft: '18px', color: 'white' }}>
                {todo.map(x => <li key={x.format}>{t.perWeek(x.per_week)} {fmtName(x.format, x.name)}{x.purpose ? <span style={{ color: MUTED }}> — {x.purpose}</span> : null}</li>)}
              </ul>
            </div>
          )}

          <Week label={t.thisWeek} days={thisWeek} />
          <Week label={t.nextWeek} days={nextWeek} />
          <div style={{ marginBottom: '20px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>{t.loose}</div>
              {!freeTier && <MakeNowPicker token={token} onRequested={() => { void load() }} />}
              {loose.length > 0 && <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {loose.map(it => {
                  const status = scheduledIds.has(it.id) ? 'scheduled' : it.status === 'draft' && it.quality_score != null ? 'review' : it.status
                  const sm = STATUS_META[status] ?? STATUS_META.draft
                  return (
                    <button key={it.id} onClick={() => setOpen(it)} style={{ display: 'flex', alignItems: 'center', gap: '8px', maxWidth: '260px', padding: '6px 9px', background: 'rgba(255,255,255,0.03)', border: `1px solid ${BORDER}`, borderRadius: '9px', cursor: 'pointer', fontFamily: D, textAlign: 'left' }}>
                      {it.image_url && <img src={it.image_url} alt="" style={{ width: '30px', height: '30px', borderRadius: '6px', objectFit: 'cover', flexShrink: 0 }} />}
                      <span style={{ minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.idea ?? 'Post'}</span>
                        <span style={{ display: 'block', fontSize: '8.5px', fontWeight: 700, color: sm.color }}>● {lang === 'en' ? STATUS_LABEL_EN[status] ?? sm.label : sm.label}{it.quality_score != null ? ` · ${it.quality_score}` : ''}</span>
                      </span>
                    </button>
                  )
                })}
              </div>}
          </div>
          {open && <CalendarPostModal post={open} companyId={companyId} oppById={oppById} onClose={() => setOpen(null)} onChanged={() => { void load() }} />}
        </>
      )}
    </div>
  )
}
