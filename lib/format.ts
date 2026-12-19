import { formatDistanceToNow, isValid, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

export const rupiah = (amount: number) => `Rp${amount.toLocaleString('id-ID')}`;
export function relativeTime(value: string) {
  const date = parseISO(value);
  return isValid(date)
    ? formatDistanceToNow(date, { addSuffix: true, locale: id })
    : 'Waktu tidak tersedia';
}
