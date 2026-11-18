import { expect, type Page } from '@playwright/test';

export function uniqueEmail(prefix: string) {
  return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)}@example.com`;
}

export async function register(page: Page, email: string, name = 'Тест') {
  await page.goto('/register');
  await page.fill('input[name=name]', name);
  await page.fill('input[name=email]', email);
  await page.fill('input[name=password]', 'password123');
  await page.click('button[type=submit]');
  await page.waitForURL('**/dashboard', { timeout: 20_000 });
}

/** Открывает форму: FAB «+» (видимый вариант) и ждёт появления диалога. */
export async function openForm(page: Page) {
  await page.locator('button[aria-label="Добавить транзакцию"]:visible').click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

export async function addTransaction(
  page: Page,
  o: { type: 'expense' | 'income'; amount: string; category: string; note?: string },
) {
  await openForm(page);
  const dialog = page.getByRole('dialog');
  if (o.type === 'income') await dialog.getByRole('radio', { name: 'Доход', exact: true }).click();
  await dialog.locator('#tx-amount').fill(o.amount);
  await dialog.getByRole('radio', { name: new RegExp(o.category) }).click();
  if (o.note) await dialog.locator('#tx-note').fill(o.note);
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  await expect(page.getByText('Операция добавлена').first()).toBeVisible();
  await expect(dialog).toBeHidden();
}
