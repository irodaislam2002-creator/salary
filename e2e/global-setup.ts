import { chromium, type FullConfig } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { addTransaction, register, uniqueEmail } from './helpers';

export const STATE_FILE = path.join(__dirname, '.auth', 'state.json');

/** Регистрирует одного пользователя с данными — его сессию переиспользуют a11y-проверки
 * (регистрация ограничена rate-limit'ом: 5 в минуту). */
export default async function globalSetup(config: FullConfig) {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  const baseURL = config.projects[0].use.baseURL as string;
  const browser = await chromium.launch();
  const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await register(page, uniqueEmail('shared'), 'Общий');
  await page.waitForTimeout(1000); // гидратация
  await addTransaction(page, {
    type: 'income',
    amount: '5000000',
    category: 'Зарплата',
    note: 'Зарплата',
  });
  await addTransaction(page, {
    type: 'expense',
    amount: '120000',
    category: 'Продукты',
    note: 'Рынок',
  });
  await context.storageState({ path: STATE_FILE });
  await browser.close();
}
