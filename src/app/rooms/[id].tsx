import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { listItems } from '@/db/items-repository';
import { listEntries } from '@/db/lists-repository';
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
  InlineInput,
  ListRow,
  ListSection,
  Screen,
} from '@/ui';

export default function RoomScreen() {
  const db = useDb();
  const { settings } = useSettings();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { data, reload } = useFocusQuery(
    useCallback(async () => {
      const room = await getRoom(db, id);
      if (!room) return { room, items: [], entries: [] };
      const [items, entries] = await Promise.all([
        listItems(db, { roomId: id }),
        listEntries(db, { roomId: id }),
      ]);
      return { room, items, entries };
    }, [db, id]),
  );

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

  async function rename(name: string) {
    await renameRoom(db, room.id, name);
    await reload();
  }

  async function remove() {
    const confirmed = await confirmDestructive(
      `Delete ${room.name}?`,
      'Its layouts are deleted too. Furniture and list entries in this room are kept, without a room.',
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
        <InlineInput value={room.name} buttonLabel="Rename" onSubmit={rename} />
      </Card>
      <ListSection
        title="Furniture"
        emptyText="No furniture in this room yet."
        action={{
          label: 'Add furniture',
          onPress: () =>
            router.push({ pathname: '/items/edit', params: { roomId: String(room.id) } }),
        }}>
        {data.items.map((item) => (
          <ListRow
            key={item.id}
            title={item.name}
            subtitle={item.locationDetail || undefined}
            detail={formatItemSize(item, settings.units) || undefined}
            divider
            onPress={() => router.push({ pathname: '/items/[id]', params: { id: item.id } })}
          />
        ))}
      </ListSection>
      <ListSection
        title="From your lists"
        emptyText="List entries placed in this room will show up here.">
        {data.entries.map((entry) => (
          <ListRow
            key={entry.id}
            title={entry.name}
            subtitle={entry.listName}
            divider
            onPress={() => router.push({ pathname: '/entries/[id]', params: { id: entry.id } })}
          />
        ))}
      </ListSection>
      <View style={styles.actions}>
        <Button label="Delete room" variant="danger" onPress={remove} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: 'flex-start' },
});
