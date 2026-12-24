import { Redirect } from 'expo-router';
import SuhuStaff from '@/components/staff/SuhuStaff';
import { useAuth } from '@/lib/auth';

export default function Home() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  return manager ? <Redirect href="/dashboard" /> : <SuhuStaff />;
}
