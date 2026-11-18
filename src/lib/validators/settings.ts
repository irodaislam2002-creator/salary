import { z } from 'zod';
import { CURRENCIES } from '@/server/db/schema';

const password = z.string().min(8, 'Минимум 8 символов').max(128, 'Не более 128 символов');

export const profileSchema = z.object({
  name: z.string().trim().min(1, 'Введите имя').max(60, 'Не более 60 символов'),
});

export const preferencesSchema = z.object({
  currency: z.enum(CURRENCIES),
  weekStartsOn: z.union([z.literal(0), z.literal(1)]),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Введите текущий пароль'),
  newPassword: password,
});

export const setPasswordSchema = z.object({ newPassword: password });

export const deleteAccountSchema = z.object({
  confirmEmail: z.string().trim().min(1, 'Введите email для подтверждения'),
  password: z.string().optional(),
});

export type ProfileInput = z.infer<typeof profileSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;
