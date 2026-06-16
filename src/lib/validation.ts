import {z} from 'zod';

export const emailSchema = z.string().email('Ingresa un correo válido.');
export const passwordSchema = z
  .string()
  .min(8, 'Usa al menos 8 caracteres.')
  .regex(/[A-Z]/, 'Incluye una letra mayúscula.')
  .regex(/[0-9]/, 'Incluye un número.');
export const rucSchema = z
  .string()
  .regex(/^\d{11}$/, 'El RUC debe tener 11 dígitos.');
export const phoneSchema = z
  .string()
  .min(7, 'Ingresa un teléfono válido.')
  .max(20, 'El teléfono no puede exceder 20 caracteres.');

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Ingresa tu contraseña.'),
  remember: z.boolean(),
});

export const signUpStepOneSchema = z.object({
  name: z.string().min(2, 'Ingresa tu nombre completo.'),
  companyName: z.string().min(2, 'Ingresa el nombre de la empresa.'),
  email: emailSchema,
  password: passwordSchema,
});

export const signUpStepTwoSchema = z.object({
  country: z.string().min(2, 'Ingresa el país.'),
  city: z.string().min(2, 'Ingresa la ciudad.'),
  address: z.string().min(4, 'Ingresa la dirección.'),
  phone: phoneSchema,
  ruc: rucSchema,
  roleDetail: z.string().min(2, 'Completa este campo.'),
  description: z.string().max(1000).optional(),
  extra: z.string().optional(),
});
