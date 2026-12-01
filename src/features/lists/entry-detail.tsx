import { router, Stack } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { deleteEntry, getEntry } from '@/db/lists-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { PhotoGallery } from '@/features/photos/photo-gallery';
import { AppText, Button, Card, confirmDestructive, EmptyState, LabeledValue, spacing } from '@/ui';

type Props = {
  id: number;
  /** Called after the entry is deleted. */
  onDeleted: () => void;
  /** Set when shown as its own screen, so it sets the header title. */
  standalone?: boolean;
  /** Hide the "List" row when the entry is shown inside its own list. */
  hideList?: boolean;
};

/** A list entry's fields, photos and actions; used as a screen and in split views. */
export function EntryDetail({ id, onDeleted, standalone, hideList }: Props) {
  const db = useDb();
  const { data: entry } = useFocusQuery(useCallback(() => getEntry(db, id), [db, id]));

  if (entry === undefined) return null;
  if (entry === null) {
    return (
      <>
        {standalone ? <Stack.Screen options={{ title: 'Entry' }} /> : null}
        <EmptyState
          icon="help-circle-outline"
          title="Entry not found"
          message="It may have been deleted."
        />
      </>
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
    onDeleted();
  }

  return (
    <>
      {standalone ? <Stack.Screen options={{ title: entry.name }} /> : null}
      <Card>
        <AppText variant="title">{entry.name}</AppText>
        {hideList ? null : <LabeledValue label="List" value={entry.listName} />}
        {entry.roomName ? <LabeledValue label="Room" value={entry.roomName} /> : null}
        {entry.fields.map((field, index) => (
          <LabeledValue key={index} label={field.label} value={field.value} />
        ))}
        {entry.notes ? <LabeledValue label="Notes" value={entry.notes} /> : null}
      </Card>
      <PhotoGallery owner={{ kind: 'entry', id: entry.id }} />
      <View style={styles.actions}>
        <Button
          label="Edit"
          onPress={() =>
            router.push({ pathname: '/entries/edit', params: { id: String(entry.id) } })
          }
        />
        <Button label="Delete" variant="danger" onPress={remove} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
});
