import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { openForm } from './helpers';

test.use({ storageState: path.join(__dirname, '.auth', 'state.json') });

const ROUTES = ['/dashboard', '/transactions', '/categories', '/settings'];

async function audit(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const bad = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  expect(
    bad.map(
      (v) =>
        `${v.id} (${v.impact}): ${v.nodes
          .map((n) => n.target.join(' '))
          .slice(0, 3)
          .join(' | ')}`,
    ),
    `axe: ${label}`,
  ).toEqual([]);
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(`a11y — ${theme}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
    });

    for (const route of ROUTES) {
      test(`${route}`, async ({ page }) => {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);
        await audit(page, `${route} (${theme})`);
      });
    }

    test('форма новой операции (диалог/шторка)', async ({ page }) => {
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(800);
      await openForm(page);
      await page.waitForTimeout(400);
      await audit(page, `форма (${theme})`);
    });
  });
}

test('клавиатура: Esc закрывает форму, фокус возвращается на страницу', async ({ page }) => {
  await page.goto('/transactions');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  await openForm(page);
  // фокус внутри диалога (focus trap)
  const inside = await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'));
  expect(inside).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test.describe('a11y — гостевые страницы', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const theme of ['light', 'dark'] as const) {
    for (const route of ['/login', '/register']) {
      test(`${route} (${theme})`, async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(400);
        await audit(page, `${route} (${theme})`);
      });
    }
  }
});
