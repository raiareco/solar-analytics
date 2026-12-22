import { useState, type FormEvent } from 'react'
import { Botao, Cabecalho, Campo, Cartao, Etiqueta, Tabela } from '../componentes/Basicos'
import { CampoSenhaNova } from '../componentes/CampoSenha'
import { useAcao, useSessao } from '../sessao'

const inicial = { nome: '', gestorNome: '', email: '', senha: '' }

export function Empresas() {
  const { api, dados, empresaId, entrarNaEmpresa } = useSessao()
  const { enviando, erro, executar } = useAcao()
  const [f, setF] = useState(inicial)
  const [pronta, setPronta] = useState('')
  const mudar = (campo: keyof typeof inicial) => (valor: string) => { setPronta(''); setF((a) => ({ ...a, [campo]: valor })) }

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (await executar(() => api.criarEmpresa(f))) {
      setPronta(`${f.nome.trim()} criada. Entregue a senha a ${f.gestorNome.trim()}, que já pode entrar.`)
      setF(inicial)
    }
  }
  const linhas = dados.empresas.map((e) => {
    const usuarios = dados.usuarios.filter((u) => u.empresa_id === e.id)
    return [
      <strong key="n">{e.nome}</strong>,
      usuarios.filter((u) => u.perfil === 'gestor' && u.ativo).map((u) => u.nome).join(', ') || 'Sem gestor ativo',
      dados.lojas.filter((l) => l.empresa_id === e.id).length,
      usuarios.length,
      e.id === empresaId ? <Etiqueta key="a" tom="atencao">Você está aqui</Etiqueta> : <Botao key="a" aria-label={`Entrar em ${e.nome}`} onClick={() => entrarNaEmpresa(e.id)}>Entrar</Botao>,
    ]
  })
  return (
    <>
      <Cabecalho titulo="Empresas" apoio="Administração" />
      <div className="grade">
        <Cartao className="c8">
          <Tabela titulo="Empresas" colunas={['Empresa', 'Gestor', 'Lojas', 'Usuários', 'Acesso']} linhas={linhas} vazio="Nenhuma empresa ainda. Crie a primeira ao lado." />
        </Cartao>
        <Cartao titulo="Nova empresa" className="c4">
          <form className="formulario" onSubmit={enviar}>
            <Campo rotulo="Nome da empresa"><input required minLength={2} maxLength={80} value={f.nome} onChange={(e) => mudar('nome')(e.target.value)} /></Campo>
            <Campo rotulo="Nome do gestor"><input required minLength={2} maxLength={80} placeholder="Dono, gerente ou CEO" value={f.gestorNome} onChange={(e) => mudar('gestorNome')(e.target.value)} /></Campo>
            <Campo rotulo="E-mail do gestor"><input type="email" autoComplete="off" required value={f.email} onChange={(e) => mudar('email')(e.target.value)} /></Campo>
            <CampoSenhaNova valor={f.senha} aoMudar={mudar('senha')} />
            {erro && <p className="aviso" role="alert">{erro}</p>}
            {pronta && <p className="aviso aviso-sucesso" role="status">{pronta}</p>}
            <Botao principal type="submit" disabled={enviando}>{enviando ? 'Criando…' : 'Criar empresa e gestor'}</Botao>
          </form>
        </Cartao>
      </div>
      <p className="apoio">Só o administrador vê esta tela. Os dados de uma empresa nunca aparecem para outra.</p>
    </>
  )
}
