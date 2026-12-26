import { expect, test } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';

// Os projetos que a CI baixa (sparse-checkout em .github/workflows). São obrigatórios: se um faltar, a suíte falha.
export const OBRIGATORIOS = ['art', 'our-coffee', 'restaurante', 'uma-franquia', 'edificacoes-3d', 'marceneiro-rpc', 'quiz-app'];

// Toda pasta em projects/. Não filtra por index.html: pasta sem página tem de falhar, e não sumir da lista.
export const PROJETOS = readdirSync('projects', { withFileTypes: true }).filter((p) => p.isDirectory()).map((p) => p.name);

// Abre o projeto. Se a pasta não veio neste checkout, pula o teste com aviso; se veio e a página não abre, falha.
export async function abrirProjeto(page, slug) {
  if (!OBRIGATORIOS.includes(slug)) test.skip(!existsSync(`projects/${slug}`), `a pasta projects/${slug} não veio neste checkout`);
  // CSS ou script do próprio site que não chegou muda a tela: a falha tem de dizer isso, e não acusar contraste
  const perdidos = [];
  const anotar = (pedido) => {
    if (['stylesheet', 'script'].includes(pedido.resourceType()) && new URL(pedido.url()).hostname === '127.0.0.1') perdidos.push(pedido.url());
  };
  const responder = (resposta) => { if (resposta.status() >= 400) anotar(resposta.request()); }; // um 404 chega como resposta, e não como falha
  page.on('requestfailed', anotar);
  page.on('response', responder);
  const resposta = await page.goto(`/projects/${slug}/`);
  page.off('requestfailed', anotar);
  page.off('response', responder);
  expect(resposta.status(), `/projects/${slug}/ abre`).toBe(200);
  expect(perdidos, 'arquivos do site que não carregaram').toEqual([]);
}

// Pior contraste de um texto sobre degradê ou foto, onde o axe só responde "incompleto": esconde as letras,
// fotografa o fundo e compara a cor do texto com cada ponto atrás dele. Devolve o menor valor, não a média.
export async function piorContraste(page, texto) {
  await pararTransicoes(page); // sem isto, a cor do texto é lida no meio da troca, e o resultado muda com a pressa
  // No meio da tela, para um botão flutuante não entrar na foto; sem deslizar, para a posição já ser a final
  await texto.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  // Espera o texto terminar de aparecer: meio apagado, um botão claro parece escuro, e o teste passaria sem merecer
  await page.evaluate(() => document.getAnimations().forEach((a) => {
    if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
  }));
  await expect.poll(() => texto.evaluate((el) => {
    let opacidade = 1;
    for (let pai = el; pai; pai = pai.parentElement) opacidade *= Number(getComputedStyle(pai).opacity);
    return opacidade;
  }), 'o texto aparece por inteiro').toBe(1);
  const { cor, caixa } = await texto.evaluate((el) => {
    const faixa = document.createRange();
    faixa.selectNodeContents(el);
    const { x, y, width, height } = faixa.getBoundingClientRect();
    // O preenchimento, quando o CSS define um, é a cor que se vê; sem ele, vale o próprio color
    return { cor: getComputedStyle(el).webkitTextFillColor, caixa: { x, y, width, height } };
  });
  const esconder = await page.addStyleTag({ content: '*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; transition: none !important; }' });
  const foto = (await page.screenshot({ clip: caixa })).toString('base64');
  await esconder.evaluate((el) => el.remove());
  return page.evaluate(async ([png, corTexto]) => {
    const imagem = new Image();
    imagem.src = `data:image/png;base64,${png}`;
    await imagem.decode();
    const tela = document.createElement('canvas');
    tela.width = imagem.width;
    tela.height = imagem.height;
    const ctx = tela.getContext('2d', { willReadFrequently: true });
    const luz = (r, g, b) => [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
      .reduce((soma, v, i) => soma + v * [0.2126, 0.7152, 0.0722][i], 0);
    ctx.fillStyle = corTexto;
    ctx.fillRect(0, 0, 1, 1);
    const letra = luz(...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
    ctx.drawImage(imagem, 0, 0);
    const pontos = ctx.getImageData(0, 0, tela.width, tela.height).data;
    let pior = Infinity;
    for (let i = 0; i < pontos.length; i += 4) {
      const fundo = luz(pontos[i], pontos[i + 1], pontos[i + 2]);
      pior = Math.min(pior, (Math.max(letra, fundo) + 0.05) / (Math.min(letra, fundo) + 0.05));
    }
    return pior;
  }, [foto, cor]);
}

// Leva cada transição e cada animação de entrada ao fim e desliga as próximas transições: no meio da troca de cor
// ou com o texto ainda meio transparente, o axe mediria um tom que ninguém lê. A animação sem fim (carrossel) segue.
export async function pararTransicoes(page) {
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
  await page.evaluate(() => document.getAnimations().forEach((a) => {
    if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
  }));
}

// Exige o contraste mínimo no pior ponto; o mínimo 3 só vale se a letra for grande na tela
export async function exigirContraste(page, texto, minimo, nome) {
  if (minimo < 4.5) expect(await letraGrande(texto), `${nome}: é letra grande`).toBe(true);
  expect(await piorContraste(page, texto), nome).toBeGreaterThanOrEqual(minimo);
}

// Letra grande na WCAG: 24 px, ou 18,66 px em negrito. Só nela o contraste mínimo é 3, e não 4,5
export const letraGrande = (texto) => texto.evaluate((el) => {
  const { fontSize, fontWeight } = getComputedStyle(el);
  return parseFloat(fontSize) >= 24 || (parseFloat(fontSize) >= 18.66 && Number(fontWeight) >= 700);
});
