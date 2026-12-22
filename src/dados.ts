import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL } from './configuracao'
import type { Perfil } from './navegacao'

export interface Empresa { id: string; nome: string }
export interface Usuario {
  id: string
  empresa_id: string | null
  nome: string
  email: string
  perfil: Perfil
  cargo: string
  todas_lojas: boolean
  ativo: boolean
  ultimo_acesso: string | null
}
export interface LojaBanco { id: string; empresa_id: string; nome: string }
export interface VinculoGestor { gestor_id: string; loja_id: string }
export interface VinculoVendedor { id: string; loja_id: string; vendedor_id: string; inicio: string; fim: string | null }
export interface Dados {
  empresas: Empresa[]
  usuarios: Usuario[]
  lojas: LojaBanco[]
  gestorLojas: VinculoGestor[]
  vendedores: VinculoVendedor[]
}

export interface NovoUsuario {
  nome: string
  email: string
  senha: string
  cargo: string
  perfil: Perfil
  empresa: string | null
  todas: boolean
  lojas: string[]
}
export type EdicaoUsuario = Pick<NovoUsuario, 'nome' | 'cargo' | 'perfil' | 'todas' | 'lojas'>

/** Tudo que as telas pedem ao servidor. Nos testes, é trocado por uma versão ligada a um banco local. */
export interface Api {
  observarSessao(aviso: (usuario: string | null) => void): () => void
  entrar(email: string, senha: string): Promise<void>
  sair(): Promise<void>
  trocarMinhaSenha(senha: string): Promise<void>
  registrarAcesso(): Promise<void>
  carregar(): Promise<Dados>
  criarUsuario(u: NovoUsuario): Promise<string | undefined>
  editarUsuario(id: string, e: EdicaoUsuario): Promise<void>
  redefinirSenha(id: string, senha: string): Promise<void>
  definirAtivo(id: string, ativo: boolean): Promise<string | undefined>
  criarEmpresa(e: { nome: string; gestorNome: string; email: string; senha: string }): Promise<void>
  criarLoja(empresa: string, nome: string): Promise<void>
  trocarVendedor(loja: string, vendedor: string | null): Promise<void>
}

const SEM_REDE = 'Sem resposta do servidor. Confira a internet e tente de novo.'

function mensagem(e: { message: string; code?: string }): string {
  if (e.code === '42501' && !/permission denied/.test(e.message)) return e.message
  if (e.code === '22023') return e.message
  if (e.code === '23505') return 'Já existe um cadastro com este nome.'
  if (e.code === '23514') return 'Confira o tamanho dos textos preenchidos.'
  if (/fetch/i.test(e.message)) return SEM_REDE
  return 'Não foi possível concluir. Tente de novo.'
}

function mensagemLogin(e: { message: string; code?: string; status?: number }): string {
  if (e.code === 'invalid_credentials') return 'E-mail ou senha incorretos.'
  if (e.code === 'user_banned') return 'Seu acesso foi desativado. Fale com o administrador ou o gestor da sua empresa.'
  if (e.status === 429) return 'Muitas tentativas. Espere alguns minutos e tente de novo.'
  if (e.code === 'same_password') return 'A senha nova precisa ser diferente da atual.'
  if (e.code === 'weak_password') return 'Escolha uma senha mais forte.'
  return /fetch/i.test(e.message) ? SEM_REDE : 'Não foi possível concluir. Tente de novo.'
}

const TAMANHO_PAGINA = 1000

export function criarApi(db: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA)): Api {
  const rpc = async (nome: string, p?: Record<string, unknown>) => {
    const { error } = await db.rpc(nome, p)
    if (error) throw new Error(mensagem(error))
  }
  /** Lê a tabela inteira que a pessoa pode ver, em páginas, porque o servidor limita cada resposta. */
  const ler = async <T>(tabela: string, colunas: string, ordem: readonly string[]): Promise<T[]> => {
    const linhas: T[] = []
    for (;;) {
      let q = db.from(tabela).select(colunas)
      for (const o of ordem) q = q.order(o)
      const { data, error } = await q.range(linhas.length, linhas.length + TAMANHO_PAGINA - 1)
      if (error) throw new Error(mensagem(error))
      linhas.push(...(data as T[]))
      if (data.length < TAMANHO_PAGINA) return linhas
    }
  }
  const servidor = async (corpo: Record<string, unknown>) => {
    const { data, error } = await db.functions.invoke('usuarios', { body: corpo })
    if (!error) return data as { id?: string; aviso?: string }
    const resposta = (error as { context?: unknown }).context
    const lido = resposta instanceof Response ? await resposta.json().catch(() => null) : null
    throw new Error(typeof lido?.erro === 'string' ? lido.erro : SEM_REDE)
  }

  return {
    observarSessao(aviso) {
      const { data } = db.auth.onAuthStateChange((_evento, sessao) => aviso(sessao?.user.id ?? null))
      return () => data.subscription.unsubscribe()
    },
    async entrar(email, senha) {
      const { error } = await db.auth.signInWithPassword({ email: email.trim(), password: senha })
      if (error) throw new Error(mensagemLogin(error))
    },
    async sair() {
      await db.auth.signOut({ scope: 'local' })
    },
    async trocarMinhaSenha(senha) {
      const { error } = await db.auth.updateUser({ password: senha })
      if (error) throw new Error(mensagemLogin(error))
    },
    registrarAcesso: () => rpc('registrar_acesso'),
    async carregar() {
      const [empresas, usuarios, lojas, gestorLojas, vendedores] = await Promise.all([
        ler<Empresa>('empresas', 'id, nome', ['nome']),
        ler<Usuario>('perfis_usuario', 'id, empresa_id, nome, email, perfil, cargo, todas_lojas, ativo, ultimo_acesso', ['nome', 'id']),
        ler<LojaBanco>('lojas', 'id, empresa_id, nome', ['nome', 'id']),
        ler<VinculoGestor>('gestor_lojas', 'gestor_id, loja_id', ['gestor_id', 'loja_id']),
        ler<VinculoVendedor>('loja_vendedores', 'id, loja_id, vendedor_id, inicio, fim', ['inicio', 'id']),
      ])
      return { empresas, usuarios, lojas, gestorLojas, vendedores }
    },
    criarUsuario: async (u) => (await servidor({ acao: 'criar', ...u })).id,
    editarUsuario: (id, e) => rpc('editar_usuario', { p_id: id, p_nome: e.nome, p_cargo: e.cargo, p_perfil: e.perfil, p_todas: e.todas, p_lojas: e.lojas }),
    async redefinirSenha(id, senha) {
      await servidor({ acao: 'redefinir_senha', id, senha })
    },
    definirAtivo: async (id, ativo) => (await servidor({ acao: 'definir_ativo', id, ativo })).aviso,
    async criarEmpresa(e) {
      await servidor({ acao: 'criar_empresa', ...e })
    },
    criarLoja: (empresa, nome) => rpc('criar_loja', { p_empresa: empresa, p_nome: nome }),
    trocarVendedor: (loja, vendedor) => rpc('trocar_vendedor', { p_loja: loja, p_vendedor: vendedor }),
  }
}
