import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { abrirProjeto, pararTransicoes } from './projetos.mjs';

// #56: as páginas dos 5 projetos com case no celular, sem rolagem horizontal e sem violações do axe (WCAG A e AA).
test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });

const projetosComCase = ['uma-franquia', 'edificacoes-3d', 'marceneiro-rpc', 'restaurante', 'quiz-app'];

for (const slug of projetosComCase) {
  test(`em 375 px, a página do projeto ${slug} cabe na tela e não tem violações do axe`, async ({ page }) => {
    await abrirProjeto(page, slug);
    await page.waitForLoadState('load');

    const { conteudo, tela, fora } = await page.evaluate(() => {
      const raiz = document.documentElement;
      return {
        conteudo: raiz.scrollWidth,
        tela: raiz.clientWidth,
        // Ajuda a achar o culpado quando a página rola para o lado
        fora: [...document.body.querySelectorAll('*')]
          .filter((el) => el.getBoundingClientRect().right > raiz.clientWidth + 1)
          .slice(0, 5)
          .map((el) => `${el.tagName.toLowerCase()}.${el.className}`),
      };
    });
    expect(conteudo, `elementos além da borda: ${fora.join(', ')}`).toBe(tela);

    await pararTransicoes(page);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}
