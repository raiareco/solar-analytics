import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { atender, type Servicos } from '../../../supabase/functions/usuarios/regras'

/** Imita o ponto de partida de um projeto do Supabase, inclusive as permissões amplas que ele dá por padrão. */
const base = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; grant usage on schema auth, public to anon, authenticated, service_role;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, email_confirmed_at timestamptz, confirmation_sent_at timestamptz, invited_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`

export async function criarBanco() {
  const db = new PGlite()
  await db.exec(base)
  for (const f of readdirSync('supabase/migrations').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'))

  const como = <T = Record<string, unknown>>(papel: 'anon' | 'authenticated' | 'service_role', id: string | null, sql: string, p: unknown[] = []) =>
    db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [id ?? ''])
      await tx.exec(`set local role ${papel}`)
      return (await tx.query<T>(sql, p)).rows
    })

  const logins = new Map<string, { senha: string; bloqueado: boolean }>()
  const servicos: Servicos = {
    identificar: async (token) => (logins.has(token) ? token : null),
    async banco(funcao, parametros) {
      const nomes = Object.keys(parametros)
      try {
        const r = await como('service_role', null, `select public.${funcao}(${nomes.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as r`, Object.values(parametros))
        return { data: r[0]?.r, error: null }
      } catch (e) {
        const { message, code } = e as { message: string; code?: string }
        return { data: null, error: { message, code } }
      }
    },
    async criarLogin(email, senha) {
      const existe = await db.query('select 1 from auth.users where email = $1', [email])
      if (existe.rows.length) return { data: null, error: { message: 'existe', code: 'email_exists' } }
      const { rows } = await db.query<{ id: string }>('insert into auth.users (email, email_confirmed_at) values ($1, now()) returning id', [email])
      logins.set(rows[0]!.id, { senha, bloqueado: false })
      return { data: rows[0]!, error: null }
    },
    async apagarLogin(id) {
      await db.query('delete from auth.users where id = $1', [id])
      logins.delete(id)
      return { data: null, error: null }
    },
    async trocarSenha(id, senha) {
      logins.get(id)!.senha = senha
      return { data: null, error: null }
    },
    async bloquearLogin(id, bloqueado) {
      logins.get(id)!.bloqueado = bloqueado
      return { data: null, error: null }
    },
  }
  /** Consulta com a sessão de uma pessoa, passando pela RLS. */
  const ler = <T = Record<string, unknown>>(id: string | null, sql: string, p?: unknown[]) => como<T>('authenticated', id, sql, p)
  const pedir = (id: string | null, corpo: unknown) => atender(id && `Bearer ${id}`, corpo, servicos)
  return { db, como, ler, pedir, logins, servicos }
}

export type Banco = Awaited<ReturnType<typeof criarBanco>>
export const SENHA = 'senha-de-teste'

/** Duas empresas, com gestor geral, gestor de uma loja e vendedores. */
export async function criarCenario() {
  const b = await criarBanco()
  await b.db.query("insert into privado.primeiro_administrador values ('admin@exemplo.com')")
  const admin = (await b.servicos.criarLogin('admin@exemplo.com', SENHA)).data!.id
  const ok = async (ator: string, corpo: Record<string, unknown>) => {
    const r = await b.pedir(ator, { senha: SENHA, lojas: [], ...corpo })
    if (!r.corpo.ok) throw new Error(r.corpo.erro)
    return r.corpo.id!
  }
  const gestorA = await ok(admin, { acao: 'criar_empresa', nome: 'Empresa A', gestorNome: 'Gestor A', email: 'ga@exemplo.com' })
  const gestorB = await ok(admin, { acao: 'criar_empresa', nome: 'Empresa B', gestorNome: 'Gestor B', email: 'gb@exemplo.com' })
  const empresa = async (g: string) => (await b.ler<{ id: string }>(g, 'select id from public.empresas'))[0]!.id
  const empresaA = await empresa(gestorA)
  const empresaB = await empresa(gestorB)
  const loja = async (ator: string, e: string, nome: string) => (await b.ler<{ id: string }>(ator, 'select public.criar_loja($1, $2) as id', [e, nome]))[0]!.id
  const a1 = await loja(gestorA, empresaA, 'A1')
  const a2 = await loja(gestorA, empresaA, 'A2')
  const a3 = await loja(gestorA, empresaA, 'A3')
  const b1 = await loja(gestorB, empresaB, 'B1')
  const parcial = await ok(admin, { acao: 'criar', nome: 'Gestor parcial', email: 'gp@exemplo.com', perfil: 'gestor', empresa: empresaA, lojas: [a1] })
  const vendedor = await ok(gestorA, { acao: 'criar', nome: 'Vendedor A', email: 'va@exemplo.com', perfil: 'vendedor', empresa: empresaA, lojas: [a1, a2] })
  const vendedor2 = await ok(gestorA, { acao: 'criar', nome: 'Vendedor A Dois', email: 'va2@exemplo.com', perfil: 'vendedor', empresa: empresaA, lojas: [a3] })
  const vendedorB = await ok(gestorB, { acao: 'criar', nome: 'Vendedor B', email: 'vb@exemplo.com', perfil: 'vendedor', empresa: empresaB, lojas: [b1] })
  const nomesLojas = async (id: string) => (await b.ler<{ nome: string }>(id, 'select nome from public.lojas order by nome')).map((l) => l.nome)
  return { ...b, admin, gestorA, gestorB, parcial, vendedor, vendedor2, vendedorB, empresaA, empresaB, a1, a2, a3, b1, loja, nomesLojas }
}
