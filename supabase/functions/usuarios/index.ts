// Cria logins, troca senhas e bloqueia acessos. É a única parte da etapa 2 que usa a chave de serviço.
// verify_jwt fica desligado porque a sessão é conferida em "identificar", como a documentação do Supabase orienta.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { atender, type Servicos } from './regras.ts'

const novas = Deno.env.get('SUPABASE_SECRET_KEYS')
const chave = (novas && JSON.parse(novas)['default']) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const supabase = createClient(Deno.env.get('SUPABASE_URL')!, chave, { auth: { persistSession: false, autoRefreshToken: false } })
const admin = supabase.auth.admin

const servicos: Servicos = {
  async identificar(token) {
    const { data } = await supabase.auth.getUser(token)
    return data.user?.id ?? null
  },
  async banco(funcao, parametros) {
    const { data, error } = await supabase.rpc(funcao, parametros)
    return { data, error }
  },
  async criarLogin(email, password) {
    const { data, error } = await admin.createUser({ email, password, email_confirm: true })
    return { data: data.user ? { id: data.user.id } : null, error }
  },
  apagarLogin: (id) => admin.deleteUser(id),
  trocarSenha: (id, password) => admin.updateUserById(id, { password }),
  bloquearLogin: (id, bloquear) => admin.updateUserById(id, { ban_duration: bloquear ? '876000h' : 'none' }),
}

const cabecalhos = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cabecalhos })
  if (req.method !== 'POST') return new Response(JSON.stringify({ ok: false, erro: 'Método não aceito.' }), { status: 405, headers: cabecalhos })
  const { status, corpo } = await atender(req.headers.get('Authorization'), await req.json().catch(() => null), servicos)
  return new Response(JSON.stringify(corpo), { status, headers: cabecalhos })
})
