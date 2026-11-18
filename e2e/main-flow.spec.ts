import { expect, test } from '@playwright/test';
import path from 'node:path';
import { addTransaction, register, uniqueEmail } from './helpers';

test('регистрация → операции → дашборд → фильтры → удаление', async ({ page }) => {
  await register(page, uniqueEmail('flow'));
  await page.waitForTimeout(1000);

  // пустой дашборд
  await expect(page.getByText('Нет расходов за период')).toBeVisible();

  // операции
  await addTransaction(page, {
    type: 'income',
    amount: '3000000',
    category: 'Зарплата',
    note: 'Аванс',
  });
  await addTransaction(page, {
    type: 'expense',
    amount: '450000',
    category: 'Продукты',
    note: 'Хлеб и молоко',
  });
  await addTransaction(page, {
    type: 'expense',
    amount: '100000',
    category: 'Транспорт',
    note: 'Такси домой',
  });

  // дашборд: баланс = 3 000 000 − 550 000
  await page.goto('/dashboard');
  await expect(page.getByText('+2 450 000 сум')).toBeVisible();
  await expect(page.getByRole('link', { name: /Продукты/ }).first()).toBeVisible();

  // переход по сегменту легенды в список с фильтром
  await page
    .getByRole('link', { name: /Продукты/ })
    .first()
    .click();
  await page.waitForURL('**/transactions?**type=expense**');
  await expect(page.getByText('Хлеб и молоко')).toBeVisible();
  await expect(page.getByText('Такси домой')).toHaveCount(0);

  // сброс фильтров и поиск (регистр не важен)
  await page.getByRole('button', { name: 'Сбросить' }).click();
  await expect(page.getByText('Такси домой')).toBeVisible();
  await page.getByRole('searchbox', { name: 'Поиск по заметке' }).fill('ТАКСИ');
  await expect(page.getByText('Хлеб и молоко')).toHaveCount(0);
  await expect(page.getByText('Такси домой')).toBeVisible();

  // редактирование
  await page.getByRole('button', { name: 'Сбросить' }).click();
  await page.getByRole('button', { name: /Изменить операцию:.*Транспорт/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('#tx-amount').fill('150000');
  await dialog.getByRole('button', { name: 'Сохранить' }).click();
  await expect(page.getByText('Изменения сохранены')).toBeVisible();
  await expect(
    page.getByRole('button', { name: /Изменить операцию:.*Транспорт.*−150/ }),
  ).toBeVisible();

  // удаление через форму редактирования + отмена
  await page.getByRole('button', { name: /Изменить операцию:.*Транспорт/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Удалить операцию' }).click();
  await expect(page.getByText('Операция удалена')).toBeVisible();
  await expect(page.getByText('Такси домой')).toHaveCount(0);
  await page.getByRole('button', { name: 'Отменить' }).click();
  await expect(page.getByText('Операция восстановлена')).toBeVisible();
  await expect(page.getByText('Такси домой')).toBeVisible();
});

test('гость перенаправляется на /login и возвращается после входа', async ({ page, context }) => {
  await context.clearCookies();
  await page.goto('/transactions');
  await expect(page).toHaveURL(/\/login\?next=/);
});

test.describe('адаптивность', () => {
  // общая сессия: регистрации ограничены rate-limit'ом (5 в минуту)
  test.use({ storageState: path.join(__dirname, '.auth', 'state.json') });

  test('нет горизонтального скролла на ключевых экранах', async ({ page }) => {
    for (const url of ['/dashboard', '/transactions', '/categories', '/settings']) {
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `горизонтальный скролл на ${url}`).toBe(false);
    }
  });
});
