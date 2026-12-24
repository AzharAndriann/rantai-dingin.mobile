import { useAuth } from '@/lib/auth';
import { assertSessionAccess } from '@/lib/access';
export function accessConfig(managerOnly = true) {
  const session = assertSessionAccess(useAuth.getState().session, managerOnly);
  return { headers: { Authorization: 'Bearer ' + session.token } };
}
