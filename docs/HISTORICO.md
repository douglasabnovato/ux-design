# Histórico do README

Trechos que saíram do README em 25/12/2026, sem mudança no texto. O estado atual está no README e no MVP.md.

## Estado e próximos passos (conferido em 24/11/2026)

Projeto de estudo (nível N1). Site publicado: [douglasabnovato.github.io/ux-design](https://douglasabnovato.github.io/ux-design/) (HTTP 200 em 24/11/2026; a `main` está no commit `4bffb71`, de 19/11/2026, com o CI e o Pages verdes). **Finalizado: sim**, com 9 de 10 critérios aplicáveis atendidos. O que falta (critério 9) depende do responsável: #31 e #46. Os alertas do Dependabot foram ligados em 16/11/2026 e mostram 0 abertos (15h08), com `npm audit --omit=dev` sem vulnerabilidades (#45). A `main` exige PR e o job `verificar` do CI verde.

**Na `main` desde 19/11/2026** (PR #55, a sprint de 19/11; CI run 44527849148 e Pages run 44527848625 verdes):
- axe nas páginas dos 5 projetos com case, com 25 testes Playwright no total ([#48](https://github.com/douglasabnovato/ux-design/issues/48), PR #54).
- Os 29 arquivos `.skp` saíram do repositório ([#33](https://github.com/douglasabnovato/ux-design/issues/33)).

**Ciclo de 16/11/2026** (PR #49, também na `main` pelo PR #55)
- axe sem violações no catálogo, no filtro e no case aberto, dentro dos testes Playwright (critério 8).
- Foco visível pelo teclado conferido em teste.
- Botão "Pausar" no carrossel de destaques (WCAG 2.2.2), com teste.
- O "Fale comigo" esconde o WhatsApp enquanto o número não existir (#47), com teste.
- README com os números atuais e `docs/DEPLOY.md` com o passo a passo do Pages.

**Ciclos anteriores:** citação de cliente como ilustrativa (10/11/2026, PR #44); CSS local no lugar do w3schools.com e foco preso no modal (09/11/2026, PR #40). Todos na `main` desde o PR #42.

**O que queremos fazer**
- [#45](https://github.com/douglasabnovato/ux-design/issues/45) Alertas do Dependabot ligados em 16/11/2026, com 0 abertos; a issue fica com o responsável para fechar.
- [#31](https://github.com/douglasabnovato/ux-design/issues/31) Confirmar os clientes citados no catálogo (responsável).
- [#46](https://github.com/douglasabnovato/ux-design/issues/46) Decidir o uso das imagens do catálogo com dados de terceiros (responsável).
- [#47](https://github.com/douglasabnovato/ux-design/issues/47) Decidir o número de WhatsApp do "Fale comigo" (responsável).
- [#32](https://github.com/douglasabnovato/ux-design/issues/32) Validar com uma pessoa de fora (validação de produto, responsável).
- [#39](https://github.com/douglasabnovato/ux-design/issues/39) Decidir se o histórico do Git deve ser enxugado (responsável).
- [#34](https://github.com/douglasabnovato/ux-design/issues/34) Converter as imagens pesadas para webp.

**Onde está a documentação**
- Estado e critérios: [docs/MVP.md](MVP.md).
- Plano do ciclo: [docs/PLANO-DE-ACAO.md](PLANO-DE-ACAO.md), seção "Ciclo de 16/11/2026".
- Publicação no GitHub Pages: [docs/DEPLOY.md](DEPLOY.md).
- Teoria de UX usada nos cases: [docs/ux-teoria](ux-teoria).
