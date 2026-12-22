# Etapa 2: Empresas, usuários e permissões

Leia antes `PROMPT-PRINCIPAL.md`, `design-system/DESIGN-SYSTEM.md` e `docs/PROGRESSO.md`. Faça só esta etapa.

**Telas de referência:** 14, 15, 16, 17 e 21, na pasta `telas/`.

## O que fazer
1. Crie as tabelas de acesso e as políticas de RLS da seção 4.
2. Faça login, convite, criação de senha, recuperação e saída.
3. Crie o primeiro administrador por um processo seguro, sem senha no código.
4. Faça as telas Empresas, Usuários e Novo usuário, com edição e desativação.
5. Faça a troca de vendedor de um WhatsApp guardando o histórico.
6. Ligue o seletor de loja e o menu às permissões.
7. Escreva testes automáticos para cada linha da tabela de permissões.

## Pronto quando
- [ ] Administrador cria uma empresa e convida um gestor
- [ ] Gestor com "todas as lojas" vê uma loja criada depois
- [ ] Vendedor com 2 lojas vê só as 2, inclusive abrindo endereços diretamente
- [ ] Gestor não consegue criar administrador nem outro gestor
- [ ] Usuário desativado perde o acesso

## Ao terminar
Rode os testes, abra o pull request, atualize `docs/PROGRESSO.md` e me diga em linguagem simples o que ficou pronto, o que você testou e o que eu preciso conferir. Não comece a etapa 3 sem eu pedir.
