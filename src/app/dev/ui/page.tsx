import { notFound } from 'next/navigation';
import { Showcase } from './showcase';

export const metadata = { title: 'UI-kit (dev)' };

// Витрина компонентов — только для разработки.
// Примечание: папки с префиксом "_" в App Router приватны, поэтому путь /dev/ui, а не /_ui.
export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <Showcase />;
}
