import { useResourceModule } from '../resource';
import type { ManagedRoom, RoomPayload } from './types';
export const useRoomAdminModule = () =>
  useResourceModule<ManagedRoom, RoomPayload>('room-admin', '/api/rooms');
