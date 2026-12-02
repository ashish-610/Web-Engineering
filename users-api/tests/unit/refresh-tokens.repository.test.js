import { describe, expect, it } from 'vitest';
import { RefreshTokensRepository } from '../../src/repositories/refresh-tokens.repository.js';
import { TestRedis } from '../doubles.js';

const tokenData = (userId, familyId, tokenHash) => ({
  userId,
  familyId,
  tokenHash,
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
});

describe('Redis RefreshTokensRepository', () => {
  it('stores token metadata by hash and supports updates by id', async () => {
    const repository = new RefreshTokensRepository(new TestRedis());
    const created = await repository.create(tokenData('user-1', 'family-1', 'hash-1'));

    expect(await repository.findByHash('hash-1')).toMatchObject({
      id: created.id,
      userId: 'user-1',
      familyId: 'family-1',
    });

    const updated = await repository.update(created.id, { revokedAt: '2026-01-01T00:00:00.000Z' });
    expect(updated.revokedAt).toBe('2026-01-01T00:00:00.000Z');
    expect((await repository.findByHash('hash-1')).revokedAt).toBe(updated.revokedAt);
  });

  it('revokes tokens by family and by user across families', async () => {
    const repository = new RefreshTokensRepository(new TestRedis());
    await repository.create(tokenData('user-1', 'family-1', 'hash-1'));
    await repository.create(tokenData('user-1', 'family-1', 'hash-2'));
    await repository.create(tokenData('user-1', 'family-2', 'hash-3'));

    await repository.revokeFamily('family-1');
    expect((await repository.findByHash('hash-1')).revokedAt).toBeTruthy();
    expect((await repository.findByHash('hash-2')).revokedAt).toBeTruthy();
    expect((await repository.findByHash('hash-3')).revokedAt).toBeNull();

    await repository.revokeAllForUser('user-1');
    expect((await repository.findByHash('hash-3')).revokedAt).toBeTruthy();
  });
});
