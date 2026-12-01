import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { deleteList, getList, listEntries, renameList } from '@/db/lists-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { EntryDetail } from '@/features/lists/entry-detail';
import { formatEntrySummary } from '@/features/lists/format';
import {
  AppText,
  Button,
  Card,
  ColorDot,
  confirmDestructive,
  EmptyState,
  InlineInput,
  ListRow,
  ListSection,
  Screen,
  SplitView,
  useBreakpoint,
} from '@/ui';

export default function ListScreen() {
  const db = useDb();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const split = useBreakpoint() !== 'phone';
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { data, reload } = useFocusQuery(
    useCallback(async () => {
      const list = await getList(db, id);
      return { list, entries: list ? await listEntries(db, { listId: id }) : [] };
    }, [db, id]),
  );

  if (!data) return null;
  if (!data.list) {
    return (
      <Screen scroll={false}>
        <Stack.Screen options={{ title: 'List' }} />
        <EmptyState title="List not found" message="It may have been deleted." />
      </Screen>
    );
  }

  const list = data.list;
  const entryCount = data.entries.length;

  async function rename(name: string) {
    await renameList(db, list.id, name);
    await reload();
  }

  async function remove() {
    const confirmed = await confirmDestructive(
      `Delete ${list.name}?`,
      entryCount === 0
        ? 'This cannot be undone.'
        : `Its ${entryCount === 1 ? 'entry is' : `${entryCount} entries are`} deleted too. This cannot be undone.`,
      'Delete',
    );
    if (!confirmed) return;
    await deleteList(db, list.id);
    router.back();
  }

  // In the split view, fall back to the first entry if nothing (or a deleted one) is selected.
  const shownId =
    data.entries.find((entry) => entry.id === selectedId)?.id ?? data.entries[0]?.id ?? null;

  const content = (
    <>
      <ListSection
        title="Entries"
        emptyText="Nothing here yet. Add an entry, give it any fields you like, and new entries will start with the same fields."
        action={{
          label: 'Add entry',
          onPress: () =>
            router.push({ pathname: '/entries/edit', params: { listId: String(list.id) } }),
        }}>
        {data.entries.map((entry) => (
          <ListRow
            key={entry.id}
            leading={<ColorDot color={entry.roomColor} />}
            title={entry.name}
            subtitle={formatEntrySummary(entry) || undefined}
            detail={entry.roomName ?? undefined}
            divider
            selected={split && entry.id === shownId}
            onPress={() =>
              split
                ? setSelectedId(entry.id)
                : router.push({ pathname: '/entries/[id]', params: { id: entry.id } })
            }
          />
        ))}
      </ListSection>
      <Card>
        <AppText variant="heading">List name</AppText>
        <InlineInput value={list.name} buttonLabel="Rename" onSubmit={rename} />
      </Card>
      <View style={styles.actions}>
        <Button label="Delete list" variant="danger" onPress={remove} />
      </View>
    </>
  );

  if (!split) {
    return (
      <Screen>
        <Stack.Screen options={{ title: list.name }} />
        {content}
      </Screen>
    );
  }

  return (
    <Screen scroll={false} wide>
      <Stack.Screen options={{ title: list.name }} />
      <SplitView
        list={content}
        detail={
          shownId === null ? (
            <EmptyState title="No entry selected" message="Add an entry to see it here." />
          ) : (
            <EntryDetail
              key={shownId}
              id={shownId}
              hideList
              onDeleted={() => {
                setSelectedId(null);
                reload();
              }}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: 'flex-start' },
});
