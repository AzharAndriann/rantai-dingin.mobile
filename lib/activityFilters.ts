import type { Activity, ActivityFilters } from '@/api/activity/types';

function validDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value + 'T00:00:00Z')) &&
    new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value
  );
}
export function validateActivityFilters(filters: ActivityFilters): string | null {
  if (
    (filters.fromDate && !validDate(filters.fromDate)) ||
    (filters.toDate && !validDate(filters.toDate))
  )
    return 'Tanggal harus valid dalam format YYYY-MM-DD.';
  if (filters.fromDate && filters.toDate && filters.fromDate > filters.toDate)
    return 'Tanggal mulai harus sebelum atau sama dengan tanggal akhir.';
  return null;
}
export function filterActivities(rows: Activity[], filters: ActivityFilters): Activity[] {
  const from = filters.fromDate ? Date.parse(filters.fromDate + 'T00:00:00+07:00') : -Infinity;
  const until = filters.toDate
    ? Date.parse(filters.toDate + 'T00:00:00+07:00') + 86_400_000
    : Infinity;
  return rows.filter((item) => {
    const time = Date.parse(item.created_at);
    return (
      time >= from &&
      time < until &&
      (filters.actor === 'ALL' || item.actor_type === filters.actor) &&
      (!filters.actorId || item.actor_id === filters.actorId) &&
      (!filters.action || item.action.toLowerCase().includes(filters.action.toLowerCase())) &&
      (!filters.batchId || item.batch_id === filters.batchId) &&
      (!filters.roomId || item.room_id === filters.roomId)
    );
  });
}
