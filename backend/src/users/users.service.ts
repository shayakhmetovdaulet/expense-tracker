import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { User } from '@expense/db';
import type { UserDto } from '@expense/shared';

import { type CreateUserData, UsersRepository } from './users.repository';

/** Код ошибки Prisma «нарушено уникальное ограничение». */
const UNIQUE_VIOLATION = 'P2002';

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  async getById(id: string): Promise<UserDto> {
    const user = await this.users.findById(id);
    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }
    return this.toDto(user);
  }

  findById(id: string): Promise<User | null> {
    return this.users.findById(id);
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findByEmail(email);
  }

  async create(data: CreateUserData): Promise<UserDto> {
    try {
      return this.toDto(await this.users.create(data));
    } catch (error) {
      if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
        throw new ConflictException('Email уже зарегистрирован');
      }
      throw error;
    }
  }

  markLoggedIn(id: string): Promise<void> {
    return this.users.updateLastLogin(id);
  }

  /** Убирает служебные поля (passwordHash и др.) и сериализует даты. */
  toDto(user: User): UserDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
