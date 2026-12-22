// @vitest-environment node
// Cada teste usa as migrações de verdade em um PostgreSQL dentro da memória, com a sessão de cada pessoa.
import { criarBanco, criarCenario, SENHA } from './apoio/banco'

type Cenario = Awaited<ReturnType<typeof criarCenario>>
let c: Cenario
beforeEach(async () => { c = await criarCenario() }, 60000)
afterEach(async () => { await c.db.close() })

const novo = (extra: Record<string, unknown>) => ({ acao: 'criar', nome: 'Pessoa Nova', email: 'nova@exemplo.com', senha: SENHA, cargo: '', lojas: [], ...extra })
const editar = (ator: string, id: string, perfil: string, todas: boolean, lojas: string[]) =>
  c.ler(ator, 'select public.editar_usuario($1, $2, $3, $4, $5, $6)', [id, 'Nome Editado', 'Cargo', perfil, todas, lojas])

describe('enxerga', () => {
  it('administrador: todas as empresas e lojas', async () => {
    expect(await c.nomesLojas(c.admin)).toEqual(['A1', 'A2', 'A3', 'B1'])
    expect(await c.ler(c.admin, 'select 1 from public.empresas')).toHaveLength(2)
  })
  it('gestor com todas as lojas: inclui a loja criada depois, sem ver outra empresa', async () => {
    await c.loja(c.admin, c.empresaA, 'A4')
    expect(await c.nomesLojas(c.gestorA)).toEqual(['A1', 'A2', 'A3', 'A4'])
  })
  it('gestor com lista: só as lojas ligadas', async () => {
    await c.loja(c.admin, c.empresaA, 'A4')
    expect(await c.nomesLojas(c.parcial)).toEqual(['A1'])
  })
  it('vendedor com 2 lojas: só as 2, mesmo pedindo outra pelo identificador', async () => {
    expect(await c.nomesLojas(c.vendedor)).toEqual(['A1', 'A2'])
    expect(await c.ler(c.vendedor, 'select * from public.lojas where id = any($1)', [[c.a3, c.b1]])).toEqual([])
  })
  it('uma empresa não lê nada da outra', async () => {
    for (const t of ['empresas where id', 'lojas where empresa_id', 'perfis_usuario where empresa_id', 'gestor_lojas where empresa_id', 'loja_vendedores where empresa_id'])
      for (const ator of [c.gestorB, c.vendedorB]) expect(await c.ler(ator, `select * from public.${t} = $1`, [c.empresaA])).toEqual([])
  })
  it('usuários: gestor vê os da empresa, gestor parcial vê só os vendedores das lojas dele, vendedor vê só a si', async () => {
    const nomes = async (id: string) => (await c.ler<{ nome: string }>(id, 'select nome from public.perfis_usuario order by nome')).map((u) => u.nome)
    expect(await nomes(c.gestorA)).toEqual(['Gestor A', 'Gestor parcial', 'Vendedor A', 'Vendedor A Dois'])
    expect(await nomes(c.parcial)).toEqual(['Gestor parcial', 'Vendedor A'])
    expect(await nomes(c.vendedor)).toEqual(['Vendedor A'])
  })
  it('auditoria: só o administrador', async () => {
    expect((await c.ler(c.admin, 'select 1 from public.auditoria')).length).toBeGreaterThan(0)
    for (const id of [c.gestorA, c.vendedor]) expect(await c.ler(id, 'select 1 from public.auditoria')).toEqual([])
  })
  it('quem não entrou, ou entrou sem cadastro, não lê nada', async () => {
    await expect(c.como('anon', null, 'select * from public.lojas')).rejects.toThrow(/permission denied/)
    const solto = (await c.servicos.criarLogin('solto@exemplo.com', SENHA)).data!.id
    for (const t of ['empresas', 'lojas', 'perfis_usuario', 'gestor_lojas', 'loja_vendedores', 'auditoria'])
      expect(await c.ler(solto, `select * from public.${t}`)).toEqual([])
  })
})

describe('criar empresa', () => {
  const pedido = { acao: 'criar_empresa', nome: 'Empresa C', gestorNome: 'Gestor C', email: 'gc@exemplo.com', senha: SENHA }
  it('administrador cria, com um gestor de todas as lojas', async () => {
    const r = await c.pedir(c.admin, pedido)
    expect(r.status).toBe(200)
    const [g] = await c.ler(c.admin, "select perfil, todas_lojas from public.perfis_usuario where email = 'gc@exemplo.com'")
    expect(g).toEqual({ perfil: 'gestor', todas_lojas: true })
  })
  it('gestor e vendedor não criam, e não sobra login', async () => {
    for (const ator of [c.gestorA, c.vendedor]) expect((await c.pedir(ator, pedido)).status).toBe(403)
    expect((await c.db.query("select 1 from auth.users where email = 'gc@exemplo.com'")).rows).toEqual([])
  })
})

describe('criar usuários', () => {
  it('administrador cria todos os perfis', async () => {
    expect((await c.pedir(c.admin, novo({ email: 'x1@exemplo.com', perfil: 'administrador', empresa: null }))).status).toBe(200)
    expect((await c.pedir(c.admin, novo({ email: 'x2@exemplo.com', perfil: 'gestor', empresa: c.empresaB, todas: true }))).status).toBe(200)
    expect((await c.pedir(c.admin, novo({ email: 'x3@exemplo.com', perfil: 'vendedor', empresa: c.empresaB }))).status).toBe(200)
  })
  it('gestor não cria administrador nem outro gestor', async () => {
    expect((await c.pedir(c.gestorA, novo({ perfil: 'administrador', empresa: null }))).status).toBe(403)
    expect((await c.pedir(c.gestorA, novo({ perfil: 'gestor', empresa: c.empresaA, todas: true }))).status).toBe(403)
  })
  it('gestor não cria em outra empresa nem em loja que não é dele', async () => {
    expect((await c.pedir(c.gestorA, novo({ perfil: 'vendedor', empresa: c.empresaB }))).status).toBe(403)
    expect((await c.pedir(c.gestorA, novo({ perfil: 'vendedor', empresa: c.empresaA, lojas: [c.b1] }))).status).toBe(403)
    expect((await c.pedir(c.parcial, novo({ perfil: 'vendedor', empresa: c.empresaA, lojas: [c.a2] }))).status).toBe(403)
    expect((await c.pedir(c.parcial, novo({ perfil: 'vendedor', empresa: c.empresaA, lojas: [c.a1] }))).status).toBe(200)
  })
  it('vendedor não cria ninguém', async () => {
    expect((await c.pedir(c.vendedor, novo({ perfil: 'vendedor', empresa: c.empresaA }))).status).toBe(403)
  })
  it('sem sessão, recusa', async () => {
    expect((await c.pedir(null, novo({ perfil: 'vendedor', empresa: c.empresaA }))).status).toBe(401)
    expect((await c.pedir('inventado', novo({ perfil: 'vendedor', empresa: c.empresaA }))).status).toBe(401)
  })
  it('recusa e-mail repetido e senha curta', async () => {
    expect((await c.pedir(c.admin, novo({ email: 'va@exemplo.com', perfil: 'vendedor', empresa: c.empresaA }))).status).toBe(409)
    expect((await c.pedir(c.admin, novo({ senha: '123', perfil: 'vendedor', empresa: c.empresaA }))).status).toBe(400)
  })
  it('se a gravação falhar, desfaz o login', async () => {
    const original = c.servicos.banco
    c.servicos.banco = (f, p) => (f === 'srv_registrar_usuario' ? Promise.resolve({ data: null, error: { message: 'falhou' } }) : original(f, p))
    expect((await c.pedir(c.admin, novo({ perfil: 'vendedor', empresa: c.empresaA }))).status).toBe(500)
    expect((await c.db.query("select 1 from auth.users where email = 'nova@exemplo.com'")).rows).toEqual([])
  })
})

describe('editar usuários', () => {
  it('ninguém altera a si mesmo', async () => {
    await expect(editar(c.gestorA, c.gestorA, 'gestor', true, [])).rejects.toThrow(/não pode editar/)
    await expect(editar(c.vendedor, c.vendedor, 'gestor', true, [])).rejects.toThrow(/não pode editar/)
    await expect(editar(c.admin, c.admin, 'administrador', false, [])).rejects.toThrow(/não pode editar/)
  })
  it('gestor não promove vendedor nem edita outro gestor', async () => {
    await expect(editar(c.gestorA, c.vendedor, 'gestor', true, [])).rejects.toThrow(/só gerencia vendedores/)
    await expect(editar(c.gestorA, c.parcial, 'gestor', true, [])).rejects.toThrow(/não pode editar/)
  })
  it('ninguém vira administrador pela edição', async () => {
    await expect(editar(c.admin, c.vendedor, 'administrador', false, [])).rejects.toThrow(/administrador/)
  })
  it('gestor parcial não mexe em vendedor que também atua fora das lojas dele', async () => {
    await expect(editar(c.parcial, c.vendedor, 'vendedor', false, [c.a1])).rejects.toThrow(/não pode editar/)
  })
  it('gestor troca as lojas do vendedor', async () => {
    await editar(c.gestorA, c.vendedor, 'vendedor', false, [c.a2, c.a3])
    expect(await c.nomesLojas(c.vendedor)).toEqual(['A2', 'A3'])
    expect(await c.nomesLojas(c.vendedor2)).toEqual([])
  })
  it('administrador promove vendedor a gestor e encerra o período dele nas lojas', async () => {
    await editar(c.admin, c.vendedor, 'gestor', false, [c.a3])
    expect(await c.nomesLojas(c.vendedor)).toEqual(['A3'])
    expect((await c.db.query('select 1 from public.loja_vendedores where vendedor_id = $1 and fim is null', [c.vendedor])).rows).toEqual([])
  })
  it('ninguém escreve direto nas tabelas', async () => {
    for (const id of [c.admin, c.gestorA, c.vendedor]) {
      await expect(c.ler(id, "update public.perfis_usuario set perfil = 'gestor'")).rejects.toThrow(/permission denied/)
      await expect(c.ler(id, "insert into public.lojas (empresa_id, nome) values ($1, 'Invasora')", [c.empresaA])).rejects.toThrow(/permission denied/)
      await expect(c.ler(id, 'delete from public.auditoria')).rejects.toThrow(/permission denied/)
    }
  })
  it('as funções do servidor não abrem para quem está no site', async () => {
    await expect(c.ler(c.vendedor, 'select public.srv_definir_ativo($1, $2, false)', [c.admin, c.gestorA])).rejects.toThrow(/permission denied/)
    await expect(c.ler(c.vendedor, 'select privado.definir_vendedor($1, $2, $3)', [c.admin, c.a3, c.vendedor])).rejects.toThrow(/permission denied/)
    await expect(c.como('anon', null, 'select public.criar_loja($1, $2)', [c.empresaA, 'X1'])).rejects.toThrow(/permission denied/)
  })
})

describe('lojas e troca de vendedor', () => {
  it('gestor cria loja só na própria empresa, vendedor não cria', async () => {
    await expect(c.loja(c.gestorA, c.empresaB, 'Fora')).rejects.toThrow(/não pode criar/)
    await expect(c.loja(c.vendedor, c.empresaA, 'Fora')).rejects.toThrow(/não pode criar/)
  })
  it('gestor parcial passa a ver a loja que criou', async () => {
    await c.loja(c.parcial, c.empresaA, 'A9')
    expect(await c.nomesLojas(c.parcial)).toEqual(['A1', 'A9'])
  })
  it('a troca passa a loja ao novo vendedor e guarda o período do anterior', async () => {
    await c.ler(c.gestorA, 'select public.trocar_vendedor($1, $2)', [c.a1, c.vendedor2])
    expect(await c.nomesLojas(c.vendedor)).toEqual(['A2'])
    expect(await c.nomesLojas(c.vendedor2)).toEqual(['A1', 'A3'])
    const h = await c.ler(c.gestorA, 'select vendedor_id, fim is null as atual from public.loja_vendedores where loja_id = $1 order by inicio', [c.a1])
    expect(h).toEqual([{ vendedor_id: c.vendedor, atual: false }, { vendedor_id: c.vendedor2, atual: true }])
  })
  it('recusa vendedor de outra empresa, loja fora do acesso e troca feita por vendedor', async () => {
    const trocar = (ator: string, l: string, v: string) => c.ler(ator, 'select public.trocar_vendedor($1, $2)', [l, v])
    await expect(trocar(c.admin, c.a1, c.vendedorB)).rejects.toThrow(/vendedor ativo desta empresa/)
    await expect(trocar(c.parcial, c.a2, c.vendedor)).rejects.toThrow(/não pode trocar/)
    await expect(trocar(c.vendedor, c.a1, c.vendedor)).rejects.toThrow(/não pode trocar/)
  })
  it('o banco impede dois responsáveis ao mesmo tempo e ligação entre empresas', async () => {
    const ligar = (l: string, v: string, e: string) => c.db.query('insert into public.loja_vendedores (loja_id, vendedor_id, empresa_id) values ($1, $2, $3)', [l, v, e])
    await expect(ligar(c.a1, c.vendedor2, c.empresaA)).rejects.toThrow(/loja_vendedores_um_ativo/)
    const b2 = await c.loja(c.admin, c.empresaB, 'B2')
    await expect(ligar(b2, c.vendedor, c.empresaA)).rejects.toThrow(/foreign key/)
  })
})

describe('desativar e senha', () => {
  it('desativar corta a leitura na hora, bloqueia o login e mantém o histórico', async () => {
    expect((await c.pedir(c.gestorA, { acao: 'definir_ativo', id: c.vendedor, ativo: false })).status).toBe(200)
    expect(await c.nomesLojas(c.vendedor)).toEqual([])
    expect(await c.ler(c.vendedor, 'select 1 from public.empresas')).toEqual([])
    expect(c.logins.get(c.vendedor)!.bloqueado).toBe(true)
    expect(await c.ler(c.gestorA, 'select 1 from public.loja_vendedores where vendedor_id = $1', [c.vendedor])).toHaveLength(2)
    await c.pedir(c.gestorA, { acao: 'definir_ativo', id: c.vendedor, ativo: true })
    expect(await c.nomesLojas(c.vendedor)).toEqual(['A1', 'A2'])
  })
  it('gestor desativado não cria nem troca mais nada', async () => {
    await c.pedir(c.admin, { acao: 'definir_ativo', id: c.gestorA, ativo: false })
    expect((await c.pedir(c.gestorA, novo({ perfil: 'vendedor', empresa: c.empresaA }))).status).toBe(403)
    await expect(c.loja(c.gestorA, c.empresaA, 'A5')).rejects.toThrow(/não está ativo/)
  })
  it('senha e situação seguem quem pode gerir quem', async () => {
    const senha = (ator: string, id: string) => c.pedir(ator, { acao: 'redefinir_senha', id, senha: 'outra-senha-boa' }).then((r) => r.status)
    expect(await senha(c.gestorA, c.vendedor)).toBe(200)
    expect(c.logins.get(c.vendedor)!.senha).toBe('outra-senha-boa')
    for (const [ator, alvo] of [[c.gestorA, c.admin], [c.gestorA, c.parcial], [c.gestorA, c.vendedorB], [c.vendedor, c.gestorA], [c.vendedor, c.vendedor2], [c.admin, c.admin]] as const) {
      expect(await senha(ator, alvo)).toBe(403)
      expect((await c.pedir(ator, { acao: 'definir_ativo', id: alvo, ativo: false })).status).toBe(403)
    }
  })
})

describe('primeiro administrador', () => {
  it('só promove o e-mail autorizado, criado pelo painel, e uma única vez', async () => {
    const b = await criarBanco()
    const criar = (email: string, porInternet: boolean) =>
      b.db.query('insert into auth.users (email, email_confirmed_at, confirmation_sent_at) values ($1, now(), $2)', [email, porInternet ? new Date() : null])
    const admins = async () => (await b.db.query('select email from public.perfis_usuario')).rows
    await b.db.query("insert into privado.primeiro_administrador values ('dono@exemplo.com')")
    await criar('outro@exemplo.com', false)
    await criar('dono@exemplo.com', true)
    expect(await admins()).toEqual([])
    await b.db.query("delete from auth.users where email = 'dono@exemplo.com'")
    await criar('dono@exemplo.com', false)
    expect(await admins()).toEqual([{ email: 'dono@exemplo.com' }])
    expect((await b.db.query('select * from privado.primeiro_administrador')).rows).toEqual([])
    await b.db.close()
  }, 60000)
})
