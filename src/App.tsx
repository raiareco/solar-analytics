import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Botao, Estado } from './componentes/Basicos'
import { Estrutura } from './componentes/Estrutura'
import type { Perfil } from './navegacao'
import { Configuracoes, MinhaSenha } from './paginas/Configuracoes'
import { Dashboard } from './paginas/Dashboard'
import { Empresas } from './paginas/Empresas'
import { Login } from './paginas/Login'
import * as T from './paginas/Telas'
import { EditarUsuario, NovoUsuario, Usuarios } from './paginas/Usuarios'
import { useSessao } from './sessao'

const gestao: Perfil[] = ['administrador', 'gestor']

/** Esconde a tela. A proteção dos dados está no banco, que não os entrega a quem não pode ver. */
function Somente({ perfis }: { perfis: Perfil[] }) {
  return perfis.includes(useSessao().eu!.perfil) ? <Outlet /> : <T.SemPermissao />
}

export function App() {
  const { estado, erro, eu, recarregar, sair } = useSessao()
  const { pathname } = useLocation()
  if (estado === 'carregando') return <main className="tela-cheia"><p role="status" className="apoio">Carregando…</p></main>
  if (estado === 'erro')
    return <main className="tela-cheia"><Estado titulo="Não foi possível abrir o sistema" acao={<div className="acoes"><Botao principal onClick={() => void recarregar()}>Tentar de novo</Botao><Botao onClick={() => void sair()}>Sair</Botao></div>}>{erro}</Estado></main>
  if (estado === 'sem-acesso')
    return <main className="tela-cheia"><Estado titulo="Seu acesso não está ativo" acao={<Botao principal onClick={() => void sair()}>Sair</Botao>}>{eu ? 'Ele foi desativado.' : 'Seu login existe, mas ainda não foi liberado.'} Fale com o administrador ou o gestor da sua empresa.</Estado></main>
  if (estado === 'fora') return pathname === '/entrar' ? <Login /> : <Navigate to="/entrar" replace />
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/entrar" element={<Navigate to="/dashboard" replace />} />
      <Route element={<Estrutura />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/conversas" element={<T.Conversas />} />
        <Route path="/funil" element={<T.Funil />} />
        <Route path="/follow-up" element={<T.FollowUp aba="hoje" />} />
        <Route path="/follow-up/cadencia" element={<T.FollowUp aba="cadencia" />} />
        <Route path="/follow-up/personalizados" element={<T.FollowUp aba="personalizados" />} />
        <Route path="/follow-up/historico" element={<T.FollowUp aba="historico" />} />
        <Route path="/disparos" element={<T.Disparos />} />
        <Route path="/fila" element={<T.Fila />} />
        <Route path="/agenda" element={<T.Agenda />} />
        <Route path="/minha-senha" element={<MinhaSenha />} />
        <Route element={<Somente perfis={['administrador']} />}>
          <Route path="/empresas" element={<Empresas />} />
          <Route path="/componentes" element={<T.Componentes />} />
        </Route>
        <Route element={<Somente perfis={gestao} />}>
          <Route path="/follow-up/novo" element={<T.EmConstrucao titulo="Novo follow-up" apoio="Personalizado, por data" voltar="/follow-up/personalizados" etapa={7} />} />
          <Route path="/disparos/novo" element={<T.EmConstrucao titulo="Novo disparo" apoio="Envio único para uma lista" voltar="/disparos" etapa={8} />} />
          <Route path="/usuarios" element={<Usuarios />} />
          <Route path="/usuarios/novo" element={<NovoUsuario />} />
          <Route path="/usuarios/:id" element={<EditarUsuario />} />
          <Route path="/configuracoes" element={<Configuracoes />} />
        </Route>
        <Route path="*" element={<T.NaoEncontrada />} />
      </Route>
    </Routes>
  )
}
