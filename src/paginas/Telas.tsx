import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Abas, Botao, Cabecalho, Campo, Cartao, Estado, Etiqueta, Opcoes, Tabela } from '../componentes/Basicos'
import { useContexto } from '../componentes/Estrutura'

const Voltar = ({ para }: { para: string }) => <Link className="botao" to={para}>Voltar</Link>

export function Conversas() {
  const { nomeLoja } = useContexto()
  const situacoes = ['Todas', 'Esperando o vendedor', 'Esperando o cliente'] as const
  const [situacao, setSituacao] = useState<(typeof situacoes)[number]>('Todas')
  return (
    <>
      <Cabecalho titulo="Conversas" apoio={nomeLoja} />
      <Opcoes rotulo="Situação" opcoes={situacoes} valor={situacao} aoMudar={setSituacao} />
      <Estado titulo="Nenhuma conversa ainda">As conversas chegam aqui quando um WhatsApp for conectado.</Estado>
    </>
  )
}

const fases = {
  'SDR: até agendar': ['Boas-vindas', 'Qualificação', 'Desenvolvimento', 'Convite', 'Agendado'],
  'Closer: até fechar': ['Compareceu ou faltou', 'Proposta', 'Objeções', 'Fechado', 'Perdido'],
}
type Fase = keyof typeof fases
export function Funil() {
  const { nomeLoja } = useContexto()
  const [fase, setFase] = useState<Fase>('SDR: até agendar')
  return (
    <>
      <Cabecalho titulo="Funil" apoio={nomeLoja} />
      <Opcoes rotulo="Fase" opcoes={Object.keys(fases) as Fase[]} valor={fase} aoMudar={setFase} />
      <div className="kanban">
        {fases[fase].map((e) => (
          <section className="coluna" key={e} aria-label={e}>
            <header><span>{e}</span><span>0</span></header>
            <p className="apoio">Nenhum cliente</p>
          </section>
        ))}
      </div>
    </>
  )
}

const abasFollow = [
  { rotulo: 'Hoje', caminho: '/follow-up' },
  { rotulo: 'Cadência', caminho: '/follow-up/cadencia' },
  { rotulo: 'Personalizados', caminho: '/follow-up/personalizados' },
  { rotulo: 'Histórico', caminho: '/follow-up/historico' },
]
const vaziosFollow = {
  hoje: ['Nada para aprovar hoje', 'As mensagens de follow-up do dia aparecem aqui para revisão antes do envio.'],
  personalizados: ['Nenhum follow-up personalizado', 'Os envios por data, como Natal e Ano-novo, aparecem aqui.'],
  historico: ['Nenhum follow-up enviado', 'Aqui você verá quem respondeu, agendou, não respondeu ou pediu para sair.'],
} as const
export function FollowUp({ aba }: { aba: keyof typeof vaziosFollow | 'cadencia' }) {
  const { nomeLoja } = useContexto()
  return (
    <>
      <Cabecalho titulo="Follow-up" apoio={nomeLoja}>
        {(aba === 'hoje' || aba === 'personalizados') && <Link className="botao botao-principal" to="/follow-up/novo">Novo follow-up</Link>}
      </Cabecalho>
      <Abas rotulo="Follow-up" itens={abasFollow} />
      {aba === 'cadencia' ? (
        <div className="kanban">
          {['Dia 1', 'Dia 3', 'Dia 5', 'Dia 7', 'Dia 30', 'Personalizados'].map((d) => (
            <section className="coluna" key={d} aria-label={d}>
              <header><span>{d}</span><span>0</span></header>
              <p className="apoio">Nenhum contato</p>
            </section>
          ))}
        </div>
      ) : (
        <Estado titulo={vaziosFollow[aba][0]}>{vaziosFollow[aba][1]}</Estado>
      )}
    </>
  )
}

export function Disparos() {
  const { nomeLoja } = useContexto()
  return (
    <>
      <Cabecalho titulo="Disparos" apoio={nomeLoja}>
        <Link className="botao botao-principal" to="/disparos/novo">Novo disparo</Link>
      </Cabecalho>
      <Cartao titulo="Todos os disparos">
        <Tabela titulo="Todos os disparos" colunas={['Disparo', 'Data', 'Contatos', 'Respostas', 'Situação']} linhas={[]} vazio="Nenhum disparo criado ainda." />
      </Cartao>
    </>
  )
}

export function Fila() {
  const { nomeLoja } = useContexto()
  const ordem = ['Lembretes de agenda', 'Follow-up da cadência', 'Follow-up personalizado', 'Disparo, que usa só o que sobrar']
  return (
    <>
      <Cabecalho titulo="Fila de envio" apoio={nomeLoja} />
      <div className="grade">
        <Cartao titulo="Limite de hoje por WhatsApp" className="c12"><p className="apoio">Nenhum WhatsApp conectado ainda.</p></Cartao>
        <Cartao titulo="Ordem de prioridade" className="c7">
          <ol>{ordem.map((o) => <li key={o}>{o}</li>)}</ol>
        </Cartao>
        <Cartao titulo="Próximas mensagens" destaque className="c5"><p className="apoio">A fila está vazia.</p></Cartao>
      </div>
      <p className="aviso">A conexão usada com o WhatsApp não é oficial. Os limites de envio diminuem o risco de bloqueio do número, mas não garantem que ele não aconteça.</p>
    </>
  )
}

export function Agenda() {
  const { nomeLoja } = useContexto()
  return (
    <>
      <Cabecalho titulo="Agenda" apoio={nomeLoja} />
      <Estado titulo="Nenhuma visita ou reunião">Os agendamentos da semana aparecem aqui.</Estado>
    </>
  )
}

export function Empresas() {
  return (
    <>
      <Cabecalho titulo="Empresas" apoio="Administração" />
      <Cartao>
        <Tabela titulo="Empresas" colunas={['Empresa', 'Gestor', 'WhatsApps', 'Usuários', 'Acesso']} linhas={[]} vazio="Nenhuma empresa cadastrada. O cadastro entra na etapa 2." />
      </Cartao>
    </>
  )
}

export function Usuarios() {
  return (
    <>
      <Cabecalho titulo="Usuários" apoio="Administração">
        <Link className="botao botao-principal" to="/usuarios/novo">Novo usuário</Link>
      </Cabecalho>
      <Cartao>
        <Tabela titulo="Usuários" colunas={['Usuário', 'Perfil', 'Empresa', 'WhatsApps que acessa', 'Último acesso', 'Situação']} linhas={[]} vazio="Nenhum usuário cadastrado. O cadastro entra na etapa 2." />
      </Cartao>
    </>
  )
}

export function Configuracoes() {
  return (
    <>
      <Cabecalho titulo="Configurações" apoio="Vale para todas as lojas" />
      <Cartao titulo="WhatsApps conectados" acao={<Link className="botao" to="/configuracoes/whatsapp">Conectar WhatsApp</Link>}>
        <Tabela titulo="WhatsApps conectados" colunas={['Loja', 'Vendedor', 'Número', 'Conexão', 'Limite por dia']} linhas={[]} vazio="Nenhum WhatsApp conectado ainda." />
      </Cartao>
      <Cartao titulo="Modelo de IA" acao={<Etiqueta>Disponível na etapa 5</Etiqueta>}>
        <p className="apoio">Só o administrador geral escolhe o provedor, o modelo e a chave usados na análise das conversas.</p>
        <div className="grade">
          <div className="c6">
            <Campo rotulo="Provedor">
              <select disabled defaultValue="">
                <option value="">Escolha o provedor</option>
                <option>OpenRouter</option>
                <option>OpenAI</option>
                <option>Anthropic</option>
              </select>
            </Campo>
          </div>
          <div className="c6">
            <Campo rotulo="Modelo">
              <select disabled><option>Escolha primeiro o provedor</option></select>
            </Campo>
          </div>
        </div>
      </Cartao>
    </>
  )
}

export function EmConstrucao({ titulo, apoio, voltar, etapa }: { titulo: string; apoio: string; voltar: string; etapa: number }) {
  return (
    <>
      <Cabecalho titulo={titulo} apoio={apoio}><Voltar para={voltar} /></Cabecalho>
      <Estado titulo="Esta tela ainda não funciona">O formulário entra na etapa {etapa}.</Estado>
    </>
  )
}

export function NaoEncontrada() {
  return (
    <>
      <Cabecalho titulo="Página não encontrada" apoio="O endereço não existe neste sistema" />
      <Estado titulo="Não achamos esta página" acao={<Link className="botao botao-principal" to="/dashboard">Ir para o Dashboard</Link>}>
        Confira o endereço ou use o menu.
      </Estado>
    </>
  )
}

/** Vitrine dos componentes, fora do menu. Os textos são exemplos, não dados. */
export function Componentes() {
  const [filtro, setFiltro] = useState<'Ativo' | 'Inativo'>('Ativo')
  return (
    <>
      <Cabecalho titulo="Componentes" apoio="Exemplos do design system, sem dados reais" />
      <Cartao titulo="Botões e filtros">
        <div className="acoes"><Botao principal>Principal</Botao><Botao>Secundário</Botao><Botao disabled>Desativado</Botao></div>
        <Opcoes rotulo="Exemplo de filtro" opcoes={['Ativo', 'Inativo'] as const} valor={filtro} aoMudar={setFiltro} />
      </Cartao>
      <Cartao titulo="Etiquetas">
        <div className="acoes"><Etiqueta>Neutra</Etiqueta><Etiqueta tom="sucesso">Conectado</Etiqueta><Etiqueta tom="atencao">Falhou</Etiqueta><Etiqueta tom="destaque">Sai hoje</Etiqueta><Etiqueta tom="forte">Compareceu</Etiqueta></div>
      </Cartao>
      <Cartao titulo="Campos"><Campo rotulo="Nome" ajuda="Texto de ajuda"><input /></Campo></Cartao>
    </>
  )
}
