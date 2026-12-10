import { FLOOR_KINDS, FLOOR_LABELS, type FloorKind } from '@/domain/floors';
import { ChipSelect } from '@/ui';

const options = FLOOR_KINDS.map((kind) => ({ value: kind, label: FLOOR_LABELS[kind] }));

/** Picks a room's floor finish; used in the room form and the layout editor. */
export function FloorPicker({
  value,
  onChange,
}: {
  value: FloorKind;
  onChange: (floor: FloorKind) => void;
}) {
  return <ChipSelect<FloorKind> options={options} value={value} onChange={onChange} />;
}
