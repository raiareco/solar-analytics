import { useMemo, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Botao, Cabecalho, Campo, Cartao, Estado, Etiqueta, Opcoes, Tabela, type TomEtiqueta } from '../componentes/Basicos'
import { CampoSenhaNova } from '../componentes/CampoSenha'
import type { Dados, Usuario } from '../dados'
import type { Perfil } from '../navegacao'
import { useAcao, useSessao } from '../sessao'

export const nomePerfil: Record<Perfil, string> = { administrador: 'Administrador', gestor: 'Gestor', vendedor: 'Vendedor' }
const tomPerfil: Record<Perfil, TomEtiqueta> = { administrador: 'forte', gestor: 'atencao', vendedor: 'neutra' }

export function lojasDoUsuario(u: Usuario, d: Dados): string[] {
  if (u.perfil === 'gestor') return d.gestorLojas.filter((g) => g.gestor_id === u.id).map((g) => g.loja_id)
  if (u.perfil === 'vendedor') return d.vendedores.filter((v) => v.vendedor_id === u.id && !v.fim).map((v) => v.loja_id)
  return []
}

function resumoLojas(u: Usuario, d: Dados): string {
  if (u.perfil === 'administrador') return 'Todas as empresas'
  if (u.todas_lojas) return 'Todas as lojas'
  const ids = lojasDoUsuario(u, d)
  if (ids.length === 1) return d.lojas.find((l) => l.id === ids[0])?.nome ?? '1 loja'
  return ids.length ? `${ids.length} lojas` : 'Nenhuma loja'
}

const dataCurta = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Nunca entrou'

const filtros = ['Todos', 'Administradores', 'Gestores', 'Vendedores'] as const
const perfilDoFiltro: Record<(typeof filtros)[number], Perfil | null> = { Todos: null, Administradores: 'administrador', Gestores: 'gestor', Vendedores: 'vendedor' }

export function Usuarios() {
  const { dados, eu } = useSessao()
  const [filtro, setFiltro] = useState<(typeof filtros)[number]>('Todos')
  const [empresa, setEmpresa] = useState('')
  const [busca, setBusca] = useState('')
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso
  const admin = eu!.perfil === 'administrador'
  const termo = busca.trim().toLowerCase()
  const lista = dados.usuarios.filter(
    (u) =>
      (!perfilDoFiltro[filtro] || u.perfil === perfilDoFiltro[filtro]) &&
      (!empresa || u.empresa_id === empresa) &&
      (!termo || u.nome.toLowerCase().includes(termo) || u.email.includes(termo)),
  )
  const editavel = (u: Usuario) => u.id !== eu!.id && (admin || u.perfil === 'vendedor')
  return (
    <>
      <Cabecalho titulo="Usuários" apoio="Administração"><Link className="botao botao-principal" to="/usuarios/novo">Novo usuário</Link></Cabecalho>
      {aviso && <p className="aviso aviso-sucesso" role="status">{aviso}</p>}
      <div className="cabecalho">
        <Opcoes rotulo="Perfil" opcoes={admin ? filtros : filtros.filter((f) => f !== 'Administradores')} valor={filtro} aoMudar={setFiltro} />
        <div className="acoes">
          {admin && (
            <Campo rotulo="Empresa">
              <select value={empresa} onChange={(e) => setEmpresa(e.target.value)}>
                <option value="">Todas</option>
                {dados.empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
              </select>
            </Campo>
          )}
          <Campo rotulo="Buscar"><input type="search" placeholder="Nome ou e-mail" value={busca} onChange={(e) => setBusca(e.target.value)} /></Campo>
        </div>
      </div>
      <Cartao>
        <Tabela
          titulo="Usuários"
          colunas={['Usuário', 'Perfil', 'Empresa', 'Lojas que acessa', 'Último acesso', 'Situação', 'Ação']}
          vazio="Nenhum usuário com este filtro."
          linhas={lista.map((u) => [
            <span key="u" className="duas-linhas"><strong>{u.id === eu!.id ? `${u.nome} (você)` : u.nome}</strong><span>{u.email}</span></span>,
            <span key="p" className="duas-linhas"><Etiqueta tom={tomPerfil[u.perfil]}>{nomePerfil[u.perfil]}</Etiqueta>{u.cargo && <span>{u.cargo}</span>}</span>,
            dados.empresas.find((e) => e.id === u.empresa_id)?.nome ?? 'Todas',
            <strong key="l">{resumoLojas(u, dados)}</strong>,
            dataCurta(u.ultimo_acesso),
            u.ativo ? 'Ativo' : <Etiqueta key="s" tom="atencao">Desativado</Etiqueta>,
            editavel(u) ? <Link key="e" className="botao" to={`/usuarios/${u.id}`} aria-label={`Editar ${u.nome}`}>Editar</Link> : '',
          ])}
        />
      </Cartao>
    </>
  )
}

const opcoesPerfil: { perfil: Perfil; texto: string }[] = [
  { perfil: 'administrador', texto: 'Vê e controla todas as empresas' },
  { perfil: 'gestor', texto: 'Dono, gerente ou CEO de uma empresa' },
  { perfil: 'vendedor', texto: 'Atende um ou vários WhatsApps' },
]
const poderes: [string, Record<Perfil, string>][] = [
  ['Enxergar conversas e números', { administrador: 'Tudo', gestor: 'Lojas ligadas', vendedor: 'WhatsApps ligados' }],
  ['Criar empresas', { administrador: 'Sim', gestor: 'Não', vendedor: 'Não' }],
  ['Criar usuários', { administrador: 'Todos', gestor: 'Só vendedores', vendedor: 'Não' }],
  ['Conectar WhatsApp', { administrador: 'Sim', gestor: 'Na própria empresa', vendedor: 'Não' }],
  ['Follow-up', { administrador: 'Tudo', gestor: 'Tudo nas lojas ligadas', vendedor: 'Aprova os próprios' }],
  ['Disparos e limites', { administrador: 'Sim', gestor: 'Sim', vendedor: 'Só visualiza' }],
  ['Configurar etapas e IA', { administrador: 'Sim', gestor: 'Sim', vendedor: 'Não' }],
]

function Formulario({ alvo }: { alvo: Usuario | null }) {
  const { api, dados, eu, empresaId } = useSessao()
  const navegar = useNavigate()
  const { enviando, erro, executar } = useAcao()
  const admin = eu!.perfil === 'administrador'
  const [nome, setNome] = useState(alvo?.nome ?? '')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [cargo, setCargo] = useState(alvo?.cargo ?? '')
  const [perfil, setPerfil] = useState<Perfil>(alvo?.perfil ?? 'vendedor')
  const [empresa, setEmpresa] = useState(alvo ? alvo.empresa_id : empresaId)
  const [todas, setTodas] = useState(alvo?.todas_lojas ?? false)
  const [marcadas, setMarcadas] = useState<string[]>(() => (alvo ? lojasDoUsuario(alvo, dados) : []))

  const comLojas = perfil !== 'administrador'
  const lojas = useMemo(() => dados.lojas.filter((l) => l.empresa_id === empresa), [dados.lojas, empresa])
  const todasValem = perfil === 'gestor' && todas
  const escolhidas = lojas.filter((l) => todasValem || marcadas.includes(l.id)).map((l) => l.id)
  const responsavel = (loja: string) => dados.vendedores.find((v) => v.loja_id === loja && !v.fim)?.vendedor_id
  const nomeDe = (id?: string) => dados.usuarios.find((u) => u.id === id)?.nome
  const trocas = perfil === 'vendedor' ? escolhidas.filter((l) => responsavel(l) && responsavel(l) !== alvo?.id) : []
  // O administrador não muda de perfil, e o gestor só cria e edita vendedores.
  const perfis = opcoesPerfil.filter((o) => (alvo ? (alvo.perfil === 'administrador') === (o.perfil === 'administrador') : true) && (admin || o.perfil === 'vendedor'))

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const acesso = { nome, cargo, perfil, todas: todasValem, lojas: comLojas && !todasValem ? escolhidas : [] }
    const ok = await executar(async () => {
      if (alvo) await api.editarUsuario(alvo.id, acesso)
      else await api.criarUsuario({ ...acesso, email, senha, empresa: comLojas ? empresa : null })
    })
    if (ok) navegar('/usuarios', { state: { aviso: alvo ? `${nome.trim()} foi atualizado.` : `${nome.trim()} já pode entrar com o e-mail e a senha que você criou.` } })
  }

  return (
    <form className="grade alinhar-topo" onSubmit={enviar}>
      <div className="c8 pilha">
        <Cartao titulo="Dados">
          <div className="campos">
            <Campo rotulo="Nome"><input required minLength={2} maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} /></Campo>
            {alvo
              ? <Campo rotulo="E-mail"><input value={alvo.email} disabled /></Campo>
              : <Campo rotulo="E-mail"><input type="email" autoComplete="off" required value={email} onChange={(e) => setEmail(e.target.value)} /></Campo>}
            <Campo rotulo="Cargo"><input maxLength={60} placeholder="Opcional" value={cargo} onChange={(e) => setCargo(e.target.value)} /></Campo>
            {comLojas && (
              <Campo rotulo="Empresa">
                <select required disabled={!admin || !!alvo} value={empresa ?? ''} onChange={(e) => { setEmpresa(e.target.value); setMarcadas([]) }}>
                  {!empresa && <option value="">Crie uma empresa primeiro</option>}
                  {dados.empresas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                </select>
              </Campo>
            )}
          </div>
          {!alvo && <CampoSenhaNova valor={senha} aoMudar={setSenha} />}
        </Cartao>
        <Cartao titulo="Perfil">
          <div className="opcoes-perfil" role="radiogroup" aria-label="Perfil">
            {perfis.map((o) => (
              <label key={o.perfil} className="opcao-perfil">
                <input type="radio" name="perfil" checked={perfil === o.perfil} onChange={() => setPerfil(o.perfil)} />
                <span><strong>{nomePerfil[o.perfil]}</strong><span>{o.texto}</span></span>
              </label>
            ))}
          </div>
        </Cartao>
        {comLojas && (
          <Cartao titulo="Lojas que acessa" acao={<strong>{escolhidas.length} de {lojas.length}</strong>}>
            {perfil === 'gestor' && (
              <label className="marcar"><input type="checkbox" checked={todas} onChange={(e) => setTodas(e.target.checked)} /><strong>Todas as lojas da empresa, inclusive as que forem criadas depois</strong></label>
            )}
            {lojas.length === 0 && <p className="apoio">Esta empresa ainda não tem lojas. Você pode salvar agora e ligar as lojas depois.</p>}
            <div className="lista-lojas">
              {lojas.map((l) => (
                <label key={l.id} className="marcar">
                  <input type="checkbox" disabled={todasValem} checked={escolhidas.includes(l.id)} onChange={(e) => setMarcadas((m) => (e.target.checked ? [...m, l.id] : m.filter((x) => x !== l.id)))} />
                  <span className="duas-linhas"><strong>{l.nome}</strong><span>{responsavel(l.id) ? `Hoje com ${nomeDe(responsavel(l.id)) ?? 'outro vendedor'}` : 'Sem vendedor'}</span></span>
                </label>
              ))}
            </div>
            {trocas.length > 0 && <p className="aviso">{trocas.length === 1 ? 'Uma das lojas já tem vendedor e passa' : `${trocas.length} das lojas já têm vendedor e passam`} para {nome.trim() || 'esta pessoa'}. O histórico de quem atendeu antes continua guardado.</p>}
          </Cartao>
        )}
      </div>
      <Cartao titulo="O que esta pessoa vai poder fazer" destaque className="c4">
        <ul className="linhas">{poderes.map(([t, v]) => <li key={t}><span>{t}</span><strong>{v[perfil]}</strong></li>)}</ul>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <Botao principal type="submit" disabled={enviando || (comLojas && !empresa)}>{enviando ? 'Salvando…' : alvo ? 'Salvar alterações' : 'Criar usuário'}</Botao>
        {!alvo && <p className="apoio">Nenhum e-mail é enviado. Entregue a senha à pessoa.</p>}
      </Cartao>
    </form>
  )
}

function SituacaoESenha({ alvo }: { alvo: Usuario }) {
  const { api } = useSessao()
  const senhaNova = useAcao()
  const situacao = useAcao()
  const [senha, setSenha] = useState('')
  const [trocada, setTrocada] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [aviso, setAviso] = useState('')
  const mudarSituacao = async () => {
    setAviso('')
    await situacao.executar(async () => setAviso((await api.definirAtivo(alvo.id, !alvo.ativo)) ?? ''))
    setConfirmando(false)
  }
  return (
    <div className="grade">
      <Cartao titulo="Criar uma senha nova" className="c6">
        <form className="formulario" onSubmit={async (e) => { e.preventDefault(); if (await senhaNova.executar(() => api.redefinirSenha(alvo.id, senha))) { setSenha(''); setTrocada(true) } }}>
          <CampoSenhaNova valor={senha} aoMudar={(v) => { setSenha(v); setTrocada(false) }} />
          {senhaNova.erro && <p className="aviso" role="alert">{senhaNova.erro}</p>}
          {trocada && <p className="aviso aviso-sucesso" role="status">Senha trocada. Entregue a nova a {alvo.nome}.</p>}
          <Botao type="submit" disabled={senhaNova.enviando}>Trocar senha</Botao>
        </form>
      </Cartao>
      <Cartao titulo={alvo.ativo ? 'Desativar acesso' : 'Reativar acesso'} className="c6">
        <p className="apoio">{alvo.ativo ? 'A pessoa deixa de ver os dados na hora. O histórico dela continua guardado.' : 'A pessoa volta a entrar, com as lojas que ainda estiverem ligadas a ela.'}</p>
        {situacao.erro && <p className="aviso" role="alert">{situacao.erro}</p>}
        {aviso && <p className="aviso" role="alert">{aviso}</p>}
        <div className="acoes">
          {!alvo.ativo && <Botao disabled={situacao.enviando} onClick={mudarSituacao}>Reativar {alvo.nome}</Botao>}
          {alvo.ativo && !confirmando && <Botao onClick={() => setConfirmando(true)}>Desativar {alvo.nome}</Botao>}
          {alvo.ativo && confirmando && <><Botao principal disabled={situacao.enviando} onClick={mudarSituacao}>Sim, desativar</Botao><Botao onClick={() => setConfirmando(false)}>Cancelar</Botao></>}
        </div>
      </Cartao>
    </div>
  )
}

export function NovoUsuario() {
  return (
    <>
      <Cabecalho titulo="Novo usuário" apoio="Administração"><Link className="botao" to="/usuarios">Voltar</Link></Cabecalho>
      <Formulario alvo={null} />
    </>
  )
}

export function EditarUsuario() {
  const { id } = useParams()
  const { dados, eu } = useSessao()
  const alvo = dados.usuarios.find((u) => u.id === id && u.id !== eu!.id && (eu!.perfil === 'administrador' || u.perfil === 'vendedor'))
  return (
    <>
      <Cabecalho titulo="Editar usuário" apoio={alvo?.nome ?? 'Administração'}><Link className="botao" to="/usuarios">Voltar</Link></Cabecalho>
      {alvo ? <><Formulario key={alvo.id} alvo={alvo} /><SituacaoESenha key={`s${alvo.id}`} alvo={alvo} /></> : <Estado titulo="Você não pode editar esta pessoa">Volte à lista e escolha outra.</Estado>}
    </>
  )
}
