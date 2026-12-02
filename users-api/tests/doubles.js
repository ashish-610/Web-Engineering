import { InMemoryRepository } from '../src/repositories/in-memory.repository.js';

export class TestRefreshTokensRepository extends InMemoryRepository {
  findByHash(tokenHash) {
    return this.findOne((row) => row.tokenHash === tokenHash);
  }

  async revokeWhere(predicate) {
    const now = new Date().toISOString();
    for (const row of await this.findAll()) {
      if (!row.revokedAt && predicate(row)) {
        await this.update(row.id, { revokedAt: now });
      }
    }
  }

  revokeFamily(familyId) {
    return this.revokeWhere((row) => row.familyId === familyId);
  }

  revokeAllForUser(userId) {
    return this.revokeWhere((row) => row.userId === userId);
  }
}

export class TestRedis {
  #values = new Map();

  pipeline() {
    const commands = [];
    const pipeline = {};
    for (const command of ['set', 'sadd', 'expire']) {
      pipeline[command] = (...args) => {
        commands.push([command, args]);
        return pipeline;
      };
    }
    pipeline.exec = async () => {
      const results = [];
      for (const [command, args] of commands) {
        try {
          results.push([null, await this[command](...args)]);
        } catch (err) {
          results.push([err, null]);
        }
      }
      return results;
    };
    return pipeline;
  }

  async set(key, value, mode, seconds) {
    const expiresAt = mode === 'EX' ? Date.now() + seconds * 1000 : null;
    this.#values.set(key, { type: 'string', value, expiresAt });
    return 'OK';
  }

  async get(key) {
    const entry = this.#entry(key);
    if (!entry) return null;
    if (entry.type !== 'string') throw new Error('WRONGTYPE');
    return entry.value;
  }

  async exists(key) {
    return this.#entry(key) ? 1 : 0;
  }

  async sadd(key, member) {
    let entry = this.#entry(key);
    if (!entry) {
      entry = { type: 'set', value: new Set(), expiresAt: null };
      this.#values.set(key, entry);
    }
    if (entry.type !== 'set') throw new Error('WRONGTYPE');
    const size = entry.value.size;
    entry.value.add(member);
    return entry.value.size > size ? 1 : 0;
  }

  async expire(key, seconds) {
    const entry = this.#entry(key);
    if (!entry) return 0;
    entry.expiresAt = Date.now() + seconds * 1000;
    return 1;
  }

  async smembers(key) {
    const entry = this.#entry(key);
    if (!entry) return [];
    if (entry.type !== 'set') throw new Error('WRONGTYPE');
    return [...entry.value];
  }

  async ttl(key) {
    const entry = this.#entry(key);
    if (!entry) return -2;
    if (entry.expiresAt === null) return -1;
    return Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000));
  }

  async del(...keys) {
    let deleted = 0;
    for (const key of keys) {
      if (this.#values.delete(key)) deleted += 1;
    }
    return deleted;
  }

  #entry(key) {
    const entry = this.#values.get(key);
    if (entry?.expiresAt !== null && entry?.expiresAt <= Date.now()) {
      this.#values.delete(key);
      return null;
    }
    return entry;
  }
}
