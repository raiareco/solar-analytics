import { useState, type FormEvent } from 'react'
import { Botao, Cabecalho, Campo, Cartao, Etiqueta, Tabela } from '../componentes/Basicos'
import { TAMANHO_MINIMO } from '../componentes/CampoSenha'
import type { LojaBanco } from '../dados'
import { useAcao, useSessao } from '../sessao'

const dia = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')

function TrocarVendedor({ loja, aoFechar }: { loja: LojaBanco; aoFechar: () => void }) {
  const { api, dados } = useSessao()
  const { enviando, erro, executar } = useAcao()
  const historico = dados.vendedores.filter((v) => v.loja_id === loja.id).reverse()
  const atual = historico.find((v) => !v.fim)?.vendedor_id ?? ''
  const [novo, setNovo] = useState(atual)
  const nome = (id: string) => dados.usuarios.find((u) => u.id === id)?.nome ?? 'Outro vendedor'
  const vendedores = dados.usuarios.filter((u) => u.perfil === 'vendedor' && u.empresa_id === loja.empresa_id && (u.ativo || u.id === atual))
  return (
    <Cartao titulo={`Vendedor responsável: ${loja.nome}`} acao={<Botao onClick={aoFechar}>Fechar</Botao>}>
      <form className="linha-formulario" onSubmit={async (e) => { e.preventDefault(); if (await executar(() => api.trocarVendedor(loja.id, novo || null))) aoFechar() }}>
        <Campo rotulo="Vendedor responsável">
          <select value={novo} onChange={(e) => setNovo(e.target.value)}>
            <option value="">Sem vendedor</option>
            {vendedores.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
          </select>
        </Campo>
        <Botao principal type="submit" disabled={enviando || novo === atual}>Trocar vendedor</Botao>
      </form>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <p className="apoio">As conversas ficam na loja e passam para o novo responsável. O período de quem atendeu antes continua guardado.</p>
      <Tabela titulo={`Histórico da loja ${loja.nome}`} colunas={['Vendedor', 'Início', 'Fim']} vazio="Nenhum vendedor atendeu esta loja ainda." linhas={historico.map((h) => [nome(h.vendedor_id), dia(h.inicio), h.fim ? dia(h.fim) : 'Atual'])} />
    </Cartao>
  )
}

export function Configuracoes() {
  const { api, dados, empresaId, eu } = useSessao()
  const { enviando, erro, executar } = useAcao()
  const [nome, setNome] = useState('')
  const [aberta, setAberta] = useState<string | null>(null)
  const lojas = dados.lojas.filter((l) => l.empresa_id === empresaId)
  const loja = lojas.find((l) => l.id === aberta)
  const responsavel = (id: string) => dados.usuarios.find((u) => u.id === dados.vendedores.find((v) => v.loja_id === id && !v.fim)?.vendedor_id)
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (await executar(() => api.criarLoja(empresaId!, nome))) setNome('')
  }
  return (
    <>
      <Cabecalho titulo="Configurações" apoio={dados.empresas.find((e) => e.id === empresaId)?.nome ?? 'Nenhuma empresa'} />
      <Cartao titulo="Lojas e WhatsApps">
        <Tabela
          titulo="Lojas e WhatsApps"
          colunas={['Loja', 'Vendedor', 'Conexão', 'Ação']}
          vazio="Nenhuma loja ainda."
          linhas={lojas.map((l) => {
            const r = responsavel(l.id)
            return [
              <strong key="n">{l.nome}</strong>,
              r ? `${r.nome}${r.ativo ? '' : ' (desativado)'}` : 'Sem vendedor',
              <Etiqueta key="c">Sem WhatsApp</Etiqueta>,
              <Botao key="a" aria-label={`Trocar vendedor da loja ${l.nome}`} onClick={() => setAberta(l.id)}>Trocar vendedor</Botao>,
            ]
          })}
        />
        {empresaId ? (
          <form className="linha-formulario" onSubmit={enviar}>
            <Campo rotulo="Nova loja"><input required minLength={2} maxLength={60} placeholder="Nome da loja" value={nome} onChange={(e) => setNome(e.target.value)} /></Campo>
            <Botao type="submit" disabled={enviando}>Criar loja</Botao>
          </form>
        ) : <p className="apoio">Crie uma empresa antes de criar lojas.</p>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <p className="apoio">A conexão do WhatsApp de cada loja entra na etapa 3.</p>
      </Cartao>
      {loja && <TrocarVendedor key={loja.id} loja={loja} aoFechar={() => setAberta(null)} />}
      {eu!.perfil === 'administrador' && (
        <Cartao titulo="Modelo de IA" acao={<Etiqueta>Disponível na etapa 5</Etiqueta>}>
          <p className="apoio">Só o administrador geral escolhe o provedor, o modelo e a chave usados na análise das conversas.</p>
          <div className="campos">
            <Campo rotulo="Provedor"><select disabled><option>Escolha o provedor</option></select></Campo>
            <Campo rotulo="Modelo"><select disabled><option>Escolha primeiro o provedor</option></select></Campo>
          </div>
        </Cartao>
      )}
    </>
  )
}

export function MinhaSenha() {
  const { api, eu } = useSessao()
  const { enviando, erro, executar } = useAcao()
  const [senha, setSenha] = useState('')
  const [repetida, setRepetida] = useState('')
  const [pronta, setPronta] = useState(false)
  const diferentes = repetida !== '' && senha !== repetida
  return (
    <>
      <Cabecalho titulo="Minha senha" apoio={eu!.email} />
      <Cartao className="estreito">
        <form className="formulario" onSubmit={async (e) => { e.preventDefault(); setPronta(false); if (senha === repetida && (await executar(() => api.trocarMinhaSenha(senha)))) { setSenha(''); setRepetida(''); setPronta(true) } }}>
          <Campo rotulo="Senha nova" ajuda={`Pelo menos ${TAMANHO_MINIMO} caracteres.`}><input type="password" autoComplete="new-password" required minLength={TAMANHO_MINIMO} maxLength={72} value={senha} onChange={(e) => setSenha(e.target.value)} /></Campo>
          <Campo rotulo="Repita a senha nova"><input type="password" autoComplete="new-password" required value={repetida} onChange={(e) => setRepetida(e.target.value)} /></Campo>
          {diferentes && <p className="aviso" role="alert">As duas senhas estão diferentes.</p>}
          {erro && <p className="aviso" role="alert">{erro}</p>}
          {pronta && <p className="aviso aviso-sucesso" role="status">Senha trocada.</p>}
          <Botao principal type="submit" disabled={enviando || diferentes}>Trocar minha senha</Botao>
        </form>
      </Cartao>
    </>
  )
}
