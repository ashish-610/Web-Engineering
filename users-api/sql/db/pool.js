import pg from 'pg';
import { databaseUrl } from '../../src/config/database.js';

const { Pool } = pg;

/** Shared connection pool — create once per process. */
export function createPool(connectionString = databaseUrl) {
  return new Pool({
    connectionString,
    // Fail fast in tests / bad config instead of hanging.
    connectionTimeoutMillis: 5_000,
  });
}