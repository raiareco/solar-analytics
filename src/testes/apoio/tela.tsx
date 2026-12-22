import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../../App'
import type { Api, Dados } from '../../dados'
import { ProvedorSessao } from '../../sessao'
import type { Banco } from './banco'

/** Liga as telas ao banco local, passando pela mesma RLS e pelas mesmas regras do servidor. */
export function apiLocal(b: Banco, inicial: string | null) {
  let quem = inicial
  let avisar: (u: string | null) => void = () => undefined
  const ler = async <T,>(sql: string, p?: unknown[]) => (await b.ler<T>(quem, sql, p)) as T[]
  const servidor = async (corpo: Record<string, unknown>) => {
    const r = await b.pedir(quem, corpo)
    if (!r.corpo.ok) throw new Error(r.corpo.erro)
    return r.corpo
  }
  const api: Api = {
    observarSessao(f) { avisar = f; f(quem); return () => undefined },
    async entrar(email, senha) {
      const { rows } = await b.db.query<{ id: string }>('select id from auth.users where email = $1', [email])
      const login = b.logins.get(rows[0]?.id ?? '')
      if (login?.senha !== senha) throw new Error('E-mail ou senha incorretos.')
      if (login.bloqueado) throw new Error('Seu acesso foi desativado.')
      avisar((quem = rows[0]!.id))
    },
    async sair() { avisar((quem = null)) },
    async trocarMinhaSenha(senha) { b.logins.get(quem!)!.senha = senha },
    async registrarAcesso() { await ler('select public.registrar_acesso()') },
    async carregar() {
      return {
        empresas: await ler('select id, nome from public.empresas order by nome'),
        usuarios: await ler('select * from public.perfis_usuario order by nome'),
        lojas: await ler('select id, empresa_id, nome from public.lojas order by nome'),
        gestorLojas: await ler('select gestor_id, loja_id from public.gestor_lojas'),
        vendedores: await ler('select id, loja_id, vendedor_id, inicio, fim from public.loja_vendedores order by inicio'),
      } as Dados
    },
    criarUsuario: async (u) => (await servidor({ acao: 'criar', ...u })).id,
    async editarUsuario(id, e) { await ler('select public.editar_usuario($1,$2,$3,$4,$5,$6)', [id, e.nome, e.cargo, e.perfil, e.todas, e.lojas]) },
    async redefinirSenha(id, senha) { await servidor({ acao: 'redefinir_senha', id, senha }) },
    definirAtivo: async (id, ativo) => (await servidor({ acao: 'definir_ativo', id, ativo })).aviso,
    async criarEmpresa(e) { await servidor({ acao: 'criar_empresa', ...e }) },
    async criarLoja(empresa, nome) { await ler('select public.criar_loja($1,$2)', [empresa, nome]) },
    async trocarVendedor(loja, vendedor) { await ler('select public.trocar_vendedor($1,$2)', [loja, vendedor]) },
  }
  return api
}

export const abrir = (api: Api, rota = '/') =>
  render(<MemoryRouter initialEntries={[rota]}><ProvedorSessao api={api}><App /></ProvedorSessao></MemoryRouter>)
