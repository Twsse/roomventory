import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { useDb } from '@/db/database-provider';
import { getList, listEntries } from '@/db/lists-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { EntryDetail } from '@/features/lists/entry-detail';
import { formatEntrySummary } from '@/features/lists/format';
import { RowThumbnail } from '@/features/photos/row-thumbnail';
import {
  EmptyState,
  HeaderButton,
  ListRow,
  ListSection,
  Screen,
  SplitView,
  useBreakpoint,
} from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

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
        <EmptyState
          icon="help-circle-outline"
          title="List not found"
          message="It may have been deleted."
        />
      </Screen>
    );
  }

  const list = data.list;

  const editButton = () => (
    <HeaderButton
      label="Edit"
      onPress={() => router.push({ pathname: '/lists/edit', params: { id: String(list.id) } })}
    />
  );

  // In the split view, fall back to the first entry if nothing (or a deleted one) is selected.
  const shownId =
    data.entries.find((entry) => entry.id === selectedId)?.id ?? data.entries[0]?.id ?? null;

  const content = (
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
          leading={
            <RowThumbnail
              photoUri={entry.photoUri}
              name={entry.name}
              color={list.color}
              roomColor={entry.roomColor}
            />
          }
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
  );

  if (!split) {
    return (
      <Screen>
        <Stack.Screen options={{ title: list.name, headerRight: editButton }} />
        {content}
      </Screen>
    );
  }

  return (
    <Screen scroll={false} wide>
      <Stack.Screen options={{ title: list.name, headerRight: editButton }} />
      <SplitView
        list={content}
        detailKey={shownId ?? 'none'}
        detail={
          shownId === null ? (
            <EmptyState
              icon="list-outline"
              title="No entry selected"
              message="Add an entry to see it here."
            />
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
