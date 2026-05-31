import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  passwordConfirmation: z.string(),
  role: z.enum(['CUSTOMER', 'VENDOR']),
}).refine((data) => data.password === data.passwordConfirmation, {
  message: 'Passwords do not match',
  path: ['passwordConfirmation'],
})

export const reviewSchema = z.object({
  rating: z.number().min(1, 'Select a rating').max(5),
  comment: z.string().max(1000, 'Comment too long').optional().or(z.literal('')),
})

export const storeSchema = z.object({
  storeName: z.string().min(2, 'Store name must be at least 2 characters').max(100),
  storeBio: z.string().max(500, 'Bio too long').optional().or(z.literal('')),
})

export const categorySchema = z.object({
  name: z.string().min(2, 'Category name must be at least 2 characters'),
  description: z.string().optional().or(z.literal('')),
})
