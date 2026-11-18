import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const dir = path.resolve(__dirname, '../../src/server/actions');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ts'));

/**
 * Server Actions доступны прямыми POST-запросами, поэтому КАЖДОЕ экспортируемое действие
 * обязано начинаться с проверки сессии: requireUser() — единственный источник userId.
 */
describe('аудит server actions', () => {
  it('есть что проверять', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const file of files) {
    const src = fs.readFileSync(path.join(dir, file), 'utf8');

    it(`${file}: файл помечен 'use server'`, () => {
      expect(src.trimStart().startsWith("'use server'")).toBe(true);
    });

    it(`${file}: каждое экспортируемое действие вызывает requireUser() до обращения к данным`, () => {
      const chunks = src.split(/\nexport async function /).slice(1);
      expect(chunks.length).toBeGreaterThan(0);
      for (const chunk of chunks) {
        const name = chunk.slice(0, chunk.indexOf('('));
        const body = chunk.slice(chunk.indexOf('{'));
        const authIdx = body.indexOf('requireUser()');
        expect(authIdx, `${file}: ${name} не вызывает requireUser()`).toBeGreaterThan(-1);
        // до проверки сессии не должно быть обращений к БД/сервисам
        const beforeAuth = body.slice(0, authIdx);
        expect(beforeAuth, `${file}: ${name} обращается к данным до requireUser()`).not.toMatch(
          /\bdb\.|service\./,
        );
      }
    });

    it(`${file}: не экспортирует ничего, кроме async-функций`, () => {
      const exports = src.match(/^export (?!async function)/gm);
      expect(exports, `${file}: допустимы только async-функции`).toBeNull();
    });

    it(`${file}: userId берётся из сессии, а не из входных данных`, () => {
      expect(src).not.toMatch(/userId:\s*(input|parsed\.data)\./);
      expect(src).not.toMatch(/input\.userId|data\.userId/);
    });
  }
});
