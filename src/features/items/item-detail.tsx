import { router, Stack } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { deleteItem, getItem } from '@/db/items-repository';
import { listItemPlacements } from '@/db/layouts-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { PhotoGallery } from '@/features/photos/photo-gallery';
import { useSettings } from '@/features/settings/settings-context';
import {
  AppText,
  Button,
  Card,
  confirmDestructive,
  EmptyState,
  LabeledValue,
  ListRow,
  ListSection,
  spacing,
} from '@/ui';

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
  const { data } = useFocusQuery(
    useCallback(async () => {
      const [item, placements] = await Promise.all([getItem(db, id), listItemPlacements(db, id)]);
      return { item, placements };
    }, [db, id]),
  );

  if (data === undefined) return null;
  const { item, placements } = data;
  if (item === null) {
    return (
      <>
        {standalone ? <Stack.Screen options={{ title: 'Furniture' }} /> : null}
        <EmptyState
          icon="help-circle-outline"
          title="Furniture not found"
          message="It may have been deleted."
        />
      </>
    );
  }

  const found = item;

  async function remove() {
    const confirmed = await confirmDestructive(
      `Delete ${found.name}?`,
      placements.length > 0
        ? 'This cannot be undone. Where it is placed in layouts, it stays as a one-off piece.'
        : 'This cannot be undone.',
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
      <ListSection
        title="Placed in"
        emptyText={
          item.widthMm && item.depthMm
            ? 'Not placed in any layout yet. Open a layout in the Planner to place it.'
            : 'Add a width and depth to place it in a room layout.'
        }>
        {placements.map((placement) => (
          <ListRow
            key={placement.layoutId}
            title={placement.roomName}
            subtitle={placement.layoutName}
            divider
            onPress={() =>
              router.push({ pathname: '/layouts/[id]', params: { id: placement.layoutId } })
            }
          />
        ))}
      </ListSection>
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
