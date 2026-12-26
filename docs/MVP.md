# MVP — critérios

> Fonte única do estado. Conferido em 24/11/2026 contra a `main` (`4bffb71`, PR #55 de 19/11/2026, CI run 44527849148 verde; site com HTTP 200). Tabela atual de 16/11/2026 (ciclo de 16/11/2026; critério 9 revisto às 15h08, com os alertas do Dependabot ligados; plano em [`PLANO-DE-ACAO.md`](PLANO-DE-ACAO.md)). As tabelas anteriores estão em "Histórico", no fim.

**Nível:** Estudo (N1). Critérios 5 (medição) e 7 (LCP no ar) não se aplicam e saem da conta.

**Resumo:** 9 de 10 aplicáveis atendidos

**Finalizado:** sim

Falta só o critério 9, que depende do responsável, com issues `depende-do-responsavel`: decidir cada cliente citado (#31) e decidir as imagens com dados de terceiros (#46). Os alertas do Dependabot, ligados em 16/11/2026, não seguram mais o critério.

**Hipótese.** Acreditamos que mostrar o case com o antes e o depois faz quem avalia abrir ao menos 2 cases na mesma visita. Saberemos quando, em pelo menos 3 de 5 visitas de pessoas de fora (#32), 2 ou mais cases forem abertos. Meta decidida pelo coordenador em 10/11/2026 (decisão D1), revisável pelo responsável.

**Fora do MVP.** Novos projetos e cases (#37), migrações pedidas na #1 que não entraram, enxugar o histórico do Git (#39) e medição de uso (N1).

| # | Critério | Como verificar | Situação em 16/11/2026 |
|---|---|---|---|
| 1 | Problema e público claros | Dá para explicar em uma frase | Atende: catálogo de projetos de UX com o antes e o depois de cada um, para quem avalia o trabalho (README, topo) |
| 2 | Hipótese a validar | Aposta escrita, com meta | Atende: hipótese acima, com a meta "2 cases em 3 de 5 visitas" e o "saberemos quando" |
| 3 | Fluxo principal completo | Teste de ponta a ponta no navegador (Playwright), no CI | Atende: `npx playwright test`, 16/11/2026: 20 de 20 passaram localmente. O catálogo abre, o filtro por teclado reduz a lista, Enter abre o case com o foco no "Fechar", o Tab fica no modal e Esc fecha (`tests/catalogo.spec.mjs`). No CI: job `verificar`, run [43813997478](https://github.com/douglasabnovato/ux-design/actions/runs/43813997478), 16/11/2026: 20 passed (PR #49) |
| 4 | Escopo enxuto | O que não entra está registrado | Atende: "Fora do MVP", acima |
| 5 | Medição de uso | A métrica principal é coletada | Não se aplica (N1) |
| 6 | Falhas tratadas | Erro, vazio e carregamento têm resposta | Atende: `npx playwright test`, 16/11/2026: catálogo com erro 500 (com "Tentar de novo"), sem rede e vazio passam; o "Fale comigo" esconde o WhatsApp sem número, em vez de abrir uma conversa que não existe (#47) |
| 7 | Desempenho aceitável | LCP de até 2,5 s no celular | Não se aplica (N1). Registro: mediana de 2,85 s em 02/11/2026 |
| 8 | Acessibilidade básica | axe e teclado | Atende: `npx playwright test tests/acessibilidade.spec.mjs`, 16/11/2026: axe sem violações no catálogo, no catálogo filtrado, no case aberto e no carrossel com o botão "Pausar", em 1280 px e com os dados reais; foco visível pelo Tab com o contorno de 3 px do site. Teclado: Tab preso no modal e Esc fecha (`tests/catalogo.spec.mjs`). Botão "Pausar" no carrossel (WCAG 2.2.2), com teste. O site não tem tema escuro próprio (não há `prefers-color-scheme` no CSS), por isso o axe roda só no claro. Páginas dos 5 projetos com case (#48): `npx playwright test tests/acessibilidade.spec.mjs`, 18/11/2026: axe sem violações em `uma-franquia`, `edificacoes-3d`, `marceneiro-rpc`, `restaurante` e `quiz-app`, em 1280 px, depois de corrigir nome do link "Voltar", landmarks, ordem de títulos e contraste dos botões (PR da `feature/2026-11-18`) |
| 9 | Segurança e conformidade | `npm audit --omit=dev`, alertas do Dependabot, segredos e dados pessoais | Parcial: `npm audit --omit=dev`, 16/11/2026: 0 vulnerabilidades. Alertas do Dependabot ligados pelo responsável em 16/11/2026: `gh api "repos/douglasabnovato/ux-design/dependabot/alerts?state=open&per_page=100" --jq length`, 16/11/2026 12:08: 0 alertas abertos; `npm audit --omit=dev`, 16/11/2026 12:08: 0 vulnerabilidades. O que ainda segura o Parcial são as decisões do responsável sobre os clientes citados (#31) e as imagens com dados de terceiros (#46). Cliente citado aparece como "citação ilustrativa" (decisão D4); manter ou tirar cada um, inclusive o nome de uma pessoa física no campo `cliente`, é do responsável (#31). Imagens com dados de terceiros listadas na #46 |
| 10 | Entrega confiável | CI nos PRs e principal protegida | Atende: `gh api repos/douglasabnovato/ux-design/rulesets/26932564`, 16/11/2026: ruleset `principal-protegida` ativo com `deletion`, `non_fast_forward`, `pull_request` e `required_status_checks` (job `verificar`). O workflow roda em PR para a `main` e a `developer/**` |
| 11 | Testes dos fluxos críticos | Testes automatizados no CI | Atende: `node scripts/verificar-conteudo.mjs` (61 projetos) e 20 testes Playwright no job `verificar`, sem `skipped`, run [43813997478](https://github.com/douglasabnovato/ux-design/actions/runs/43813997478), 16/11/2026: 20 passed (PR #49). Na `main`, run [43799600448](https://github.com/douglasabnovato/ux-design/actions/runs/43799600448), 16/11/2026: 12 passed |
| 12 | Documentação honesta | Qualquer pessoa roda o projeto | Atende: README com números e comandos conferidos contra o `package.json` em 16/11/2026; `docs/DEPLOY.md` novo. `curl` em https://douglasabnovato.github.io/ux-design/, 16/11/2026: 200, e o `index.html` e o `catalog.js` publicados têm o mesmo `md5sum` que os da `main` |

## Histórico

- 26/12/2026 (na branch, ainda fora da `main`): em 23 páginas com o cabeçalho preso no topo, o que recebe o foco e o `#` do endereço não param mais atrás dele. Em 6, o Esc fecha o menu do celular e devolve o foco; em 4 delas, o menu cobre a página, e o foco não vai para trás dele. Solução comum em `shared/lt-teclado.js`, com 54 testes em `tests/teclado.spec.mjs`; a CI baixa 2 dessas 23 páginas. Nenhum critério muda.
- 25/12/2026 (na branch, ainda fora da `main`): as 5 capas do carrossel em WebP (de 1.086 KB para 292 KB) e a primeira pré-carregada, com teste. Lighthouse local, celular, 3 medidas de cada: LCP de 4,9 s para 2,2 s e nota de 82 para 98. No ar, antes da mudança: LCP de 2,9 s e nota 89. Legenda do carrossel sobre faixa quase opaca, legível até sobre capa branca, com o título maior e os pontos fora do texto, com teste a 375 e 1366 px. README com os ciclos antigos em `HISTORICO.md`.
- 19/11/2026: a sprint de 19/11 entrou na `main` (PR #55, `4bffb71`; CI run 44527849148 e Pages run 44527848625 verdes). O axe nos 5 cases (#48) e a saída dos `.skp` (#33) estão no site. Segue 9 de 10, com o critério 9 Parcial pelas decisões #31 e #46. Registrado em 24/11/2026 (#57).
- 18/11/2026: segue 9 de 10. O axe passou a rodar também nas páginas dos 5 projetos com case (#48), com 25 testes Playwright no total. Os 29 `.skp` saíram do repositório (#33). Nada disso muda a contagem: o critério 9 segue Parcial pelas decisões #31 e #46.
- 16/11/2026, 15h08: segue 9 de 10. O responsável ligou os alertas do Dependabot (antes a API respondia 403; engenharia#33, #45): 0 abertos e audit de produção com 0 vulnerabilidades. O critério 9 segue Parcial pelas decisões #31 e #46.

### Tabela de 10/11/2026 (ciclo da faixa de 90%)

> Decisões D1 a D7 em `engenharia/decisoes/2026-11-10-ciclo-faixa-90.md`.

**Nível:** Estudo (N1). Critérios 5 (medição) e 7 (LCP no ar) não se aplicam e saem da conta.

**Resumo:** 9 de 10 aplicáveis atendidos

**Finalizado:** sim

Falta só o critério 9, que depende do responsável: manter ou tirar cada cliente citado (#31, `depende-do-responsavel`). Até lá, a citação aparece na tela como ilustrativa (decisão D4). O teste com uma pessoa de fora saiu do MVP pela decisão D2 e virou validação de produto (#32, rótulo `validacao`).

| # | Critério | Como verificar | Situação em 10/11/2026 |
|---|---|---|---|
| 1 | Problema e público claros | Dá para explicar em uma frase | Atende: catálogo de projetos de UX com o antes e o depois de cada um, para quem avalia o trabalho |
| 2 | Hipótese a validar | Existe uma aposta escrita, com meta | Atende: meta decidida pelo coordenador em 10/11/2026 (decisão D1), revisável pelo responsável: quem avalia abre ao menos 2 cases na mesma visita |
| 3 | Fluxo principal completo | Teste de ponta a ponta no navegador, no CI | Atende (decisão D2): `npx playwright test`, 10/11/2026: 12 de 12 passaram. O catálogo abre, o filtro por teclado reduz a lista, Enter abre o case com o foco no "Fechar", o Tab fica no modal e Esc fecha. Roda no job `verificar` do CI (PR #44) |
| 4 | Escopo enxuto | O que não entra está registrado | Atende: lista em Histórico (02/11/2026) |
| 5 | Medição de uso | A métrica principal é coletada | Não se aplica (N1) |
| 6 | Falhas tratadas | Erro, vazio e carregamento têm resposta clara | Atende: `npx playwright test`, 10/11/2026: catálogo com erro 500, sem rede e vazio passam |
| 7 | Desempenho aceitável | LCP de até 2,5 s no celular | Não se aplica (N1). Registro: mediana de 2,85 s em 02/11/2026 |
| 8 | Acessibilidade básica | Lighthouse e teclado | Atende: `npx playwright test`, 10/11/2026: "com o case aberto, Tab e Shift+Tab ficam dentro do modal" passou. Lighthouse 100 em 02/11/2026 |
| 9 | Segurança e conformidade | Riscos decididos; termos cumpridos | Parcial: `npm audit --omit=dev`, 10/11/2026: 0 vulnerabilidades; sem CSS de terceiro (#35). Cliente citado aparece como "citação ilustrativa" no cartão e no case, com teste (decisão D4). Falta o responsável decidir manter ou tirar cada citação de cliente real, inclusive o nome de uma pessoa física no campo `cliente` (#31) |
| 10 | Entrega confiável | Publicação só depois de CI verde | Atende: `gh api repos/douglasabnovato/ux-design/rules/branches/main`, 10/11/2026: `deletion`, `non_fast_forward`, `pull_request` e `required_status_checks` com o job `verificar` (decisão D3). O Pages publica a `main`, que só recebe o que passou no CI (#30) |
| 11 | Testes dos fluxos críticos | Testes automatizados no CI | Atende: `node scripts/verificar-conteudo.mjs` (61 projetos) e 12 testes Playwright no CI |
| 12 | Documentação honesta | Qualquer pessoa roda o projeto, e os números estão certos | Atende: README revisto em 10/11/2026; `curl` em https://douglasabnovato.github.io/ux-design/, 10/11/2026: 200 |

### Tabela de 09/11/2026, critério 10 revisto em 10/11/2026 (ciclo de 07/11/2026)

**Resumo:** 8 de 10 aplicáveis atendidos

**Finalizado:** sim

Os 2 critérios que faltam (3 e 9) dependem do responsável, cada um com issue `depende-do-responsavel`: teste com pessoa de fora (#32) e confirmar os clientes citados (#31). O 10 passou a "Atende" em 10/11/2026, com a `main` protegida (#30).

| # | Critério | Como verificar | Situação em 09/11/2026 |
|---|---|---|---|
| 1 | Problema e público claros | Dá para explicar em uma frase | Atende: catálogo de projetos de UX com o antes e o depois de cada um, para quem avalia o trabalho |
| 2 | Hipótese a validar | Existe uma aposta escrita, com meta | Atende: quem avalia abre ao menos 2 cases na mesma visita (proposta, ver Histórico) |
| 3 | Fluxo principal completo | Uma pessoa conclui sem ajuda | Parcial: fluxo percorrido no Chromium em 09/11/2026 (ver abaixo); falta uma pessoa de fora (#32) |
| 4 | Escopo enxuto | O que não entra está registrado | Atende: lista em Histórico (02/11/2026) |
| 5 | Medição de uso | A métrica principal é coletada | Não se aplica (N1) |
| 6 | Falhas tratadas | Erro, vazio e carregamento têm resposta clara | Atende: `npx playwright test` em 09/11/2026, 11 de 11 passaram, inclusive catálogo com erro 500, sem rede e vazio |
| 7 | Desempenho aceitável | LCP de até 2,5 s no celular | Não se aplica (N1). Registro: mediana de 2,85 s em 02/11/2026 |
| 8 | Acessibilidade básica | Lighthouse e teclado | Atende: `npx playwright test` em 09/11/2026, teste "com o case aberto, Tab e Shift+Tab ficam dentro do modal" passou (antes o Tab saía do modal, #36). Lighthouse 100 em 02/11/2026 |
| 9 | Segurança e conformidade | Riscos decididos; termos cumpridos | Parcial: sem CSS de terceiro, porque `git grep "w3schools.com/w3css/4/w3.css"` não acha nada em 09/11/2026 (#35). Falta confirmar os clientes citados (#31) |
| 10 | Entrega confiável | Publicação só depois de CI verde | Atende (10/11/2026): `gh api repos/douglasabnovato/ux-design/rulesets`, em 10/11/2026: ruleset `principal-protegida` ativo (exige PR, bloqueia force push e exclusão); workflow `Conferir documentos` roda nos PRs para a `main` e a `developer/**`. O Pages publica a `main`, que agora só recebe mudanças por PR (#30) |
| 11 | Testes dos fluxos críticos | Testes automatizados no CI | Atende: `node scripts/verificar-conteudo.mjs` (61 projetos) e 11 testes Playwright no CI, verdes no PR do ciclo de 07/11/2026 |
| 12 | Documentação honesta | Qualquer pessoa roda o projeto, e os números estão certos | Atende: README revisto em 09/11/2026; `curl` no site publicado deu 200 e o HTML é igual ao `index.html` da `main` |

#### Fluxo principal percorrido na tela (09/11/2026)

Como foi feito: clone novo, `http-server` local e um roteiro Playwright (Chromium) que faz o caminho de quem avalia.

1. O catálogo abre com 61 cartões.
2. O filtro "Alimentação" deixa 10 cartões e marca `aria-pressed="true"`.
3. Pelo teclado, Enter em "O case desse projeto" abre o case ("Uma Franquia — ABC da Construção") com o foco no "Fechar".
4. Seis Tabs seguidos ficam dentro do modal, depois da correção; antes, o foco saía já no primeiro Tab.
5. Esc fecha o modal, e o foco volta ao botão de origem.
6. O link do cartão abre o projeto (`projects/uma-franquia/index.html`).
7. `art`, `our-coffee` e `restaurante` abrem sem imagem quebrada e com o mesmo visual de antes da troca do CSS. Nas capturas em 1280 px e 390 px, 0 pixel ficou diferente.

### Tabela de 06/11/2026 (ciclo de 03/11/2026)

> Avaliação de 31/10/2026 com os mesmos 12 critérios usados no `movies`, revista em 06/11/2026. "Não medido" significa que não há evidência, não que falhe.

**Nível:** Estudo (N1). Pela régua do ciclo de 03/11/2026, os critérios 5 (medição) e 7 (LCP no ar) não se aplicam e saem da conta.

**Resultado em 06/11/2026:** 7 de 10 critérios aplicáveis atendidos (1, 2, 4, 6, 8, 11 e 12) e 3 parciais (3, 9 e 10). Antes deste ciclo: 6 de 10.

**Finalizado: não.** Falta, do lado do código, o CSS de terceiro em produção (#35), parte do critério 9. Dependem do responsável, cada um com issue `depende-do-responsavel`: confirmar os clientes citados (#31), teste com pessoa de fora (#32) e proteção da `main` (#30).

| # | Critério | Como verificar | Situação |
|---|---|---|---|
| 1 | Problema e público claros | Dá para explicar em uma frase | Atende |
| 2 | Hipótese a validar | Existe uma aposta escrita, com meta | Atende: proposta abaixo |
| 3 | Fluxo principal completo | Uma pessoa conclui sem ajuda | Parcial: catálogo e filtro testados; pessoa de fora não testou (#32) |
| 4 | Escopo enxuto | O que não entra está registrado | Atende: lista abaixo |
| 5 | Medição de uso | A métrica principal é coletada | Não se aplica (N1) |
| 6 | Falhas tratadas | Erro, vazio e carregamento têm resposta clara | Atende: catálogo com carregamento, erro com "Tentar de novo" e lista vazia; formulários marcam o erro no campo (PR #29, 3 testes) |
| 7 | Desempenho aceitável | LCP de até 2,5 s no celular | Não se aplica (N1). Registro: mediana de 2,85 s em 02/11/2026 |
| 8 | Acessibilidade básica | Lighthouse e teclado | Atende: Lighthouse 100; Tab sem elemento sem nome ou sem foco |
| 9 | Segurança e conformidade | Riscos decididos; termos cumpridos | Parcial: clientes citados sem confirmação (#31) e CSS de terceiro em produção (#35) |
| 10 | Entrega confiável | Publicação só depois de CI verde | Parcial: CI nos PRs para a `main` e a `developer`; a `main` não está protegida (#30) |
| 11 | Testes dos fluxos críticos | Testes automatizados no CI | Atende: conferência de 61 projetos e 7 testes Playwright no CI |
| 12 | Documentação honesta | Qualquer pessoa roda o projeto, e os números estão certos | Atende: README com estado e comandos conferidos |

### Revisão de 02/11/2026

**Hipótese (proposta, sem validação):** Se cada projeto mostrar o antes e o depois, quem avalia abre ao menos 2 casos na mesma visita.

**Fora do MVP (proposta):** Novos projetos e migrações pedidas na #1 que não entraram e a verificação dos clientes citados no catálogo.

**Medição:** Lighthouse 12.8.2 local, móvel, 3 execuções no site publicado. LCP 3,62 / 1,81 / 2,85 s (mediana 2,85 s, com muita variação), acessibilidade 100. O resultado varia entre execuções, e não houve teste em celular real.

**Critério 5:** segue sem atender, porque nada coleta uso; depende de uma conta de medição do responsável.
