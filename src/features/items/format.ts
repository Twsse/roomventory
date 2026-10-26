import type { Item } from '@/db/items-repository';
import { formatLength, type UnitSystem } from '@/domain/units';

/** "W 80 cm × D 30 cm × H 120 cm", leaving out unknown measurements; '' if none. */
export function formatItemSize(item: Item, units: UnitSystem): string {
  const parts: [string, number | null][] = [
    ['W', item.widthMm],
    ['D', item.depthMm],
    ['H', item.heightMm],
  ];
  return parts
    .filter((part): part is [string, number] => part[1] !== null)
    .map(([label, mm]) => `${label} ${formatLength(mm, units)}`)
    .join(' × ');
}

/** "Kitchen · Top shelf", or whichever of the two is set. */
export function formatItemPlace(item: Item): string {
  return [item.roomName ?? '', item.locationDetail].filter((part) => part !== '').join(' · ');
}
