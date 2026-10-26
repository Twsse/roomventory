import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { deleteEntry, getEntry } from '@/db/lists-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import {
  AppText,
  Button,
  Card,
  confirmDestructive,
  EmptyState,
  LabeledValue,
  Screen,
  spacing,
} from '@/ui';

export default function EntryScreen() {
  const db = useDb();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { data: entry } = useFocusQuery(useCallback(() => getEntry(db, id), [db, id]));

  if (entry === undefined) return null;
  if (entry === null) {
    return (
      <Screen scroll={false}>
        <Stack.Screen options={{ title: 'Entry' }} />
        <EmptyState title="Entry not found" message="It may have been deleted." />
      </Screen>
    );
  }

  const found = entry;

  async function remove() {
    const confirmed = await confirmDestructive(
      `Delete ${found.name}?`,
      'This cannot be undone.',
      'Delete',
    );
    if (!confirmed) return;
    await deleteEntry(db, found.id);
    router.back();
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: entry.name }} />
      <Card>
        <AppText variant="title">{entry.name}</AppText>
        <LabeledValue label="List" value={entry.listName} />
        {entry.roomName ? <LabeledValue label="Room" value={entry.roomName} /> : null}
        {entry.fields.map((field, index) => (
          <LabeledValue key={index} label={field.label} value={field.value} />
        ))}
        {entry.notes ? <LabeledValue label="Notes" value={entry.notes} /> : null}
      </Card>
      <View style={styles.actions}>
        <Button
          label="Edit"
          onPress={() =>
            router.push({ pathname: '/entries/edit', params: { id: String(entry.id) } })
          }
        />
        <Button label="Delete" variant="danger" onPress={remove} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
});
