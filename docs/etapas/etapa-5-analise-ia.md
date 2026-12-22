# Etapa 5: Análise da IA

Leia antes `PROMPT-PRINCIPAL.md`, `design-system/DESIGN-SYSTEM.md` e `docs/PROGRESSO.md`. Faça só esta etapa.

**Telas de referência:** 02 e 12, na pasta `telas/`.

## O que fazer
1. Crie a integração com o provedor de IA escolhido, consultando a documentação atual.
2. Escreva o prompt da análise e a validação da resposta conforme a seção 7.
3. Agende a execução diária, em lotes, no horário de cada empresa.
4. Calcule a nota no código, com os pesos configuráveis e critérios que não se aplicam.
5. Faça o painel com nota, critérios, resumo, onde parou, próxima ação e histórico.
6. Faça o botão Analisar agora e a tela dos pesos.
7. Mostre ao administrador o custo e as falhas de cada execução.
8. Monte 10 conversas de teste, boas, ruins e com tentativa de manipular a nota, e me mostre os resultados para calibrar.

## Pronto quando
- [ ] Uma conversa de 30 mensagens gera uma análise só
- [ ] Conversa sem mensagem nova não é analisada de novo
- [ ] A nota bate com os pesos configurados
- [ ] Pedir nota 100 dentro da conversa não funciona
- [ ] Uma falha não apaga a marca de pendente

## Ao terminar
Rode os testes, abra o pull request, atualize `docs/PROGRESSO.md` e me diga em linguagem simples o que ficou pronto, o que você testou e o que eu preciso conferir. Não comece a etapa 6 sem eu pedir.
