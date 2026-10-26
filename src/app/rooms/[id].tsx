import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { listItems } from '@/db/items-repository';
import { deleteRoom, getRoom, renameRoom } from '@/db/rooms-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { formatItemSize } from '@/features/items/format';
import { useSettings } from '@/features/settings/settings-context';
import {
  AppText,
  Button,
  Card,
  confirmDestructive,
  EmptyState,
  ListRow,
  Screen,
  spacing,
  TextField,
} from '@/ui';

export default function RoomScreen() {
  const db = useDb();
  const { settings } = useSettings();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { data, reload } = useFocusQuery(
    useCallback(async () => {
      const room = await getRoom(db, id);
      return { room, items: room ? await listItems(db, { roomId: id }) : [] };
    }, [db, id]),
  );
  // null until the user edits the name, so the field shows the stored name.
  const [draftName, setDraftName] = useState<string | null>(null);

  if (!data) return null;
  if (!data.room) {
    return (
      <Screen scroll={false}>
        <Stack.Screen options={{ title: 'Room' }} />
        <EmptyState title="Room not found" message="It may have been deleted." />
      </Screen>
    );
  }

  const room = data.room;
  const name = draftName ?? room.name;
  const nameChanged = name.trim() !== '' && name.trim() !== room.name;

  async function saveName() {
    if (!nameChanged) return;
    await renameRoom(db, room.id, name);
    await reload();
    setDraftName(null);
  }

  async function remove() {
    const confirmed = await confirmDestructive(
      `Delete ${room.name}?`,
      'Its layouts are deleted too. Items in this room are kept, without a room.',
      'Delete',
    );
    if (!confirmed) return;
    await deleteRoom(db, room.id);
    router.back();
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: room.name }} />
      <Card>
        <AppText variant="heading">Name</AppText>
        <View style={styles.row}>
          <TextField
            containerStyle={styles.grow}
            value={name}
            onChangeText={setDraftName}
            onSubmitEditing={saveName}
          />
          <Button label="Rename" onPress={saveName} disabled={!nameChanged} />
        </View>
      </Card>
      <Card style={styles.list}>
        <View style={styles.listHeader}>
          <AppText variant="heading">Items</AppText>
          <Button
            label="Add item"
            variant="secondary"
            onPress={() =>
              router.push({ pathname: '/items/edit', params: { roomId: String(room.id) } })
            }
          />
        </View>
        {data.items.length === 0 ? (
          <AppText muted style={styles.empty}>
            No items in this room yet.
          </AppText>
        ) : (
          data.items.map((item) => (
            <ListRow
              key={item.id}
              title={item.name}
              subtitle={item.locationDetail || undefined}
              detail={formatItemSize(item, settings.units) || undefined}
              divider
              onPress={() => router.push({ pathname: '/items/[id]', params: { id: item.id } })}
            />
          ))
        )}
      </Card>
      <View style={styles.actions}>
        <Button label="Delete room" variant="danger" onPress={remove} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  list: { padding: 0, gap: 0, overflow: 'hidden' },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  empty: { paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  actions: { alignItems: 'flex-start' },
});
