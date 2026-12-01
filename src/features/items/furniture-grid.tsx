import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated from 'react-native-reanimated';

import type { Item } from '@/db/items-repository';
import { RowThumbnail } from '@/features/photos/row-thumbnail';
import { AppText, ColorDot, enterFade, radius, ScalePressable, spacing, useTheme } from '@/ui';

/** Cards are at least this wide; the grid fits as many columns as that allows (two or more). */
const MIN_CARD_WIDTH = 150;
const GAP = spacing.md;

type Props = {
  items: Item[];
  /** Highlighted, e.g. the item shown beside the grid on tablet and desktop. */
  selectedId?: number | null;
  onPress: (item: Item) => void;
};

/** Furniture as photo cards; items without a photo show their initials instead. */
export function FurnitureGrid({ items, selectedId, onPress }: Props) {
  const colors = useTheme();
  const [width, setWidth] = useState(0);
  const columns = Math.max(2, Math.floor((width + GAP) / (MIN_CARD_WIDTH + GAP)));
  const cardWidth = width > 0 ? (width - GAP * (columns - 1)) / columns : 0;
  const imageSize = cardWidth - spacing.sm * 2;

  function onLayout(event: LayoutChangeEvent) {
    setWidth(event.nativeEvent.layout.width);
  }

  return (
    <View style={styles.grid} onLayout={onLayout}>
      {cardWidth > 0
        ? items.map((item) => {
            const selected = item.id === selectedId;
            return (
              <Animated.View key={item.id} entering={enterFade} style={{ width: cardWidth }}>
                <ScalePressable
                  accessibilityRole="button"
                  accessibilityLabel={item.name}
                  accessibilityState={selectedId !== undefined ? { selected } : undefined}
                  scaleTo={0.97}
                  onPress={() => onPress(item)}
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: selected ? colors.primary : colors.cardBorder,
                      borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
                      boxShadow: colors.cardShadow,
                    },
                  ]}>
                  <RowThumbnail
                    photoUri={item.photoUri}
                    name={item.name}
                    color={null}
                    size={imageSize}
                  />
                  <View style={styles.text}>
                    <AppText variant="label" numberOfLines={1}>
                      {item.name}
                    </AppText>
                    <View style={styles.place}>
                      <ColorDot color={item.roomColor} size={8} />
                      <AppText variant="caption" muted numberOfLines={1} style={styles.grow}>
                        {item.roomName ?? 'No room'}
                      </AppText>
                    </View>
                  </View>
                </ScalePressable>
              </Animated.View>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  card: { borderRadius: radius.md, padding: spacing.sm, gap: spacing.sm },
  text: { gap: 2, paddingHorizontal: spacing.xs, paddingBottom: spacing.xs },
  place: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  grow: { flex: 1 },
});
