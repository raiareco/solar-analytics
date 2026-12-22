# Design system da Solar Data

Veja `design-system.png` ou abra `design-system.html`. Os valores prontos para o código estão em `tokens.css`.

## Logo

| Arquivo (`logo/`, em SVG e PNG) | Onde usar |
|---|---|
| `logo-laranja` | Sobre azul-marinho: menu e login |
| `logo-duas-cores` | Sobre branco: documentos e e-mails |
| `logo-azul` | Sobre branco ou laranja, em uma cor |
| `simbolo-laranja` | Ícone do site e avatar sobre azul |
| `simbolo-duas-cores` | Ícone sobre branco |

Prefira SVG. Não redesenhe, não mude as cores, não estique e não aplique sombra. Deixe ao redor um espaço de pelo menos metade da altura do símbolo.

## Cores

| Uso | Cor |
|---|---|
| Azul-marinho, base da marca, menu e textos | `#1C294D` |
| Laranja, ação principal e destaque | `#F3652C` |
| Fundo das páginas | `#F4F6FB` |
| Cartões | `#FFFFFF`, borda `#E1E5EF` |
| Texto de apoio | `#566080` |
| Link e número de destaque sobre branco | `#A93C0E` |
| Seleção e aviso suave | `#FDEFE8` e `#FDE6DC` |
| Coluna do Kanban e etiqueta neutra | `#E6EAF5` |
| Sucesso | texto `#17573A` sobre `#DDF0E5` |
| Atenção e falha | texto `#7F2C09` sobre `#FBD9CA` |
| Quente, Morno, Frio | `#F3652C`, `#D9A21B`, `#5B7FC7`, sempre com o nome ao lado |

**Regra importante:** sobre laranja, o texto é azul-marinho (contraste 4,6). Branco sobre laranja tem 3,1 e não deve ser usado em texto. Laranja puro também não serve para texto sobre branco: use `#A93C0E`.

## Tipografia

- **Marcellus**, só no título da página e em títulos de destaque. 36 px, peso normal.
- **Instrument Sans**, em todo o resto. Corpo 14 px, menu 15 px, título de cartão 17 px, seção 20 px, números 28 a 34 px em negrito, mínimo 12 px.
- Textos em frase normal, sem tudo em maiúsculas.

As duas fontes estão em `fontes/`, com as licenças.

## Componentes

| Componente | Especificação |
|---|---|
| Menu lateral | 240 px, azul. Item de 44 px, raio 8. Ativo: fundo laranja, texto azul em negrito |
| Seletor de loja | Topo do menu, 56 px, fundo `#26355F`, borda `#46547F`, raio 10. Lista branca com sombra |
| Botão principal | Laranja, texto azul em negrito, 46 px, raio 8. Um por área |
| Botão secundário | Branco, borda `#8A94B0`, texto azul |
| Campo | Branco, borda `#8A94B0`, 44 px, raio 8, rótulo sempre visível |
| Cartão | Branco, borda, raio 14, 24 px de espaço interno, sem sombra |
| Cartão de destaque | Azul, texto branco, um por tela |
| Filtro em botões | 44 px. Ativo: azul com texto branco |
| Abas | Linha laranja de 3 px embaixo da ativa |
| Etiqueta | 12 px em negrito, raio 6 |
| Tabela | Linhas finas, cabeçalho em texto de apoio, rolagem lateral no celular |
| Coluna do Kanban | `#E6EAF5`, raio 12, cartões brancos com raio 10 |
| Barra de limite | Lembrete `#7C8DBD`, follow-up azul, disparo laranja, livre `#E6EAF5` |
| Conversa | Cliente à esquerda, branco. Vendedor à direita, azul. Fundo `#E9EDF6` |

**Anel da nota:** inspirado no símbolo do logo. Trilho fino de 2 px em azul e progresso grosso de 14 px em laranja, começando em 170 graus, com a nota no centro. É a assinatura visual do sistema, então use só para a nota.

## Layout

- Conteúdo com 40 px nas laterais no computador e 16 px no celular. Espaço de 20 a 24 px entre blocos.
- No celular, o menu vira um painel recolhível, com o seletor de loja sempre à mão.
- Ícones de linha, 20 px, traço de 1,6.

## Acessibilidade e textos

- Área de toque de 44 px, foco visível e uso completo por teclado.
- Contraste mínimo de 4,5 em textos. A cor nunca é a única informação.
- Respeite a preferência de reduzir movimento.
- O botão diz o que acontece: "Aprovar todos (15)", "Pausar disparos". Erros explicam como resolver.
