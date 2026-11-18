import { Card } from '@/components/ui/card';

/** Общая вёрстка страниц-заглушек (404, 500, нет доступа). */
export function ErrorScreen({
  code,
  title,
  description,
  actions,
}: {
  code: string;
  title: string;
  description: string;
  actions: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-md text-center">
        <p aria-hidden className="text-accent text-6xl font-extrabold">
          {code}
        </p>
        <h1 className="mt-2 text-2xl font-bold">{title}</h1>
        <p className="text-muted mt-2">{description}</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">{actions}</div>
      </Card>
    </main>
  );
}
