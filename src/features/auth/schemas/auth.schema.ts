import { z } from 'zod';

const authFormSchema = z.object({
  fullName: z.string().trim().max(120),
  email: z.email('Informe um e-mail válido.'),
  password: z.string(),
});

export const loginSchema = authFormSchema.superRefine((values, context) => {
  if (!values.password) {
    context.addIssue({
      code: 'custom',
      path: ['password'],
      message: 'Informe sua senha.',
    });
  }
});

export const signUpSchema = authFormSchema.superRefine((values, context) => {
  if (!values.fullName) {
    context.addIssue({
      code: 'custom',
      path: ['fullName'],
      message: 'Informe seu nome.',
    });
  }
  if (values.password.length < 8) {
    context.addIssue({
      code: 'custom',
      path: ['password'],
      message: 'A senha precisa ter pelo menos 8 caracteres.',
    });
  }
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type SignUpFormValues = z.infer<typeof signUpSchema>;
