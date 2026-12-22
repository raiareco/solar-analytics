import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'
import { AnelNota } from '../componentes/AnelNota'
import { SeletorLoja, type Loja } from '../componentes/SeletorLoja'
import { itensMenu, menuDoPerfil } from '../navegacao'

const abrir = (rota: string) => render(<MemoryRouter initialEntries={[rota]}><App /></MemoryRouter>)
beforeAll(() => { window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo })
afterEach(cleanup)

describe('menu por perfil', () => {
  const nomes = (p: Parameters<typeof menuDoPerfil>[0]) => menuDoPerfil(p).map((i) => i.rotulo)
  it('administrador vê tudo', () => expect(nomes('administrador')).toHaveLength(itensMenu.length))
  it('gestor não vê Empresas', () => {
    expect(nomes('gestor')).not.toContain('Empresas')
    expect(nomes('gestor')).toEqual(expect.arrayContaining(['Usuários', 'Configurações']))
  })
  it('vendedor não vê a administração', () => {
    for (const n of ['Empresas', 'Usuários', 'Configurações']) expect(nomes('vendedor')).not.toContain(n)
    expect(nomes('vendedor')).toHaveLength(7)
  })
})

describe('navegação', () => {
  it.each(itensMenu.map((i) => [i.rotulo, i.caminho]))('abre %s e marca o item no menu', (rotulo, caminho) => {
    abrir(caminho)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(rotulo)
    const menu = screen.getByRole('navigation', { name: 'Principal' })
    expect(within(menu).getByRole('link', { name: rotulo }).getAttribute('aria-current')).toBe('page')
  })
  it('entra pela tela de login', async () => {
    abrir('/')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Dashboard')
  })
  it('troca de tela pelo menu sem quebrar', async () => {
    abrir('/dashboard')
    await userEvent.click(screen.getByRole('link', { name: 'Funil' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Funil')
  })
  it('trata endereço que não existe', () => {
    abrir('/nao-existe')
    expect(screen.getByText('Não achamos esta página')).toBeTruthy()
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
    await userEvent.click(screen.getByRole('button', { name: /Teste · 2 WhatsApps/ }))
    await userEvent.click(screen.getByRole('button', { name: /Loja B.*desconectado/ }))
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

describe('anel da nota', () => {
  it('desenha a proporção da nota', () => {
    render(<AnelNota nota={76} />)
    expect(screen.getByRole('img', { name: 'Nota 76 de 100' })).toBeTruthy()
    expect(screen.getByTestId('progresso').getAttribute('stroke-dasharray')).toBe('76 100')
  })
  it('não inventa nota quando não há análise', () => {
    render(<AnelNota nota={null} />)
    expect(screen.getByRole('img', { name: 'Ainda sem nota' })).toBeTruthy()
    expect(screen.queryByTestId('progresso')).toBeNull()
  })
})
