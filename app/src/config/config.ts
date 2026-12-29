import { z } from 'zod';

/** Treats `KEY=` in an env file the same as the key being absent. */
const emptyAsUndefined = (value: unknown): unknown => (value === '' ? undefined : value);

const port = z.coerce.number().int().min(1).max(65535);

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  PORT: z.preprocess(emptyAsUndefined, port.default(3000)),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent']).default('info'),
  DB_HOST: z.string().min(1),
  DB_PORT: z.preprocess(emptyAsUndefined, port.default(5432)),
  DB_NAME: z.string().min(1),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  // Secure by default: connecting without TLS has to be requested explicitly.
  DB_SSL_MODE: z.enum(['verify-full', 'disable']).default('verify-full'),
  DB_SSL_CA_PATH: z.preprocess(emptyAsUndefined, z.string().optional()),
});

export interface DatabaseCredentials {
  readonly user: string;
  readonly password: string;
}

export interface DatabaseConfig extends DatabaseCredentials {
  readonly host: string;
  readonly port: number;
  readonly name: string;
  readonly sslMode: 'verify-full' | 'disable';
  readonly sslCaPath: string | undefined;
}

export interface AppConfig {
  readonly environment: 'development' | 'test' | 'production';
  readonly port: number;
  readonly logLevel: string;
  readonly database: DatabaseConfig;
}

export class ConfigError extends Error {
  override readonly name = 'ConfigError';
}

/** Errors name the bad variables but never their values. */
function parseEnvironment<Schema extends z.ZodType>(
  schema: Schema,
  source: NodeJS.ProcessEnv,
): z.output<Schema> {
  const result = schema.safeParse(source);
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
    throw new ConfigError(`Missing or invalid environment variables: ${names.join(', ')}`);
  }
  return result.data;
}

export function loadConfig(source: NodeJS.ProcessEnv): AppConfig {
  const env = parseEnvironment(environmentSchema, source);
  return {
    environment: env.NODE_ENV,
    port: env.PORT,
    logLevel: env.LOG_LEVEL,
    database: {
      host: env.DB_HOST,
      port: env.DB_PORT,
      name: env.DB_NAME,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      sslMode: env.DB_SSL_MODE,
      sslCaPath: env.DB_SSL_CA_PATH,
    },
  };
}

const applicationCredentialsSchema = z.object({
  APP_DB_USER: z.string().min(1),
  APP_DB_PASSWORD: z.string().min(1),
});

/**
 * The limited user that migrations prepare for the API. Local development may omit both
 * variables and use a single user; setting only one is treated as a mistake.
 */
export function loadApplicationCredentials(
  source: NodeJS.ProcessEnv,
): DatabaseCredentials | undefined {
  if (!source.APP_DB_USER && !source.APP_DB_PASSWORD) return undefined;
  const env = parseEnvironment(applicationCredentialsSchema, source);
  return { user: env.APP_DB_USER, password: env.APP_DB_PASSWORD };
}
