import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { AccentName } from '@/domain/colors';
import { ColorDot, MonogramTile, radius, useTheme } from '@/ui';

import { resolvePhotoUri } from './photo-storage';

type Props = {
  /** Stored photo value; without one a tile with the name's initials is shown instead. */
  photoUri: string | null;
  name: string;
  /** The initials tile's colour; null for neutral. */
  color: AccentName | null;
  /** Adds the room's colour as a small dot in the corner. */
  roomColor?: AccentName | null;
  /** Width and height; 40 for rows, larger for grid cards. */
  size?: number;
};

/** The leading square on furniture and entry rows: the first photo, else initials. */
export function RowThumbnail({ photoUri, name, color, roomColor, size = 40 }: Props) {
  const colors = useTheme();
  return (
    <View style={{ width: size, height: size, flexShrink: 0 }}>
      {photoUri ? (
        <Image
          source={{ uri: resolvePhotoUri(photoUri) }}
          style={[
            styles.photo,
            { width: size, height: size, backgroundColor: colors.surfaceMuted },
          ]}
          contentFit="cover"
          recyclingKey={photoUri}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <MonogramTile name={name} color={color} size={size} />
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
  photo: { borderRadius: radius.md },
  dot: { position: 'absolute', right: -3, bottom: -3, padding: 2, borderRadius: 8 },
});
