import { checkedListPage, ApiRequestError } from '../request';
import type { HistoryHours, HistorySelection, RoomReadingPage, RoomReadingsQuery } from './types';

export const HISTORY_PAGE_SIZE = 250;
export const historyPresets: { hours: HistoryHours; label: string }[] = [
  { hours: 6, label: '6 jam' },
  { hours: 24, label: '24 jam' },
  { hours: 168, label: '7 hari' },
];
export function createHistorySelection(hours: HistoryHours, now = new Date()): HistorySelection {
  return {
    hours,
    page: 1,
    from: new Date(now.getTime() - hours * 3600000).toISOString(),
    to: now.toISOString(),
  };
}
export const historyQuery = (selection: HistorySelection): RoomReadingsQuery => ({
  from: selection.from,
  to: selection.to,
  page: selection.page,
  page_size: HISTORY_PAGE_SIZE,
});
export function checkedRoomReadings(
  response: RoomReadingPage,
  roomId: string,
  query: RoomReadingsQuery,
) {
  checkedListPage(response, query.page);
  const from = Date.parse(response.from),
    to = Date.parse(response.to);
  const room = response.room;
  if (
    !room ||
    room.id !== roomId ||
    typeof room.name !== 'string' ||
    !Number.isFinite(room.max_temp_c) ||
    from !== Date.parse(query.from) ||
    to !== Date.parse(query.to) ||
    !(to > from) ||
    response.meta.page_size !== query.page_size ||
    response.data.some((reading, index, readings) => {
      const time = Date.parse(reading.recorded_at);
      return (
        reading.room_id !== roomId ||
        !Number.isFinite(reading.temp_c) ||
        !Number.isFinite(time) ||
        time < from ||
        time >= to ||
        typeof reading.source !== 'string' ||
        reading.above_limit !== reading.temp_c > room.max_temp_c ||
        (index > 0 && time < Date.parse(readings[index - 1]!.recorded_at))
      );
    })
  ) {
    throw new ApiRequestError(
      'Respons riwayat suhu tidak sesuai filter. Perbarui backend dan coba lagi.',
      502,
    );
  }
  return response;
}
export function historyTime(value: string) {
  return (
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(value)) + ' WIB'
  );
}
