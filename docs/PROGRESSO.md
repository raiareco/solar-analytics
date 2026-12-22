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
| Supabase | Projeto "Solar Analytics", São Paulo, plano gratuito |
| Site | `https://raiareco.github.io/solar-analytics/`, na branch `gh-pages`, gerada automaticamente |

## Etapa 1: base do projeto e design system

**Pronto**
- Design system: cores, fontes locais, logo e componentes. Vitrine em `/#/componentes`.
- Menu, seletor de loja, login e todas as telas do menu, sem dados.
- Verificação automática de tipos, lint, testes e chaves no GitHub.

**Ainda não funciona**
- Formulários de WhatsApp, follow-up e disparo, que entram nas etapas próprias.

## Etapa 2: empresas, usuários e permissões

**Situação: código pronto e testado localmente. Falta aplicar no Supabase e publicar.**

**No código**
- Tabelas de acesso com RLS, em `supabase/migrations`. O site só lê as tabelas. Toda gravação passa por funções que conferem quem pediu.
- Função de servidor `usuarios`, que cria logins, troca senhas e bloqueia acessos. É a única que usa a chave de serviço.
- Login, saída, troca da própria senha, telas Empresas, Usuários, Novo usuário e edição.
- Lojas e troca de vendedor, em Configurações, com o histórico de cada período.
- Testes de cada linha da tabela de permissões, em `src/testes/permissoes.teste.ts`, com as migrações reais em um PostgreSQL local.

**Decisões**
- A loja é criada em Configurações e recebe o WhatsApp na etapa 3. No protótipo, ela nascia junto com a conexão.
- Quem é gestor de uma lista de lojas não altera um vendedor que também atua fora dela.
- A edição não dá nem tira o perfil de administrador. Um novo administrador é criado em Novo usuário.
- A senha tem no mínimo 10 caracteres. Quem recebeu uma senha pode trocá-la em "Trocar minha senha".
- O e-mail do primeiro administrador é gravado só no banco. A conta precisa ser criada no painel do Supabase para receber o perfil.

**Para concluir, nesta ordem**
1. Aplicar a migração no Supabase.
2. Publicar a função `usuarios`, com `verify_jwt` desligado, porque ela mesma confere a sessão.
3. Gravar o e-mail autorizado em `privado.primeiro_administrador`.
4. O responsável cria a conta no painel do Supabase e desliga o cadastro público.
5. Publicar o site e testar o login de verdade.

## Pendências

- Antes de usar conversas reais: avaliar o plano pago do Supabase, porque o gratuito tem limite de 500 MB, não inclui backup e pausa após uma semana sem uso.
- Antes da etapa 4: definir por quanto tempo guardar mensagens e mídias.
