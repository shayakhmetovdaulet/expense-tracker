import { z } from 'zod';

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

/** Тело запроса на регистрацию. */
export const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: emailSchema,
  password: z.string().min(8).max(128),
});

export type RegisterInput = z.infer<typeof registerSchema>;

/** Форма регистрации на клиенте: тело запроса + согласие с документами (на сервер не отправляется). */
export const registerFormSchema = registerSchema.extend({
  acceptTerms: z.literal(true),
});

export type RegisterFormValues = z.input<typeof registerFormSchema>;

/** Тело запроса на вход. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export type LoginInput = z.infer<typeof loginSchema>;

/** Пользователь в ответах API (без хэша пароля). */
export const userSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  name: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type UserDto = z.infer<typeof userSchema>;

/** Ответ регистрации / входа. */
export const authResponseSchema = z.object({
  accessToken: z.string(),
  user: userSchema,
});

export type AuthResponse = z.infer<typeof authResponseSchema>;
