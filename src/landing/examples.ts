// Exemplo real da landing (dono, 30/11): o tour de exemplo já aprovado (ficha imoveis_rio, config.tour.examples.tour —
// tour da Tespon liberado pelo dono como exemplo, B2 de 19–20/11). A landing não lê o banco: a URL fica aqui.
const BASE = 'https://miwcxakzyforbahpnpst.supabase.co/storage/v1/object/public'
export const EXAMPLE_TOUR = {
  video: `${BASE}/videos/plan/f8f602ee-4089-4536-b2ff-2a11d759c80a/9d8805f4-9660-430f-abd3-20f504e3c1bf.mp4`,
  poster: `${BASE}/post-images/renders/f8f602ee-4089-4536-b2ff-2a11d759c80a/catalog-c4614a0b-9cfa-43b1-bd76-9630a9556b81.jpg`,
}
export const L_ORANGE = '#FF6D29'
export const L_BG = '#0E0B0A'
export const L_D = "'Bricolage Grotesque', system-ui, sans-serif"

/** Respeita "reduzir movimento": o vídeo fica parado no poster. */
export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
