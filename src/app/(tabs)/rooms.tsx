import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { createRoom, listRooms } from '@/db/rooms-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { Button, Card, EmptyState, ListRow, Screen, spacing, TextField } from '@/ui';

export default function RoomsScreen() {
  const db = useDb();
  const { data: rooms, reload } = useFocusQuery(useCallback(() => listRooms(db), [db]));
  const [name, setName] = useState('');

  async function addRoom() {
    if (name.trim() === '') return;
    await createRoom(db, name);
    setName('');
    await reload();
  }

  return (
    <Screen>
      <View style={styles.addRow}>
        <TextField
          containerStyle={styles.grow}
          placeholder="New room, e.g. Living room"
          value={name}
          onChangeText={setName}
          onSubmitEditing={addRoom}
          returnKeyType="done"
        />
        <Button label="Add room" onPress={addRoom} disabled={name.trim() === ''} />
      </View>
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
  grow: { flex: 1 },
  addRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  list: { padding: 0, gap: 0, overflow: 'hidden' },
});
