import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { listItems } from '@/db/items-repository';
import { createLayout, listLayouts } from '@/db/layouts-repository';
import { listEntries } from '@/db/lists-repository';
import { deleteRoom, getRoom, renameRoom, setRoomColor, setRoomSize } from '@/db/rooms-repository';
import type { AccentName } from '@/domain/colors';
import { useFocusQuery } from '@/db/use-focus-query';
import { formatItemSize } from '@/features/items/format';
import { RoomSizeForm } from '@/features/rooms/room-size-form';
import { useSettings } from '@/features/settings/settings-context';
import {
  AccentPicker,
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
      if (!room) return { room, items: [], entries: [], layouts: [] };
      const [items, entries, layouts] = await Promise.all([
        listItems(db, { roomId: id }),
        listEntries(db, { roomId: id }),
        listLayouts(db, id),
      ]);
      return { room, items, entries, layouts };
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
  const hasSize = room.widthMm !== null && room.lengthMm !== null;
  const layoutCount = data.layouts.length;

  async function rename(name: string) {
    await renameRoom(db, room.id, name);
    await reload();
  }

  async function changeColor(color: AccentName) {
    await setRoomColor(db, room.id, color);
    await reload();
  }

  async function saveSize(widthMm: number | null, lengthMm: number | null) {
    await setRoomSize(db, room.id, widthMm, lengthMm);
    await reload();
  }

  async function addLayout() {
    const layoutId = await createLayout(db, room.id, `Layout ${layoutCount + 1}`);
    router.push({ pathname: '/layouts/[id]', params: { id: layoutId } });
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
      <Card>
        <AppText variant="heading">Colour</AppText>
        <AppText variant="caption" muted>
          Marks this room on furniture, list entries and in the Planner.
        </AppText>
        <AccentPicker value={room.color} onChange={changeColor} />
      </Card>
      <RoomSizeForm room={room} onSave={saveSize} />
      <ListSection
        title="Layouts"
        emptyText={
          hasSize
            ? 'Plan where furniture goes. Make several layouts to compare ideas.'
            : 'Set the room size above to start planning layouts.'
        }
        action={hasSize ? { label: 'New layout', onPress: addLayout } : undefined}>
        {data.layouts.map((layout) => (
          <ListRow
            key={layout.id}
            title={layout.name}
            detail={layout.pieceCount === 1 ? '1 piece' : `${layout.pieceCount} pieces`}
            divider
            onPress={() => router.push({ pathname: '/layouts/[id]', params: { id: layout.id } })}
          />
        ))}
      </ListSection>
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
