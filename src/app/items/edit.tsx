import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { createItem, getItem, updateItem, type Item } from '@/db/items-repository';
import { listRooms, type RoomSummary } from '@/db/rooms-repository';
import type { PieceType } from '@/domain/piece-types';
import type { FootprintShape } from '@/domain/planner';
import { parseTags } from '@/domain/tags';
import { lengthHint, lengthText, readLength } from '@/domain/units';
import { useAsyncError } from '@/features/errors/use-async-error';
import { OverlapPicker } from '@/features/planner/overlap-picker';
import { PieceTypePicker } from '@/features/planner/piece-type-picker';
import { ShapePicker } from '@/features/planner/shape-picker';
import { useSettings } from '@/features/settings/settings-context';
import {
  AppText,
  Button,
  Card,
  ChipSelect,
  EmptyState,
  Screen,
  spacing,
  TextField,
  useBreakpoint,
  showError,
} from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

type Dimension = 'widthMm' | 'depthMm' | 'heightMm';

const dimensions: { key: Dimension; label: string }[] = [
  { key: 'widthMm', label: 'Width' },
  { key: 'depthMm', label: 'Depth' },
  { key: 'heightMm', label: 'Height' },
];

export default function EditItemScreen() {
  const db = useDb();
  const fail = useAsyncError();
  const { settings } = useSettings();
  const units = settings.units;
  const wide = useBreakpoint() !== 'phone';
  const params = useLocalSearchParams<{ id?: string; roomId?: string }>();
  const id = params.id ? Number(params.id) : null;

  const [loaded, setLoaded] = useState(false);
  const [original, setOriginal] = useState<Item | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [name, setName] = useState('');
  const [roomId, setRoomId] = useState<number | null>(params.roomId ? Number(params.roomId) : null);
  const [locationDetail, setLocationDetail] = useState('');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [canOverlap, setCanOverlap] = useState(false);
  const [floorCovering, setFloorCovering] = useState(false);
  const [onTop, setOnTop] = useState(false);
  const [pieceType, setPieceType] = useState<PieceType | null>(null);
  const [shape, setShape] = useState<FootprintShape>('rect');
  const [extraWidth, setExtraWidth] = useState('');
  const [extraDepth, setExtraDepth] = useState('');
  const [lengths, setLengths] = useState<Record<Dimension, string>>({
    widthMm: '',
    depthMm: '',
    heightMm: '',
  });
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const [roomList, item] = await Promise.all([
        listRooms(db),
        id === null ? Promise.resolve(null) : getItem(db, id),
      ]);
      if (!active) return;
      setRooms(roomList);
      if (item) {
        setOriginal(item);
        setName(item.name);
        setRoomId(item.roomId);
        setLocationDetail(item.locationDetail);
        setTags(item.tags.join(', '));
        setNotes(item.notes);
        setCanOverlap(item.canOverlap);
        setFloorCovering(item.floorCovering);
        setOnTop(item.onTop);
        setPieceType(item.pieceType);
        setShape(item.shape);
        setExtraWidth(lengthText(item.extraWidthMm, units));
        setExtraDepth(lengthText(item.extraDepthMm, units));
        setLengths({
          widthMm: lengthText(item.widthMm, units),
          depthMm: lengthText(item.depthMm, units),
          heightMm: lengthText(item.heightMm, units),
        });
      }
      setLoaded(true);
    })().catch(fail);
    return () => {
      active = false;
    };
    // Load once; a units change while editing should not reset the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id, fail]);

  if (!loaded) return null;
  if (id !== null && !original) {
    return (
      <Screen scroll={false}>
        <Stack.Screen options={{ title: 'Edit furniture' }} />
        <EmptyState
          icon="help-circle-outline"
          title="Furniture not found"
          message="It may have been deleted."
        />
      </Screen>
    );
  }

  const parsed = Object.fromEntries(
    dimensions.map(({ key }) => [key, readLength(lengths[key], original?.[key] ?? null, units)]),
  ) as Record<Dimension, { mm: number | null; valid: boolean }>;
  const nameError = name.trim() === '' ? 'Give it a name' : null;
  const isL = shape === 'l-left' || shape === 'l-right';
  const parsedExtra = {
    width: readLength(extraWidth, original?.extraWidthMm ?? null, units),
    depth: readLength(extraDepth, original?.extraDepthMm ?? null, units),
  };
  const extraValid = (p: { mm: number | null; valid: boolean }) => !isL || (p.valid && p.mm !== 0);
  const valid =
    !nameError &&
    extraValid(parsedExtra.width) &&
    extraValid(parsedExtra.depth) &&
    dimensions.every(({ key }) => parsed[key].valid);

  async function save() {
    if (!valid) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    const input = {
      roomId,
      name,
      locationDetail,
      notes,
      tags: parseTags(tags),
      widthMm: parsed.widthMm.mm,
      depthMm: parsed.depthMm.mm,
      heightMm: parsed.heightMm.mm,
      canOverlap,
      floorCovering,
      onTop,
      pieceType,
      shape,
      extraWidthMm: isL ? parsedExtra.width.mm : null,
      extraDepthMm: isL ? parsedExtra.depth.mm : null,
    };
    try {
      if (id === null) {
        const newId = await createItem(db, input);
        router.replace({ pathname: '/items/[id]', params: { id: newId } });
      } else {
        await updateItem(db, id, input);
        router.back();
      }
    } catch (error) {
      showError('Could not save furniture', error);
    } finally {
      setSaving(false);
    }
  }

  const roomOptions = [
    { value: null, label: 'No room' },
    ...rooms.map((room) => ({ value: room.id, label: room.name })),
  ];

  return (
    <Screen>
      <Stack.Screen options={{ title: id === null ? 'New furniture' : 'Edit furniture' }} />
      <Card>
        <TextField
          label="Name"
          placeholder="e.g. Sofa or Bookshelf"
          value={name}
          onChangeText={setName}
          error={showErrors ? nameError : null}
          autoFocus={id === null}
        />
      </Card>
      <Card>
        <AppText variant="label">Room</AppText>
        <ChipSelect<number | null> options={roomOptions} value={roomId} onChange={setRoomId} />
        <View style={wide ? styles.row : styles.column}>
          <TextField
            containerStyle={wide ? styles.grow : undefined}
            label="Location in room"
            placeholder="e.g. Top shelf of the wardrobe"
            value={locationDetail}
            onChangeText={setLocationDetail}
          />
          <TextField
            containerStyle={wide ? styles.grow : undefined}
            label="Tags"
            placeholder="e.g. winter, spare"
            hint="Separate tags with commas"
            value={tags}
            onChangeText={setTags}
          />
        </View>
      </Card>
      <Card>
        <AppText variant="label">Measurements</AppText>
        <View style={styles.row}>
          {dimensions.map(({ key, label }) => (
            <TextField
              key={key}
              containerStyle={styles.grow}
              label={label}
              value={lengths[key]}
              onChangeText={(text) => setLengths((current) => ({ ...current, [key]: text }))}
              error={showErrors && !parsed[key].valid ? 'Not a valid length' : null}
              keyboardType="numbers-and-punctuation"
            />
          ))}
        </View>
        <AppText variant="caption" muted>
          Optional. {lengthHint(units)}
        </AppText>
        <ShapePicker value={shape} onChange={setShape} />
        {isL ? (
          <>
            <View style={styles.row}>
              <TextField
                containerStyle={styles.grow}
                label="Extra part width"
                value={extraWidth}
                onChangeText={setExtraWidth}
                error={showErrors && !extraValid(parsedExtra.width) ? 'Not a valid length' : null}
                keyboardType="numbers-and-punctuation"
              />
              <TextField
                containerStyle={styles.grow}
                label="Extra part depth"
                value={extraDepth}
                onChangeText={setExtraDepth}
                error={showErrors && !extraValid(parsedExtra.depth) ? 'Not a valid length' : null}
                keyboardType="numbers-and-punctuation"
              />
            </View>
            <AppText variant="caption" muted>
              The part sticking out from the front, like a chaise. Width and depth above are the
              main body. Empty: 60% of the depth.
            </AppText>
          </>
        ) : null}
      </Card>
      <Card>
        <PieceTypePicker value={pieceType} name={name} onChange={setPieceType} />
        <OverlapPicker
          value={{ canOverlap, floorCovering, onTop }}
          onChange={(next) => {
            setCanOverlap(next.canOverlap);
            setFloorCovering(next.floorCovering);
            setOnTop(next.onTop);
          }}
        />
      </Card>
      <Card>
        <TextField
          label="Notes"
          placeholder="Anything worth remembering"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </Card>
      <View style={styles.actions}>
        <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
        <Button label={id === null ? 'Add furniture' : 'Save'} onPress={save} disabled={saving} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  column: { gap: spacing.sm },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
