import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { deleteItem, getItem } from '@/db/items-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { formatItemSize } from '@/features/items/format';
import { useSettings } from '@/features/settings/settings-context';
import { AppText, Button, Card, confirmDestructive, EmptyState, Screen, spacing } from '@/ui';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <AppText variant="label" muted>
        {label}
      </AppText>
      <AppText>{value}</AppText>
    </View>
  );
}

export default function ItemScreen() {
  const db = useDb();
  const { settings } = useSettings();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { data: item } = useFocusQuery(useCallback(() => getItem(db, id), [db, id]));

  if (item === undefined) return null;
  if (item === null) {
    return (
      <Screen scroll={false}>
        <Stack.Screen options={{ title: 'Item' }} />
        <EmptyState title="Item not found" message="It may have been deleted." />
      </Screen>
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
    router.back();
  }

  const size = formatItemSize(item, settings.units);
  return (
    <Screen>
      <Stack.Screen options={{ title: item.name }} />
      <Card>
        <AppText variant="title">{item.name}</AppText>
        <Field label="Room" value={item.roomName ?? 'No room'} />
        {item.locationDetail ? <Field label="Location" value={item.locationDetail} /> : null}
        {size ? <Field label="Size" value={size} /> : null}
        {item.tags.length > 0 ? <Field label="Tags" value={item.tags.join(', ')} /> : null}
        {item.notes ? <Field label="Notes" value={item.notes} /> : null}
      </Card>
      <View style={styles.actions}>
        <Button
          label="Edit"
          onPress={() => router.push({ pathname: '/items/edit', params: { id: String(item.id) } })}
        />
        <Button label="Delete" variant="danger" onPress={remove} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { gap: 2 },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
