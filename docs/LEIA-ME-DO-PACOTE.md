# Solar Data: pacote para criar o sistema

## Como usar na outra conta do Claude

1. Confirme que GitHub, Supabase e Vercel estão conectados naquela conta.
2. Abra uma conversa nova e anexe o arquivo `solar-data-sistema.zip` inteiro.
3. Cole o texto abaixo.

> Leia primeiro o arquivo PROMPT-PRINCIPAL.md deste pacote, depois o design-system/DESIGN-SYSTEM.md, e olhe as imagens da pasta telas. Em seguida, faça a etapa 1, que está em etapas/etapa-1-base.md. Antes de criar qualquer coisa, me diga o que encontrou no GitHub e no Supabase e faça as perguntas que faltarem.

4. Quando a etapa terminar, faça os testes listados nela. Se estiver tudo certo, peça a próxima: "Faça a etapa 2, em etapas/etapa-2-usuarios.md".

Faça uma etapa por vez. Se abrir uma conversa nova no meio do caminho, diga: "Leia docs/PROMPT-PRINCIPAL.md e docs/PROGRESSO.md no repositório e continue na etapa X". A etapa 1 já copia este pacote para dentro do repositório.

## O que tem aqui

| Item | Para que serve |
|---|---|
| `PROMPT-PRINCIPAL.md` | Tudo sobre o sistema: regras, telas, usuários, banco e segurança |
| `etapas/` | Um prompt para cada uma das 9 etapas, com os testes |
| `telas/*.png` | Imagens das 18 telas e de 4 variações |
| `telas/html/` | As mesmas telas em HTML. Abra `14-login.html` no navegador e use o menu |
| `telas/codigo-original/` | Código do protótipo, com o comportamento de filtros e botões |
| `design-system/` | Logo, cores, fontes, componentes e `tokens.css` |

## Tenha em mãos

- Endereço e chave de administrador da WAHA
- Chave do provedor de IA que vai analisar as conversas
- E-mail do primeiro administrador

Não cole chaves na conversa. O Claude vai dizer onde cadastrar cada uma, nas áreas de segredos do Supabase e da Vercel.
