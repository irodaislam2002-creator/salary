import { z } from 'zod';

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Введите email')
  .email('Некорректный email')
  .transform((v) => v.toLowerCase());

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Введите пароль'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Введите имя').max(60, 'Не более 60 символов'),
  email: emailSchema,
  password: z.string().min(8, 'Минимум 8 символов').max(128, 'Не более 128 символов'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
