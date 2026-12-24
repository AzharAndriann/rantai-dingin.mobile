export interface ManagedUser {
  id: string;
  coop_id: string;
  name: string;
  email: string;
  role: 'MANAGER' | 'STAFF';
  is_active: boolean;
  created_at: string;
}
export interface UserPayload {
  name: string;
  email: string;
  role: 'MANAGER' | 'STAFF';
  password?: string;
  is_active?: boolean;
}
