import { randomUUID } from 'node:crypto';

const tokenKey = (hash) => `refresh:token:${hash}`;
const idKey = (id) => `refresh:id:${id}`;
const familyKey = (familyId) => `refresh:family:${familyId}`;
const userKey = (userId) => `refresh:user:${userId}`;

function ttlSeconds(expiresAt) {
  const ms = new Date(expiresAt).getTime() - Date.now();
  return Math.max(1, Math.ceil(ms / 1000));
}

async function execPipeline(pipeline) {
  const results = await pipeline.exec();
  const failure = results?.find(([err]) => err);
  if (failure) throw failure[0];
}

export class RefreshTokensRepository {
  /** @param {import('ioredis').default} redis */
  constructor(redis) {
    this.redis = redis;
  }

  async create(data) {
    const now = new Date().toISOString();
    const row = {
      id: randomUUID(),
      userId: data.userId,
      tokenHash: data.tokenHash,
      familyId: data.familyId,
      expiresAt: data.expiresAt,
      revokedAt: data.revokedAt ?? null,
      replacedBy: data.replacedBy ?? null,
      createdAt: now,
      updatedAt: now,
    };

    const ttl = ttlSeconds(row.expiresAt);
    const pipeline = this.redis.pipeline();
    pipeline.set(tokenKey(row.tokenHash), JSON.stringify(row), 'EX', ttl);
    pipeline.set(idKey(row.id), row.tokenHash, 'EX', ttl);
    pipeline.sadd(familyKey(row.familyId), row.tokenHash);
    pipeline.expire(familyKey(row.familyId), ttl);
    pipeline.sadd(userKey(row.userId), row.tokenHash);
    pipeline.expire(userKey(row.userId), ttl);
    await execPipeline(pipeline);
    return row;
  }

  async findByHash(tokenHash) {
    const raw = await this.redis.get(tokenKey(tokenHash));
    return raw ? JSON.parse(raw) : null;
  }

  async update(id, changes) {
    const tokenHash = await this.redis.get(idKey(id));
    if (!tokenHash) return null;
    const current = await this.findByHash(tokenHash);
    if (!current) return null;

    const row = { ...current, ...changes, updatedAt: new Date().toISOString() };
    const ttl = ttlSeconds(row.expiresAt);
    const pipeline = this.redis.pipeline();
    pipeline.set(tokenKey(row.tokenHash), JSON.stringify(row), 'EX', ttl);
    pipeline.set(idKey(id), row.tokenHash, 'EX', ttl);
    await execPipeline(pipeline);
    return row;
  }

  async revokeWhere(hashes) {
    const now = new Date().toISOString();
    for (const tokenHash of hashes) {
      const row = await this.findByHash(tokenHash);
      if (!row || row.revokedAt) continue;

      row.revokedAt = now;
      row.updatedAt = now;
      const key = tokenKey(tokenHash);
      const ttl = await this.redis.ttl(key);
      if (ttl > 0) {
        await this.redis.set(key, JSON.stringify(row), 'EX', ttl);
      } else if (ttl === -1) {
        await this.redis.set(key, JSON.stringify(row), 'EX', ttlSeconds(row.expiresAt));
      }
    }
  }

  async revokeFamily(familyId) {
    const hashes = await this.redis.smembers(familyKey(familyId));
    await this.revokeWhere(hashes);
  }

  async revokeAllForUser(userId) {
    const hashes = await this.redis.smembers(userKey(userId));
    await this.revokeWhere(hashes);
  }
}
