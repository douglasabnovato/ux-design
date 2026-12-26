import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { abrirProjeto, pararTransicoes } from './projetos.mjs';

// #56: o que só aparece depois do toque (galeria, passos do orçamento, menu, receita e jogo) também cabe na tela do
// celular. O celular.spec.mjs confere as páginas ao abrir; aqui entram os estados abertos, em 375 e em 320 px.
test.use({ isMobile: true, hasTouch: true, reducedMotion: 'reduce' });

async function abrirPasso(page, passo) {
  await page.getByText('Residencial 🏠').tap();
  await page.locator('.form-step.active .btn-next').tap();
  if (passo === 3) {
    await page.getByText('Projeto Completo', { exact: true }).tap();
    await page.locator('.form-step.active .btn-next').tap();
  }
  await expect(page.locator(`.form-step[data-step="${passo}"]`)).toBeVisible();
}

async function comecarQuiz(page) {
  await page.locator('#button_play').tap();
  await page.locator('.info_box .restart').tap();
  await expect(page.locator('.quiz_box')).toHaveClass(/activeQuiz/, { timeout: 15_000 });
}

async function responder(page) {
  await page.locator('.option_list .option').first().tap();
  await expect(page.locator('.next_btn')).toHaveClass(/show/);
}

const estados = [
  { slug: 'edificacoes-3d', nome: 'com a galeria aberta', abrir: (page) => page.locator('.cartao__abrir').first().tap(), caixa: '.lt-modal' },
  { slug: 'marceneiro-rpc', nome: 'no passo 2 do orçamento', abrir: (page) => abrirPasso(page, 2) },
  { slug: 'marceneiro-rpc', nome: 'no passo 3 do orçamento', abrir: (page) => abrirPasso(page, 3) },
  { slug: 'restaurante', nome: 'com o menu aberto', abrir: (page) => page.getByRole('button', { name: 'Abrir menu' }).tap(), caixa: '#mySidebar' },
  { slug: 'restaurante', nome: 'com a receita aberta', abrir: (page) => page.getByText('Ver receita').first().tap(), caixa: '.lt-modal' },
  { slug: 'quiz-app', nome: 'na pergunta', abrir: comecarQuiz, caixa: '.quiz_box' },
  { slug: 'quiz-app', nome: 'com a pergunta respondida', abrir: async (page) => { await comecarQuiz(page); await responder(page); }, caixa: '.quiz_box' },
  {
    slug: 'quiz-app',
    nome: 'no resultado',
    abrir: async (page) => {
      await comecarQuiz(page);
      while (!(await page.locator('.result_box.activeResult').count())) {
        await responder(page);
        await page.locator('.next_btn').tap();
      }
    },
    caixa: '.result_box',
  },
];

for (const [width, height] of [[375, 667], [320, 568]]) {
  test.describe(`${width} × ${height} px`, () => {
    test.use({ viewport: { width, height } });

    for (const { slug, nome, abrir, caixa } of estados) {
      test(`${slug} ${nome} cabe na tela e não tem violações do axe`, async ({ page }) => {
        await abrirProjeto(page, slug);
        await page.waitForLoadState('load');
        await abrir(page);

        // Sem o overflow-x: hidden, que cortaria o conteúdo e esconderia o vazamento
        await page.addStyleTag({ content: 'html, body { overflow-x: visible !important; }' });
        const [conteudo, tela] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        expect(conteudo, 'largura do conteúdo').toBe(tela);
        expect(tela, 'largura da tela').toBe(width);

        if (caixa) {
          // A caixa aberta fica inteira na altura da tela e só rola por dentro para baixo, nunca para o lado
          const medir = () => page.locator(caixa).first().evaluate((el) => {
            const { top, bottom } = el.getBoundingClientRect();
            if (el.scrollWidth > el.clientWidth) return `conteúdo de ${el.scrollWidth} px numa caixa de ${el.clientWidth}`;
            return Math.round(top) >= 0 && Math.round(bottom) <= window.innerHeight ? 'dentro' : `de ${top} a ${bottom}, na tela de ${window.innerHeight}`;
          });
          await expect.poll(medir, `posição de ${caixa}`).toBe('dentro');
        }

        // Espera o aviso e as caixas terminarem de aparecer: no meio da transição o contraste sai errado
        await page.evaluate(() => Promise.all(document.getAnimations()
          .filter((a) => a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
        await pararTransicoes(page);
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      });
    }
  });
}

test('no quiz em 320 px, o aviso e o contador têm letra de pelo menos 14 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await abrirProjeto(page, 'quiz-app');
  await comecarQuiz(page);
  await responder(page);
  for (const alvo of [page.locator('.lt-aviso').first(), page.locator('.total_que p').first()]) {
    await expect(alvo).toBeVisible();
    expect(await alvo.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
  }
});

test('na marcenaria em 320 px, o texto de exemplo do nome cabe no campo', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await abrirProjeto(page, 'marceneiro-rpc');
  await abrirPasso(page, 3);
  const sobra = await page.locator('input[name="nome"]').evaluate((campo) => {
    const { font, letterSpacing, paddingLeft, paddingRight } = getComputedStyle(campo);
    const regua = document.createElement('canvas').getContext('2d');
    regua.font = font;
    regua.letterSpacing = letterSpacing;
    return campo.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) - regua.measureText(campo.placeholder).width;
  });
  expect(sobra).toBeGreaterThanOrEqual(0);
});

for (const [width, height] of [[320, 568], [320, 640], [375, 667]]) {
  test(`no quiz a ${width} × ${height}, o botão de voltar não cobre o contador nem o "Próxima"`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await abrirProjeto(page, 'quiz-app');
    await comecarQuiz(page);
    await responder(page);
    const voltar = await page.locator('.lt-voltar').boundingBox();
    for (const seletor of ['.total_que', '.next_btn']) {
      await expect(page.locator(seletor)).toBeInViewport({ ratio: 1 });
      const caixa = await page.locator(seletor).boundingBox();
      expect(caixa.y + caixa.height, seletor).toBeLessThanOrEqual(voltar.y);
    }
  });
}
