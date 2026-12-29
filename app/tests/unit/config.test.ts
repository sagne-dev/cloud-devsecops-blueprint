import { describe, expect, it } from 'vitest';
import { ConfigError, loadApplicationCredentials, loadConfig } from '../../src/config/config.ts';

const valid = { DB_HOST: 'db', DB_NAME: 'app', DB_USER: 'app', DB_PASSWORD: 'secret-value' };

describe('loadConfig', () => {
  it('applies defaults, including verified TLS', () => {
    const config = loadConfig(valid);
    expect(config).toMatchObject({ environment: 'production', port: 3000, logLevel: 'info' });
    expect(config.database).toMatchObject({ port: 5432, sslMode: 'verify-full' });
  });

  it('converts numeric values', () => {
    expect(loadConfig({ ...valid, PORT: '8080' }).port).toBe(8080);
  });

  it('treats empty optional values as absent', () => {
    const config = loadConfig({ ...valid, PORT: '', DB_SSL_CA_PATH: '' });
    expect(config.port).toBe(3000);
    expect(config.database.sslCaPath).toBeUndefined();
  });

  it('names every missing variable', () => {
    expect(() => loadConfig({})).toThrow(/DB_HOST, DB_NAME, DB_USER, DB_PASSWORD/);
  });

  it.each([
    ['PORT', '0'],
    ['PORT', '70000'],
    ['PORT', 'abc'],
    ['DB_SSL_MODE', 'off'],
    ['LOG_LEVEL', 'loud'],
  ])('rejects %s=%s without repeating other values', (name, value) => {
    const load = () => loadConfig({ ...valid, [name]: value });
    expect(load).toThrow(ConfigError);
    expect(load).toThrow(new RegExp(name));
    expect(load).not.toThrow(/secret-value/);
  });
});

describe('loadApplicationCredentials', () => {
  it('is optional', () => {
    expect(loadApplicationCredentials({})).toBeUndefined();
  });

  it('returns both values', () => {
    expect(loadApplicationCredentials({ APP_DB_USER: 'api', APP_DB_PASSWORD: 'x' })).toEqual({
      user: 'api',
      password: 'x',
    });
  });

  it('rejects an incomplete pair', () => {
    expect(() => loadApplicationCredentials({ APP_DB_USER: 'api' })).toThrow(/APP_DB_PASSWORD/);
  });
});
