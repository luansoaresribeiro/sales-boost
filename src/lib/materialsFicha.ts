// Ficha "materiais" (dono, 11/12 (21)): famílias, acabamentos e ambientes de aplicação são dados do setor
// (vertical_playbooks 'materiais'), nunca código. As chaves das aplicações são as do motor (APPLICATION_KEYS).
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export interface FichaItem { key: string; pt: string; en: string }
export interface MaterialsFicha { families: FichaItem[]; finishes: FichaItem[]; applications: FichaItem[] }
let cache: MaterialsFicha | null = null

export function useMaterialsFicha(): MaterialsFicha | null {
  const [f, setF] = useState<MaterialsFicha | null>(cache)
  useEffect(() => {
    if (cache) return
    let alive = true
    void supabase.from('vertical_playbooks').select('config').eq('key', 'materiais').eq('enabled', true).maybeSingle().then(({ data }) => {
      const m = (data?.config as { materials?: MaterialsFicha } | null)?.materials
      cache = m ? { families: m.families ?? [], finishes: m.finishes ?? [], applications: m.applications ?? [] } : { families: [], finishes: [], applications: [] }
      if (alive) setF(cache)
    })
    return () => { alive = false }
  }, [])
  return f
}
