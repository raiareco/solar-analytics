import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { NavLink } from 'react-router-dom'

export function Botao({ principal, className = '', ...resto }: ButtonHTMLAttributes<HTMLButtonElement> & { principal?: boolean }) {
  return <button type="button" className={`botao ${principal ? 'botao-principal' : ''} ${className}`} {...resto} />
}

export function Campo({ rotulo, ajuda, children }: { rotulo: string; ajuda?: string; children: ReactNode }) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      {children}
      {ajuda && <span className="campo-ajuda">{ajuda}</span>}
    </label>
  )
}

export function Cartao({ titulo, acao, destaque, className = '', children }: { titulo?: string; acao?: ReactNode; destaque?: boolean; className?: string; children: ReactNode }) {
  return (
    <section className={`cartao ${destaque ? 'cartao-destaque' : ''} ${className}`}>
      {titulo && (
        <div className="cabecalho">
          <h2>{titulo}</h2>
          {acao}
        </div>
      )}
      {children}
    </section>
  )
}

export type TomEtiqueta = 'neutra' | 'sucesso' | 'atencao' | 'destaque' | 'forte'
export function Etiqueta({ tom = 'neutra', children }: { tom?: TomEtiqueta; children: ReactNode }) {
  return <span className={`etiqueta etiqueta-${tom}`}>{children}</span>
}

export function Temperatura({ valor }: { valor: 'Quente' | 'Morno' | 'Frio' }) {
  return (
    <span className="temperatura" style={{ '--cor': `var(--${valor.toLowerCase()})` } as React.CSSProperties}>
      {valor}
    </span>
  )
}

interface PropsOpcoes<T extends string> {
  rotulo: string
  opcoes: readonly T[]
  valor: T
  aoMudar: (valor: T) => void
  segmento?: boolean
}
export function Opcoes<T extends string>({ rotulo, opcoes, valor, aoMudar, segmento }: PropsOpcoes<T>) {
  return (
    <div role="group" aria-label={rotulo} className={segmento ? 'segmento' : 'filtros'}>
      {opcoes.map((o) => (
        <button key={o} type="button" aria-pressed={o === valor} onClick={() => aoMudar(o)}>
          {o}
        </button>
      ))}
    </div>
  )
}

export function Abas({ rotulo, itens }: { rotulo: string; itens: readonly { rotulo: string; caminho: string }[] }) {
  return (
    <nav className="abas" aria-label={rotulo}>
      {itens.map((i) => (
        <NavLink key={i.caminho} to={i.caminho} end>
          {i.rotulo}
        </NavLink>
      ))}
    </nav>
  )
}

export function Tabela({ titulo, colunas, linhas, vazio }: { titulo: string; colunas: readonly string[]; linhas: readonly (readonly ReactNode[])[]; vazio: string }) {
  return (
    <div className="tabela-rolagem">
      <table className="tabela">
        <caption className="so-leitor">{titulo}</caption>
        <thead>
          <tr>{colunas.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
        </thead>
        <tbody>
          {linhas.length === 0 ? (
            <tr><td className="celula-vazia" colSpan={colunas.length}>{vazio}</td></tr>
          ) : (
            linhas.map((l, i) => <tr key={i}>{l.map((c, j) => <td key={j}>{c}</td>)}</tr>)
          )}
        </tbody>
      </table>
    </div>
  )
}

export function Estado({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <section className="estado">
      <h2>{titulo}</h2>
      <p>{children}</p>
      {acao}
    </section>
  )
}

export function Cabecalho({ titulo, apoio, children }: { titulo: string; apoio: string; children?: ReactNode }) {
  return (
    <header className="cabecalho">
      <div>
        <h1>{titulo}</h1>
        <p>{apoio}</p>
      </div>
      {children && <div className="acoes">{children}</div>}
    </header>
  )
}
