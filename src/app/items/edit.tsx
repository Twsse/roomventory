import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import { createItem, getItem, updateItem, type Item } from '@/db/items-repository';
import { listRooms, type RoomSummary } from '@/db/rooms-repository';
import { parseTags } from '@/domain/tags';
import { formatLength, parseLength, type UnitSystem } from '@/domain/units';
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
} from '@/ui';

type Dimension = 'widthMm' | 'depthMm' | 'heightMm';

const dimensions: { key: Dimension; label: string }[] = [
  { key: 'widthMm', label: 'Width' },
  { key: 'depthMm', label: 'Depth' },
  { key: 'heightMm', label: 'Height' },
];

function lengthText(mm: number | null, units: UnitSystem): string {
  return mm === null ? '' : formatLength(mm, units);
}

/**
 * Reads a length field. Unchanged text keeps the stored value exactly, so saving without
 * edits never shifts a measurement through display rounding.
 */
function readLength(text: string, original: number | null, units: UnitSystem) {
  if (text.trim() === '') return { mm: null, valid: true };
  if (text === lengthText(original, units)) return { mm: original, valid: true };
  const mm = parseLength(text, units);
  return { mm, valid: mm !== null };
}

export default function EditItemScreen() {
  const db = useDb();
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
        setLengths({
          widthMm: lengthText(item.widthMm, units),
          depthMm: lengthText(item.depthMm, units),
          heightMm: lengthText(item.heightMm, units),
        });
      }
      setLoaded(true);
    })();
    return () => {
      active = false;
    };
    // Load once; a units change while editing should not reset the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id]);

  if (!loaded) return null;
  if (id !== null && !original) {
    return (
      <Screen scroll={false}>
        <Stack.Screen options={{ title: 'Edit furniture' }} />
        <EmptyState title="Furniture not found" message="It may have been deleted." />
      </Screen>
    );
  }

  const parsed = Object.fromEntries(
    dimensions.map(({ key }) => [key, readLength(lengths[key], original?.[key] ?? null, units)]),
  ) as Record<Dimension, { mm: number | null; valid: boolean }>;
  const nameError = name.trim() === '' ? 'Give it a name' : null;
  const valid = !nameError && dimensions.every(({ key }) => parsed[key].valid);
  const lengthHint = units === 'metric' ? 'e.g. 80 or 80 cm' : `e.g. 32 or 2' 8"`;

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
    };
    try {
      if (id === null) {
        const newId = await createItem(db, input);
        router.replace({ pathname: '/items/[id]', params: { id: newId } });
      } else {
        await updateItem(db, id, input);
        router.back();
      }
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
          Optional. {lengthHint}
        </AppText>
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
