import { useState, type FormEvent } from 'react'
import { Botao, Campo } from '../componentes/Basicos'
import logo from '../design-system/logo/logo-laranja.svg'
import { useSessao } from '../sessao'

export function Login() {
  const { api } = useSessao()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [ajuda, setAjuda] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setEnviando(true)
    setErro('')
    try {
      await api.entrar(email, senha)
    } catch (falha) {
      setErro((falha as Error).message)
      setEnviando(false)
    }
  }

  return (
    <div className="login">
      <div className="login-marca"><img src={logo} alt="Solar Data" /></div>
      <main className="login-area">
        <form onSubmit={enviar}>
          <div>
            <h1>Entrar</h1>
            <p className="apoio">Use o e-mail e a senha que o administrador criou para você.</p>
          </div>
          <Campo rotulo="E-mail"><input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></Campo>
          <Campo rotulo="Senha"><input type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} /></Campo>
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <Botao principal type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</Botao>
          <button type="button" className="botao-link" aria-expanded={ajuda} onClick={() => setAjuda(!ajuda)}>Esqueci minha senha</button>
          {ajuda && <p className="aviso" role="status">Peça uma senha nova ao administrador ou ao gestor da sua empresa.</p>}
        </form>
      </main>
    </div>
  )
}
