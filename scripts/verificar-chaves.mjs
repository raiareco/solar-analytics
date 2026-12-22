// Impede que uma chave secreta chegue ao GitHub. Mostra só o arquivo, nunca o valor.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const padroes = [
  ['chave secreta do Supabase', /sb_secret_[A-Za-z0-9_-]{16,}/],
  ['token JWT', /eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}/],
  ['chave de IA', /\bsk-[A-Za-z0-9_-]{20,}/],
  ['token do GitHub', /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ['chave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
]
const arquivos = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter((a) => a && existsSync(a))

const problemas = []
for (const arquivo of arquivos) {
  if (/(^|\/)\.env($|\.)/.test(arquivo) && !arquivo.endsWith('.env.example')) problemas.push(`${arquivo}: arquivo .env não pode ser enviado`)
  const texto = readFileSync(arquivo, 'utf8')
  for (const [nome, padrao] of padroes) if (padrao.test(texto)) problemas.push(`${arquivo}: parece conter ${nome}`)
}
if (problemas.length) {
  console.error(problemas.join('\n'))
  process.exit(1)
}
console.log(`Nenhuma chave encontrada em ${arquivos.length} arquivos.`)
