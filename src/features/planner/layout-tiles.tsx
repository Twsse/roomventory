import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { LayoutWithPieces } from '@/db/layouts-repository';
import type { Fixture } from '@/domain/fixtures';
import type { FloorKind } from '@/domain/floors';
import type { Opening } from '@/domain/openings';
import type { RoomSize } from '@/domain/planner';
import { AppText, radius, ScalePressable, spacing, useTheme, type AccentColor } from '@/ui';

import { PlanDrawing, WALL_PX } from './plan-drawing';

const THUMBNAIL = { width: 136, height: 102 };

function Tile({
  label,
  accessibilityLabel,
  dashed,
  tint,
  onPress,
  children,
}: {
  label: string;
  accessibilityLabel: string;
  dashed?: boolean;
  tint?: AccentColor;
  onPress: () => void;
  children: ReactNode;
}) {
  const colors = useTheme();
  return (
    <ScalePressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && { opacity: 0.8 }]}>
      <View
        style={[
          styles.frame,
          dashed
            ? { borderColor: colors.primary, borderStyle: 'dashed' }
            : tint
              ? { borderColor: tint.base, borderWidth: 2, backgroundColor: tint.soft }
              : { borderColor: colors.border, backgroundColor: colors.surfaceMuted },
        ]}>
        {children}
      </View>
      <AppText
        variant="caption"
        numberOfLines={1}
        style={dashed ? { color: colors.primary } : undefined}>
        {label}
      </AppText>
    </ScalePressable>
  );
}

/** A small preview of a layout; opens it in the editor. */
export function LayoutTile({
  layout,
  room,
  openings,
  fixtures,
  floor,
  tint,
  onPress,
}: {
  layout: LayoutWithPieces;
  room: RoomSize;
  openings?: readonly Opening[];
  fixtures?: readonly Fixture[];
  floor?: FloorKind;
  /** The room's colour: a border in its full colour around a soft tint. */
  tint?: AccentColor;
  onPress: () => void;
}) {
  return (
    <Tile
      label={layout.name}
      accessibilityLabel={`Open layout ${layout.name}`}
      tint={tint}
      onPress={onPress}>
      <PlanDrawing
        room={room}
        pieces={layout.pieces}
        openings={openings}
        fixtures={fixtures}
        floor={floor}
        size={THUMBNAIL}
        padding={spacing.sm}
        wallPx={WALL_PX.thumbnail}
      />
    </Tile>
  );
}

/** Same size as a LayoutTile; starts a new layout. */
export function NewLayoutTile({ onPress }: { onPress: () => void }) {
  const colors = useTheme();
  return (
    <Tile label="New layout" accessibilityLabel="New layout" dashed onPress={onPress}>
      <Ionicons name="add" size={28} color={colors.primary} />
    </Tile>
  );
}

const styles = StyleSheet.create({
  tile: { width: THUMBNAIL.width, gap: spacing.xs },
  frame: {
    width: THUMBNAIL.width,
    height: THUMBNAIL.height,
    borderWidth: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
