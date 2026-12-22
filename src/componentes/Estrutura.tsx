import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import logo from '../design-system/logo/logo-laranja.svg'
import { menuDoPerfil, type ItemMenu, type Perfil } from '../navegacao'
import { useSessao } from '../sessao'
import { SeletorLoja, type Loja } from './SeletorLoja'

export interface Contexto {
  nomeLoja: string
}
export const useContexto = () => useOutletContext<Contexto>()

function Itens({ itens, aoNavegar }: { itens: ItemMenu[]; aoNavegar: () => void }) {
  return itens.map((i) => (
    <NavLink key={i.caminho} to={i.caminho} onClick={aoNavegar}>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={i.icone} />
      </svg>
      <span>{i.rotulo}</span>
    </NavLink>
  ))
}

const nomes: Record<Perfil, string> = { administrador: 'Administrador', gestor: 'Gestor', vendedor: 'Vendedor' }

export function Estrutura() {
  const { eu, dados, empresaId, erro, sair } = useSessao()
  const { perfil } = eu!
  const empresa = dados.empresas.find((e) => e.id === empresaId)?.nome ?? 'Nenhuma empresa'
  // A lista já vem do banco só com as lojas que a pessoa pode ver.
  const lojas: Loja[] = dados.lojas
    .filter((l) => l.empresa_id === empresaId)
    .map((l) => {
      const vendedor = dados.vendedores.find((v) => v.loja_id === l.id && !v.fim)?.vendedor_id
      return { id: l.id, nome: l.nome, vendedor: dados.usuarios.find((u) => u.id === vendedor)?.nome ?? 'Sem vendedor', conectado: false }
    })
  const [loja, setLoja] = useState<string | null>(null)
  const [aberto, setAberto] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    // Com chaves: no Chrome atual, scrollTo devolve uma Promise, e o React quebraria ao tratá-la como função de limpeza.
    window.scrollTo(0, 0)
  }, [pathname])

  const itens = menuDoPerfil(perfil)
  const administracao = itens.filter((i) => i.grupo === 'administracao')
  const fechar = () => setAberto(false)
  const contexto: Contexto = { nomeLoja: lojas.find((l) => l.id === loja)?.nome ?? 'Todas as lojas' }

  return (
    <div className="estrutura">
      <button type="button" className="pular" onClick={() => document.getElementById('conteudo')?.focus()}>
        Ir para o conteúdo
      </button>
      <aside className="lateral">
        <div className="lateral-topo">
          <SeletorLoja empresa={empresa} lojas={lojas} selecionada={loja} aoSelecionar={setLoja} />
          <button type="button" className="botao-menu" aria-expanded={aberto} aria-controls="painel-menu" aria-label={aberto ? 'Fechar menu' : 'Abrir menu'} onClick={() => setAberto(!aberto)}>
            <svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d={aberto ? 'M4 4l12 12M16 4L4 16' : 'M3 5h14M3 10h14M3 15h14'} />
            </svg>
          </button>
        </div>
        <div className="lateral-painel" id="painel-menu" data-aberto={aberto}>
          <nav className="menu" aria-label="Principal">
            <Itens itens={itens.filter((i) => i.grupo === 'principal')} aoNavegar={fechar} />
            {administracao.length > 0 && <span className="menu-grupo">Administração</span>}
            <Itens itens={administracao} aoNavegar={fechar} />
          </nav>
          <div className="menu-rodape">
            <img src={logo} alt="Solar Data" />
            <span>Última análise da IA: ainda não houve</span>
            <div className="menu-usuario">
              <span>
                <strong>{eu!.nome}</strong>
                {nomes[perfil]}
              </span>
              <button type="button" onClick={() => void sair()}>Sair</button>
            </div>
            <Link className="menu-senha" to="/minha-senha" onClick={fechar}>Trocar minha senha</Link>
          </div>
        </div>
      </aside>
      <main className="conteudo" id="conteudo" tabIndex={-1}>
        {erro && <p className="aviso" role="alert">Não foi possível atualizar os dados. {erro}</p>}
        <Outlet context={contexto} />
      </main>
    </div>
  )
}
