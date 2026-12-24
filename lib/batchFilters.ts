import type { Batch, StockFilters } from '@/api/batch/types';

const nullableAscending = (left: number | null, right: number | null) =>
  left === null ? (right === null ? 0 : 1) : right === null ? -1 : left - right;

export function filterAndSortStock(rows: Batch[], filters: StockFilters): Batch[] {
  const search = filters.search.trim().toLocaleLowerCase('id-ID');
  const result = rows.filter(
    (batch) =>
      (filters.status === 'ALL' || batch.status === filters.status) &&
      (!filters.roomId || batch.room_id === filters.roomId) &&
      (!filters.speciesId || batch.species_id === filters.speciesId) &&
      (!search ||
        [batch.code, batch.fisherman_name, batch.species.name, batch.room.name].some((value) =>
          value.toLocaleLowerCase('id-ID').includes(search),
        )),
  );
  return result.sort((left, right) => {
    const oldest = Date.parse(left.received_at) - Date.parse(right.received_at);
    let comparison = 0;
    switch (filters.sort) {
      case 'PRIORITY':
        comparison = nullableAscending(left.priority_rank, right.priority_rank);
        break;
      case 'OLDEST':
        comparison = oldest;
        break;
      case 'NEWEST':
        comparison = -oldest;
        break;
      case 'REMAINING':
        comparison = nullableAscending(left.remaining_hours, right.remaining_hours);
        break;
      case 'WEIGHT_DESC':
        comparison = right.weight_kg - left.weight_kg;
        break;
      case 'WEIGHT_ASC':
        comparison = left.weight_kg - right.weight_kg;
        break;
      case 'CODE':
        comparison = left.code.localeCompare(right.code, 'id-ID', { numeric: true });
        break;
    }
    return comparison || oldest || left.id.localeCompare(right.id);
  });
}
