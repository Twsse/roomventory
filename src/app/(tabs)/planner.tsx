import { router } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { createLayout, listAllLayoutsWithPieces } from '@/db/layouts-repository';
import { listAllFixtures } from '@/db/fixtures-repository';
import { fitFixturesToRoom } from '@/domain/fixtures';
import { listAllOpenings } from '@/db/openings-repository';
import { createRoom, listRooms, type RoomSummary } from '@/db/rooms-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { formatDimensions } from '@/domain/units';
import { LayoutTile, NewLayoutTile } from '@/features/planner/layout-tiles';
import { SampleHomeOffer } from '@/features/sample-home/sample-home-offer';
import { useSettings } from '@/features/settings/settings-context';
import {
  AppText,
  Button,
  Card,
  ColorDot,
  EmptyState,
  InlineInput,
  ListRow,
  Screen,
  spacing,
  useAccents,
} from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

function openRoom(room: RoomSummary) {
  router.push({ pathname: '/rooms/[id]', params: { id: room.id } });
}

function openLayout(id: number) {
  router.push({ pathname: '/layouts/[id]', params: { id } });
}

/** Rooms with their layouts at a glance; the way into the room planner. */
export default function PlannerScreen() {
  const db = useDb();
  const { settings } = useSettings();
  const accents = useAccents();
  const { data, reload } = useFocusQuery(
    useCallback(async () => {
      const [rooms, layouts, openings, fixtures] = await Promise.all([
        listRooms(db),
        listAllLayoutsWithPieces(db),
        listAllOpenings(db),
        listAllFixtures(db),
      ]);
      return { rooms, layouts, openings, fixtures };
    }, [db]),
  );

  async function addRoom(name: string) {
    await createRoom(db, name);
    await reload();
  }

  async function addLayout(room: RoomSummary, count: number) {
    openLayout(await createLayout(db, room.id, `Layout ${count + 1}`));
  }

  return (
    <Screen>
      <InlineInput
        placeholder="New room, e.g. Living room"
        buttonLabel="Add room"
        onSubmit={addRoom}
      />
      {data?.rooms.length === 0 ? (
        <>
          <EmptyState
            icon="grid-outline"
            title="No rooms yet"
            message="Add a room, set its size, and plan where your furniture goes."
          />
          <SampleHomeOffer onLoaded={reload} />
        </>
      ) : null}
      {data?.rooms.map((room) => {
        const layouts = data.layouts.filter((layout) => layout.roomId === room.id);
        const openings = data.openings.filter((opening) => opening.roomId === room.id);
        const fixtures = data.fixtures.filter((fixture) => fixture.roomId === room.id);
        const size =
          room.widthMm !== null && room.lengthMm !== null
            ? { widthMm: room.widthMm, lengthMm: room.lengthMm }
            : null;
        return (
          <Card key={room.id} flush>
            <ListRow
              leading={<ColorDot color={room.color} size={12} />}
              title={room.name}
              subtitle={
                size ? formatDimensions(size.widthMm, size.lengthMm, settings.units) : 'No size yet'
              }
              detail={room.itemCount === 1 ? '1 item' : `${room.itemCount} items`}
              onPress={() => openRoom(room)}
            />
            {size ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tiles}>
                {layouts.map((layout) => (
                  <LayoutTile
                    key={layout.id}
                    layout={layout}
                    room={size}
                    openings={openings}
                    fixtures={fitFixturesToRoom(fixtures, size)}
                    floor={room.floor}
                    tint={accents[room.color]}
                    onPress={() => openLayout(layout.id)}
                  />
                ))}
                <NewLayoutTile onPress={() => addLayout(room, layouts.length)} />
              </ScrollView>
            ) : (
              <View style={styles.noSize}>
                <AppText variant="caption" muted style={styles.grow}>
                  Set the room&apos;s width and length to start planning.
                </AppText>
                <Button
                  label="Set size"
                  variant="secondary"
                  onPress={() =>
                    router.push({ pathname: '/rooms/edit', params: { id: String(room.id) } })
                  }
                />
              </View>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tiles: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  noSize: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  grow: { flex: 1 },
});
