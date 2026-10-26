import { Image } from 'expo-image';
import { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import {
  addPhoto,
  deletePhoto,
  listPhotos,
  type Photo,
  type PhotoOwner,
} from '@/db/photos-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { AppText, Button, Card, confirmDestructive, radius, spacing, useTheme } from '@/ui';

import { deletePhotoFile, resolvePhotoUri, storePickedPhoto } from './photo-storage';
import { pickPhoto, type PhotoSource } from './pick-photo';

const THUMBNAIL_SIZE = 96;

/** Photos of one piece of furniture or list entry: thumbnails, add, full-size view, delete. */
export function PhotoGallery({ owner }: { owner: PhotoOwner }) {
  const db = useDb();
  const colors = useTheme();
  const { kind, id } = owner;
  const { data: photos = [], reload } = useFocusQuery(
    useCallback(() => listPhotos(db, { kind, id }), [db, kind, id]),
  );
  const [viewing, setViewing] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);

  async function add(source: PhotoSource) {
    setBusy(true);
    try {
      const asset = await pickPhoto(source);
      if (!asset) return;
      const uri = await storePickedPhoto(asset);
      await addPhoto(db, { kind, id }, uri);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function remove(photo: Photo) {
    const confirmed = await confirmDestructive('Delete photo?', 'This cannot be undone.', 'Delete');
    if (!confirmed) return;
    await deletePhoto(db, kind, photo.id);
    deletePhotoFile(photo.uri);
    setViewing(null);
    await reload();
  }

  return (
    <Card>
      <AppText variant="heading">Photos</AppText>
      {photos.length > 0 ? (
        <ScrollView horizontal contentContainerStyle={styles.strip}>
          {photos.map((photo, index) => (
            <Pressable
              key={photo.id}
              accessibilityRole="imagebutton"
              accessibilityLabel={`Photo ${index + 1}, open`}
              onPress={() => setViewing(photo)}>
              <Image
                source={{ uri: resolvePhotoUri(photo.uri) }}
                style={[styles.thumbnail, { backgroundColor: colors.surfaceMuted }]}
                contentFit="cover"
              />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <AppText muted>No photos yet.</AppText>
      )}
      <View style={styles.actions}>
        <Button
          label="Take photo"
          variant="secondary"
          onPress={() => add('camera')}
          disabled={busy}
        />
        <Button
          label="Choose photo"
          variant="secondary"
          onPress={() => add('library')}
          disabled={busy}
        />
      </View>

      <Modal
        visible={viewing !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setViewing(null)}>
        <View style={[styles.viewer, { backgroundColor: colors.background }]}>
          {viewing ? (
            <Image
              source={{ uri: resolvePhotoUri(viewing.uri) }}
              style={styles.fullImage}
              contentFit="contain"
            />
          ) : null}
          <View style={styles.viewerActions}>
            <Button label="Close" variant="secondary" onPress={() => setViewing(null)} />
            <Button label="Delete" variant="danger" onPress={() => viewing && remove(viewing)} />
          </View>
        </View>
      </Modal>
    </Card>
  );
}

const styles = StyleSheet.create({
  strip: { gap: spacing.sm },
  thumbnail: { width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE, borderRadius: radius.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  viewer: { flex: 1, padding: spacing.md, paddingTop: spacing.xl * 2, gap: spacing.md },
  fullImage: { flex: 1 },
  viewerActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
});
