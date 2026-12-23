import { Text, View } from 'react-native';
import { APPROVAL_STATUS_LABELS, type ApprovalStatus } from '@/api/approval/types';

const styles: Record<ApprovalStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-sky-100 text-sky-800',
  REJECTED: 'bg-slate-100 text-slate-700',
  EXECUTED: 'bg-green-100 text-green-800',
  FAILED: 'bg-red-100 text-red-800',
};
export function ApprovalStatusBadge({ status }: { status: ApprovalStatus }) {
  return (
    <View className="self-start">
      <Text className={'rounded-full px-3 py-1 text-xs font-semibold ' + styles[status]}>
        {APPROVAL_STATUS_LABELS[status]}
      </Text>
    </View>
  );
}
