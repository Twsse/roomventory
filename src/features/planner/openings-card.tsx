import { StyleSheet, View } from 'react-native';

import type { Opening } from '@/domain/openings';
import { formatLength, type UnitSystem } from '@/domain/units';
import { AppText, Button, Card, ListRow, spacing } from '@/ui';

import { kindLabel, startCorner } from './opening-editor';

type Props = {
  openings: readonly Opening[];
  units: UnitSystem;
  onSelect: (id: number) => void;
  onAdd: (kind: Opening['kind']) => void;
};

/** The room's doors and windows; tap one (here or on the plan) to edit it. */
export function OpeningsCard({ openings, units, onSelect, onAdd }: Props) {
  return (
    <Card>
      <AppText variant="heading">Doors & windows</AppText>
      <AppText variant="caption" muted>
        {openings.length === 0
          ? 'Add the room’s doors and windows. Furniture in a door’s swing or right in front of a window is flagged.'
          : 'Shared by every layout of this room. Tap one here or on the plan to edit it.'}
      </AppText>
      {openings.map((opening, index) => (
        <ListRow
          key={opening.id}
          divider={index > 0}
          title={`${kindLabel(opening)} · ${opening.wall} wall`}
          subtitle={`${formatLength(opening.offsetMm, units)} from ${startCorner(opening.wall)} corner`}
          detail={formatLength(opening.widthMm, units)}
          onPress={() => onSelect(opening.id)}
        />
      ))}
      <View style={styles.actions}>
        <Button label="Add door" variant="secondary" onPress={() => onAdd('door')} />
        <Button label="Add window" variant="secondary" onPress={() => onAdd('window')} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
