import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Item } from '@/db/items-repository';
import { fitsInRoom } from '@/domain/geometry';
import { footprintBox, type RoomSize } from '@/domain/planner';
import { formatDimensions, type UnitSystem } from '@/domain/units';
import { ActionChip, AppText, Button, CollapsibleCard, spacing } from '@/ui';

type Props = {
  open: boolean;
  onToggle: () => void;
  roomName: string;
  /** Furniture in this layout's room. */
  roomItems: Item[];
  /** Furniture from other rooms, or without a room. */
  otherItems: Item[];
  /** How many times each item is already placed in this layout, by item id. */
  placedCounts: Map<number, number>;
  room: RoomSize;
  units: UnitSystem;
  onPlace: (item: Item & { widthMm: number; depthMm: number }) => void;
  /** For furniture without a width or depth, which can't be drawn yet. */
  onAddSize: (item: Item) => void;
};

function hasFootprint(item: Item): item is Item & { widthMm: number; depthMm: number } {
  return !!item.widthMm && !!item.depthMm;
}

/**
 * Furniture to place; tapping a piece drops it in the middle of the room. Pieces already in
 * the layout are listed last and marked, but can be placed again (e.g. a second chair).
 */
export function PlacementTray({
  open,
  onToggle,
  roomName,
  roomItems,
  otherItems,
  placedCounts,
  room,
  units,
  onPlace,
  onAddSize,
}: Props) {
  const [showOther, setShowOther] = useState(false);

  const placedLabel = (item: Item) => {
    const count = placedCounts.get(item.id) ?? 0;
    return count === 0 ? null : count === 1 ? 'In this layout' : `${count}× in this layout`;
  };
  // Unplaced first; sort is stable, so the original order is kept within each group.
  const unplacedFirst = (items: Item[]) =>
    [...items].sort((a, b) => Number(placedCounts.has(a.id)) - Number(placedCounts.has(b.id)));

  const chips = (items: Item[]) => (
    <View style={styles.chips}>
      {unplacedFirst(items).map((item) =>
        hasFootprint(item) ? (
          <ActionChip
            key={item.id}
            icon={
              !fitsInRoom(footprintBox(item), room)
                ? 'warning-outline'
                : placedCounts.has(item.id)
                  ? 'checkmark-circle-outline'
                  : 'add-circle-outline'
            }
            label={item.name}
            detail={[
              formatDimensions(item.widthMm, item.depthMm, units, item.heightMm),
              fitsInRoom(footprintBox(item), room) ? null : "Doesn't fit",
              placedLabel(item),
            ]
              .filter(Boolean)
              .join(' · ')}
            onPress={() => onPlace(item)}
          />
        ) : (
          <ActionChip
            key={item.id}
            icon="create-outline"
            label={item.name}
            detail="Add width and depth"
            onPress={() => onAddSize(item)}
          />
        ),
      )}
    </View>
  );

  return (
    <CollapsibleCard
      title="Add furniture"
      summary={roomItems.length > 0 ? `${roomItems.length} in ${roomName}` : undefined}
      open={open}
      onToggle={onToggle}>
      {roomItems.length > 0 ? (
        <>
          <AppText variant="caption" muted>
            Furniture in {roomName}. Tap to place it, then drag it into position.
          </AppText>
          {chips(roomItems)}
        </>
      ) : (
        <AppText variant="caption" muted>
          No furniture is assigned to {roomName} yet. Assign some in the Furniture tab, or add
          something from elsewhere.
        </AppText>
      )}
      {otherItems.length > 0 ? (
        <>
          <View style={styles.toggle}>
            <Button
              label={showOther ? 'Hide other furniture' : `Other furniture (${otherItems.length})`}
              variant="secondary"
              onPress={() => setShowOther((shown) => !shown)}
            />
          </View>
          {showOther ? chips(otherItems) : null}
        </>
      ) : null}
    </CollapsibleCard>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  toggle: { alignItems: 'flex-start' },
});
