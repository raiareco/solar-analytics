# Progresso do Solar Analytics

## Decisões que mudam o prompt principal

Definidas em 21/12/2026. Valem mais que o texto de `PROMPT-PRINCIPAL.md` e das etapas.

| Assunto | Decisão |
|---|---|
| Nome | Solar Analytics, sem hífen. O endereço do repositório continua `solar-analytics` |
| Hospedagem | GitHub Pages. Sem Vercel |
| Repositório | Público, por escolha do responsável. É um projeto de estudo, sem venda neste momento |
| Primeiro administrador | A conta de e-mail da Raiar Marketing. O endereço completo não fica neste repositório público |
| Entrada de usuários | Sem convite por e-mail. Quem cria o usuário define a senha, e a pessoa já entra. Não há serviço de e-mail |
| Senha esquecida | A pessoa pede uma senha nova ao administrador ou ao gestor |
| IA | O administrador geral escolhe em Configurações o provedor (OpenRouter, OpenAI, Anthropic) e o modelo |
| n8n | Não será usado para nada neste sistema |

## Consequências técnicas

- O GitHub Pages só entrega arquivos prontos, sem servidor. Por isso o site usa Vite e React, no lugar do Next.js sugerido, com CSS próprio a partir de `tokens.css`.
- Tudo que precisa de servidor (WAHA, IA, fila, criação de usuários, tarefas agendadas) fica nas Edge Functions e no agendador do Supabase.
- As chaves da WAHA e da IA ficam cifradas no Supabase. A tela permite trocar a chave, mas nunca mostra a que está salva.
- Todo o código do site é visível a qualquer pessoa. A proteção dos dados depende da RLS e das funções do Supabase.
- Os endereços usam `#` (exemplo: `/#/dashboard`) para que atualizar a página funcione no GitHub Pages.

## Recursos

| Recurso | Situação |
|---|---|
| Supabase | Projeto "Solar Analytics", São Paulo, plano gratuito. Vazio |
| Site | `https://raiareco.github.io/solar-analytics/`, na branch `gh-pages`, gerada automaticamente |

## Etapa 1: base do projeto e design system

**Pronto**
- Design system: cores, fontes locais, logo e componentes. Vitrine em `/#/componentes`.
- Menu, seletor de loja, login e todas as telas do menu, sem dados.
- Verificação automática de tipos, lint, testes e chaves no GitHub.

**Ainda não funciona**
- Login. O botão Entrar só abre as telas, que estão vazias.
- Menu por perfil: a regra existe e está testada, mas o perfil está fixo em administrador até a etapa 2.
- Formulários de usuário, WhatsApp, follow-up e disparo, que entram nas etapas próprias.

## Pendências

- Etapa 2: definir a senha do primeiro administrador direto no painel do Supabase, nunca na conversa nem no código.
- Antes de usar conversas reais: avaliar o plano pago do Supabase, porque o gratuito tem limite de 500 MB, não inclui backup e pausa após uma semana sem uso.
- Antes da etapa 4: definir por quanto tempo guardar mensagens e mídias.
