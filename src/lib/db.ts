import { neon } from '@neondatabase/serverless';

function createSql() {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith('postgresql://...')) {
    throw new Error('DATABASE_URL is not configured. Please set it in .env.local');
  }
  return neon(process.env.DATABASE_URL);
}

// Lazily create the client on first use to avoid build-time errors
let _sql: ReturnType<typeof createSql> | undefined;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function sql(strings: TemplateStringsArray, ...values: any[]): Promise<Record<string, any>[]> {
  if (!_sql) {
    _sql = createSql();
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return _sql(strings, ...values) as any;
}
