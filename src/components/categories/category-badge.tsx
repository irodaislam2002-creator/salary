import { CategoryIcon } from '@/lib/category-icons';
import { cn } from '@/lib/utils';

/** Круглый бейдж категории: иконка Lucide на мягком фоне выбранного цвета. */
export function CategoryBadge({
  icon,
  color,
  className,
}: {
  icon: string;
  color: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn('flex size-11 shrink-0 items-center justify-center rounded-full', className)}
      style={{ backgroundColor: `${color}26`, color }}
    >
      <CategoryIcon name={icon} className="size-5" />
    </span>
  );
}
