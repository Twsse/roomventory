import { StyleSheet, View } from 'react-native';

import {
  FIXTURE_DEFAULTS,
  FIXTURE_KINDS,
  fixtureName,
  type Fixture,
  type FixtureKind,
} from '@/domain/fixtures';
import { formatDimensions, type UnitSystem } from '@/domain/units';
import { ActionChip, AppText, CollapsibleCard, ListRow, spacing } from '@/ui';

type Props = {
  open: boolean;
  onToggle: () => void;
  fixtures: readonly Fixture[];
  units: UnitSystem;
  onSelect: (id: number) => void;
  onAdd: (kind: FixtureKind) => void;
};

/** The room's built-in fixtures; tap one (here or on the plan) to edit it, or add one. */
export function FixturesCard({ open, onToggle, fixtures, units, onSelect, onAdd }: Props) {
  return (
    <CollapsibleCard
      title="Fixtures"
      summary={fixtures.length === 0 ? 'None yet' : String(fixtures.length)}
      open={open}
      onToggle={onToggle}>
      <AppText variant="caption" muted>
        {fixtures.length === 0
          ? 'Built-in counters, sinks, toilets and the like. They’re part of the room, so every layout of it shows them, and furniture on top of one is flagged.'
          : 'Shared by every layout of this room. Tap one here or on the plan to move, resize or remove it.'}
      </AppText>
      {fixtures.map((fixture, index) => (
        <ListRow
          key={fixture.id}
          divider={index > 0}
          title={fixtureName(fixture)}
          detail={formatDimensions(fixture.widthMm, fixture.depthMm, units)}
          onPress={() => onSelect(fixture.id)}
        />
      ))}
      <View style={styles.chips}>
        {FIXTURE_KINDS.map((kind) => (
          <ActionChip
            key={kind}
            icon="add"
            label={FIXTURE_DEFAULTS[kind].name}
            onPress={() => onAdd(kind)}
          />
        ))}
      </View>
    </CollapsibleCard>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
