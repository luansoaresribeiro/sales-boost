// Portas de entrada das funções (revisão de segurança, dono 28/11). Um lugar só para:
//  - senha interna que FECHA quando a variável do servidor falta (antes: "se não tem senha configurada, entra qualquer um");
//  - assinatura da Meta (WhatsApp e Instagram) sobre o corpo cru;
//  - teto global por hora do diagnóstico grátis.
// Teste: scripts/test-security-gates.mjs.

/** Senha interna: só passa se a variável existe E bate. Variável vazia = ninguém entra. */
export function secretMatches(expected: string | null | undefined, given: unknown): boolean {
  const e = (expected ?? '').trim()
  if (!e || typeof given !== 'string' || given.length !== e.length) return false
  let diff = 0
  for (let i = 0; i < e.length; i++) diff |= e.charCodeAt(i) ^ given.charCodeAt(i)
  return diff === 0
}

/** HMAC-SHA256 do corpo com o segredo do app (cabeçalho x-hub-signature-256). Aceita qualquer um dos segredos dados. */
export async function verifyMetaSignature(raw: string, header: string | null, secrets: string[]): Promise<boolean> {
  const sig = (header ?? '').trim().toLowerCase()
  if (!sig.startsWith('sha256=')) return false
  const enc = new TextEncoder()
  for (const secret of secrets.map(s => (s ?? '').trim()).filter(Boolean)) {
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(raw)))
    const hex = 'sha256=' + Array.from(mac, b => b.toString(16).padStart(2, '0')).join('')
    if (secretMatches(hex, sig)) return true
  }
  return false
}

/** Segredos do app da Meta em uso (Instagram Login e app da Meta têm segredos próprios). */
export function metaAppSecrets(env: (n: string) => string | undefined): string[] {
  return ['INSTAGRAM_APP_SECRET', 'META_APP_SECRET', 'FACEBOOK_APP_SECRET'].map(n => (env(n) ?? '').trim()).filter(Boolean)
}

/** Diagnóstico grátis: no máximo N por hora no total (o maior pico real em 90 dias foi 8/h). */
export const DIAGNOSIS_MAX_PER_HOUR = 30
export function overHourlyCap(countLastHour: number | null | undefined, cap = DIAGNOSIS_MAX_PER_HOUR): boolean {
  return (countLastHour ?? 0) >= cap
}
