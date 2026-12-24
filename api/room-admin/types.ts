import type { BatchRoom } from '../batch/types';
export type ManagedRoom = BatchRoom;
export interface RoomPayload {
  name: string;
  ideal_temp_c: number;
  max_temp_c: number;
}
