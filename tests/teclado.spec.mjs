/* Teclado nas páginas com cabeçalho preso no topo e nos menus que abrem no celular (shared/lt-teclado.js) */
import { expect, test } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { abrirProjeto, PROJETOS } from './projetos.mjs';

test.use({ reducedMotion: 'reduce' });

const pagina = (slug) => `projects/${slug}/index.html`;
const COM_TOPO = PROJETOS.filter((slug) => existsSync(pagina(slug)) && readFileSync(pagina(slug), 'utf8').includes('data-lt-topo'));

/* A CI baixa só parte dos projetos: lá a lista é menor. Com todos, são 23; menos que isso é página que perdeu a marca. */
test('a lista de páginas com cabeçalho preso não encolheu', () => {
  expect(COM_TOPO).toEqual(expect.arrayContaining(['our-coffee', 'restaurante']));
  if (PROJETOS.length > 60) expect(COM_TOPO.length).toBeGreaterThanOrEqual(23);
});

for (const slug of COM_TOPO) {
  for (const width of [375, 1280]) {
    test(`${slug} em ${width} px: o # do endereço e o Shift+Tab não param atrás do cabeçalho`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width, height: 800 });
      await abrirProjeto(page, slug);

      const ids = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)))]
        .filter((id) => id && document.getElementById(id) && !document.getElementById(id).closest('[data-lt-topo]')));
      const atras = [];
      for (const id of ids) {
        await page.goto('about:blank');
        await page.goto(`/projects/${slug}/#${id}`);
        const medir = () => page.evaluate((alvo) => {
          const fim = document.querySelector('[data-lt-topo]').getBoundingClientRect().bottom;
          return Math.round(document.getElementById(alvo).getBoundingClientRect().top - fim);
        }, id);
        await page.waitForTimeout(200);
        const falta = await medir();
        /* No começo da página não há o que rolar: o cabeçalho pode ficar por cima da primeira seção. */
        if (falta < 0 && await page.evaluate(() => scrollY > 0)) atras.push(`#${id} (${falta} px)`);
      }
      expect(atras, 'seções atrás do cabeçalho').toEqual([]);

      await page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
        [...document.querySelectorAll('a[href], button, input, select, textarea')].filter((el) => el.offsetParent && !el.disabled).at(-1).focus();
      });
      const escondidos = [];
      for (let i = 0; i < 70; i++) {
        await page.keyboard.press('Shift+Tab');
        const foco = await page.evaluate(() => {
          const el = document.activeElement;
          const topo = document.querySelector('[data-lt-topo]');
          if (el === document.body) return null;
          for (let pai = el; pai && pai !== document.body; pai = pai.parentElement) {
            if (/fixed|sticky/.test(getComputedStyle(pai).position)) return {};
          }
          const { top, height } = el.getBoundingClientRect();
          const fim = topo.getBoundingClientRect().bottom;
          const cabe = height < innerHeight - fim;
          return cabe && scrollY > 0 && top < fim - 1 ? { atras: `${el.tagName} ${(el.getAttribute('aria-label') || el.textContent || el.id).trim().slice(0, 30)}` } : {};
        });
        if (!foco) break;
        if (foco.atras) escondidos.push(foco.atras);
      }
      expect(escondidos, 'itens com foco atrás do cabeçalho').toEqual([]);
    });
  }
}

/* cobre: o menu cobre a página, e o foco não pode ir para trás dele */
const MENUS = [
  { slug: 'puro-estilo', botao: '#menu-icon', painel: '.navmenu', cobre: true },
  { slug: 'watches', botao: '#nav-toggle', painel: '#nav-menu', cobre: true },
  { slug: 'restaurante', botao: '[aria-controls="mySidebar"]', painel: '#mySidebar', cobre: true },
  { slug: 'doctor-care', botao: '.open-menu', painel: '#navigation .menu', cobre: true },
  { slug: 'clube-crf', botao: '#menuToggle', painel: '#main-navigation', cobre: true },
  { slug: 'clube-spfc', botao: '#menuToggle', painel: '#main-navigation', cobre: true },
  { slug: 'clube-cam', botao: '#menuToggle', painel: '#main-navigation', cobre: false },
  { slug: 'us-food', botao: '#mobile_btn', painel: '#mobile_menu', cobre: false },
].filter(({ slug }) => PROJETOS.includes(slug));

for (const { slug, botao, painel, cobre } of MENUS) {
  test(`${slug} no celular: ${cobre ? 'o foco entra no menu e não vai para trás dele, e o' : 'o'} Esc fecha e devolve o foco`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await abrirProjeto(page, slug);
    const abre = page.locator(botao);
    await abre.click();
    await expect(abre).toHaveAttribute('aria-expanded', 'true');
    if (cobre) {
      const links = page.locator(`${painel} a[href], ${painel} button, ${painel} [tabindex="0"]`);
      await expect(links.first()).toBeFocused();
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press('Tab');
        const coberto = await page.evaluate(() => {
          const el = document.activeElement;
          if (el === document.body) return '';
          const { x, y, width, height } = el.getBoundingClientRect();
          const emCima = document.elementFromPoint(x + width / 2, y + height / 2);
          return emCima && !el.contains(emCima) && !emCima.contains(el) ? el.outerHTML.slice(0, 80) : '';
        });
        expect(coberto, `Tab ${i + 1}`).toBe('');
      }
    }
    await page.keyboard.press('Escape');
    await expect(abre).toHaveAttribute('aria-expanded', 'false');
    await expect(abre).toBeFocused();
    expect(await page.locator('[inert]').count(), 'nada fica preso depois de fechar').toBe(0);
  });
}

test('se a tela alarga com o menu aberto, a página não fica presa', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await abrirProjeto(page, 'restaurante');
  await page.locator('[aria-controls="mySidebar"]').click();
  await expect(page.locator('main')).toHaveAttribute('inert', '');
  await page.setViewportSize({ width: 900, height: 420 });
  await expect(page.locator('main')).not.toHaveAttribute('inert');
});
for (const slug of ['clube-crf', 'clube-spfc']) {
  test(`${slug}: girar o celular com o menu aberto fecha o menu e avisa o leitor de tela`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await abrirProjeto(page, slug);
    const abre = page.locator('#menuToggle');
    await abre.click();
    await expect(abre).toHaveAttribute('aria-expanded', 'true');
    await page.setViewportSize({ width: 900, height: 420 });
    await expect(abre).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('[inert]')).toHaveCount(0);
  });
}

test('doctor-care: com o menu aberto no meio da página, o Tab passa pelas 6 cores sem rolar a página', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await abrirProjeto(page, 'doctor-care');
  await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }));
  await page.locator('.open-menu').click();
  await expect(page.locator('#navigation .menu a').first()).toBeFocused();
  const cores = new Set();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    const cor = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el.matches('.color-dot')) return null;
      const { x, y, width, height } = el.getBoundingClientRect();
      return { qual: el.getAttribute('aria-label'), naTela: el.contains(document.elementFromPoint(x + width / 2, y + height / 2)) };
    });
    if (cor) { cores.add(cor.qual); expect(cor.naTela, `a cor ${cor.qual} aparece na tela`).toBe(true); }
    expect(await page.evaluate(() => Math.round(scrollY)), `Tab ${i + 1}`).toBe(1500);
  }
  expect(cores.size).toBe(6);
});

for (const slug of COM_TOPO) {
  test(`${slug} no celular: o cabeçalho preso ocupa no máximo 20% da tela`, async ({ page }) => {
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 740 });
      await abrirProjeto(page, slug);
      await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }));
      await expect.poll(() => page.evaluate(() => Math.round(Math.max(0, document.querySelector('[data-lt-topo]').getBoundingClientRect().bottom))), `a ${width} px`).toBeLessThanOrEqual(148);
    }
  });
}

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const slug of COM_TOPO) {
    test(`${slug}: o # do endereço não para atrás do cabeçalho`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 740 });
      await abrirProjeto(page, slug);
      /* Com top negativo, um pedaço do cabeçalho rola para fora: só o resto cobre a página */
      const preso = await page.locator('[data-lt-topo]').evaluate((el) => {
        const { position, top } = getComputedStyle(el);
        return /fixed|sticky/.test(position) ? el.offsetHeight + Math.min(0, parseFloat(top) || 0) : 0;
      });
      const alvo = page.locator('main [id], section[id]').first();
      if (!preso || !await alvo.count()) return;
      const folga = await alvo.evaluate((el) => parseFloat(getComputedStyle(el).scrollMarginTop));
      expect(folga).toBeGreaterThanOrEqual(Math.floor(preso));
    });
  }
});
/* fim de teclado.spec.mjs */
