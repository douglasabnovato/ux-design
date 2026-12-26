import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { OBRIGATORIOS, PROJETOS, abrirProjeto, exigirContraste, pararTransicoes, piorContraste } from './projetos.mjs';

// Critério 8: axe no fluxo principal, com os dados reais de projects.json e em largura de desktop.
// O site não tem tema escuro próprio (não há prefers-color-scheme no CSS), por isso só o claro.
test.use({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });

function resumo(violacoes) {
  return violacoes.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

test('o catálogo não tem violações do axe', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.project-card').first()).toBeVisible();
  await pararTransicoes(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(resumo(violations)).toEqual([]);
});

test('o catálogo filtrado por setor não tem violações do axe', async ({ page }) => {
  await page.goto('/');
  await page.locator('#filtros .filtro').nth(1).click();
  await expect(page.locator('#filtros .filtro').nth(1)).toHaveAttribute('aria-pressed', 'true');
  await pararTransicoes(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(resumo(violations)).toEqual([]);
});

test('o case aberto não tem violações do axe', async ({ page }) => {
  await page.goto('/');
  await page.locator('.project-card__case').first().click();
  await expect(page.locator('#modalCase')).toBeVisible();
  await pararTransicoes(page);
  const { violations } = await new AxeBuilder({ page }).include('#modalCase').analyze();
  expect(resumo(violations)).toEqual([]);
});

test('pelo teclado, o foco fica visível com o contorno do próprio site', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.project-card').first()).toBeVisible();
  // Tab a partir do começo da página até chegar ao primeiro filtro
  const filtro = page.locator('#filtros .filtro').first();
  for (let i = 0; i < 40 && !(await filtro.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(filtro).toBeFocused();
  // O contorno padrão do Chromium tem 1 px; o do site, 3 px na cor primária
  await expect(filtro).toHaveCSS('outline-width', '3px');
  await expect(filtro).toHaveCSS('outline-style', 'solid');
  await expect(filtro).toHaveCSS('outline-color', 'rgb(0, 212, 212)');
});

test.describe('com movimento normal', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('o carrossel, com o botão Pausar à vista, não tem violações do axe', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await expect(page.locator('#heroPausa')).toBeVisible();
    await pararTransicoes(page);
    const { violations } = await new AxeBuilder({ page }).include('#heroCarousel').analyze();
    expect(resumo(violations)).toEqual([]);
  });
});

// #48: as páginas dos 5 projetos com case, abertas a partir do catálogo, também passam pelo axe.
const projetosComCase = ['uma-franquia', 'edificacoes-3d', 'marceneiro-rpc', 'restaurante', 'quiz-app'];

for (const slug of projetosComCase) {
  test(`a página do projeto ${slug} não tem violações do axe`, async ({ page }) => {
    await abrirProjeto(page, slug);
    await page.waitForLoadState('load');
    await pararTransicoes(page);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(resumo(violations)).toEqual([]);
  });
}

// #56: todos os projetos, no celular e no computador, sem violação das regras WCAG A e AA do axe.
const REGRAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
// Leitor de tela: tudo dentro de uma região, uma região principal só, e títulos sem pular nível.
const REGIOES = ['region', 'landmark-one-main', 'landmark-no-duplicate-main', 'landmark-main-is-top-level', 'landmark-banner-is-top-level', 'landmark-contentinfo-is-top-level', 'landmark-unique', 'heading-order', 'empty-table-header'];

// Um teste por largura: as duas juntas somavam 4 passadas do axe e, com a máquina cheia, estouravam os 30 s.
for (const slug of PROJETOS) {
  for (const largura of [375, 1280]) {
    test(`o projeto ${slug} não tem violações WCAG A e AA nem regiões soltas a ${largura} px`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 812 });
      await abrirProjeto(page, slug);
      await page.waitForLoadState('load');
      // O ScrollReveal esconde o que está fora da tela, e o axe não mede o que está escondido.
      await page.addStyleTag({ content: '[data-sr-id] { opacity: 1 !important; visibility: visible !important; }' });
      await pararTransicoes(page);
      const { violations } = await new AxeBuilder({ page }).withTags(REGRAS).analyze();
      const regioes = await new AxeBuilder({ page }).withRules(REGIOES).analyze();
      expect(resumo([...violations, ...regioes.violations])).toEqual([]);
    });
  }
}

test('na livraria, o teclado abre o livro pelo título e o foco volta a ele', async ({ page }) => {
  await abrirProjeto(page, 'livraria');
  const titulo = page.locator('.card-mais-vendido .livro-abrir').first();
  await titulo.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.modal-text-content')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.modal-text-content')).toBeHidden();
  await expect(titulo).toBeFocused();
});

test('no puro-estilo, o teclado abre o look em destaque', async ({ page }) => {
  await abrirProjeto(page, 'puro-estilo');
  await page.locator('.abrir-look').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#myModal')).toBeVisible();
});

test('a sacola fechada fica fora do Tab, e aberta recebe o foco', async ({ page }) => {
  for (const reducedMotion of ['reduce', 'no-preference']) {
    await page.emulateMedia({ reducedMotion });
    await abrirProjeto(page, 'headphones');
    const fechar = page.locator('.lt-gaveta .lt-modal__fechar');
    await expect(fechar).toBeHidden();
    await page.locator('.lt-sacola-botao').click();
    await expect(fechar).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(fechar).toBeHidden();
  }
});

// Mensagens de erro, sacola vazia e janelas só aparecem depois de um clique: aqui o clique acontece antes do axe.
const ABERTOS = [
  ['engenheiro-ghbn', '.btn-next', '.lt-erro-campo'],
  ['espetinho-de-minas', '#chat-toggle', '.bot-subtitle'],
  ['finances', '.button.new', '.modal-overlay.active'],
  ['form-4', '.cta-button', '.campo-erro:not(:empty)'],
  ['form-5', '#nextBtn', '.campo-erro:not(:empty)'],
  ['form-6', '.cta-button', '.campo-erro:not(:empty)'],
  ['form-7', '.cta-button', '.campo-erro:not(:empty)'],
  ['form-9', '.cta-button', '.campo-erro:not(:empty)'],
  ['form-10', '.cta-button', '.campo-erro:not(:empty)'],
  ['form-11', '.cta-button', '.campo-erro:not(:empty)'],
  ['form-carreira-tech', '.btn-next', '.campo-erro:not(:empty)'],
  ['form-visita-a-obra', '.cta-button', '.campo-erro:not(:empty)'],
  ['hamburgueria', '.add-to-cart-btn', '.btn-finish'],
  ['headphones', '.lt-sacola-botao', '.lt-gaveta--aberta'],
  ['login-with', '.login__forgot', '.lt-modal[open]'],
  ['marceneiro-rpc', '.btn-next', '.lt-erro-campo'],
  ['pastel-e-cana', '.lt-sacola-botao', '.lt-gaveta--aberta'],
  ['puro-estilo', '.lt-sacola-botao', '.lt-gaveta--aberta'],
  ['restaurant', '.lt-sacola-botao', '.lt-gaveta--aberta'],
  ['rocket-nfts', '#btn-carteira', '#btn-carteira[aria-busy]'],
  ['rocket-shoes', '#btn-sacola', '.lt-gaveta--aberta'],
  ['school', 'form .botao--azul', '.lt-erro-campo'],
  ['us-food', '.lt-sacola-botao', '.lt-gaveta--aberta'],
];
for (const [slug, controle, resultado] of ABERTOS) {
  test(`o projeto ${slug}, depois de tocar em ${controle}, segue sem violações WCAG A e AA`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await abrirProjeto(page, slug);
    await page.locator(controle).first().click();
    await expect(page.locator(resultado).first()).toBeVisible();
    await pararTransicoes(page);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(resumo(violations)).toEqual([]);
  });
}

test('no restaurant, o botão de voltar ao topo não fica embaixo da sacola', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await abrirProjeto(page, 'restaurant');
  await page.evaluate(() => window.scrollTo(0, 1500));
  const topo = page.getByRole('link', { name: 'Voltar ao topo' });
  await expect(topo).toBeInViewport({ ratio: 1 });
  await topo.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50);
});

// Alvo de toque de 24 px (WCAG 2.5.8): o axe traz a regra desligada, então ela é pedida pelo nome.
for (const slug of ['doctor-care', 'doggy', 'livraria', 'login-form', 'puro-estilo', 'rocket-coffee']) {
  test(`o projeto ${slug} tem alvos de toque com pelo menos 24 px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await abrirProjeto(page, slug);
    await page.addStyleTag({ content: '[data-sr-id] { opacity: 1 !important; visibility: visible !important; }' });
    await pararTransicoes(page);
    const { violations } = await new AxeBuilder({ page }).withRules(['target-size']).analyze();
    expect(resumo(violations)).toEqual([]);
  });
}

// O que só aparece no segundo toque.
const SEGUNDO_TOQUE = [
  ['hamburgueria', ['.add-to-cart-btn', '.cart-status'], '.lt-gaveta__remover'],
  ['marido-de-aluguel', ['button:has-text("Preencher")', '#enviar-orcamento'], '.lt-erro-campo'],
  ['watches', ['.home__button', '#cart-shop'], '.cart__price'],
];
for (const [slug, controles, resultado] of SEGUNDO_TOQUE) {
  test(`o projeto ${slug}, depois de 2 toques, segue sem violações WCAG A e AA`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await abrirProjeto(page, slug);
    for (const controle of controles) await page.locator(controle).first().click();
    await expect(page.locator(resultado).first()).toBeVisible();
    await pararTransicoes(page);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(resumo(violations)).toEqual([]);
  });
}

test('no marido-de-aluguel, o botão do WhatsApp passa no contraste com o mouse em cima', async ({ page }) => {
  await abrirProjeto(page, 'marido-de-aluguel');
  const botao = page.locator('a[href^="https://wa.me"].w-full').first();
  const antes = await botao.evaluate((b) => getComputedStyle(b).backgroundColor);
  await botao.hover();
  await expect(botao).not.toHaveCSS('background-color', antes);
  await pararTransicoes(page);
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(resumo(violations)).toEqual([]);
});

for (const largura of [320, 375, 1280]) {
  test(`no marido-de-aluguel, o texto do Instagram passa no pior ponto do degradê, a ${largura} px`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 812 });
    await abrirProjeto(page, 'marido-de-aluguel');
    const botao = page.locator('a[href*="instagram.com"]').first();
    await expect(botao, 'o Tailwind precisa carregar').toHaveCSS('background-image', /linear-gradient/);
    for (const texto of await botao.locator('div > span').all()) expect(await piorContraste(page, texto)).toBeGreaterThanOrEqual(4.5);
  });
}

// Rótulos de login e botões de chamada sobre degradê: o axe só responde "incompleto" neles.
const SOBRE_DEGRADE = {
  'login-with': ['.login__access .login__label'],
  'personal-trainer': ['button.cta:visible', 'a.cta:visible', '.floating-whatsapp a'],
  'uma-franquia': ['.hero-button .btn-main', '.hero-button .btn-sub'],
  'form-escola-de-programacao': ['button[type="submit"]'],
  construction: ['main a.button'],
  'car-rental': ['.newsletter h2'],
  transportation: ['.newsletter h2'],
};

for (const [slug, seletores] of Object.entries(SOBRE_DEGRADE)) {
  test(`em ${slug}, os textos de chamada passam no pior ponto do fundo`, async ({ page }) => {
    // O ScrollReveal esconde cada bloco até a rolagem chegar nele. Aqui importa a cor final: ele entra sem animar.
    await page.route(/scrollreveal/i, (rota) => rota.fulfill({ contentType: 'text/javascript', body: 'window.ScrollReveal = () => ({ reveal() {} });' }));
    for (const width of [320, 375, 1280]) {
      await page.setViewportSize({ width, height: 812 });
      await abrirProjeto(page, slug);
      const textos = await page.locator(seletores.join(', ')).all();
      expect(textos.length, 'o seletor encontra os textos').toBeGreaterThan(0);
      for (const texto of textos) {
        const nome = (await texto.innerText()).trim();
        expect(await piorContraste(page, texto), `"${nome}" a ${width} px`).toBeGreaterThanOrEqual(4.5);
        const clicavel = texto.locator('xpath=ancestor-or-self::*[self::a or self::button][1]');
        if (!(await clicavel.count())) continue;
        await clicavel.hover();
        expect(await piorContraste(page, texto), `"${nome}" com o mouse em cima, a ${width} px`).toBeGreaterThanOrEqual(4.5);
        await page.mouse.move(0, 0);
      }
    }
  });
}

test('no login-with, o rótulo continua legível com o campo em foco', async ({ page }) => {
  await abrirProjeto(page, 'login-with');
  for (const id of ['email', 'password']) {
    await page.locator(`#${id}`).focus();
    await pararTransicoes(page);
    expect(await piorContraste(page, page.locator(`label[for="${id}"]`))).toBeGreaterThanOrEqual(4.5);
  }
});

test('um botão posto em espera 2 vezes volta com o texto e o nome originais', async ({ page }) => {
  await abrirProjeto(page, 'rocket-nfts');
  const botao = page.locator('#btn-carteira');
  const antes = await botao.evaluate((b) => [b.innerHTML, b.getAttribute('aria-label')]);
  const durante = await botao.evaluate((b) => {
    window.LT.carregando(b, true, 'Conectando…');
    window.LT.carregando(b, true, 'Quase lá…');
    return [b.textContent, b.getAttribute('aria-label'), b.disabled];
  });
  expect(durante).toEqual(['Quase lá…', 'Quase lá…', true]);
  const depois = await botao.evaluate((b) => {
    window.LT.carregando(b, false);
    return [b.innerHTML, b.getAttribute('aria-label')];
  });
  expect(depois).toEqual(antes);
});

test('os projetos que a CI baixa estão todos aqui', () => {
  expect(OBRIGATORIOS.filter((slug) => !PROJETOS.includes(slug))).toEqual([]);
});

// Textos sobre foto ou degradê: [projeto, seletor, mínimo (3 só para letra grande), larguras]
for (const [slug, seletor, minimo, larguras = [375, 1280]] of [
  ['apresentacao-coffee', '.limonada-bean-info :is(h1, h2, li, p, .pedir-item)', 4.5],
  ['apresentacao-coffee', '[data-degustacao]', 4.5],
  ['our-coffee', '.w3-display-middle > .w3-text-white', 3],
  ['our-coffee', '.w3-display-bottomright > .w3-text-white', 4.5],
  ['catalogo-cafeteria', '.high-content > span', 4.5],
  ['catalogo-cafeteria', '.hero-content h1', 3],
  ['catalogo-cafeteria', '.btn-hero', 4.5],
  ['meus-treinos', '.hero p', 4.5],
  ['meus-treinos', '.grupo span', 3],
  ['meus-treinos', '.grupo small', 4.5],
  ['clube-crf', ':is(#heroButton, .section-celebracao__cta, .section-parceria__cta)', 4.5],
  ['clube-crf', ':is(.section-emocao__bullet, .section-celebracao__card, .section-novidades__card) h3', 4.5],
  ['clube-crf', '.section-beneficios__icon', 4.5],
  ['clube-spfc', '.company .section-text', 4.5],
  ['clube-spfc', ':is(.gallery, .form-section, .lp-footer__cta-copy) .section-kicker', 4.5],
  ['puro-estilo', '#sm-banner :is(h2, h4, span, button)', 4.5],
  ['puro-estilo', '#banner3 :is(h2, h3)', 3],
  ['puro-estilo', ':is(.main-text h5, #banner-off h4, .fav-contador, .col-3 > p, section[aria-label^="Páginas"] a[style*="background"])', 4.5],
  ['doctor-care', ':is(#home header h4, #home .stat p)', 4.5],
  ['livraria', '.hero h1', 3],
  ['livraria', ':is(.hero p, .rank-badge)', 4.5],
  ['espetinho-de-minas', '.badge-status', 4.5],
  ['rocket-shoes', '#sacola-qtd', 4.5],
  ['apresentacao-store', '#presentation h1', 3],
  ['apresentacao-store', '#presentation .cta', 4.5],
  ['form-carreira-tech', ':is(.btn-next, .step-item.active)', 4.5],
  ['form-visita-a-obra', '.cta-button', 4.5],
  ['login-form', '.form-right .subtitulo', 4.5, [800, 1280]], // no celular, a foto não aparece
  ['school', '.hero__texto > p', 4.5],
]) {
  test(`no ${slug}, o texto ${seletor} passa no pior ponto do fundo`, async ({ page }) => {
    for (const width of larguras) {
      await page.setViewportSize({ width, height: 812 });
      await abrirProjeto(page, slug);
      await expect(page.locator(seletor).first()).toBeVisible();
      for (const texto of await page.locator(seletor).all()) {
        await exigirContraste(page, texto, minimo, `"${await texto.innerText()}" a ${width} px`);
      }
    }
  });
}

for (const slug of ['transportation', 'car-rental']) {
  test(`no ${slug}, os botões do topo ficam lado a lado, sem cobrir o menu`, async ({ page }) => {
    for (const width of [769, 800, 900, 1000, 1024, 1081, 1280]) {
      await page.setViewportSize({ width, height: 812 });
      await abrirProjeto(page, slug);
      const caixas = [];
      for (const link of await page.locator('header :is(.navbar a, .header-btn a)').all()) {
        if (await link.isVisible()) caixas.push({ nome: await link.innerText(), ...(await link.boundingBox()) });
      }
      expect(caixas.length, `a ${width} px`).toBeGreaterThan(1);
      const quebrados = await page.locator('header .navbar a:visible').evaluateAll((links) => links.filter((a) => {
        const texto = [...a.childNodes].find((no) => no.nodeType === Node.TEXT_NODE && no.textContent.trim());
        const faixa = document.createRange();
        faixa.selectNode(texto);
        return new Set([...faixa.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top))).size > 1;
      }).map((a) => a.textContent.trim()));
      expect(quebrados, `em duas linhas a ${width} px`).toEqual([]);
      // O topo é fixo: o que passa da borda some, sem criar rolagem
      expect(caixas.filter((c) => c.x < 0 || c.x + c.width > width).map((c) => c.nome), `fora da tela a ${width} px`).toEqual([]);
      const juntos = caixas.flatMap((a, i) => caixas.slice(i + 1)
        .filter((b) => a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1)
        .map((b) => `${a.nome} e ${b.nome}`));
      expect(juntos, `sobrepostos a ${width} px`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `rolagem lateral a ${width} px`).toBeLessThanOrEqual(0);
    }
  });
}

for (const [slug, seletor] of [['puro-estilo', '#sm-banner button'], ['apresentacao-store', '#presentation .cta']]) {
  for (const width of [375, 1280]) test(`no ${slug}, o botão ${seletor} segue legível com o mouse em cima, a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await abrirProjeto(page, slug);
    const botao = page.locator(seletor).first();
    await botao.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await botao.hover();
    await exigirContraste(page, botao, 4.5, 'com o mouse em cima');
  });
}

test('no doctor-care, as bolinhas de cor não cobrem o texto da entrada', async ({ page }) => {
  for (const width of [320, 375, 600, 768, 1024, 1200, 1279, 1280, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await abrirProjeto(page, 'doctor-care');
    const cobertos = await page.evaluate(() => {
      const bolinhas = [...document.querySelectorAll('.color-dot')].map((el) => el.getBoundingClientRect());
      return [...document.querySelectorAll('nav a, #home :is(h4, h1, p)')].filter((el) => {
        const faixa = document.createRange();
        faixa.selectNodeContents(el);
        return [...faixa.getClientRects()].some((t) => bolinhas.some((b) => b.left < t.right && t.left < b.right && b.top < t.bottom && t.top < b.bottom));
      }).map((el) => el.textContent.trim().replace(/\s+/g, ' '));
    });
    expect(cobertos, `cobertos a ${width} px`).toEqual([]);
  }
});

test('no dc-jardinagem, "Antes" e "Depois" aparecem inteiros, cada um na sua metade', async ({ page }) => {
  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 812 });
    await abrirProjeto(page, 'dc-jardinagem');
    const caixa = (alvo) => alvo.evaluate((el) => {
      const { left, right } = el.getBoundingClientRect();
      return { left, right };
    });
    const quadro = await caixa(page.locator('#slider-control').locator('..'));
    const foto = await caixa(page.locator('#slider-reveal'));
    const antes = await caixa(page.getByText('Antes', { exact: true }));
    const depois = await caixa(page.getByText('Depois', { exact: true }));
    expect(antes.left, `"Antes" começa na sua foto, a ${width} px`).toBeGreaterThanOrEqual(foto.left);
    expect(antes.right, `"Antes" termina na sua foto, a ${width} px`).toBeLessThanOrEqual(foto.right);
    expect(depois.left, `"Depois" fica fora da foto do antes, a ${width} px`).toBeGreaterThanOrEqual(foto.right);
    expect(depois.right, `"Depois" termina no quadro, a ${width} px`).toBeLessThanOrEqual(quadro.right);
    const larguras = await page.locator('.comparador img').evaluateAll((fotos) => fotos.map((f) => Math.round(f.getBoundingClientRect().width)));
    expect(larguras[1], `as 2 fotos têm a mesma largura, a ${width} px`).toBe(larguras[0]);
  }
});

test('no dc-jardinagem, "Antes" e "Depois" passam no contraste sobre as fotos', async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 812 });
    await abrirProjeto(page, 'dc-jardinagem');
    for (const nome of ['Antes', 'Depois']) {
      await exigirContraste(page, page.getByText(nome, { exact: true }), 4.5, `"${nome}", a ${width} px`);
    }
  }
});

test('no doggy, o texto e as fotos cabem no cartão vermelho', async ({ page }) => {
  for (const width of [375, 1080, 1200, 1280, 1360, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await abrirProjeto(page, 'doggy');
    const fora = await page.locator('#friends .friends-content').evaluate((cartao) => {
      const { left, right } = cartao.getBoundingClientRect();
      return [...cartao.querySelectorAll(':not(.swiper *)')].filter((el) => el.getClientRects().length) // o que está escondido não conta
        .filter((el) => el.getBoundingClientRect().right > right || el.getBoundingClientRect().left < left)
        .map((el) => el.className || el.tagName);
    });
    expect(fora, `fora do cartão a ${width} px`).toEqual([]);
  }
});

// O encarte falhou uma vez porque o axe mediu o texto no meio da animação de entrada, que é a mais longa sem o lt-base.css.
test('no encarte, a medida não pega o texto no meio da animação de entrada', async ({ page }) => {
  await page.route('**/lt-base.css', (rota) => rota.fulfill({ contentType: 'text/css', body: '' }));
  await abrirProjeto(page, 'encarte');
  await pararTransicoes(page);
  const opacidade = await page.locator('.card').evaluate((el) => getComputedStyle(el).opacity);
  expect(opacidade).toBe('1');
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(resumo(violations)).toEqual([]);
});

// Sem isto, um CSS que não chegou aparece como falha de contraste, e a causa se perde.
// Usa o art, que a CI baixa: numa pasta ausente, o abrirProjeto pula o teste, e o pulo viraria falha aqui.
test('um CSS do site que responde 404 é acusado pelo nome', async ({ page }) => {
  await page.route('**/lt-base.css', (rota) => rota.fulfill({ status: 404, body: '' }));
  await expect(abrirProjeto(page, 'art')).rejects.toThrow(/lt-base\.css/);
});

test('no encarte, o nome da loja aparece inteiro nos dois logos', async ({ page }) => {
  await abrirProjeto(page, 'encarte');
  const sobra = await page.locator('svg:has(text)').evaluateAll((logos) => logos.map((logo) =>
    logo.viewBox.baseVal.width - Math.max(...[...logo.querySelectorAll('text')].map((t) => t.getBBox().x + t.getBBox().width))));
  expect(sobra).toHaveLength(2);
  for (const espaco of sobra) expect(espaco).toBeGreaterThanOrEqual(0);
  // Nem encolhido pelo CSS: cada logo aparece no tamanho do desenho
  const escalas = await page.locator('svg:has(text)').evaluateAll((logos) => logos.map((logo) => logo.getBoundingClientRect().width / logo.viewBox.baseVal.width));
  for (const escala of escalas) expect(escala).toBeGreaterThanOrEqual(0.99); // folga para o arredondamento do navegador
});

test('no cracha-virtual, os textos passam no pior ponto do fundo nos 4 temas', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await abrirProjeto(page, 'cracha-virtual');
  await expect(page.locator('#current-bu')).toBeVisible();
  for (const tema of ['green', 'blue', 'purple', 'orange']) {
    await page.locator(`[data-theme="theme-${tema}"]`).click();
    await expect(page.locator('#badge-preview')).toHaveClass(new RegExp(`theme-${tema}`));
    for (const [id, minimo] of [['userName', 3], ['userProfession', 4.5], ['userLogin', 4.5], ['current-bu', 4.5]]) {
      await exigirContraste(page, page.locator(`#${id}`), minimo, `${id} no tema ${tema}`);
    }
  }
});

test('no apresentacao-coffee, as palavras do rodapé não passam por cima do botão', async ({ page }) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 });
    await abrirProjeto(page, 'apresentacao-coffee');
    const botao = await page.locator('[data-degustacao]').boundingBox();
    for (const palavra of await page.locator('.coffee-footer .word').all()) {
      const { y, height } = await palavra.boundingBox();
      expect(y + height, `"${await palavra.textContent()}" a ${width} px`).toBeLessThanOrEqual(botao.y);
    }
  }
});

for (const slug of ['transportation', 'car-rental']) {
  test(`no ${slug}, o texto da entrada passa no pior ponto, mesmo onde a foto fica atrás`, async ({ page }) => {
    await page.route(/scrollreveal/i, (rota) => rota.fulfill({ contentType: 'text/javascript', body: 'window.ScrollReveal = () => ({ reveal() {} });' }));
    for (const width of [375, 800, 1024, 1280, 1600]) {
      await page.setViewportSize({ width, height: 812 });
      await abrirProjeto(page, slug);
      for (const [seletor, minimo] of [['h1', 3], ['h1 span', 3], ['p', 4.5]]) {
        await exigirContraste(page, page.locator(`.home .text ${seletor}`), minimo, `${seletor} a ${width} px`);
      }
    }
  });
}
