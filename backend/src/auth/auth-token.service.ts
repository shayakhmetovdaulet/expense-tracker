import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthResponse, UserDto } from '@expense/shared';

@Injectable()
export class AuthTokenService {
  constructor(private readonly jwt: JwtService) {}

  /** Подписывает access-токен и собирает ответ регистрации / входа. */
  async issue(user: UserDto): Promise<AuthResponse> {
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email });
    return { accessToken, user };
  }
}
