import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet } from 'react-native';

import type { LayoutPiece } from '@/db/layouts-repository';
import { fixtureName } from '@/domain/fixtures';
import { fixtureIdsOf, severity, type PlanWarning } from '@/domain/geometry';
import { AppText, Card, radius, spacing, useTheme } from '@/ui';

type Props = {
  warnings: PlanWarning[];
  pieces: LayoutPiece[];
  /** Set when a piece is selected; tapping a warning then selects the other piece. */
  selectedId: number | null;
  /** Same for a selected fixture. */
  selectedFixtureId: number | null;
  onSelect: (id: number) => void;
  onSelectFixture: (id: number) => void;
};

function describe(warning: PlanWarning, name: (id: number) => string) {
  switch (warning.kind) {
    case 'overlap':
      return `${name(warning.pieceIds[0])} overlaps ${name(warning.pieceIds[1])}`;
    case 'outside':
      return `${name(warning.pieceIds[0])} sticks out of the room`;
    case 'hits-fixture':
      return `${name(warning.pieceIds[0])} overlaps ${fixtureName(warning.fixture)} (built-in)`;
    case 'fixtures-overlap':
      return `${fixtureName(warning.fixtures[0])} overlaps ${fixtureName(warning.fixtures[1])} (built-ins)`;
    case 'blocks-opening':
      return warning.opening.kind === 'door'
        ? `${name(warning.pieceIds[0])} is in the way of the door on the ${warning.opening.wall} wall`
        : `${name(warning.pieceIds[0])} is right in front of the window on the ${warning.opening.wall} wall`;
  }
}

/**
 * Lists overlapping pieces and fixtures, pieces outside the room and pieces blocking
 * openings; tap one to select the piece or fixture it's about (the other one, if one of
 * them is already selected).
 */
export function WarningsCard({
  warnings,
  pieces,
  selectedId,
  selectedFixtureId,
  onSelect,
  onSelectFixture,
}: Props) {
  const colors = useTheme();
  const name = (id: number) => pieces.find((piece) => piece.id === id)?.label ?? 'A piece';

  return (
    <Card>
      <AppText variant="heading">Checks</AppText>
      {warnings.length === 0 ? (
        <AppText variant="caption" muted>
          Nothing overlaps, sticks out, or blocks a door or window.
        </AppText>
      ) : (
        warnings.map((warning, index) => {
          const error = severity(warning) === 'error';
          const pieceId = warning.pieceIds.find((id) => id !== selectedId);
          const fixtureIds = fixtureIdsOf(warning);
          const fixtureId = fixtureIds.find((id) => id !== selectedFixtureId);
          const select = () => {
            if (pieceId !== undefined) onSelect(pieceId);
            else if (fixtureId !== undefined) onSelectFixture(fixtureId);
            else if (warning.kind === 'fixtures-overlap') onSelectFixture(fixtureIds[0]);
            else onSelect(warning.pieceIds[0]);
          };
          const text = describe(warning, name);
          return (
            <Pressable
              key={index}
              accessibilityRole="button"
              accessibilityLabel={`${error ? 'Problem' : 'Warning'}: ${text}`}
              onPress={select}
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: colors.surfaceMuted },
              ]}>
              <Ionicons
                name={error ? 'alert-circle' : 'warning-outline'}
                size={18}
                color={error ? colors.danger : colors.warning}
              />
              <AppText variant="caption" style={styles.text}>
                {text}
              </AppText>
            </Pressable>
          );
        })
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 36,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
  },
  text: { flex: 1 },
});
