/** Пользователь успешно вошёл в систему. */
export class UserLoggedInEvent {
  constructor(public readonly userId: string) {}
}
