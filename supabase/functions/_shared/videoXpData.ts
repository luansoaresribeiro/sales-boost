// Lê do banco o que a regra de XP precisa (dono, 30/11 (7)): vídeos prontos da conta (tour + vídeo do mobiliado),
// downloads registrados e se a assinatura está em dia. Usado no checkout para o preço com desconto do nível.
// deno-lint-ignore-file no-explicit-any
import { videoXp } from './videoXp.ts'

export async function companyVideoXp(admin: any, companyId: string): Promise<{ xp: number; subscriber: boolean }> {
  const [tours, staging, dl, co] = await Promise.all([
    admin.from('video_tours').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('kind', 'plan').eq('status', 'completed'),
    admin.from('virtual_staging').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('video_status', 'completed'),
    admin.from('progress_events').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('event_type', 'video_downloaded'),
    admin.from('companies').select('subscription_status').eq('id', companyId).maybeSingle(),
  ])
  const subscriber = ['active', 'trialing'].includes(String(co.data?.subscription_status ?? ''))
  return { xp: videoXp((tours.count ?? 0) + (staging.count ?? 0), dl.count ?? 0, subscriber), subscriber }
}
