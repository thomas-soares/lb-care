import { describe, expect, it } from 'vitest';
import { loginSchema, signUpSchema } from './auth.schema';

describe('authentication schemas', () => {
  it('rejects invalid email addresses and empty passwords', () => {
    expect(
      loginSchema.safeParse({ email: 'not-an-email', password: '' }).success,
    ).toBe(false);
  });

  it('requires a caregiver name and a sufficiently long password for registration', () => {
    expect(
      signUpSchema.safeParse({
        email: 'caregiver@example.com',
        password: 'short',
        fullName: '',
      }).success,
    ).toBe(false);
  });
});
