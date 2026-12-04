import { loadEnv } from '../config/env.js';

const validEnv = {
  NODE_ENV: 'test',
  PORT: '4100',
  MONGODB_URI: 'mongodb://localhost:27017/project-universe_test',
  FRONTEND_URL: 'http://localhost:3000',
};

describe('loadEnv', () => {
  it('loads a valid environment', () => {
    const env = loadEnv(validEnv);

    expect(env.NODE_ENV).toBe('test');
    expect(env.PORT).toBe(4100);
    expect(env.MONGODB_URI).toBe(validEnv.MONGODB_URI);
    expect(env.FRONTEND_URL).toBe(validEnv.FRONTEND_URL);
  });

  it('applies defaults for optional values', () => {
    const env = loadEnv({ MONGODB_URI: validEnv.MONGODB_URI });

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(4000);
    expect(env.FRONTEND_URL).toBe('http://localhost:3000');
  });

  it('rejects missing required configuration without exposing values', () => {
    expect(() => loadEnv({ NODE_ENV: 'test' })).toThrow('MONGODB_URI');
  });

  it('rejects invalid URLs', () => {
    expect(() =>
      loadEnv({
        ...validEnv,
        FRONTEND_URL: 'not-a-url',
      }),
    ).toThrow('FRONTEND_URL');
  });

  it('requires JWT secrets in production', () => {
    expect(() =>
      loadEnv({ ...validEnv, NODE_ENV: 'production' }),
    ).toThrow('JWT_ACCESS_SECRET');

    expect(() =>
      loadEnv({
        ...validEnv,
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: 'a'.repeat(32),
        JWT_REFRESH_SECRET: 'b'.repeat(32),
      }),
    ).not.toThrow();
  });
});
