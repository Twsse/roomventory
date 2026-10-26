import { router, Stack } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { deleteItem, getItem } from '@/db/items-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { PhotoGallery } from '@/features/photos/photo-gallery';
import { useSettings } from '@/features/settings/settings-context';
import { AppText, Button, Card, confirmDestructive, EmptyState, LabeledValue, spacing } from '@/ui';

import { formatItemSize } from './format';

type Props = {
  id: number;
  /** Called after the item is deleted. */
  onDeleted: () => void;
  /** Set when shown as its own screen, so it sets the header title. */
  standalone?: boolean;
};

/** A piece of furniture's details, photos and actions; used as a screen and in split views. */
export function ItemDetail({ id, onDeleted, standalone }: Props) {
  const db = useDb();
  const { settings } = useSettings();
  const { data: item } = useFocusQuery(useCallback(() => getItem(db, id), [db, id]));

  if (item === undefined) return null;
  if (item === null) {
    return (
      <>
        {standalone ? <Stack.Screen options={{ title: 'Furniture' }} /> : null}
        <EmptyState title="Furniture not found" message="It may have been deleted." />
      </>
    );
  }

  const found = item;

  async function remove() {
    const confirmed = await confirmDestructive(
      `Delete ${found.name}?`,
      'This cannot be undone.',
      'Delete',
    );
    if (!confirmed) return;
    await deleteItem(db, found.id);
    onDeleted();
  }

  const size = formatItemSize(item, settings.units);
  return (
    <>
      {standalone ? <Stack.Screen options={{ title: item.name }} /> : null}
      <Card>
        <AppText variant="title">{item.name}</AppText>
        <LabeledValue label="Room" value={item.roomName ?? 'No room'} />
        {item.locationDetail ? <LabeledValue label="Location" value={item.locationDetail} /> : null}
        {size ? <LabeledValue label="Size" value={size} /> : null}
        {item.tags.length > 0 ? <LabeledValue label="Tags" value={item.tags.join(', ')} /> : null}
        {item.notes ? <LabeledValue label="Notes" value={item.notes} /> : null}
      </Card>
      <PhotoGallery owner={{ kind: 'item', id: item.id }} />
      <View style={styles.actions}>
        <Button
          label="Edit"
          onPress={() => router.push({ pathname: '/items/edit', params: { id: String(item.id) } })}
        />
        <Button label="Delete" variant="danger" onPress={remove} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
});
