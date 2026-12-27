
import { z } from 'zod'

const emailSchema = z
  .string()
  .trim()
  .email('Enter a valid email address')
  .max(254)
  .transform((email) => email.toLowerCase())

const passwordSchema = z
  .string()
  .min(8, 'Password must contain at least 8 characters')
  .refine(
    (password) =>
      Buffer.byteLength(password, 'utf8') <= 72,
    'Password must not exceed 72 bytes'
  )

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must contain at least 2 characters')
    .max(80),

  email: emailSchema,
  password: passwordSchema,
}).strict()

export const loginSchema = z.object({
  email: emailSchema,

  password: z
    .string()
    .min(1, 'Password is required')
    .refine(
      (password) =>
        Buffer.byteLength(password, 'utf8') <= 72,
      'Invalid password length'
    ),
}).strict()

export type SignupInput =
  z.infer<typeof signupSchema>

export type LoginInput =
  z.infer<typeof loginSchema>
