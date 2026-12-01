import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet } from 'react-native';

import { useDb } from '@/db/database-provider';
import { createList, listLists } from '@/db/lists-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { Card, EmptyState, InlineInput, ListRow, MonogramTile, Screen } from '@/ui';

export default function ListsScreen() {
  const db = useDb();
  const { data: lists, reload } = useFocusQuery(useCallback(() => listLists(db), [db]));

  async function addList(name: string) {
    const id = await createList(db, name);
    await reload();
    router.push({ pathname: '/lists/[id]', params: { id } });
  }

  return (
    <Screen>
      <InlineInput
        placeholder="New list, e.g. Tech or Lightbulbs"
        buttonLabel="Add list"
        onSubmit={addList}
      />
      {lists?.length === 0 ? (
        <EmptyState
          title="No lists yet"
          message="Keep track of things that aren't furniture: TV specs, lightbulb types, shoe sizes, warranties…"
        />
      ) : lists ? (
        <Card style={styles.list}>
          {lists.map((list, index) => (
            <ListRow
              key={list.id}
              leading={<MonogramTile name={list.name} color={list.color} />}
              title={list.name}
              subtitle={list.entryCount === 1 ? '1 entry' : `${list.entryCount} entries`}
              divider={index > 0}
              onPress={() => router.push({ pathname: '/lists/[id]', params: { id: list.id } })}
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
