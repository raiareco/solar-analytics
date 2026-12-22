import { useEffect, useRef, useState } from 'react'

export interface Loja {
  id: string
  nome: string
  vendedor: string
  conectado: boolean
}

interface Props {
  empresa: string
  lojas: readonly Loja[]
  /** null significa "Todas as lojas" que a pessoa pode ver. */
  selecionada: string | null
  aoSelecionar: (id: string | null) => void
}

export function SeletorLoja({ empresa, lojas, selecionada, aoSelecionar }: Props) {
  const [aberto, setAberto] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setAberto(false)
      botao.current?.focus()
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [aberto])

  const total = lojas.length === 1 ? '1 WhatsApp' : `${lojas.length} WhatsApps`
  const opcoes = [
    { id: null as string | null, nome: 'Todas as lojas', apoio: `${empresa} · ${total}` },
    ...lojas.map((l) => ({ id: l.id as string | null, nome: l.nome, apoio: `${l.vendedor} · ${l.conectado ? 'conectado' : 'desconectado'}` })),
  ]
  const atual = opcoes.find((o) => o.id === selecionada) ?? opcoes[0]!

  return (
    <div className="seletor" ref={caixa}>
      <button ref={botao} type="button" className="seletor-botao" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <span className="seletor-texto">
          <span className="so-leitor">Trocar de loja. Atual:</span>
          <strong>{atual.nome}</strong>
          <span>{atual.apoio}</span>
        </span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--laranja)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 6l4-4 4 4M4 10l4 4 4-4" />
        </svg>
      </button>
      {aberto && (
        <div className="seletor-lista" role="group" aria-label="Lojas">
          {opcoes.map((o) => (
            <button
              key={o.id ?? 'todas'}
              type="button"
              aria-pressed={o.id === atual.id}
              onClick={() => {
                aoSelecionar(o.id)
                setAberto(false)
                botao.current?.focus()
              }}
            >
              <strong>{o.nome}</strong>
              <span>{o.apoio}</span>
            </button>
          ))}
          {lojas.length === 0 && <span className="seletor-vazio">As lojas aparecem aqui quando o primeiro WhatsApp for conectado.</span>}
        </div>
      )}
    </div>
  )
}
