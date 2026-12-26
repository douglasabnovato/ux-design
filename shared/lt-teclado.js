/*
 * lt-teclado.js · teclado nas páginas do catálogo UX Design.
 * Carregado por ../../shared/lt-teclado.js, antes dos scripts do projeto.
 * 1. Mede o cabeçalho que fica preso no topo, marcado com data-lt-topo, e
 *    guarda a altura em --lt-topo. A regra do lt-base.css usa essa medida para
 *    nada que recebe o foco, nem o # do endereço, parar atrás dele.
 * 2. ltMenu: Esc, foco e aria-expanded do menu do celular, por cima do script
 *    de cada projeto, que continua abrindo e fechando o menu.
 */
(function () {
  "use strict";

  /* O cabeçalho muda de altura com a largura, com a letra e ao rolar. */
  document.addEventListener("DOMContentLoaded", () => {
    const topo = document.querySelector("[data-lt-topo]");
    if (!topo) return;
    const raiz = document.documentElement;
    /* Só conta a parte que fica presa: com top negativo, um pedaço rola para fora; sem prender, nada cobre a página. */
    const medir = () => {
      const { position, top } = getComputedStyle(topo);
      const preso = position === "static" || position === "relative" ? 0 : topo.offsetHeight + Math.min(0, parseFloat(top) || 0);
      raiz.style.setProperty("--lt-topo", `${preso}px`);
    };
    medir();
    raiz.classList.add("lt-com-topo");
    new ResizeObserver(medir).observe(topo);
    window.addEventListener("resize", medir);

    /* O campo de texto longo ignora a folga do CSS quando recebe o foco: aqui ele também sai de trás do cabeçalho. */
    document.addEventListener("focusin", ({ target }) => {
      if (!target.matches("textarea") || topo.contains(target)) return;
      const { top, height } = target.getBoundingClientRect();
      const fim = topo.getBoundingClientRect().bottom;
      if (top < fim && height < window.innerHeight - fim) target.scrollIntoView({ block: "nearest", behavior: "instant" });
    });
  });

  /* Deixa inerte tudo o que não está em `manter`, sem tocar em quem o contém. Devolve o que mudou. */
  function prender(manter) {
    const presos = [];
    const visitar = (no) => {
      for (const filho of no.children) {
        if (manter.some((m) => m === filho) || filho.inert || filho.matches("script, style, .lt-avisos")) continue;
        if (manter.some((m) => filho.contains(m))) visitar(filho);
        else presos.push(filho);
      }
    };
    visitar(document.body);
    presos.forEach((no) => { no.inert = true; });
    return presos;
  }

  /*
   * botao: abre o menu. painel: o menu. aberto: diz se está aberto. fechar: fecha.
   * manter: outros controles que continuam à mão com o menu aberto.
   * cobre: o menu cobre a página; o foco entra nele e não alcança o que está atrás.
   * cobreBotao: o menu também cobre o botão que abriu.
   */
  window.ltMenu = function ({ botao, painel, aberto, fechar, manter = [], cobre = true, cobreBotao = false }) {
    let presos = [];
    let estava = false;
    let largura = 0;

    /* Com transição, o menu e o botão só aceitam o foco alguns quadros depois de aparecer. */
    function focar(no, quando, tentativas = 30) {
      if (!no || aberto() !== quando) return;
      no.focus({ preventScroll: true });
      if (document.activeElement !== no && tentativas > 0) requestAnimationFrame(() => focar(no, quando, tentativas - 1));
    }

    /* Compara com o estado anterior, porque quem abre e fecha é o script do projeto. */
    function acertar() {
      const agora = aberto();
      if (agora === estava) return;
      estava = agora;
      largura = window.innerWidth;
      botao.setAttribute("aria-expanded", String(agora));
      if (/^(Abrir|Fechar) menu$/.test(botao.getAttribute("aria-label"))) {
        botao.setAttribute("aria-label", agora ? "Fechar menu" : "Abrir menu");
      }
      if (!cobre) return;
      if (agora) {
        presos = prender(cobreBotao ? [painel, ...manter] : [painel, botao, ...manter]);
        focar([...painel.querySelectorAll("a[href], button, [tabindex='0']")].find((no) => no.getClientRects().length > 0), true);
      } else {
        const estavaNoMenu = [document.body, null].includes(document.activeElement)
          || [painel, ...manter].some((no) => no.contains(document.activeElement));
        presos.forEach((no) => { no.inert = false; });
        presos = [];
        if (estavaNoMenu) focar(botao, false);
      }
    }

    botao.setAttribute("aria-expanded", "false");
    const observador = new MutationObserver(acertar);
    [painel, document.body].forEach((no) => observador.observe(no, { attributes: true, attributeFilter: ["class", "style"] }));

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !aberto()) return;
      fechar();
      acertar();
      focar(botao, false);
    });
    /* Se a largura muda (celular deitado) e o menu do celular some, a página não fica presa. */
    window.addEventListener("resize", () => {
      if (aberto() && window.innerWidth !== largura) fechar();
    });
  };
})();
/* Fim do lt-teclado.js. */
