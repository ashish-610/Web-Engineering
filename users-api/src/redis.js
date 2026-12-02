import Redis from 'ioredis';
import { config } from './config/env.js';

/**
 * Redis keys:
 *   refresh:token:{sha256}     → refresh-token metadata
 *   refresh:id:{id}            → token hash
 *   refresh:family:{familyId}  → token hashes
 *   refresh:user:{userId}      → token hashes
 *   access:deny:{jti}          → revoked access-token marker
 */
export function createRedis(url = config.redisUrl) {
  const client = new Redis(url, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    lazyConnect: false,
  });

  client.on('error', (err) => {
    console.error('[redis]', err.message);
  });

  return client;
}

export async function pingRedis(client) {
  const pong = await client.ping();
  if (pong !== 'PONG') throw new Error(`Unexpected Redis PING reply: ${pong}`);
  return pong;
}
