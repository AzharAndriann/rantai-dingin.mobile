import type { Session } from './types';
import { ApiRequestError } from './request-error';
export function assertSessionAccess(session: Session | null, managerOnly = true): Session {
  if (!session) throw new ApiRequestError('Sesi telah berakhir. Silakan masuk kembali.', 401);
  if (
    !['MANAGER', 'STAFF'].includes(session.user.role) ||
    (managerOnly && session.user.role !== 'MANAGER')
  )
    throw new ApiRequestError('Akun Anda tidak memiliki akses untuk tindakan ini.', 403);
  return session;
}
