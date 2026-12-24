import { useResourceModule } from '../resource';
import { expireSession, useAuth } from '@/lib/auth';
import type { ManagedUser, UserPayload } from './types';
export const useUserModule = () =>
  useResourceModule<ManagedUser, UserPayload>('user', '/api/users', {
    onSaved: (item, input) => {
      const session = useAuth.getState().session;
      if (
        session?.user.id === item.id &&
        (input.values.password ||
          input.values.role !== session.user.role ||
          input.values.is_active === false)
      )
        expireSession(session.token);
    },
  });
