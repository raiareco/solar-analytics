// Lógica da função "usuarios", sem depender do Deno, para poder ser testada.
// A permissão é decidida pelo banco. Aqui só se cria, altera e bloqueia o login.

export interface Resultado<T = unknown> {
  data: T | null
  error: { message: string; code?: string } | null
}

export interface Servicos {
  /** Devolve o id da pessoa dona da sessão, ou null se a sessão não valer. */
  identificar(token: string): Promise<string | null>
  /** Chama uma função do banco com a chave de serviço. */
  banco(funcao: string, parametros: Record<string, unknown>): Promise<Resultado>
  criarLogin(email: string, senha: string): Promise<Resultado<{ id: string }>>
  apagarLogin(id: string): Promise<Resultado>
  trocarSenha(id: string, senha: string): Promise<Resultado>
  bloquearLogin(id: string, bloquear: boolean): Promise<Resultado>
}

export interface Resposta {
  status: number
  corpo: { ok: true; id?: string; aviso?: string } | { ok: false; erro: string }
}

export const TAMANHO_MINIMO_SENHA = 10

class Falha extends Error {
  constructor(public status: number, mensagem: string) {
    super(mensagem)
  }
}

const texto = (v: unknown, campo: string, max: number, opcional = false): string => {
  const t = typeof v === 'string' ? v.trim() : ''
  if (t.length > max || (!opcional && t.length < 2)) throw new Falha(400, `Confira o campo ${campo}.`)
  return t
}
const uuid = (v: unknown, campo: string): string => {
  if (typeof v !== 'string' || !/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v)) throw new Falha(400, `Confira o campo ${campo}.`)
  return v
}
const email = (v: unknown): string => {
  const e = texto(v, 'e-mail', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Falha(400, 'Digite um e-mail válido.')
  return e
}
const senha = (v: unknown): string => {
  if (typeof v !== 'string' || v.length < TAMANHO_MINIMO_SENHA) throw new Falha(400, `A senha precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`)
  if (new TextEncoder().encode(v).length > 72) throw new Falha(400, 'A senha pode ter no máximo 72 caracteres.')
  return v
}

function conferir(r: Resultado) {
  if (!r.error) return
  // 42501 e 22023 são as recusas escritas por nós no banco, já em linguagem simples.
  if (r.error.code === '42501') throw new Falha(403, r.error.message)
  if (r.error.code === '22023') throw new Falha(400, r.error.message)
  if (r.error.code === '23505') throw new Falha(409, 'Já existe um cadastro com estes dados.')
  throw new Falha(500, 'Não foi possível salvar. Tente de novo.')
}

/** Cria o login e grava no banco. Se a gravação falhar, desfaz o login para não sobrar conta solta. */
async function comLogin(s: Servicos, mail: string, chave: string, gravar: (id: string) => Promise<Resultado>): Promise<string> {
  const novo = await s.criarLogin(mail, chave)
  if (novo.error || !novo.data) {
    if (novo.error?.code === 'email_exists') throw new Falha(409, 'Este e-mail já tem acesso ao sistema.')
    if (novo.error?.code === 'weak_password') throw new Falha(400, 'Escolha uma senha mais forte.')
    throw new Falha(500, 'Não foi possível criar o acesso. Tente de novo.')
  }
  const { id } = novo.data
  try {
    conferir(await gravar(id))
  } catch (e) {
    await s.apagarLogin(id)
    throw e
  }
  return id
}

async function executar(ator: string, c: Record<string, unknown>, s: Servicos): Promise<{ id?: string; aviso?: string }> {
  switch (c.acao) {
    case 'criar': {
      const dados = { nome: texto(c.nome, 'nome', 80), email: email(c.email), cargo: texto(c.cargo, 'cargo', 60, true), senha: senha(c.senha) }
      if (c.perfil !== 'administrador' && c.perfil !== 'gestor' && c.perfil !== 'vendedor') throw new Falha(400, 'Escolha o perfil.')
      if (!Array.isArray(c.lojas) || c.lojas.length > 500) throw new Falha(400, 'Confira as lojas.')
      const acesso = {
        p_ator: ator,
        p_perfil: c.perfil,
        p_empresa: c.empresa == null ? null : uuid(c.empresa, 'empresa'),
        p_todas: c.todas === true,
        p_lojas: c.lojas.map((l) => uuid(l, 'lojas')),
      }
      conferir(await s.banco('srv_validar_usuario', acesso))
      const id = await comLogin(s, dados.email, dados.senha, (novo) =>
        s.banco('srv_registrar_usuario', { ...acesso, p_id: novo, p_nome: dados.nome, p_email: dados.email, p_cargo: dados.cargo }))
      return { id }
    }
    case 'criar_empresa': {
      const nome = texto(c.nome, 'nome da empresa', 80)
      const gestor = { nome: texto(c.gestorNome, 'nome do gestor', 80), email: email(c.email), senha: senha(c.senha) }
      conferir(await s.banco('srv_validar_empresa', { p_ator: ator, p_nome: nome }))
      const id = await comLogin(s, gestor.email, gestor.senha, (novo) =>
        s.banco('srv_criar_empresa', { p_ator: ator, p_nome: nome, p_gestor: novo, p_gestor_nome: gestor.nome, p_gestor_email: gestor.email }))
      return { id }
    }
    case 'redefinir_senha': {
      const alvo = uuid(c.id, 'usuário')
      const nova = senha(c.senha)
      conferir(await s.banco('srv_autorizar_gestao', { p_ator: ator, p_alvo: alvo, p_acao: 'redefinir_senha' }))
      const r = await s.trocarSenha(alvo, nova)
      if (r.error) throw new Falha(r.error.code === 'weak_password' ? 400 : 500, r.error.code === 'weak_password' ? 'Escolha uma senha mais forte.' : 'Não foi possível trocar a senha. Tente de novo.')
      return { id: alvo }
    }
    case 'definir_ativo': {
      const alvo = uuid(c.id, 'usuário')
      if (typeof c.ativo !== 'boolean') throw new Falha(400, 'Confira a situação.')
      // O banco vem primeiro: a partir daqui a RLS já não entrega nada a quem foi desativado.
      conferir(await s.banco('srv_definir_ativo', { p_ator: ator, p_alvo: alvo, p_ativo: c.ativo }))
      const r = await s.bloquearLogin(alvo, !c.ativo)
      if (!r.error) return { id: alvo }
      return { id: alvo, aviso: c.ativo ? 'A pessoa foi reativada, mas o login ainda está bloqueado. Tente de novo.' : 'O acesso aos dados foi cortado, mas o bloqueio do login falhou. Tente de novo.' }
    }
    default:
      throw new Falha(400, 'Pedido desconhecido.')
  }
}

export async function atender(autorizacao: string | null, corpo: unknown, s: Servicos): Promise<Resposta> {
  try {
    const token = /^Bearer (.+)$/i.exec(autorizacao ?? '')?.[1]
    const ator = token ? await s.identificar(token) : null
    if (!ator) throw new Falha(401, 'Entre de novo no sistema.')
    if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) throw new Falha(400, 'Pedido inválido.')
    return { status: 200, corpo: { ok: true, ...(await executar(ator, corpo as Record<string, unknown>, s)) } }
  } catch (e) {
    if (e instanceof Falha) return { status: e.status, corpo: { ok: false, erro: e.message } }
    return { status: 500, corpo: { ok: false, erro: 'Algo deu errado. Tente de novo.' } }
  }
}
