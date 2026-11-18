'use client';

/** Последний рубеж: ошибка в корневом layout (стили приложения могут быть недоступны). */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="ru">
      <body
        style={{
          fontFamily: 'system-ui, sans-serif',
          display: 'flex',
          minHeight: '100dvh',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: 16,
        }}
      >
        <div>
          <h1>Что-то пошло не так</h1>
          <p>Не удалось загрузить приложение. Попробуйте ещё раз.</p>
          <button onClick={reset} style={{ padding: '10px 20px', fontSize: 16 }}>
            Повторить
          </button>
        </div>
      </body>
    </html>
  );
}
