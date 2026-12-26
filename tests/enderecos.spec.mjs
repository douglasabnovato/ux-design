import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { posix } from 'node:path';

// Endereços que davam 404 no site publicado. A CI não baixa todos os projetos: a lista e os textos vêm do próprio Git.
// Os nomes são comparados letra por letra: o Windows aceita "Foto.jpg" no lugar de "foto.jpg", o site publicado não.
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e8 });
const arquivos = new Set(git('ls-tree', '-r', '-z', '--name-only', 'HEAD').split('\0'));
const ler = (arquivo) => git('show', `HEAD:${arquivo}`);
const SITE = 'https://douglasabnovato.github.io/ux-design/';

// Devolve o caminho no repositório, ou null se o endereço é de outro site
const local = (endereco, base) => {
  if (endereco.startsWith(SITE)) return endereco.slice(SITE.length);
  if (/^([a-z]+:|\/\/|#)/i.test(endereco)) return null;
  return posix.normalize(endereco.startsWith('/') ? `..${endereco}` : posix.join(posix.dirname(base), endereco.split(/[?#]/)[0]));
};
const existe = (p) => arquivos.has(p) || arquivos.has(posix.join(p, 'index.html'));
const faltando = (enderecos, base) => enderecos.filter((e) => { const p = local(e, base); return p !== null && !existe(p); });

test('todo manifesto aponta para ícones e página inicial que existem', () => {
  const ruins = [];
  for (const m of [...arquivos].filter((a) => /^(public|projects\/[^/]+(\/public)?)\/(site\.webmanifest|manifest\.json)$/.test(a))) {
    const { icons = [], start_url: inicio } = JSON.parse(ler(m));
    const enderecos = [...icons.map((i) => i.src), ...(inicio ? [inicio] : [])];
    ruins.push(...faltando(enderecos, m).map((e) => `${m}: ${e}`));
  }
  expect(ruins).toEqual([]);
});

const PAGINAS = [
  'projects/construction/index.html',
  'projects/form-escola-de-programacao/index.html',
  'projects/hamburgueria/index.html',
  'projects/hamburgueria/qr-code.html',
  'projects/my-linktree/index.html',
  'projects/personal-trainer/index.html',
  'projects/quiz-app/src/pages/end.html',
  'projects/rocket-nfts/index.html',
  'projects/rocket-shoes/index.html',
];
for (const pagina of PAGINAS) {
  test(`${pagina}: imagens, ícones e links internos existem`, () => {
    const html = ler(pagina).replace(/<!--[\s\S]*?-->/g, '');
    const enderecos = [
      ...[...html.matchAll(/\s(?:src|href)=["']([^"'{}$]+)["']/g)].map((m) => m[1]),
      ...[...html.matchAll(/<meta property="og:(?:image|url)" content="([^"]+)"/g)].map((m) => m[1]),
    ];
    const outros = enderecos.filter((e) => e.startsWith('https://douglasabnovato.github.io/') && !e.startsWith(SITE));
    expect([...faltando(enderecos, pagina), ...outros]).toEqual([]);
  });
}

test('toda foto do cardápio da hamburgueria existe com o mesmo nome', () => {
  const fotos = [...ler('projects/hamburgueria/database.js').matchAll(/image:\s*"([^"]+)"/g)].map((m) => m[1]);
  expect(fotos.length).toBeGreaterThan(10);
  expect(fotos.filter((f) => !arquivos.has(`projects/hamburgueria/assets/cardapio/${f}`))).toEqual([]);
});

test('a foto de fundo do Rocket Coffee existe', () => {
  const css = 'projects/rocket-coffee/styles/style.css';
  const fundos = [...ler(css).matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => m[1]).filter((u) => !u.startsWith('data:'));
  expect(faltando(fundos, css)).toEqual([]);
});

test('o Dev Link pede a fonte Inter num formato que o Google Fonts aceita', () => {
  // "slnt" não existe mais na Inter: o pedido antigo respondia 400, e a página ficava com a fonte do sistema
  expect(ler('projects/dev-link/index.html')).toContain('family=Inter:wght@100..900&display=swap');
});

test('a página do Instituto Salus rola sem erro de JavaScript', async ({ context, page }) => {
  // Só o HTML e os scripts da própria página, na versão do commit; o resto não interessa a este teste
  await context.route('**/*', (r) => {
    const { hostname, pathname } = new URL(r.request().url());
    const arquivo = decodeURIComponent(pathname).slice(1);
    if (hostname !== '127.0.0.1' || !arquivos.has(arquivo) || !/\.(html|js)$/.test(arquivo)) return r.abort();
    return r.fulfill({ contentType: arquivo.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8', body: ler(arquivo) });
  });
  // O carrossel e a animação vêm de outro site
  await page.addInitScript(() => { window.Swiper = class {}; window.ScrollReveal = () => ({ reveal() {} }); });
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto('/projects/construction/index.html');
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 30)); }
  });
  expect(erros).toEqual([]);
});

test('a página do QR code da hamburgueria não pede script que falha', () => {
  expect(ler('projects/hamburgueria/qr-code.html')).not.toMatch(/<script/);
});
