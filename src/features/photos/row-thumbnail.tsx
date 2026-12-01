import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { AccentName } from '@/domain/colors';
import { ColorDot, MonogramTile, radius, useTheme } from '@/ui';

import { resolvePhotoUri } from './photo-storage';

const SIZE = 40;

type Props = {
  /** Stored photo value; without one a tile with the name's initials is shown instead. */
  photoUri: string | null;
  name: string;
  /** The initials tile's colour; null for neutral. */
  color: AccentName | null;
  /** Adds the room's colour as a small dot in the corner. */
  roomColor?: AccentName | null;
};

/** The leading square on furniture and entry rows: the first photo, else initials. */
export function RowThumbnail({ photoUri, name, color, roomColor }: Props) {
  const colors = useTheme();
  return (
    <View style={styles.root}>
      {photoUri ? (
        <Image
          source={{ uri: resolvePhotoUri(photoUri) }}
          style={[styles.photo, { backgroundColor: colors.surfaceMuted }]}
          contentFit="cover"
          recyclingKey={photoUri}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <MonogramTile name={name} color={color} size={SIZE} />
      )}
      {roomColor ? (
        <View style={[styles.dot, { backgroundColor: colors.surface }]}>
          <ColorDot color={roomColor} size={10} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: SIZE, height: SIZE, flexShrink: 0 },
  photo: { width: SIZE, height: SIZE, borderRadius: radius.md },
  dot: { position: 'absolute', right: -3, bottom: -3, padding: 2, borderRadius: 8 },
});
