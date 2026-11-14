/**
 * Ключ для проверки уникальности имени категории без учёта регистра.
 * Считается в приложении, т.к. SQLite lower() не понимает кириллицу.
 */
export function categoryNameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru');
}
