import { z } from 'zod';
import { CATEGORY_COLORS, CATEGORY_ICON_KEYS } from '@/lib/category-icons';
import { TRANSACTION_TYPES } from '@/server/db/schema';

const name = z.string().trim().min(1, 'Введите название').max(40, 'Не более 40 символов');
const icon = z
  .string()
  .refine((v) => (CATEGORY_ICON_KEYS as string[]).includes(v), 'Выберите иконку');
const color = z
  .string()
  .refine((v) => (CATEGORY_COLORS as readonly string[]).includes(v.toUpperCase()), 'Выберите цвет')
  .transform((v) => v.toUpperCase());
const type = z.enum(TRANSACTION_TYPES);
const id = z.string().min(1);

export const createCategorySchema = z.object({ type, name, icon, color });
export const updateCategorySchema = z.object({
  id,
  name: name.optional(),
  icon: icon.optional(),
  color: color.optional(),
  type: type.optional(),
});
export const categoryIdSchema = z.object({ id });
export const deleteCategorySchema = z.object({ id, reassignTo: z.string().min(1).optional() });

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type DeleteCategoryInput = z.infer<typeof deleteCategorySchema>;
