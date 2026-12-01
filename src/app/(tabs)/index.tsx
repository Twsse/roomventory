import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { listItems } from '@/db/items-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { formatItemPlace, formatItemSize } from '@/features/items/format';
import { ItemDetail } from '@/features/items/item-detail';
import { RowThumbnail } from '@/features/photos/row-thumbnail';
import { useSettings } from '@/features/settings/settings-context';
import { Button, Card, EmptyState, ListRow, Screen, SplitView, useBreakpoint } from '@/ui';

export default function FurnitureScreen() {
  const db = useDb();
  const { settings } = useSettings();
  const split = useBreakpoint() !== 'phone';
  const { data: items, reload } = useFocusQuery(useCallback(() => listItems(db), [db]));
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const addButton = (
    <View style={styles.actions}>
      <Button label="Add furniture" onPress={() => router.push('/items/edit')} />
    </View>
  );

  if (items?.length === 0) {
    return (
      <Screen>
        {addButton}
        <EmptyState
          title="No furniture yet"
          message="Add your furniture with its measurements, so you can place it in room layouts later."
        />
      </Screen>
    );
  }
  if (!items) return <Screen>{addButton}</Screen>;

  // In the split view, fall back to the first item if nothing (or a deleted item) is selected.
  const shownId = items.find((item) => item.id === selectedId)?.id ?? items[0].id;

  const list = (
    <Card style={styles.list}>
      {items.map((item, index) => (
        <ListRow
          key={item.id}
          leading={
            <RowThumbnail
              photoUri={item.photoUri}
              name={item.name}
              color={null}
              roomColor={item.roomColor}
            />
          }
          title={item.name}
          subtitle={formatItemPlace(item) || undefined}
          detail={formatItemSize(item, settings.units) || undefined}
          divider={index > 0}
          selected={split && item.id === shownId}
          onPress={() =>
            split
              ? setSelectedId(item.id)
              : router.push({ pathname: '/items/[id]', params: { id: item.id } })
          }
        />
      ))}
    </Card>
  );

  if (!split) {
    return (
      <Screen>
        {addButton}
        {list}
      </Screen>
    );
  }

  return (
    <Screen scroll={false} wide>
      {addButton}
      <SplitView
        list={list}
        detail={
          <ItemDetail
            key={shownId}
            id={shownId}
            onDeleted={() => {
              setSelectedId(null);
              reload();
            }}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: 'flex-end' },
  list: { padding: 0, gap: 0, overflow: 'hidden' },
});
