const DEFAULT_DATABASE_URL = 'postgres://users:users@127.0.0.1:5432/users_api';

export const databaseUrl = process.env.DATABASE_URL || DEFAULT_DATABASE_URL;
