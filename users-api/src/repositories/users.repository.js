import { Prisma } from '@prisma/client';
import { conflict } from '../utils/http-error.js';

function mapUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    dateOfBirth: user.dateOfBirth
      ? user.dateOfBirth.toISOString().slice(0, 10)
      : null,
    address: user.address,
    role: user.role,
    passwordHash: user.passwordHash,
    githubId: user.githubId,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export class UsersRepository {
  /** @param {import('@prisma/client').PrismaClient} prisma */
  constructor(prisma) {
    this.prisma = prisma;
  }

  async create(data) {
    try {
      const user = await this.prisma.user.create({
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email.toLowerCase(),
          phone: data.phone ?? null,
          dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
          address: data.address ?? null,
          role: data.role,
          passwordHash: data.passwordHash ?? null,
          githubId: data.githubId ?? null,
        },
      });
      return mapUser(user);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw conflict('Email is already registered');
      }
      throw err;
    }
  }

  async findById(id) {
    return mapUser(await this.prisma.user.findUnique({ where: { id } }));
  }

  async findByEmail(email) {
    return mapUser(
      await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } }),
    );
  }

  async findByGithubId(githubId) {
    return mapUser(
      await this.prisma.user.findFirst({ where: { githubId } }),
    );
  }

  async findAll() {
    const rows = await this.prisma.user.findMany({
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });
    return rows.map(mapUser);
  }

  async update(id, changes) {
    try {
      const data = { ...changes };
      if (data.email) data.email = data.email.toLowerCase();
      if (data.dateOfBirth !== undefined) {
        data.dateOfBirth = data.dateOfBirth ? new Date(data.dateOfBirth) : null;
      }
      const user = await this.prisma.user.update({ where: { id }, data });
      return mapUser(user);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw conflict('Email is already registered');
      }
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
        return null;
      }
      throw err;
    }
  }

  async delete(id) {
    try {
      await this.prisma.user.delete({ where: { id } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
        return;
      }
      throw err;
    }
  }
  async countByRole() {
  return this.prisma.$queryRaw`
    SELECT role, COUNT(*)::int AS count
    FROM users
    GROUP BY role
  `;
}
}