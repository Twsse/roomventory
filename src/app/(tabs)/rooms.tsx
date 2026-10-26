import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet } from 'react-native';

import { useDb } from '@/db/database-provider';
import { createRoom, listRooms } from '@/db/rooms-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { Card, EmptyState, InlineInput, ListRow, Screen } from '@/ui';

export default function RoomsScreen() {
  const db = useDb();
  const { data: rooms, reload } = useFocusQuery(useCallback(() => listRooms(db), [db]));

  async function addRoom(name: string) {
    await createRoom(db, name);
    await reload();
  }

  return (
    <Screen>
      <InlineInput
        placeholder="New room, e.g. Living room"
        buttonLabel="Add room"
        onSubmit={addRoom}
      />
      {rooms?.length === 0 ? (
        <EmptyState title="No rooms yet" message="Add rooms to organise items and plan layouts." />
      ) : rooms ? (
        <Card style={styles.list}>
          {rooms.map((room, index) => (
            <ListRow
              key={room.id}
              title={room.name}
              detail={room.itemCount === 1 ? '1 item' : `${room.itemCount} items`}
              divider={index > 0}
              onPress={() => router.push({ pathname: '/rooms/[id]', params: { id: room.id } })}
            />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 0, gap: 0, overflow: 'hidden' },
});
