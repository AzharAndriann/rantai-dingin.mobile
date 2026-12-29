import { expect, test } from 'bun:test';
import {
  checkedRoomReadings,
  createHistorySelection,
  historyQuery,
  historyTime,
} from '../api/room/history';
import type { RoomReadingPage } from '../api/room/types';
const now = new Date('2026-12-29T00:00:00Z');
const query = { ...historyQuery(createHistorySelection(24, now)), page_size: 2 };
function response(): RoomReadingPage {
  return {
    room: {
      id: 'room-1',
      coop_id: 'coop-1',
      name: 'Ruang A',
      ideal_temp_c: 0,
      max_temp_c: 4,
      status: 'GREEN',
    },
    from: query.from,
    to: query.to,
    data: [
      {
        id: 'r1',
        room_id: 'room-1',
        temp_c: 2,
        source: 'sensor',
        recorded_at: '2026-12-28T01:00:00Z',
        above_limit: false,
      },
      {
        id: 'r2',
        room_id: 'room-1',
        temp_c: 5,
        source: 'sensor',
        recorded_at: '2026-12-28T02:00:00Z',
        above_limit: true,
      },
    ],
    meta: { page: 1, page_size: 2, total: 3, total_page: 2 },
  };
}
test('presets reset pagination and keep explicit bounds fixed between pages', () => {
  for (const hours of [6, 24, 168] as const) {
    const selection = createHistorySelection(hours, now);
    expect(selection.page).toBe(1);
    expect(Date.parse(selection.to) - Date.parse(selection.from)).toBe(hours * 3600000);
    const page2 = historyQuery({ ...selection, page: 2 });
    expect(page2).toEqual({ from: selection.from, to: selection.to, page: 2, page_size: 250 });
    const refreshed = createHistorySelection(hours, new Date(now.getTime() + 60000));
    expect(refreshed.page).toBe(1);
    expect(Date.parse(refreshed.to) - Date.parse(selection.to)).toBe(60000);
  }
});
test('history validates the selected room, bounds, reading values and ordering', () => {
  expect(checkedRoomReadings(response(), 'room-1', query).data).toHaveLength(2);
  const invalid = [
    { ...response(), from: '2026-12-27T00:00:00Z' },
    { ...response(), room: { ...response().room, id: 'other-room' } },
    { ...response(), data: response().data.toReversed() },
    { ...response(), data: response().data.map((r) => ({ ...r, recorded_at: query.to })) },
    { ...response(), data: response().data.map((r) => ({ ...r, temp_c: NaN })) },
    { ...response(), data: response().data.map((r) => ({ ...r, above_limit: !r.above_limit })) },
  ];
  for (const item of invalid) expect(() => checkedRoomReadings(item, 'room-1', query)).toThrow();
});
test('history handles later pages and an empty range without hiding a truncated page', () => {
  const result = response();
  const page2 = { ...result, data: [result.data[1]!], meta: { ...result.meta, page: 2 } };
  expect(checkedRoomReadings(page2, 'room-1', { ...query, page: 2 }).meta.total).toBe(3);
  expect(() => checkedRoomReadings({ ...result, data: [] }, 'room-1', query)).toThrow();
  expect(
    checkedRoomReadings(
      { ...result, data: [], meta: { ...result.meta, total: 0, total_page: 0 } },
      'room-1',
      query,
    ).data,
  ).toEqual([]);
});
test('history labels always use Jakarta time even on a computer in another timezone', () => {
  expect(historyTime(now.toISOString())).toContain('29/12/2026');
  expect(historyTime(now.toISOString())).toContain('07.00.00');
  expect(historyTime(now.toISOString())).toEndWith(' WIB');
});
