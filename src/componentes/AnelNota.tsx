/** Anel da nota: assinatura visual do sistema. Use só para a nota do atendimento. */
export function AnelNota({ nota, tamanho = 132 }: { nota: number | null; tamanho?: number }) {
  const valor = nota === null ? 0 : Math.round(Math.min(100, Math.max(0, nota)))
  const descricao = nota === null ? 'Ainda sem nota' : `Nota ${valor} de 100`
  return (
    <svg className="anel" width={tamanho} height={tamanho} viewBox="0 0 132 132" role="img" aria-label={descricao}>
      <circle cx="66" cy="66" r="56" fill="none" stroke="var(--azul)" strokeWidth="2" />
      {valor > 0 && (
        <circle data-testid="progresso" cx="66" cy="66" r="56" fill="none" stroke="var(--laranja)" strokeWidth="14" pathLength={100} strokeDasharray={`${valor} 100`} transform="rotate(170 66 66)" />
      )}
      <text x="66" y="78" textAnchor="middle" fontSize="38" fontWeight="700" fill="var(--azul)" fontFamily="var(--fonte-texto)">
        {nota === null ? '–' : valor}
      </text>
    </svg>
  )
}
