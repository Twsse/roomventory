import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { listItems } from '@/db/items-repository';
import {
  addPiece,
  deleteLayout,
  deletePiece,
  duplicateLayout,
  getLayout,
  listPieces,
  renameLayout,
  savePieceAsItem,
  updatePiece,
  type Layout,
  type LayoutPiece,
  type PieceInput,
} from '@/db/layouts-repository';
import { getRoom } from '@/db/rooms-repository';
import { useFocusQuery } from '@/db/use-focus-query';
import { layoutWarnings } from '@/domain/geometry';
import { clampToRoom, gridFor, snapToGrid, type RoomSize } from '@/domain/planner';
import { formatDimensions, formatLength } from '@/domain/units';
import { AddPieceForm } from '@/features/planner/add-piece-form';
import { LayoutCanvas } from '@/features/planner/layout-canvas';
import { PieceEditor } from '@/features/planner/piece-editor';
import { PlacementTray } from '@/features/planner/placement-tray';
import { WarningsCard } from '@/features/planner/warnings-card';
import { useSettings } from '@/features/settings/settings-context';
import {
  AppText,
  Button,
  Card,
  confirmDestructive,
  EmptyState,
  InlineInput,
  keyboardAwareScrollProps,
  radius,
  Screen,
  SegmentedControl,
  spacing,
  useBreakpoint,
  useTheme,
} from '@/ui';

type Loaded = { layout: Layout | null; roomName: string; size: RoomSize | null };

export default function LayoutEditorScreen() {
  const db = useDb();
  const colors = useTheme();
  const { settings } = useSettings();
  const units = settings.units;
  const wide = useBreakpoint() !== 'phone';
  const id = Number(useLocalSearchParams<{ id: string }>().id);

  const [data, setData] = useState<Loaded>();
  const [pieces, setPieces] = useState<LayoutPiece[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [snap, setSnap] = useState<'on' | 'off'>('on');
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
        const loadedPieces = layout ? await listPieces(db, id) : [];
        if (!active) return;
        const size =
          room?.widthMm && room.lengthMm
            ? { widthMm: room.widthMm, lengthMm: room.lengthMm }
            : null;
        setData({ layout, roomName: room?.name ?? '', size });
        setPieces(loadedPieces);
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
            title="Set the room size first"
            message={`Open ${data.roomName} and enter its width and length to plan this layout.`}
          />
        ) : (
          <EmptyState title="Layout not found" message="It may have been deleted." />
        )}
      </Screen>
    );
  }

  const grid = gridFor(units);
  const selected = pieces.find((piece) => piece.id === selectedId) ?? null;
  const warnings = layoutWarnings(pieces, size);
  const selectedWarnings = selected
    ? warnings.filter((warning) => warning.pieceIds.some((id) => id === selected.id))
    : warnings;
  const warningsCard = (
    <WarningsCard
      warnings={selectedWarnings}
      pieces={pieces}
      selectedId={selectedId}
      onSelect={setSelectedId}
    />
  );

  // Every change is saved straight away; the canvas shows it before the write finishes.
  async function savePiece(next: LayoutPiece) {
    setPieces((current) => current.map((piece) => (piece.id === next.id ? next : piece)));
    await updatePiece(db, next);
  }

  async function removePiece(piece: LayoutPiece) {
    setSelectedId(null);
    setPieces((current) => current.filter((p) => p.id !== piece.id));
    await deletePiece(db, piece);
  }

  /** Saves a new piece at `piece`'s position (snapped if snapping is on) and selects it. */
  async function insert(piece: PieceInput) {
    const centre = clampToRoom(
      snap === 'on' ? snapToGrid(piece, grid.stepMm) : { x: piece.xMm, y: piece.yMm },
      size!,
    );
    const placed = { ...piece, xMm: centre.x, yMm: centre.y };
    const pieceId = await addPiece(db, layout!.id, placed);
    setPieces((current) => [...current, { ...placed, id: pieceId, layoutId: layout!.id }]);
    setSelectedId(pieceId);
  }

  /** Adds a piece in the middle of the room. */
  function place(input: {
    itemId: number | null;
    label: string;
    widthMm: number;
    depthMm: number;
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

  const panel = selected ? (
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
        onClose={() => setSelectedId(null)}
        onEditItem={editItem}
        onSaveToFurniture={() => saveToFurniture(selected)}
      />
    </>
  ) : (
    <>
      <AppText variant="caption" muted>
        Tap a piece to select it, drag to move it. Changes save automatically.
      </AppText>
      {pieces.length > 0 ? warningsCard : null}
      <PlacementTray
        roomName={data.roomName}
        roomItems={roomItems}
        otherItems={otherItems}
        placedCounts={placedCounts}
        room={size}
        units={units}
        onPlace={(item) =>
          place({ itemId: item.id, label: item.name, widthMm: item.widthMm, depthMm: item.depthMm })
        }
        onAddSize={(item) => editItem(item.id)}
      />
      <AddPieceForm
        units={units}
        room={size}
        onAdd={(input) => place({ ...input, itemId: null })}
      />
      <Card>
        <AppText variant="heading">Layout</AppText>
        <InlineInput value={layout.name} buttonLabel="Rename" onSubmit={rename} />
        <AppText variant="label">Snap to grid ({formatLength(grid.stepMm, units)})</AppText>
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
      </Card>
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
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            ]}>
            <LayoutCanvas
              room={size}
              pieces={pieces}
              selectedId={selectedId}
              grid={grid}
              snap={snap === 'on'}
              onSelect={setSelectedId}
              onMove={savePiece}
            />
          </View>
          <AppText variant="caption" muted>
            {data.roomName} · {formatDimensions(size.widthMm, size.lengthMm, units)}
          </AppText>
        </View>
        <ScrollView
          {...keyboardAwareScrollProps}
          style={wide ? styles.sidePanel : styles.bottomPanel}
          contentContainerStyle={styles.panelContent}>
          {panel}
        </ScrollView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
