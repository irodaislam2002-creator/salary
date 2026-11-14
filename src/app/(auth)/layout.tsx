import { Brand } from '@/components/layout/brand';
import { ThemeToggle } from '@/components/layout/theme-toggle';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
      {/* Мягкие размытые пятна под стеклом */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-0">
        <div className="absolute -top-24 -left-24 size-[420px] rounded-full bg-[#10b981]/30 blur-3xl" />
        <div className="absolute -right-24 -bottom-24 size-[460px] rounded-full bg-[#14b8a6]/30 blur-3xl" />
      </div>
      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle />
      </div>
      <main className="glass rounded-sheet relative z-10 flex w-full max-w-md flex-col gap-6 p-6 sm:p-8">
        <Brand />
        {children}
      </main>
    </div>
  );
}
