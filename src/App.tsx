import { Navigate, Route, Routes } from 'react-router-dom'
import { Estrutura } from './componentes/Estrutura'
import { Dashboard } from './paginas/Dashboard'
import { Login } from './paginas/Login'
import * as T from './paginas/Telas'

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/entrar" replace />} />
      <Route path="/entrar" element={<Login />} />
      {/* Etapa 1: perfil fixo e nenhuma loja. Os dois virão do banco na etapa 2. */}
      <Route element={<Estrutura perfil="administrador" empresa="Solar Data" lojas={[]} />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/conversas" element={<T.Conversas />} />
        <Route path="/funil" element={<T.Funil />} />
        <Route path="/follow-up" element={<T.FollowUp aba="hoje" />} />
        <Route path="/follow-up/cadencia" element={<T.FollowUp aba="cadencia" />} />
        <Route path="/follow-up/personalizados" element={<T.FollowUp aba="personalizados" />} />
        <Route path="/follow-up/historico" element={<T.FollowUp aba="historico" />} />
        <Route path="/follow-up/novo" element={<T.EmConstrucao titulo="Novo follow-up" apoio="Personalizado, por data" voltar="/follow-up/personalizados" etapa={7} />} />
        <Route path="/disparos" element={<T.Disparos />} />
        <Route path="/disparos/novo" element={<T.EmConstrucao titulo="Novo disparo" apoio="Envio único para uma lista" voltar="/disparos" etapa={8} />} />
        <Route path="/fila" element={<T.Fila />} />
        <Route path="/agenda" element={<T.Agenda />} />
        <Route path="/empresas" element={<T.Empresas />} />
        <Route path="/usuarios" element={<T.Usuarios />} />
        <Route path="/usuarios/novo" element={<T.EmConstrucao titulo="Novo usuário" apoio="Administração" voltar="/usuarios" etapa={2} />} />
        <Route path="/configuracoes" element={<T.Configuracoes />} />
        <Route path="/configuracoes/whatsapp" element={<T.EmConstrucao titulo="Conectar WhatsApp" apoio="Administração" voltar="/configuracoes" etapa={3} />} />
        <Route path="/componentes" element={<T.Componentes />} />
        <Route path="*" element={<T.NaoEncontrada />} />
      </Route>
    </Routes>
  )
}
