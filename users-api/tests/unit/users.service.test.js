import { describe, expect, it, vi } from 'vitest';
import { UsersService } from '../../src/services/users.service.js';

describe('UsersService.create', () => {
  it('maps a Postgres unique violation to a conflict', async () => {
    const repository = {
      findByEmail: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockRejectedValue(Object.assign(new Error('duplicate key'), { code: '23505' })),
    };
    const service = new UsersService(repository, { hash: async () => 'hashed-password' });

    await expect(
      service.create({ firstName: 'Sita', lastName: 'Gurung', email: 'sita@example.com', password: 'secret' }),
    ).rejects.toMatchObject({ status: 409, detail: 'Email is already registered' });
  });

  it('rethrows non-unique repository errors unchanged', async () => {
    const failure = new Error('database unavailable');
    const repository = {
      findByEmail: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockRejectedValue(failure),
    };
    const service = new UsersService(repository, { hash: async () => 'hashed-password' });

    await expect(
      service.create({ firstName: 'Sita', lastName: 'Gurung', email: 'sita@example.com', password: 'secret' }),
    ).rejects.toBe(failure);
  });
});
