import { expect, test } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';

// Os projetos que a CI baixa (sparse-checkout em .github/workflows). São obrigatórios: se um faltar, a suíte falha.
export const OBRIGATORIOS = ['art', 'our-coffee', 'restaurante', 'uma-franquia', 'edificacoes-3d', 'marceneiro-rpc', 'quiz-app'];

// Toda pasta em projects/. Não filtra por index.html: pasta sem página tem de falhar, e não sumir da lista.
export const PROJETOS = readdirSync('projects', { withFileTypes: true }).filter((p) => p.isDirectory()).map((p) => p.name);

// Abre o projeto. Se a pasta não veio neste checkout, pula o teste com aviso; se veio e a página não abre, falha.
export async function abrirProjeto(page, slug) {
  if (!OBRIGATORIOS.includes(slug)) test.skip(!existsSync(`projects/${slug}`), `a pasta projects/${slug} não veio neste checkout`);
  const resposta = await page.goto(`/projects/${slug}/`);
  expect(resposta.status(), `/projects/${slug}/ abre`).toBe(200);
}

// Leva cada transição de CSS ao fim e desliga as próximas: no meio da troca de cor, o axe mediria um tom que ninguém lê.
export async function pararTransicoes(page) {
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
  await page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSTransition).forEach((a) => a.finish()));
}
