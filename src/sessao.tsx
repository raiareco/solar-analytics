import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Api, Dados, Usuario } from './dados'

interface Sessao {
  api: Api
  estado: 'carregando' | 'fora' | 'sem-acesso' | 'erro' | 'dentro'
  erro: string
  eu: Usuario | null
  dados: Dados
  /** Empresa em que a pessoa está. O administrador escolhe na tela Empresas. */
  empresaId: string | null
  entrarNaEmpresa(id: string): void
  recarregar(): Promise<void>
  sair(): Promise<void>
}

const vazio: Dados = { empresas: [], usuarios: [], lojas: [], gestorLojas: [], vendedores: [] }
const Contexto = createContext<Sessao | null>(null)
const CHAVE_EMPRESA = 'solar-analytics:empresa'
const INTERVALO_CONFERENCIA = 60_000

const guardar = (id: string) => { try { localStorage.setItem(CHAVE_EMPRESA, id) } catch { /* sem armazenamento, vale só nesta visita */ } }
const lembrar = () => { try { return localStorage.getItem(CHAVE_EMPRESA) } catch { return null } }

export function ProvedorSessao({ api, children }: { api: Api; children: ReactNode }) {
  const [quem, setQuem] = useState<string | null | undefined>(undefined)
  const [carga, setCarga] = useState<{ de: string; dados: Dados } | null>(null)
  const [erro, setErro] = useState('')
  const [escolhida, setEscolhida] = useState<string | null>(lembrar)
  const pedido = useRef(0)

  useEffect(() => api.observarSessao(setQuem), [api])

  const recarregar = useCallback(async () => {
    if (!quem) return
    const meu = ++pedido.current
    try {
      const dados = await api.carregar()
      // Só a resposta mais recente vale, para uma lenta não desfazer uma nova.
      if (meu !== pedido.current) return
      setCarga({ de: quem, dados })
      setErro('')
    } catch (e) {
      if (meu === pedido.current) setErro((e as Error).message)
    }
  }, [api, quem])

  useEffect(() => {
    if (!quem) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o estado só muda depois da resposta do servidor
    void recarregar()
    api.registrarAcesso().catch(() => undefined)
    // Percebe na tela uma mudança de acesso feita por outra pessoa. No banco, ela já vale na hora.
    const conferir = () => { if (document.visibilityState === 'visible') void recarregar() }
    const relogio = setInterval(conferir, INTERVALO_CONFERENCIA)
    document.addEventListener('visibilitychange', conferir)
    return () => {
      // Ao sair, descarta qualquer resposta que ainda esteja a caminho.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      pedido.current++
      clearInterval(relogio)
      document.removeEventListener('visibilitychange', conferir)
    }
  }, [api, quem, recarregar])

  const valor = useMemo<Sessao>(() => {
    const dados = carga && carga.de === quem ? carga.dados : null
    const eu = dados?.usuarios.find((u) => u.id === quem) ?? null
    const estado: Sessao['estado'] =
      quem === undefined ? 'carregando' : quem === null ? 'fora' : !dados ? (erro ? 'erro' : 'carregando') : eu?.ativo ? 'dentro' : 'sem-acesso'
    const empresas = dados?.empresas ?? []
    const empresaId = eu?.empresa_id ?? empresas.find((e) => e.id === escolhida)?.id ?? empresas[0]?.id ?? null
    return {
      api, estado, erro, eu, dados: dados ?? vazio, empresaId, recarregar,
      entrarNaEmpresa: (id) => { setEscolhida(id); guardar(id) },
      sair: () => api.sair(),
    }
  }, [api, carga, erro, escolhida, quem, recarregar])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useSessao(): Sessao {
  const s = useContext(Contexto)
  if (!s) throw new Error('useSessao fora do ProvedorSessao')
  return s
}

/** Executa uma gravação, mostra o erro e recarrega os dados. */
export function useAcao() {
  const { recarregar } = useSessao()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const executar = async (acao: () => Promise<void>): Promise<boolean> => {
    setEnviando(true)
    setErro('')
    try {
      await acao()
      await recarregar()
      return true
    } catch (e) {
      setErro((e as Error).message)
      return false
    } finally {
      setEnviando(false)
    }
  }
  return { enviando, erro, executar }
}
