import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AnelNota } from '../componentes/AnelNota'
import { gerarSenha } from '../componentes/CampoSenha'
import { SeletorLoja, type Loja } from '../componentes/SeletorLoja'
import { itensMenu, menuDoPerfil } from '../navegacao'
import { criarCenario, SENHA } from './apoio/banco'
import { abrir, apiLocal } from './apoio/tela'

beforeAll(() => { window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo })
afterEach(() => { cleanup(); localStorage.clear() })

describe('menu por perfil', () => {
  const nomes = (p: Parameters<typeof menuDoPerfil>[0]) => menuDoPerfil(p).map((i) => i.rotulo)
  it('administrador vê tudo', () => expect(nomes('administrador')).toHaveLength(itensMenu.length))
  it('gestor não vê Empresas', () => expect(nomes('gestor')).toEqual(nomes('administrador').filter((n) => n !== 'Empresas')))
  it('vendedor não vê a administração', () => expect(nomes('vendedor')).toHaveLength(7))
})

describe('telas ligadas ao banco', () => {
  let c: Awaited<ReturnType<typeof criarCenario>>
  beforeAll(async () => { c = await criarCenario() }, 60000)
  afterAll(() => c.db.close())
  const titulo = (nome: string) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 5000 })
  const usuario = userEvent.setup()

  it('sem entrar, qualquer endereço leva ao login', async () => {
    abrir(apiLocal(c, null), '/usuarios')
    await titulo('Entrar')
    await usuario.type(screen.getByLabelText('E-mail'), 'va@exemplo.com')
    await usuario.type(screen.getByLabelText('Senha'), 'errada')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect((await screen.findByRole('alert')).textContent).toBe('E-mail ou senha incorretos.')
    await usuario.clear(screen.getByLabelText('Senha'))
    await usuario.type(screen.getByLabelText('Senha'), SENHA)
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    await titulo('Dashboard')
    await usuario.click(screen.getByRole('button', { name: 'Sair' }))
    await titulo('Entrar')
  })

  it.each(itensMenu.map((i) => [i.rotulo, i.caminho]))('administrador abre %s', async (rotulo, caminho) => {
    abrir(apiLocal(c, c.admin), caminho)
    await titulo(rotulo)
    const menu = screen.getByRole('navigation', { name: 'Principal' })
    expect(within(menu).getByRole('link', { name: rotulo }).getAttribute('aria-current')).toBe('page')
  })

  it('vendedor não abre telas de gestão pelo endereço e vê só as lojas dele', async () => {
    for (const rota of ['/usuarios', '/usuarios/novo', '/empresas', '/configuracoes', '/disparos/novo']) {
      abrir(apiLocal(c, c.vendedor), rota)
      await titulo('Sem permissão')
      cleanup()
    }
    abrir(apiLocal(c, c.vendedor), '/dashboard')
    await usuario.click(await screen.findByRole('button', { name: /Trocar de loja/ }))
    const lojas = within(screen.getByRole('group', { name: 'Lojas' })).getAllByRole('button').map((b) => b.querySelector('strong')!.textContent)
    expect(lojas).toEqual(['Todas as lojas', 'A1', 'A2'])
  })

  it('administrador cria empresa e o gestor já entra', async () => {
    const api = apiLocal(c, c.admin)
    abrir(api, '/empresas')
    await titulo('Empresas')
    await usuario.type(screen.getByLabelText('Nome da empresa'), 'Empresa Nova')
    await usuario.type(screen.getByLabelText('Nome do gestor'), 'Gestora Nova')
    await usuario.type(screen.getByLabelText('E-mail do gestor'), 'gn@exemplo.com')
    await usuario.type(screen.getByLabelText(/^Senha/), SENHA)
    await usuario.click(screen.getByRole('button', { name: 'Criar empresa e gestor' }))
    await screen.findByText(/Empresa Nova criada/)
    cleanup()
    const outra = apiLocal(c, null)
    await outra.entrar('gn@exemplo.com', SENHA)
    abrir(outra, '/usuarios')
    await titulo('Usuários')
    expect(screen.queryByText('Vendedor A')).toBeNull()
  })

  it('gestor cria vendedor, e a tela avisa que a loja troca de responsável', async () => {
    abrir(apiLocal(c, c.gestorA), '/usuarios/novo')
    await titulo('Novo usuário')
    expect(screen.queryByRole('radio', { name: /Gestor/ })).toBeNull()
    await usuario.type(screen.getByLabelText('Nome'), 'Paula')
    await usuario.type(screen.getByLabelText('E-mail'), 'paula@exemplo.com')
    await usuario.click(screen.getByRole('button', { name: 'Gerar senha' }))
    await usuario.click(screen.getByRole('checkbox', { name: /A3/ }))
    screen.getByText(/já tem vendedor e passa para Paula/)
    await usuario.click(screen.getByRole('button', { name: 'Criar usuário' }))
    await screen.findByText(/Paula já pode entrar/)
    expect(await c.nomesLojas(c.vendedor2)).toEqual([])
  })

  it('gestor cria loja, troca o vendedor e vê o histórico', async () => {
    abrir(apiLocal(c, c.gestorA), '/configuracoes')
    await titulo('Configurações')
    expect(screen.queryByText('Modelo de IA')).toBeNull()
    await usuario.type(screen.getByLabelText('Nova loja'), 'Loja Tela')
    await usuario.click(screen.getByRole('button', { name: 'Criar loja' }))
    await usuario.click(await screen.findByRole('button', { name: 'Trocar vendedor da loja Loja Tela' }))
    await usuario.selectOptions(screen.getByLabelText('Vendedor responsável'), 'Vendedor A Dois')
    await usuario.click(screen.getByRole('button', { name: 'Trocar vendedor' }))
    await vi.waitFor(async () => expect(await c.nomesLojas(c.vendedor2)).toEqual(['Loja Tela']))
  })

  it('usuário desativado vê o aviso e nenhum dado', async () => {
    abrir(apiLocal(c, c.gestorA), `/usuarios/${c.vendedor}`)
    await titulo('Editar usuário')
    await usuario.click(screen.getByRole('button', { name: 'Desativar Vendedor A' }))
    await usuario.click(screen.getByRole('button', { name: 'Sim, desativar' }))
    await screen.findByRole('button', { name: 'Reativar Vendedor A' })
    cleanup()
    abrir(apiLocal(c, c.vendedor), '/conversas')
    await screen.findByRole('heading', { name: 'Seu acesso não está ativo' })
  })
})

describe('seletor de loja', () => {
  const lojas: Loja[] = [
    { id: 'a', nome: 'Loja A', vendedor: 'Ana', conectado: true },
    { id: 'b', nome: 'Loja B', vendedor: 'Beto', conectado: false },
  ]
  it('mostra o total, troca de loja e fecha', async () => {
    const aoSelecionar = vi.fn()
    render(<SeletorLoja empresa="Teste" lojas={lojas} selecionada={null} aoSelecionar={aoSelecionar} />)
    await userEvent.click(screen.getByRole('button', { name: /Teste · 2 lojas/ }))
    await userEvent.click(screen.getByRole('button', { name: /Loja B.*sem WhatsApp/ }))
    expect(aoSelecionar).toHaveBeenCalledWith('b')
    expect(screen.queryByRole('group', { name: 'Lojas' })).toBeNull()
  })
  it('fecha com a tecla Esc', async () => {
    render(<SeletorLoja empresa="Teste" lojas={lojas} selecionada="a" aoSelecionar={() => undefined} />)
    await userEvent.click(screen.getByRole('button', { name: /Loja A/ }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('group', { name: 'Lojas' })).toBeNull()
  })
})

describe('peças', () => {
  it('anel desenha a nota e não inventa uma quando não há análise', () => {
    render(<><AnelNota nota={76} /><AnelNota nota={null} /></>)
    expect(screen.getByTestId('progresso').getAttribute('stroke-dasharray')).toBe('76 100')
    expect(screen.getByRole('img', { name: 'Ainda sem nota' })).toBeTruthy()
  })
  it('gera senhas longas e diferentes', () => {
    const senhas = new Set(Array.from({ length: 200 }, () => gerarSenha()))
    expect(senhas.size).toBe(200)
    for (const s of senhas) expect(s).toMatch(/^[A-Za-z2-9]{14}$/)
  })
})
