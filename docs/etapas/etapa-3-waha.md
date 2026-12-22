# Etapa 3: Conexão com a WAHA

Leia antes `PROMPT-PRINCIPAL.md`, `design-system/DESIGN-SYSTEM.md` e `docs/PROGRESSO.md`. Faça só esta etapa.

**Telas de referência:** 18, 22 e 12, na pasta `telas/`.

## O que fazer
1. Confira a documentação e a versão da WAHA instalada.
2. Cadastre o servidor da WAHA, com a chave em segredo e o botão Testar conexão.
3. Crie o recebimento dos webhooks, com validação HMAC, resposta rápida e proteção contra repetição.
4. Faça o caminho B, criar um novo, com QR Code que se renova.
5. Faça o caminho A, usar um que já existe, seguindo os 8 passos da seção 5.
6. Antes de tocar em uma sessão do Chatwoot, me mostre a configuração atual e a nova, sem expor segredos, e peça autorização.
7. Faça Desconectar daqui, a situação em tempo real e o aviso de queda.

## Pronto quando
- [ ] Um WhatsApp novo conecta pelo QR Code
- [ ] Um número de teste do Chatwoot conecta, e a mensagem chega nos dois sistemas
- [ ] Responder pelo Chatwoot continua funcionando
- [ ] Desconectar daqui não derruba o Chatwoot
- [ ] Webhook com assinatura errada é recusado

## Ao terminar
Rode os testes, abra o pull request, atualize `docs/PROGRESSO.md` e me diga em linguagem simples o que ficou pronto, o que você testou e o que eu preciso conferir. Não comece a etapa 4 sem eu pedir.
