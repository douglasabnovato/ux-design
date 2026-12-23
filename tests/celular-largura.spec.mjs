import { existsSync, readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// #56: todo projeto da vitrine cabe em 320 px, a menor largura do WCAG 1.4.10. O overflow-x: hidden esconde a rolagem,
// mas corta o texto; por isso o teste procura texto e botões que passam da borda, além da largura da página.
test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });

const projetos = readdirSync('projects').filter((slug) => existsSync(`projects/${slug}/index.html`));

for (const slug of projetos) {
  test(`em 320 px, o projeto ${slug} não estica a página nem corta texto`, async ({ page }) => {
    await page.goto(`/projects/${slug}/`);
    await page.waitForLoadState('load');

    const medir = () => page.evaluate(() => {
      const TELA = 320;
      // Também descarta o que está dentro de um painel ainda transparente, à espera da animação
      const visivel = (el) => {
        const { width, height } = el.getBoundingClientRect();
        return width > 0 && height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      };
      // Lista que rola por dentro e faixa que corre sozinha podem passar da borda
      const rolaPorDentro = (el) => {
        for (let pai = el.parentElement; pai && pai !== document.body; pai = pai.parentElement) {
          if (/auto|scroll/.test(getComputedStyle(pai).overflowX) || pai.classList.contains('marquee-track')) return true;
        }
        return false;
      };
      return {
        // No celular emulado, innerWidth cresce quando a página estica
        largura: window.innerWidth,
        cortados: [...document.body.querySelectorAll('h1, h2, h3, h4, p, a, button, input, select, li, label')]
          .filter((el) => {
            const { left, right } = el.getBoundingClientRect();
            return left < TELA && right > TELA + 1 && visivel(el) && !rolaPorDentro(el);
          })
          .slice(0, 5)
          .map((el) => `${el.tagName.toLowerCase()}.${el.className} até ${Math.round(el.getBoundingClientRect().right)} px`),
      };
    });
    await expect.poll(medir).toEqual({ largura: 320, cortados: [] });
  });
}
