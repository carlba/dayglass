import { describe, it, expect, vi } from 'vitest';

describe('config object', () => {
  it('parses NODE_ENV into the config object', async () => {
    vi.resetModules();
    process.env.NODE_ENV = ' production ';

    const { config: loadedConfig } = await import('./config.js');

    expect(loadedConfig.NODE_ENV).toBe('production');
    expect(loadedConfig.isDevelopment).toBe(false);
    expect(loadedConfig).toHaveProperty('NODE_ENV');

    delete process.env.NODE_ENV;
  });
});
