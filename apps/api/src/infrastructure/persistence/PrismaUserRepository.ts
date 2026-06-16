import { Injectable } from '@nestjs/common';
import { UserEntity } from '../../domain/auth/entity/UserEntity';
import { UserRepository } from '../../domain/auth/repository/UserRepository';
import { PrismaService } from '../prisma/PrismaService';

/** UserRepository 포트의 Prisma(MySQL) 구현. */
@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<UserEntity | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? UserEntity.fromPersistence(row) : null;
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? UserEntity.fromPersistence(row) : null;
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await this.prisma.user.count({ where: { email } });
    return count > 0;
  }

  async save(user: UserEntity): Promise<UserEntity> {
    const row = await this.prisma.user.create({
      data: {
        id: user.id,
        email: user.email,
        passwordHash: user.passwordHash,
        name: user.name,
        createdAt: user.createdAt,
      },
    });
    return UserEntity.fromPersistence(row);
  }
}
