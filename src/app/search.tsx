import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';

import { useDb } from '@/db/database-provider';
import { listItems } from '@/db/items-repository';
import { listEntries, listLists } from '@/db/lists-repository';
import { listRooms } from '@/db/rooms-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { formatItemPlace, formatItemSize } from '@/features/items/format';
import { RowThumbnail } from '@/features/photos/row-thumbnail';
import { searchHome, type SearchScope } from '@/features/search/search';
import { useSettings } from '@/features/settings/settings-context';
import { AppText, Card, ChipSelect, EmptyState, ListRow, Screen, TextField } from '@/ui';

/** Chip values for the scope filter: a list is chosen by its id. */
type ScopeValue = 'all' | 'furniture' | number;

function toScope(value: ScopeValue): SearchScope {
  return typeof value === 'number' ? { listId: value } : value;
}

export default function SearchScreen() {
  const db = useDb();
  const { settings } = useSettings();
  const { data } = useFocusQuery(
    useCallback(async () => {
      const [items, entries, lists, rooms] = await Promise.all([
        listItems(db),
        listEntries(db),
        listLists(db),
        listRooms(db),
      ]);
      return { items, entries, lists, rooms };
    }, [db]),
  );
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<ScopeValue>('all');
  const [room, setRoom] = useState<'all' | number>('all');

  if (!data) return null;

  // Ignore filters pointing at a list or room that has since been deleted.
  const activeScope =
    typeof scope === 'number' && !data.lists.some((list) => list.id === scope) ? 'all' : scope;
  const activeRoom =
    typeof room === 'number' && !data.rooms.some((r) => r.id === room) ? 'all' : room;

  const results = searchHome(data.items, data.entries, {
    query,
    scope: toScope(activeScope),
    room: activeRoom,
  });

  const scopeOptions: { value: ScopeValue; label: string }[] = [
    { value: 'all', label: 'Everything' },
    { value: 'furniture', label: 'Furniture' },
    ...data.lists.map((list) => ({ value: list.id, label: list.name })),
  ];
  const roomOptions: { value: 'all' | number; label: string }[] = [
    { value: 'all', label: 'All rooms' },
    ...data.rooms.map((r) => ({ value: r.id, label: r.name })),
  ];

  return (
    <Screen>
      <TextField
        placeholder="Search names, notes, tags, fields…"
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Search"
      />
      <ChipSelect<ScopeValue> options={scopeOptions} value={activeScope} onChange={setScope} />
      {data.rooms.length > 0 ? (
        <ChipSelect<'all' | number> options={roomOptions} value={activeRoom} onChange={setRoom} />
      ) : null}
      {results.length === 0 ? (
        <EmptyState
          title="Nothing found"
          message={
            data.items.length + data.entries.length === 0
              ? 'Add furniture or list entries first.'
              : 'Try other words or fewer filters.'
          }
        />
      ) : (
        <>
          <AppText variant="caption" muted>
            {results.length === 1 ? '1 result' : `${results.length} results`}
          </AppText>
          <Card style={styles.list}>
            {results.map((result, index) =>
              result.kind === 'furniture' ? (
                <ListRow
                  key={`f${result.item.id}`}
                  leading={
                    <RowThumbnail
                      photoUri={result.item.photoUri}
                      name={result.item.name}
                      color={null}
                      roomColor={result.item.roomColor}
                    />
                  }
                  title={result.item.name}
                  subtitle={['Furniture', formatItemPlace(result.item)].filter(Boolean).join(' · ')}
                  detail={formatItemSize(result.item, settings.units) || undefined}
                  divider={index > 0}
                  onPress={() =>
                    router.push({ pathname: '/items/[id]', params: { id: result.item.id } })
                  }
                />
              ) : (
                <ListRow
                  key={`e${result.entry.id}`}
                  leading={
                    <RowThumbnail
                      photoUri={result.entry.photoUri}
                      name={result.entry.name}
                      color={result.entry.listColor}
                      roomColor={result.entry.roomColor}
                    />
                  }
                  title={result.entry.name}
                  subtitle={[result.entry.listName, result.entry.roomName]
                    .filter(Boolean)
                    .join(' · ')}
                  divider={index > 0}
                  onPress={() =>
                    router.push({ pathname: '/entries/[id]', params: { id: result.entry.id } })
                  }
                />
              ),
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 0, gap: 0, overflow: 'hidden' },
});
