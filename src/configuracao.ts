// Estes dois valores são públicos por natureza: todo site que usa o Supabase os envia ao navegador.
// Eles não dão acesso a dados. Quem protege os dados é a RLS, no banco.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://qbemracjoxaqhzsiejdb.supabase.co'
export const SUPABASE_CHAVE_PUBLICA = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_b2bgSyGQZe2P9oK12KgWdA_kBOYzXPR'
