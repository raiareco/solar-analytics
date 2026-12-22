import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Botao, Campo } from '../componentes/Basicos'
import logo from '../design-system/logo/logo-laranja.svg'

export function Login() {
  const navegar = useNavigate()
  const [ajuda, setAjuda] = useState(false)
  return (
    <div className="login">
      <div className="login-marca">
        <img src={logo} alt="Solar Data" />
      </div>
      <main className="login-area">
        {/* Etapa 1: nada do que for digitado é lido, enviado ou guardado. O login real entra na etapa 2. */}
        <form
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault()
            navegar('/dashboard')
          }}
        >
          <div>
            <h1>Entrar</h1>
            <p className="apoio">Use o e-mail e a senha que o administrador criou para você.</p>
          </div>
          <Campo rotulo="E-mail"><input type="email" disabled /></Campo>
          <Campo rotulo="Senha"><input type="password" disabled /></Campo>
          <Botao principal type="submit">Entrar</Botao>
          <button type="button" className="botao-link" aria-expanded={ajuda} onClick={() => setAjuda(!ajuda)}>Esqueci minha senha</button>
          {ajuda && <p className="aviso" role="status">Peça uma senha nova ao administrador ou ao gestor da sua empresa.</p>}
          <p className="aviso">Esta é uma prévia sem dados. O login começa a valer na etapa 2. Por enquanto, clique em Entrar para ver as telas.</p>
        </form>
      </main>
    </div>
  )
}
