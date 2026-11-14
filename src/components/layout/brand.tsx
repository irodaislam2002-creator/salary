import { Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Временный wordmark «Salary» (design.md §12.1). */
export function Brand({ className, hideText }: { className?: string; hideText?: boolean }) {
  return (
    <span className={cn('font-heading flex items-center gap-3 text-xl font-extrabold', className)}>
      <span className="neu-raised-sm rounded-field text-accent flex size-10 items-center justify-center">
        <Wallet className="size-5" aria-hidden />
      </span>
      <span className={cn(hideText && 'sr-only')}>Salary</span>
    </span>
  );
}
