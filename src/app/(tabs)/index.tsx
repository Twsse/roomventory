import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { listItems } from '@/db/items-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { formatItemPlace, formatItemSize } from '@/features/items/format';
import { useSettings } from '@/features/settings/settings-context';
import { Button, Card, EmptyState, ListRow, Screen } from '@/ui';

export default function FurnitureScreen() {
  const db = useDb();
  const { settings } = useSettings();
  const { data: items } = useFocusQuery(useCallback(() => listItems(db), [db]));

  return (
    <Screen>
      <View style={styles.actions}>
        <Button label="Add furniture" onPress={() => router.push('/items/edit')} />
      </View>
      {items?.length === 0 ? (
        <EmptyState
          title="No furniture yet"
          message="Add your furniture with its measurements, so you can place it in room layouts later."
        />
      ) : items ? (
        <Card style={styles.list}>
          {items.map((item, index) => (
            <ListRow
              key={item.id}
              title={item.name}
              subtitle={formatItemPlace(item) || undefined}
              detail={formatItemSize(item, settings.units) || undefined}
              divider={index > 0}
              onPress={() => router.push({ pathname: '/items/[id]', params: { id: item.id } })}
            />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: 'flex-end' },
  list: { padding: 0, gap: 0, overflow: 'hidden' },
});
