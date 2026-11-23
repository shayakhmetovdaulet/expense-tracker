import { Query } from '@nestjs/cqrs';

export interface UserCredentials {
  id: string;
  email: string;
  passwordHash: string;
}

/**
 * Получить данные для проверки пароля (null, если не найден).
 * Единственный способ получить хэш пароля снаружи модуля users — только для auth.
 */
export class GetUserCredentialsByEmailQuery extends Query<UserCredentials | null> {
  constructor(public readonly email: string) {
    super();
  }
}
