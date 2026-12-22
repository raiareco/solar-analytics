import { useState } from 'react'
import { AnelNota } from '../componentes/AnelNota'
import { Cabecalho, Cartao, Opcoes, Tabela } from '../componentes/Basicos'
import { useContexto } from '../componentes/Estrutura'

const periodos = ['7 dias', '30 dias'] as const
const etapas = ['Boas-vindas', 'Qualificação', 'Desenvolvimento', 'Convite', 'Agendado', 'Proposta', 'Fechado']

export function Dashboard() {
  const { nomeLoja } = useContexto()
  const [periodo, setPeriodo] = useState<(typeof periodos)[number]>('30 dias')
  const numeros = [
    ['Conversas', `nos últimos ${periodo}`],
    ['Agendamentos', 'das conversas'],
    ['Vendas fechadas', 'dos agendados'],
    ['Esperando o vendedor', 'clientes sem resposta agora'],
  ]
  return (
    <>
      <Cabecalho titulo="Dashboard" apoio={nomeLoja}>
        <Opcoes rotulo="Período" opcoes={periodos} valor={periodo} aoMudar={setPeriodo} segmento />
      </Cabecalho>
      <Cartao className="resumo">
        <div className="resumo-nota">
          <AnelNota nota={null} />
          <div>
            <h2>Nota média do atendimento</h2>
            <p className="apoio">De 0 a 100, dada pela IA</p>
          </div>
        </div>
        <dl className="numeros">
          {numeros.map(([rotulo, nota]) => (
            <div key={rotulo}>
              <dt>{rotulo}</dt>
              <dd className="valor">–</dd>
              <dd className="nota">{nota}</dd>
            </div>
          ))}
        </dl>
      </Cartao>
      <div className="grade">
        <Cartao titulo="Funil de atendimento" className="c7">
          {etapas.map((e) => (
            <div className="barra-linha" key={e}>
              <span>{e}</span>
              <span className="barra" />
              <b>–</b>
            </div>
          ))}
          <p className="apoio">Os números aparecem depois que o primeiro WhatsApp for conectado.</p>
        </Cartao>
        <Cartao titulo="Follow-ups de hoje" destaque className="c5">
          <p className="apoio">Nenhuma mensagem aguardando aprovação</p>
          <ul className="linhas">
            {['Dia 1', 'Dia 3', 'Dia 5', 'Dia 7', 'Dia 30', 'Personalizados'].map((d) => (
              <li key={d}><span>{d}</span><b>–</b></li>
            ))}
          </ul>
        </Cartao>
        <Cartao titulo="Comparação entre lojas" className="c7">
          <Tabela titulo="Comparação entre lojas" colunas={['Loja', 'Nota', 'Conversas', 'Agendados', 'Fechados']} linhas={[]} vazio="Nenhuma loja conectada ainda." />
        </Cartao>
        <Cartao titulo="Por que as conversas param" className="c5">
          <p className="apoio">Os motivos aparecem depois da primeira análise da IA.</p>
        </Cartao>
      </div>
    </>
  )
}
