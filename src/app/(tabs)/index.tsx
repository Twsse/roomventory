import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { listItems } from '@/db/items-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { formatItemPlace, formatItemSize } from '@/features/items/format';
import { FurnitureGrid } from '@/features/items/furniture-grid';
import { ItemDetail } from '@/features/items/item-detail';
import { RowThumbnail } from '@/features/photos/row-thumbnail';
import { SampleHomeOffer } from '@/features/sample-home/sample-home-offer';
import { useSettings } from '@/features/settings/settings-context';
import {
  Button,
  Card,
  EmptyState,
  ListRow,
  Screen,
  SegmentedControl,
  spacing,
  SplitView,
  useBreakpoint,
} from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

export default function FurnitureScreen() {
  const db = useDb();
  const { settings, updateSetting } = useSettings();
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
          icon="bed-outline"
          title="No furniture yet"
          message="Add your furniture with its measurements, so you can place it in room layouts later."
        />
        <SampleHomeOffer onLoaded={reload} />
      </Screen>
    );
  }
  if (!items) return <Screen>{addButton}</Screen>;

  // In the split view, fall back to the first item if nothing (or a deleted item) is selected.
  const shownId = items.find((item) => item.id === selectedId)?.id ?? items[0].id;

  function open(id: number) {
    if (split) setSelectedId(id);
    else router.push({ pathname: '/items/[id]', params: { id } });
  }

  const toolbar = (
    <View style={styles.toolbar}>
      <View style={styles.viewToggle}>
        <SegmentedControl
          options={[
            { value: 'list', label: 'List' },
            { value: 'grid', label: 'Grid' },
          ]}
          value={settings.furnitureView}
          onChange={(view) => updateSetting('furnitureView', view)}
        />
      </View>
      <Button label="Add furniture" onPress={() => router.push('/items/edit')} />
    </View>
  );

  const list =
    settings.furnitureView === 'grid' ? (
      <FurnitureGrid
        items={items}
        selectedId={split ? shownId : undefined}
        onPress={(item) => open(item.id)}
      />
    ) : (
      <Card flush>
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
            onPress={() => open(item.id)}
          />
        ))}
      </Card>
    );

  if (!split) {
    return (
      <Screen>
        {toolbar}
        {list}
      </Screen>
    );
  }

  return (
    <Screen scroll={false} wide>
      {toolbar}
      <SplitView
        list={list}
        detailKey={shownId}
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
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  viewToggle: { width: 160 },
});
