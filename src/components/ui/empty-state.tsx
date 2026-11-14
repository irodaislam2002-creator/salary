import { cn } from '@/lib/utils';

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-4 py-10 text-center', className)}>
      <div className="neu-inset text-accent flex size-16 items-center justify-center rounded-full [&_svg]:size-7">
        {icon}
      </div>
      <h2 className="text-lg font-bold">{title}</h2>
      {description && <p className="text-muted max-w-sm">{description}</p>}
      {action}
    </div>
  );
}
