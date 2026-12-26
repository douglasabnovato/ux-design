import { expect, test } from '@playwright/test';

test('o catálogo mostra os projetos e o filtro reduz a lista', async ({ page }) => {
  await page.goto('/');
  const cartoes = page.locator('.project-card');
  await expect(cartoes.first()).toBeVisible();
  const total = await cartoes.count();
  const filtro = page.locator('#filtros .filtro').nth(1);
  await filtro.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#filtros .filtro').nth(1)).toHaveAttribute('aria-pressed', 'true');
  expect(await cartoes.count()).toBeLessThan(total);
});

test('o nome acessível do cartão contém o texto visível', async ({ page }) => {
  await page.goto('/');
  const link = page.locator('a.project-card__link').first();
  await expect(link).not.toHaveAttribute('aria-label', /.*/);
  await expect(link.locator('h3')).not.toBeEmpty();
});

test('os pontos do carrossel têm área de toque de 24 px', async ({ page }) => {
  await page.goto('/');
  const ponto = page.locator('.hero-carousel__dot').nth(1);
  const caixa = await ponto.boundingBox();
  expect(caixa.width).toBeGreaterThanOrEqual(24);
  expect(caixa.height).toBeGreaterThanOrEqual(24);
});

test('em 375 px não há rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await expect(page.locator('.project-card').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('se o catálogo não carrega, avisa e "Tentar de novo" recupera', async ({ page }) => {
  let falhar = true;
  await page.route('**/projects.json', (r) => (falhar ? r.fulfill({ status: 500, body: 'erro' }) : r.continue()));
  await page.goto('/');
  const aviso = page.getByRole('alert');
  await expect(aviso).toContainText('Não foi possível carregar o catálogo');
  await expect(page.locator('#tentarCatalogo')).toBeFocused();
  await expect(page.locator('#heroCarousel')).toBeHidden();
  falhar = false;
  await page.locator('#tentarCatalogo').click();
  await expect(page.locator('.project-card').first()).toBeVisible();
  await expect(page.locator('#heroCarousel')).toBeVisible();
  await page.locator('#filtros .filtro').nth(1).click();
  await expect(page.locator('#filtros .filtro').nth(1)).toHaveAttribute('aria-pressed', 'true');
});

test('sem rede, o catálogo mostra o aviso em vez da grade vazia', async ({ page }) => {
  await page.route('**/projects.json', (r) => r.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('.project-card')).toHaveCount(0);
});

test('catálogo vazio diz que não há projetos', async ({ page }) => {
  await page.route('**/projects.json', (r) => r.fulfill({ contentType: 'application/json', body: '[]' }));
  await page.goto('/');
  await expect(page.locator('#projectsGrid')).toContainText('Nenhum projeto publicado ainda');
});

test('com o case aberto, Tab e Shift+Tab ficam dentro do modal (#36)', async ({ page }) => {
  await page.goto('/');
  const botao = page.locator('.project-card__case').first();
  await botao.focus();
  await page.keyboard.press('Enter');
  const modal = page.locator('#modalCase');
  await expect(modal).toBeVisible();
  await expect(page.locator('main')).toHaveJSProperty('inert', true);
  const fechar = page.locator('#modalCase .modal__fechar');
  await expect(fechar).toBeFocused();
  const controles = await page.evaluate(() => [...document.querySelectorAll('#modalCase a[href], #modalCase button')]
    .filter((el) => el.getClientRects().length > 0).length);
  // Shift+Tab no primeiro controle vai para o último; Tab no último volta ao primeiro
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => !!document.activeElement.closest('#modalCase'))).toBe(true);
  if (controles > 1) await expect(fechar).not.toBeFocused();
  await page.keyboard.press('Tab');
  await expect(fechar).toBeFocused();
  for (let i = 0; i < controles; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('#modalCase'))).toBe(true);
  }
  await expect(fechar).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(page.locator('main')).toHaveJSProperty('inert', false);
  await expect(botao).toBeFocused();
});

test('cliente citado aparece como ilustrativo no cartão e no case (D4, #31)', async ({ page }) => {
  await page.goto('/');
  const comCliente = page.locator('.project-card__cliente');
  await expect(comCliente.first()).toBeVisible();
  const total = await comCliente.count();
  expect(total).toBeGreaterThan(0);
  await expect(page.locator('.project-card__cliente .aviso-ilustrativo')).toHaveCount(total);
  // Abre o case de um cartão que cita cliente
  const cartao = page.locator('.project-card', { has: page.locator('.project-card__cliente') })
    .filter({ has: page.locator('.project-card__case') }).first();
  await cartao.locator('.project-card__case').click();
  await expect(page.locator('#modalCase [data-aviso="ilustrativo"]')).toHaveText(/ilustrativa/);
});

test('o "Fale comigo" não mostra o link de WhatsApp sem número', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.project-card').first()).toBeVisible();
  await page.locator('#contatoBotao').click();
  await expect(page.locator('#contatoPainel')).toBeVisible();
  await expect(page.locator('#contatoPainel a[href*="SEUNUMERO"]')).toHaveCount(0);
  await expect(page.locator('#contatoPainel a')).not.toHaveCount(0);
});

test('o botão Pausar para o carrossel até a pessoa retomar (WCAG 2.2.2)', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  const dots = page.locator('.hero-carousel__dot');
  const pausa = page.locator('#heroPausa');
  await expect(dots.nth(0)).toHaveAttribute('aria-current', 'true');
  await page.clock.runFor(6500);
  await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true');

  await pausa.click();
  await expect(pausa).toHaveText('Retomar');
  // Tira o foco do carrossel e leva o mouse para longe dele: antes, isso voltava a girar
  await page.mouse.move(640, 790);
  await page.locator('#filtros .filtro').first().focus();
  await page.clock.runFor(20000);
  await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true');

  // "Retomar" pelo teclado gira de novo sem tirar o foco do botão
  await pausa.focus();
  await page.keyboard.press('Enter');
  await expect(pausa).toHaveText('Pausar');
  await expect(pausa).toBeFocused();
  await page.clock.runFor(6500);
  await expect(dots.nth(2)).toHaveAttribute('aria-current', 'true');
});

test('com movimento reduzido, o carrossel não gira e o botão Pausar fica escondido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/');
  await expect(page.locator('.project-card').first()).toBeVisible();
  await expect(page.locator('#heroPausa')).toBeHidden();
  await page.clock.runFor(13000);
  await expect(page.locator('.hero-carousel__dot').nth(0)).toHaveAttribute('aria-current', 'true');
});

test('a capa pré-carregada é a do primeiro destaque', async ({ page, request }) => {
  await page.goto('/');
  const capa = await page.locator('link[rel="preload"][as="image"]').getAttribute('href');
  const projetos = await (await request.get('/projects.json')).json();
  const lista = Array.isArray(projetos) ? projetos : projetos.projects;
  expect(capa).toBe(lista.find((p) => p.destaque).image);
  await expect(page.locator('#heroTrack img').first()).toHaveAttribute('src', capa);
});

for (const width of [375, 1366]) {
  test(`a legenda do carrossel é legível até sobre uma capa branca, a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await expect(page.locator('.hero-carousel__titulo').first()).toBeVisible();
    const razoes = await page.locator('.hero-carousel__caption').first().evaluate((legenda) => {
      const cor = (t) => t.match(/[\d.]+/g).map(Number);
      const luz = (rgb) => rgb.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
      const sobre = ([r, g, b, a = 1], fundo) => [r, g, b].map((v, i) => v * a + fundo[i] * (1 - a));
      const faixa = sobre(cor(getComputedStyle(legenda).backgroundColor), [255, 255, 255]);
      return [...legenda.children].map((el) => {
        const fundo = sobre(cor(getComputedStyle(el).backgroundColor), faixa);
        const [a, b] = [luz(cor(getComputedStyle(el).color)), luz(fundo)].sort((x, y) => y - x);
        return (a + 0.05) / (b + 0.05);
      });
    });
    expect(razoes.length).toBe(3);
    for (const razao of razoes) expect(razao).toBeGreaterThanOrEqual(4.5);
    /* Os pontos do carrossel não passam por cima do texto */
    const texto = await page.locator('.hero-carousel__caption p').nth(1).boundingBox();
    const pontos = await page.locator('#heroDots').boundingBox();
    expect(texto.y + texto.height <= pontos.y || texto.x + texto.width <= pontos.x).toBe(true);
    /* O título é maior que a descrição */
    const tamanhos = await page.locator('.hero-carousel__caption p').evaluateAll((els) => els.slice(0, 2).map((e) => parseFloat(getComputedStyle(e).fontSize)));
    expect(tamanhos[0]).toBeGreaterThan(tamanhos[1]);
  });
}

for (const [width, height] of [[1280, 800], [375, 812]]) {
  test(`a ${width} x ${height}, a legenda fica fora da captura e "Projetos" aparece sem rolar`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('.project-card')).toHaveCount(61);
    const captura = await page.locator('.hero-carousel__image').first().boundingBox();
    const legenda = await page.locator('.hero-carousel__caption').first().boundingBox();
    expect(legenda.x >= captura.x + captura.width - 1 || legenda.y >= captura.y + captura.height - 1).toBe(true);
    await expect(page.locator('.catalog-section__title')).toBeInViewport({ ratio: 1 });
    /* As setas não cobrem o texto da legenda */
    for (const seta of ['#heroPrev', '#heroNext']) {
      const s = await page.locator(seta).boundingBox();
      for (const texto of await page.locator('.hero-carousel__caption').first().locator('> *').all()) {
        const t = await texto.boundingBox();
        expect(s.x + s.width <= t.x || s.x >= t.x + t.width || s.y + s.height <= t.y || s.y >= t.y + t.height).toBe(true);
      }
    }
  });
}

for (const [width, height] of [[1280, 800], [375, 812]]) {
  test(`a ${width} x ${height}, o "Fale comigo" não cobre nada, no topo nem no meio da página`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('.project-card')).toHaveCount(61);
    const cobertos = () => page.evaluate(() => {
      const b = document.querySelector('#contatoBotao').getBoundingClientRect();
      return [...document.querySelectorAll('.hero-carousel, .catalog-section__head, .filtro, .project-card')]
        .filter((el) => { const r = el.getBoundingClientRect(); return r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top; })
        .map((el) => el.className || el.tagName);
    });
    /* No cabeçalho, mede o texto: o título e a frase são blocos da largura toda */
    const textos = await page.evaluate(() => {
      const b = document.querySelector('#contatoBotao').getBoundingClientRect();
      return [...document.querySelectorAll('.header h1, .header__eyebrow, .header > p')].filter((el) => {
        const faixa = document.createRange();
        faixa.selectNodeContents(el);
        return [...faixa.getClientRects()].some((r) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top);
      }).map((el) => el.tagName);
    });
    expect(textos).toEqual([]);
    expect(await cobertos()).toEqual([]);
    await page.locator('.project-card').nth(8).scrollIntoViewIfNeeded();
    expect(await cobertos()).toEqual([]);
    /* O painel aberto cabe na tela e recebe o clique */
    await page.locator('#contatoBotao').click();
    const item = page.locator('#contatoPainel a').last();
    await expect(item).toBeInViewport({ ratio: 1 });
    await item.click({ trial: true });
  });
}

test('nenhum texto do catálogo nem do case fica abaixo de 12 px', async ({ page }) => {
  await page.goto('/');
  await page.locator('.project-card__case').first().click();
  await expect(page.locator('#modalCase')).toBeVisible();
  const pequenos = await page.evaluate(() => [...document.body.querySelectorAll('*')]
    .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && el.getClientRects().length > 0)
    .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 12).map((el) => el.className || el.tagName));
  expect(pequenos).toEqual([]);
});
