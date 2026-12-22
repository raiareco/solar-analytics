# Etapa 8: Fila de envio e disparos

Leia antes `PROMPT-PRINCIPAL.md`, `design-system/DESIGN-SYSTEM.md` e `docs/PROGRESSO.md`. Faça só esta etapa.

**Telas de referência:** 10, 11 e 13, na pasta `telas/`.

## O que fazer
1. Crie a fila única, com reserva atômica, prioridades, limites, intervalos e horários da seção 9.
2. Faça a tela Fila de envio, com limite por número, próximas mensagens, regras, pausa e freio.
3. Faça Disparos e Novo disparo, com CSV, prévia, progresso e pausa.
4. Implemente o aquecimento de número novo, os pedidos para sair e o tratamento dos erros 463 e 475.
5. Teste com simulação: dois processos ao mesmo tempo, queda da WAHA no meio e limite estourado.
6. Só depois, com minha autorização, envie mensagens reais para 2 ou 3 números meus.

## Pronto quando
- [ ] Com limite 10, os follow-ups saem e o disparo espera
- [ ] Ninguém recebe duas mensagens automáticas no mesmo dia
- [ ] Pausar disparos mantém os follow-ups
- [ ] Quem responde SAIR não recebe mais nada automático
- [ ] Queda da WAHA não gera envio duplicado

## Ao terminar
Rode os testes, abra o pull request, atualize `docs/PROGRESSO.md` e me diga em linguagem simples o que ficou pronto, o que você testou e o que eu preciso conferir. Não comece a etapa 9 sem eu pedir.
