import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ServiceWorkerRegistration } from './ServiceWorkerRegistration';

describe('ServiceWorkerRegistration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('registers the service worker in production when supported', () => {
    const register = vi.fn().mockResolvedValue(undefined);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubGlobal('navigator', { serviceWorker: { register } });

    const { container } = render(<ServiceWorkerRegistration />);

    expect(container).toBeEmptyDOMElement();
    expect(register).toHaveBeenCalledWith('/sw.js');
  });

  it('does not register in development', () => {
    const register = vi.fn();
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubGlobal('navigator', { serviceWorker: { register } });

    render(<ServiceWorkerRegistration />);

    expect(register).not.toHaveBeenCalled();
  });

  it('does not register when service workers are unsupported', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubGlobal('navigator', {});

    expect(() => render(<ServiceWorkerRegistration />)).not.toThrow();
  });

  it('ignores registration failures', async () => {
    const register = vi.fn().mockRejectedValue(new Error('offline'));
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubGlobal('navigator', { serviceWorker: { register } });

    expect(() => render(<ServiceWorkerRegistration />)).not.toThrow();
    await vi.waitFor(() => expect(register).toHaveBeenCalledOnce());
  });
});
