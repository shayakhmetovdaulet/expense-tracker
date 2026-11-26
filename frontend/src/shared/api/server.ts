// Серверная точка входа shared/api: читает cookie сессии, в клиентский код не попадает.
import 'server-only';

export { authFetch } from './auth-fetch';
export { getAccessToken } from './session-token';
