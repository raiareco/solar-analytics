export type Perfil = 'administrador' | 'gestor' | 'vendedor'

export interface ItemMenu {
  rotulo: string
  caminho: string
  icone: string
  grupo: 'principal' | 'administracao'
  perfis: readonly Perfil[]
}

const todos = ['administrador', 'gestor', 'vendedor'] as const
const gestao = ['administrador', 'gestor'] as const

export const itensMenu: readonly ItemMenu[] = [
  { rotulo: 'Dashboard', caminho: '/dashboard', grupo: 'principal', perfis: todos, icone: 'M3 3h6v8H3zM11 3h6v5h-6zM11 11h6v6h-6zM3 14h6v3H3z' },
  { rotulo: 'Conversas', caminho: '/conversas', grupo: 'principal', perfis: todos, icone: 'M3 4h14v10H9l-4 3v-3H3z' },
  { rotulo: 'Funil', caminho: '/funil', grupo: 'principal', perfis: todos, icone: 'M3 3h4v14H3zM8.5 3h4v9h-4zM14 3h3v6h-3z' },
  { rotulo: 'Follow-up', caminho: '/follow-up', grupo: 'principal', perfis: todos, icone: 'M16.5 10a6.5 6.5 0 1 1-2-4.7M16.5 3v3.5H13M10 6.5V10l2.5 1.5' },
  { rotulo: 'Disparos', caminho: '/disparos', grupo: 'principal', perfis: todos, icone: 'M17 3L3 9l5 2.5L10.5 17zM17 3l-9 8.5' },
  { rotulo: 'Fila de envio', caminho: '/fila', grupo: 'principal', perfis: todos, icone: 'M3 5h14M3 10h9M3 15h5M15 11v6M12.5 14.5L15 17l2.5-2.5' },
  { rotulo: 'Agenda', caminho: '/agenda', grupo: 'principal', perfis: todos, icone: 'M3 5h14v12H3zM3 9h14M7 3v4M13 3v4' },
  { rotulo: 'Empresas', caminho: '/empresas', grupo: 'administracao', perfis: ['administrador'], icone: 'M3 17V5l7-2v14M10 8h7v9H3M6 8h1M6 11h1M13 11h1M13 14h1' },
  { rotulo: 'Usuários', caminho: '/usuarios', grupo: 'administracao', perfis: gestao, icone: 'M7.5 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 17c0-3 2.5-5 5.5-5s5.5 2 5.5 5M13 3.5a3 3 0 0 1 0 5.2M15 12.5c1.8.7 3 2.3 3 4.5' },
  { rotulo: 'Configurações', caminho: '/configuracoes', grupo: 'administracao', perfis: gestao, icone: 'M3 6h8M15 6h2M3 14h2M9 14h8M13 4v4M7 12v4' },
]

/** Só organiza o menu. A permissão de verdade será garantida no banco (RLS), na etapa 2. */
export function menuDoPerfil(perfil: Perfil): ItemMenu[] {
  return itensMenu.filter((item) => item.perfis.includes(perfil))
}
