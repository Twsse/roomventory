import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useDb } from '@/db/database-provider';
import { listItems, setItemPlanOptions } from '@/db/items-repository';
import {
  addPiece,
  deleteLayout,
  deletePiece,
  duplicateLayout,
  getLayout,
  listPieces,
  renameLayout,
  savePieceAsItem,
  setStackOrders,
  updatePiece,
  type Layout,
  type LayoutPiece,
  type PieceInput,
} from '@/db/layouts-repository';
import { addFixture, deleteFixture, listFixtures, updateFixture } from '@/db/fixtures-repository';
import { addOpening, deleteOpening, listOpenings, updateOpening } from '@/db/openings-repository';
import { getRoom, setRoomFloor } from '@/db/rooms-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import type { AccentName } from '@/domain/colors';
import {
  againstWall,
  fitFixturesToRoom,
  FIXTURE_DEFAULTS,
  keepInRoom,
  type Fixture,
  type FixtureKind,
} from '@/domain/fixtures';
import { FLOOR_LABELS, type FloorKind } from '@/domain/floors';
import { fixtureIdsOf, layoutWarnings } from '@/domain/geometry';
import {
  centredOffset,
  DEFAULT_DOOR_WIDTH_MM,
  DEFAULT_WINDOW_WIDTH_MM,
  fitToWall,
  type Opening,
} from '@/domain/openings';
import {
  clampToRoom,
  DEFAULT_MEASURE_FROM,
  gridFor,
  snapFromWalls,
  type FootprintShape,
  type MeasureFrom,
  type RoomSize,
} from '@/domain/planner';
import type { PieceType } from '@/domain/piece-types';
import { nextStackOrder, restack, type StackMove } from '@/domain/stacking';
import { formatDimensions, formatLength } from '@/domain/units';
import { AddPieceForm } from '@/features/planner/add-piece-form';
import { FixtureEditor } from '@/features/planner/fixture-editor';
import { FixturesCard } from '@/features/planner/fixtures-card';
import { FloorPicker } from '@/features/planner/floor-picker';
import { LayoutCanvas } from '@/features/planner/layout-canvas';
import { OpeningEditor } from '@/features/planner/opening-editor';
import { OpeningsCard } from '@/features/planner/openings-card';
import { PieceEditor } from '@/features/planner/piece-editor';
import { PlacementTray } from '@/features/planner/placement-tray';
import { WarningsCard } from '@/features/planner/warnings-card';
import { useSettings } from '@/features/settings/settings-context';
import {
  AppText,
  Button,
  CollapsibleCard,
  ColorDot,
  confirmDestructive,
  enterFade,
  EmptyState,
  InlineInput,
  keyboardAwareScrollProps,
  radius,
  Screen,
  SegmentedControl,
  spacing,
  useAccents,
  useBreakpoint,
  useTheme,
} from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

type PanelSection = 'furniture' | 'one-off' | 'openings' | 'fixtures' | 'floor' | 'layout';

type Loaded = {
  layout: Layout | null;
  roomName: string;
  roomColor: AccentName | null;
  floor: FloorKind;
  size: RoomSize | null;
};

export default function LayoutEditorScreen() {
  const db = useDb();
  const colors = useTheme();
  const accents = useAccents();
  const { settings } = useSettings();
  const units = settings.units;
  const wide = useBreakpoint() !== 'phone';
  const id = Number(useLocalSearchParams<{ id: string }>().id);

  const [data, setData] = useState<Loaded>();
  const [pieces, setPieces] = useState<LayoutPiece[]>([]);
  const [openings, setOpenings] = useState<Opening[]>([]);
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  // At most one of these is set: a piece, a door/window or a fixture can be selected.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedOpeningId, setSelectedOpeningId] = useState<number | null>(null);
  const [selectedFixtureId, setSelectedFixtureId] = useState<number | null>(null);
  const [snap, setSnap] = useState<'on' | 'off'>('on');
  const [measureFrom, setMeasureFrom] = useState<MeasureFrom>(DEFAULT_MEASURE_FROM);
  // One side-panel section is open at a time, so the panel stays short.
  const [openSection, setOpenSection] = useState<PanelSection | null>('furniture');
  // Everything reloads on focus, so furniture edited elsewhere (names, sizes) shows on return.
  const { data: items, reload: reloadItems } = useFocusQuery(
    useCallback(() => listItems(db), [db]),
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const layout = await getLayout(db, id);
        const room = layout ? await getRoom(db, layout.roomId) : null;
        const [loadedPieces, loadedOpenings, loadedFixtures] = layout
          ? await Promise.all([
              listPieces(db, id),
              listOpenings(db, layout.roomId),
              listFixtures(db, layout.roomId),
            ])
          : [[], [], []];
        if (!active) return;
        const size =
          room?.widthMm && room.lengthMm
            ? { widthMm: room.widthMm, lengthMm: room.lengthMm }
            : null;
        setData({
          layout,
          roomName: room?.name ?? '',
          roomColor: room?.color ?? null,
          floor: room?.floor ?? 'plain',
          size,
        });
        setPieces(loadedPieces);
        setOpenings(loadedOpenings);
        setFixtures(size ? fitFixturesToRoom(loadedFixtures, size) : loadedFixtures);
      })();
      return () => {
        active = false;
      };
    }, [db, id]),
  );

  if (!data) return null;
  const { layout, size } = data;
  if (!layout || !size) {
    return (
      <Screen scroll={false}>
        <Stack.Screen options={{ title: layout?.name ?? 'Layout' }} />
        {layout ? (
          <EmptyState
            icon="resize-outline"
            title="Set the room size first"
            message={`Enter ${data.roomName}'s width and length to plan this layout.`}
            action={{
              label: 'Set size',
              onPress: () =>
                router.push({ pathname: '/rooms/edit', params: { id: String(layout.roomId) } }),
            }}
          />
        ) : (
          <EmptyState
            icon="help-circle-outline"
            title="Layout not found"
            message="It may have been deleted."
          />
        )}
      </Screen>
    );
  }

  const grid = gridFor(units);
  const selected = pieces.find((piece) => piece.id === selectedId) ?? null;
  const selectedOpening = openings.find((opening) => opening.id === selectedOpeningId) ?? null;
  const selectedFixture = fixtures.find((fixture) => fixture.id === selectedFixtureId) ?? null;
  const warnings = layoutWarnings(pieces, size, openings, fixtures);
  const selectedWarnings = selected
    ? warnings.filter((warning) => warning.pieceIds.some((id) => id === selected.id))
    : selectedFixture
      ? warnings.filter((warning) => fixtureIdsOf(warning).includes(selectedFixture.id))
      : warnings;
  const warningsCard = (
    <WarningsCard
      warnings={selectedWarnings}
      pieces={pieces}
      selectedId={selectedId}
      selectedFixtureId={selectedFixtureId}
      onSelect={selectPiece}
      onSelectFixture={selectFixture}
    />
  );

  function selectPiece(pieceId: number | null) {
    setSelectedId(pieceId);
    setSelectedOpeningId(null);
    setSelectedFixtureId(null);
  }

  function selectOpening(openingId: number | null) {
    setSelectedOpeningId(openingId);
    setSelectedId(null);
    setSelectedFixtureId(null);
  }

  function selectFixture(fixtureId: number | null) {
    setSelectedFixtureId(fixtureId);
    setSelectedId(null);
    setSelectedOpeningId(null);
  }

  async function saveFixture(next: Fixture) {
    setFixtures((current) => current.map((f) => (f.id === next.id ? next : f)));
    await updateFixture(db, next);
  }

  async function removeFixture(fixture: Fixture) {
    selectFixture(null);
    setFixtures((current) => current.filter((f) => f.id !== fixture.id));
    await deleteFixture(db, fixture.id);
  }

  /** Saves a new fixture for the room and selects it. */
  async function insertFixture(input: Omit<Fixture, 'id'>) {
    const fixtureId = await addFixture(db, layout!.roomId, input);
    setFixtures((current) => [...current, { ...input, id: fixtureId }]);
    selectFixture(fixtureId);
  }

  /** Adds a fixture of its typical size against the middle of the top wall. */
  function newFixture(kind: FixtureKind) {
    const { widthMm, depthMm } = FIXTURE_DEFAULTS[kind];
    const middle = { xMm: size!.widthMm / 2, yMm: size!.lengthMm / 2 };
    const placed = againstWall(
      { kind, label: null, ...middle, widthMm, depthMm, rotationDeg: 0 },
      'top',
      size!,
    );
    return insertFixture(placed);
  }

  /** Adds a copy beside the fixture along its wall, e.g. the next stretch of counter. */
  function duplicateFixture(fixture: Fixture) {
    const { id: _id, ...copy } = fixture;
    const rad = (fixture.rotationDeg * Math.PI) / 180;
    const along = { x: Math.cos(rad), y: Math.sin(rad) };
    const placed = {
      ...copy,
      xMm: fixture.xMm + along.x * fixture.widthMm,
      yMm: fixture.yMm + along.y * fixture.widthMm,
    };
    const centre = keepInRoom(placed, size!);
    return insertFixture({ ...placed, xMm: centre.x, yMm: centre.y });
  }

  async function saveOpening(next: Opening) {
    setOpenings((current) => current.map((o) => (o.id === next.id ? next : o)));
    await updateOpening(db, next);
  }

  async function removeOpening(opening: Opening) {
    selectOpening(null);
    setOpenings((current) => current.filter((o) => o.id !== opening.id));
    await deleteOpening(db, opening.id);
  }

  /** Adds a door or window centred on the top wall and selects it. */
  async function newOpening(kind: Opening['kind']) {
    const widthMm = kind === 'door' ? DEFAULT_DOOR_WIDTH_MM : DEFAULT_WINDOW_WIDTH_MM;
    const input = fitToWall(
      {
        kind,
        wall: 'top' as const,
        widthMm,
        offsetMm: centredOffset('top', widthMm, size!),
        hinge: 'start' as const,
        swing: 'in' as const,
      },
      size!,
    );
    const openingId = await addOpening(db, layout!.roomId, input);
    setOpenings((current) => [...current, { ...input, id: openingId }]);
    selectOpening(openingId);
  }

  // Every change is saved straight away; the canvas shows it before the write finishes.
  async function savePiece(next: LayoutPiece) {
    const { itemId } = next;
    const previous = pieces.find((piece) => piece.id === next.id);
    const { canOverlap, floorCovering, onTop, pieceType, shape, extraWidthMm, extraDepthMm } = next;
    if (
      itemId !== null &&
      previous &&
      (previous.canOverlap !== canOverlap ||
        previous.floorCovering !== floorCovering ||
        previous.onTop !== onTop ||
        previous.pieceType !== pieceType ||
        previous.shape !== shape ||
        previous.extraWidthMm !== extraWidthMm ||
        previous.extraDepthMm !== extraDepthMm)
    ) {
      // These settings belong to the furniture, so every piece placed from it follows.
      setPieces((current) =>
        current.map((piece) =>
          piece.id === next.id
            ? next
            : piece.itemId === itemId
              ? {
                  ...piece,
                  canOverlap,
                  floorCovering,
                  onTop,
                  pieceType,
                  shape,
                  extraWidthMm,
                  extraDepthMm,
                }
              : piece,
        ),
      );
      await setItemPlanOptions(db, itemId, {
        canOverlap,
        floorCovering,
        onTop,
        pieceType,
        shape,
        extraWidthMm,
        extraDepthMm,
      });
      await updatePiece(db, next);
      reloadItems();
      return;
    }
    setPieces((current) => current.map((piece) => (piece.id === next.id ? next : piece)));
    await updatePiece(db, next);
  }

  /** Moves a piece over or under the others; see `restack`. */
  async function restackPiece(piece: LayoutPiece, move: StackMove) {
    const orders = restack(pieces, piece.id, move);
    if (!orders) return;
    setPieces((current) =>
      current.map((p) => (orders.has(p.id) ? { ...p, stackOrder: orders.get(p.id)! } : p)),
    );
    await setStackOrders(db, layout!.id, orders);
  }

  async function removePiece(piece: LayoutPiece) {
    selectPiece(null);
    setPieces((current) => current.filter((p) => p.id !== piece.id));
    await deletePiece(db, piece);
  }

  /** Saves a new piece at `piece`'s position (snapped if snapping is on) and selects it. */
  async function insert(piece: PieceInput) {
    const centre = clampToRoom(
      snap === 'on' ? snapFromWalls(piece, grid.snapMm, size!) : { x: piece.xMm, y: piece.yMm },
      size!,
    );
    const placed = {
      ...piece,
      xMm: centre.x,
      yMm: centre.y,
      color: piece.color ?? null,
      canOverlap: piece.canOverlap ?? false,
      floorCovering: piece.floorCovering ?? false,
      onTop: piece.onTop ?? false,
      pieceType: piece.pieceType ?? null,
      // New pieces go on top once the layout has a manual order.
      stackOrder: nextStackOrder(pieces),
      shape: piece.shape ?? 'rect',
      extraWidthMm: piece.extraWidthMm ?? null,
      extraDepthMm: piece.extraDepthMm ?? null,
      heightMm: piece.heightMm ?? null,
    };
    const pieceId = await addPiece(db, layout!.id, placed);
    setPieces((current) => [...current, { ...placed, id: pieceId, layoutId: layout!.id }]);
    selectPiece(pieceId);
  }

  /** Adds a piece in the middle of the room. */
  function place(input: {
    itemId: number | null;
    label: string;
    widthMm: number;
    depthMm: number;
    canOverlap?: boolean;
    floorCovering?: boolean;
    onTop?: boolean;
    pieceType?: PieceType | null;
    shape?: FootprintShape;
    extraWidthMm?: number | null;
    extraDepthMm?: number | null;
    heightMm?: number | null;
  }) {
    return insert({ ...input, xMm: size!.widthMm / 2, yMm: size!.lengthMm / 2, rotationDeg: 0 });
  }

  /** Adds a copy of the piece a little down and to the right of it, so both are visible. */
  function duplicatePiece(piece: LayoutPiece) {
    const { id: _id, layoutId: _layoutId, ...copy } = piece;
    const offset = grid.stepMm * 2;
    return insert({ ...copy, xMm: piece.xMm + offset, yMm: piece.yMm + offset });
  }

  const placedCounts = new Map<number, number>();
  for (const piece of pieces) {
    if (piece.itemId !== null) {
      placedCounts.set(piece.itemId, (placedCounts.get(piece.itemId) ?? 0) + 1);
    }
  }
  const allItems = items ?? [];
  const roomItems = allItems.filter((item) => item.roomId === layout.roomId);
  const otherItems = allItems.filter((item) => item.roomId !== layout.roomId);

  function editItem(itemId: number) {
    router.push({ pathname: '/items/edit', params: { id: itemId } });
  }

  async function saveToFurniture(piece: LayoutPiece) {
    const itemId = await savePieceAsItem(db, piece, layout!.roomId);
    setPieces((current) => current.map((p) => (p.id === piece.id ? { ...p, itemId } : p)));
    await reloadItems();
  }

  /** Props for a collapsible side-panel section; opening one closes the others. */
  function section(name: PanelSection) {
    return {
      open: openSection === name,
      onToggle: () => setOpenSection((current) => (current === name ? null : name)),
    };
  }

  async function changeFloor(floor: FloorKind) {
    setData((current) => current && { ...current, floor });
    await setRoomFloor(db, layout!.roomId, floor);
  }

  async function rename(name: string) {
    await renameLayout(db, layout!.id, name);
    setData((current) => current && { ...current, layout: { ...layout!, name: name.trim() } });
  }

  async function duplicate() {
    const copyId = await duplicateLayout(db, layout!.id);
    router.replace({ pathname: '/layouts/[id]', params: { id: copyId } });
  }

  async function remove() {
    const confirmed = await confirmDestructive(
      `Delete ${layout!.name}?`,
      'The pieces placed in it are removed too. Your furniture is not affected.',
      'Delete',
    );
    if (!confirmed) return;
    await deleteLayout(db, layout!.id);
    router.back();
  }

  const panel = selectedFixture ? (
    <>
      {selectedWarnings.length > 0 ? warningsCard : null}
      <FixtureEditor
        key={JSON.stringify(selectedFixture)}
        fixture={selectedFixture}
        room={size}
        units={units}
        onChange={saveFixture}
        onDelete={() => removeFixture(selectedFixture)}
        onDuplicate={() => duplicateFixture(selectedFixture)}
        measureFrom={measureFrom}
        onMeasureFromChange={setMeasureFrom}
        onClose={() => selectFixture(null)}
      />
    </>
  ) : selectedOpening ? (
    <OpeningEditor
      key={JSON.stringify(selectedOpening)}
      opening={selectedOpening}
      room={size}
      units={units}
      onChange={saveOpening}
      onDelete={() => removeOpening(selectedOpening)}
      onClose={() => selectOpening(null)}
    />
  ) : selected ? (
    <>
      {selectedWarnings.length > 0 ? warningsCard : null}
      <PieceEditor
        key={JSON.stringify(selected)}
        piece={selected}
        room={size}
        units={units}
        onChange={savePiece}
        onDelete={() => removePiece(selected)}
        onDuplicate={() => duplicatePiece(selected)}
        onClose={() => selectPiece(null)}
        onEditItem={editItem}
        onSaveToFurniture={() => saveToFurniture(selected)}
        stackMoves={{
          front: restack(pieces, selected.id, 'front') !== null,
          forward: restack(pieces, selected.id, 'forward') !== null,
          backward: restack(pieces, selected.id, 'backward') !== null,
          back: restack(pieces, selected.id, 'back') !== null,
        }}
        onRestack={(move) => restackPiece(selected, move)}
        measureFrom={measureFrom}
        onMeasureFromChange={setMeasureFrom}
      />
    </>
  ) : (
    <>
      <AppText variant="caption" muted>
        Tap a piece or fixture to select it, drag to move it. Tap a door or window to edit it.
        Changes save automatically.
      </AppText>
      {pieces.length > 0 || fixtures.length > 0 ? warningsCard : null}
      <PlacementTray
        {...section('furniture')}
        roomName={data.roomName}
        roomItems={roomItems}
        otherItems={otherItems}
        placedCounts={placedCounts}
        room={size}
        units={units}
        onPlace={(item) =>
          place({
            itemId: item.id,
            label: item.name,
            widthMm: item.widthMm,
            depthMm: item.depthMm,
            canOverlap: item.canOverlap,
            floorCovering: item.floorCovering,
            onTop: item.onTop,
            pieceType: item.pieceType,
            shape: item.shape,
            extraWidthMm: item.extraWidthMm,
            extraDepthMm: item.extraDepthMm,
            heightMm: item.heightMm || null,
          })
        }
        onAddSize={(item) => editItem(item.id)}
      />
      <AddPieceForm
        {...section('one-off')}
        units={units}
        room={size}
        onAdd={(input) => place({ ...input, itemId: null })}
      />
      <OpeningsCard
        {...section('openings')}
        openings={openings}
        units={units}
        onSelect={selectOpening}
        onAdd={newOpening}
      />
      <FixturesCard
        {...section('fixtures')}
        fixtures={fixtures}
        units={units}
        onSelect={selectFixture}
        onAdd={newFixture}
      />
      <CollapsibleCard title="Floor" summary={FLOOR_LABELS[data.floor]} {...section('floor')}>
        <AppText variant="caption" muted>
          Shared by every layout of this room.
        </AppText>
        <FloorPicker value={data.floor} onChange={changeFloor} />
      </CollapsibleCard>
      <CollapsibleCard
        title="Layout"
        summary={`Snap ${snap === 'on' ? 'on' : 'off'}`}
        {...section('layout')}>
        <InlineInput value={layout.name} buttonLabel="Rename" onSubmit={rename} />
        <AppText variant="label">Snap in {formatLength(grid.snapMm, units)} steps</AppText>
        <SegmentedControl
          options={[
            { value: 'on', label: 'On' },
            { value: 'off', label: 'Off' },
          ]}
          value={snap}
          onChange={setSnap}
        />
        <View style={styles.actions}>
          <Button label="Duplicate" variant="secondary" onPress={duplicate} />
          <Button label="Delete layout" variant="danger" onPress={remove} />
        </View>
      </CollapsibleCard>
    </>
  );

  return (
    <Screen scroll={false} wide>
      <Stack.Screen options={{ title: layout.name }} />
      <View style={[styles.editor, wide && styles.editorWide]}>
        <View style={styles.canvasColumn}>
          <View
            style={[
              styles.canvas,
              data.roomColor
                ? {
                    backgroundColor: accents[data.roomColor].soft,
                    borderColor: accents[data.roomColor].base,
                    borderWidth: 2,
                  }
                : { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            ]}>
            <LayoutCanvas
              room={size}
              floor={data.floor}
              units={units}
              pieces={pieces}
              openings={openings}
              fixtures={fixtures}
              selectedId={selectedId}
              selectedOpeningId={selectedOpeningId}
              selectedFixtureId={selectedFixtureId}
              grid={grid}
              snap={snap === 'on'}
              onSelect={selectPiece}
              onSelectOpening={selectOpening}
              onSelectFixture={selectFixture}
              onMove={savePiece}
              onMoveFixture={saveFixture}
            />
          </View>
          <View style={styles.caption}>
            <ColorDot color={data.roomColor} />
            <AppText variant="caption" muted>
              {data.roomName} · {formatDimensions(size.widthMm, size.lengthMm, units)}
            </AppText>
          </View>
        </View>
        <ScrollView
          {...keyboardAwareScrollProps}
          style={wide ? styles.sidePanel : styles.bottomPanel}
          contentContainerStyle={styles.panelContent}>
          {/* Keyed by what is selected (not its values), so it fades only when that changes. */}
          <Animated.View
            key={
              selectedFixture
                ? `fixture-${selectedFixture.id}`
                : selectedOpening
                  ? `opening-${selectedOpening.id}`
                  : selected
                    ? `piece-${selected.id}`
                    : 'layout'
            }
            entering={enterFade}
            style={styles.panelContent}>
            {panel}
          </Animated.View>
        </ScrollView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  caption: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  editor: { flex: 1, gap: spacing.md },
  editorWide: { flexDirection: 'row' },
  canvasColumn: { flex: 1, gap: spacing.xs },
  canvas: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  bottomPanel: { flexGrow: 0, maxHeight: '45%' },
  sidePanel: { flexGrow: 0, width: 360 },
  panelContent: { gap: spacing.md },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
