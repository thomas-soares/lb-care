import { describe, expect, it } from 'vitest';
import { appRoutes } from './routes';

describe('application routes', () => {
  it('uses English paths for the main app sections', () => {
    expect(appRoutes).toMatchObject({
      signUp: '/sign-up',
      today: '/today',
      patient: '/patient',
      medications: '/medications',
      inventory: '/inventory',
      clinicalHistory: '/clinical-history',
    });
  });
});
