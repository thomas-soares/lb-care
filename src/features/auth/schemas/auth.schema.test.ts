import { describe, expect, it } from 'vitest';
import { loginSchema, signUpSchema } from './auth.schema';

describe('authentication schemas', () => {
  it('accepts valid login credentials', () => {
    expect(
      loginSchema.safeParse({
        fullName: '',
        email: 'caregiver@example.com',
        password: 'secret',
      }).success,
    ).toBe(true);
  });

  it('rejects invalid email addresses and empty passwords', () => {
    expect(
      loginSchema.safeParse({ email: 'not-an-email', password: '' }).success,
    ).toBe(false);
  });

  it('requires a password for login', () => {
    const result = loginSchema.safeParse({
      fullName: '',
      email: 'caregiver@example.com',
      password: '',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map(({ path }) => path)).toContainEqual([
        'password',
      ]);
    }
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

  it('trims registration names and accepts the minimum password length', () => {
    const result = signUpSchema.safeParse({
      email: 'caregiver@example.com',
      password: '12345678',
      fullName: '  Cuidador  ',
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.fullName).toBe('Cuidador');
  });
});
