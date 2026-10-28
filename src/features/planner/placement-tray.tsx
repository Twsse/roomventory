import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Item } from '@/db/items-repository';
import { formatDimensions, type UnitSystem } from '@/domain/units';
import { ActionChip, AppText, Button, Card, spacing } from '@/ui';

type Props = {
  roomName: string;
  /** Furniture in this layout's room that isn't placed in the layout yet. */
  roomItems: Item[];
  /** Unplaced furniture from other rooms, or without a room. */
  otherItems: Item[];
  units: UnitSystem;
  onPlace: (item: Item & { widthMm: number; depthMm: number }) => void;
  /** For furniture without a width or depth, which can't be drawn yet. */
  onAddSize: (item: Item) => void;
};

function hasFootprint(item: Item): item is Item & { widthMm: number; depthMm: number } {
  return !!item.widthMm && !!item.depthMm;
}

/** Furniture waiting to be placed; tapping a piece drops it in the middle of the room. */
export function PlacementTray({
  roomName,
  roomItems,
  otherItems,
  units,
  onPlace,
  onAddSize,
}: Props) {
  const [showOther, setShowOther] = useState(false);

  const chips = (items: Item[]) => (
    <View style={styles.chips}>
      {items.map((item) =>
        hasFootprint(item) ? (
          <ActionChip
            key={item.id}
            icon="add-circle-outline"
            label={item.name}
            detail={formatDimensions(item.widthMm, item.depthMm, units)}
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
    <Card>
      <AppText variant="heading">Not placed yet</AppText>
      {roomItems.length > 0 ? (
        <>
          <AppText variant="caption" muted>
            Furniture in {roomName}. Tap to place it, then drag it into position.
          </AppText>
          {chips(roomItems)}
        </>
      ) : (
        <AppText variant="caption" muted>
          Everything in {roomName} is placed. Assign furniture to this room in the Furniture tab, or
          add something from elsewhere.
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
    </Card>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  toggle: { alignItems: 'flex-start' },
});
