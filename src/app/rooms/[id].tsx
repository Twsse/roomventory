import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { listItems } from '@/db/items-repository';
import { createLayout, listLayouts } from '@/db/layouts-repository';
import { listEntries } from '@/db/lists-repository';
import { getRoom } from '@/db/rooms-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { formatDimensions } from '@/domain/units';
import { formatItemSize } from '@/features/items/format';
import { RowThumbnail } from '@/features/photos/row-thumbnail';
import { useSettings } from '@/features/settings/settings-context';
import {
  AppText,
  ColorDot,
  EmptyState,
  HeaderButton,
  ListRow,
  ListSection,
  Screen,
  spacing,
} from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

export default function RoomScreen() {
  const db = useDb();
  const { settings } = useSettings();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { data } = useFocusQuery(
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
        <EmptyState
          icon="help-circle-outline"
          title="Room not found"
          message="It may have been deleted."
        />
      </Screen>
    );
  }

  const room = data.room;
  const hasSize = room.widthMm !== null && room.lengthMm !== null;
  const layoutCount = data.layouts.length;

  function openEdit() {
    router.push({ pathname: '/rooms/edit', params: { id: String(room.id) } });
  }

  const editButton = () => <HeaderButton label="Edit" onPress={openEdit} />;

  async function addLayout() {
    const layoutId = await createLayout(db, room.id, `Layout ${layoutCount + 1}`);
    router.push({ pathname: '/layouts/[id]', params: { id: layoutId } });
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: room.name, headerRight: editButton }} />
      <View style={styles.summary}>
        <ColorDot color={room.color} size={12} />
        <AppText variant="caption" muted>
          {room.widthMm !== null && room.lengthMm !== null
            ? formatDimensions(room.widthMm, room.lengthMm, settings.units)
            : 'No size yet'}
        </AppText>
      </View>
      <ListSection
        title="Layouts"
        emptyText={
          hasSize
            ? 'Plan where furniture goes. Make several layouts to compare ideas.'
            : "Set the room's width and length to start planning layouts."
        }
        action={
          hasSize
            ? { label: 'New layout', onPress: addLayout }
            : { label: 'Set size', onPress: openEdit }
        }>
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
            leading={<RowThumbnail photoUri={item.photoUri} name={item.name} color={null} />}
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
            leading={
              <RowThumbnail photoUri={entry.photoUri} name={entry.name} color={entry.listColor} />
            }
            title={entry.name}
            subtitle={entry.listName}
            divider
            onPress={() => router.push({ pathname: '/entries/[id]', params: { id: entry.id } })}
          />
        ))}
      </ListSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
