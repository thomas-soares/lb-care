import { describe, expect, it } from 'vitest';
import { appRoutes } from './routes';

describe('application routes', () => {
  it('exposes the canonical English paths for every app section', () => {
    expect(appRoutes).toEqual({
      login: '/login',
      signUp: '/sign-up',
      today: '/today',
      patient: '/patient',
      medications: '/medications',
      inventory: '/inventory',
      clinicalHistory: '/clinical-history',
    });
  });
});
