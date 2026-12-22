import { useState } from 'react'
import { Botao, Campo } from './Basicos'

export const TAMANHO_MINIMO = 10
// Sem caracteres que se confundem ao ditar ou copiar, como 0 e O, 1 e l.
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'

export function gerarSenha(tamanho = 14): string {
  let senha = ''
  while (senha.length < tamanho) {
    const [n] = crypto.getRandomValues(new Uint8Array(1))
    // Descarta a sobra para todas as letras terem a mesma chance.
    if (n! < 256 - (256 % LETRAS.length)) senha += LETRAS[n! % LETRAS.length]
  }
  return senha
}

/** Senha criada para outra pessoa. Fica visível para poder ser copiada e entregue. */
export function CampoSenhaNova({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  const [copiada, setCopiada] = useState(false)
  const mudar = (v: string) => { setCopiada(false); aoMudar(v) }
  return (
    <div className="campo-senha">
      <Campo rotulo="Senha" ajuda={`Pelo menos ${TAMANHO_MINIMO} caracteres. Copie agora: depois de salvar, ela não aparece mais.`}>
        <input type="text" autoComplete="off" spellCheck={false} required minLength={TAMANHO_MINIMO} maxLength={72} value={valor} onChange={(e) => mudar(e.target.value)} />
      </Campo>
      <div className="acoes">
        <Botao onClick={() => mudar(gerarSenha())}>Gerar senha</Botao>
        <Botao disabled={!valor} onClick={() => navigator.clipboard.writeText(valor).then(() => setCopiada(true), () => setCopiada(false))}>
          {copiada ? 'Senha copiada' : 'Copiar senha'}
        </Botao>
      </div>
    </div>
  )
}
