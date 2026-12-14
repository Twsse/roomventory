import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import {
  deleteRoom,
  getRoom,
  renameRoom,
  setRoomColor,
  setRoomFloor,
  setRoomSize,
  type Room,
} from '@/db/rooms-repository';
import { defaultAccent, type AccentName } from '@/domain/colors';
import type { FloorKind } from '@/domain/floors';
import { lengthHint, lengthText, readLength } from '@/domain/units';
import { useAsyncError } from '@/features/errors/use-async-error';
import { FloorPicker } from '@/features/planner/floor-picker';
import { useSettings } from '@/features/settings/settings-context';
import {
  AccentPicker,
  AppText,
  Button,
  Card,
  confirmDestructive,
  EmptyState,
  Screen,
  spacing,
  TextField,
  showError,
} from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

/** Name, colour, size and floor of a room, and deleting it. */
export default function EditRoomScreen() {
  const db = useDb();
  const fail = useAsyncError();
  const { settings } = useSettings();
  const units = settings.units;
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [original, setOriginal] = useState<Room | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [color, setColor] = useState<AccentName>(defaultAccent);
  const [floor, setFloor] = useState<FloorKind>('plain');
  const [width, setWidth] = useState('');
  const [length, setLength] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getRoom(db, id).then((room) => {
      if (!active) return;
      setOriginal(room);
      if (room) {
        setName(room.name);
        setColor(room.color);
        setFloor(room.floor);
        setWidth(lengthText(room.widthMm, units));
        setLength(lengthText(room.lengthMm, units));
      }
    }, fail);
    return () => {
      active = false;
    };
    // Load once; a units change while editing should not reset the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id, fail]);

  if (original === undefined) return null;
  if (original === null) {
    return (
      <Screen scroll={false}>
        <Stack.Screen options={{ title: 'Edit room' }} />
        <EmptyState
          icon="help-circle-outline"
          title="Room not found"
          message="It may have been deleted."
        />
      </Screen>
    );
  }
  const room = original;
  const nameError = name.trim() === '' ? 'Give it a name' : null;
  const parsedWidth = readLength(width, room.widthMm, units);
  const parsedLength = readLength(length, room.lengthMm, units);
  const sizeError = (parsed: { mm: number | null; valid: boolean }) =>
    showErrors && (!parsed.valid || parsed.mm === 0) ? 'Not a valid length' : null;

  async function save() {
    const sizesValid = [parsedWidth, parsedLength].every((p) => p.valid && p.mm !== 0);
    if (nameError || !sizesValid) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    try {
      await renameRoom(db, room.id, name);
      await setRoomColor(db, room.id, color);
      await setRoomFloor(db, room.id, floor);
      await setRoomSize(db, room.id, parsedWidth.mm, parsedLength.mm);
      router.back();
    } catch (error) {
      showError('Could not save room', error);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    const confirmed = await confirmDestructive(
      `Delete ${room.name}?`,
      'Its layouts are deleted too. Furniture and list entries in this room are kept, without a room.',
      'Delete',
    );
    if (!confirmed) return;
    await deleteRoom(db, room.id);
    router.dismissTo('/planner');
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Edit room' }} />
      <Card>
        <TextField
          label="Name"
          value={name}
          onChangeText={setName}
          error={showErrors ? nameError : null}
        />
      </Card>
      <Card>
        <AppText variant="label">Colour</AppText>
        <AccentPicker value={color} onChange={setColor} />
      </Card>
      <Card>
        <AppText variant="label">Size</AppText>
        <View style={styles.row}>
          <TextField
            containerStyle={styles.grow}
            label="Width"
            value={width}
            onChangeText={setWidth}
            error={sizeError(parsedWidth)}
            keyboardType="numbers-and-punctuation"
          />
          <TextField
            containerStyle={styles.grow}
            label="Length"
            value={length}
            onChangeText={setLength}
            error={sizeError(parsedLength)}
            keyboardType="numbers-and-punctuation"
          />
        </View>
        <AppText variant="caption" muted>
          Width runs left to right on the plan, length top to bottom. {lengthHint(units)}
        </AppText>
      </Card>
      <Card>
        <AppText variant="label">Floor</AppText>
        <FloorPicker value={floor} onChange={setFloor} />
        <AppText variant="caption" muted>
          Shown under every layout of this room. Wood planks run along the longer wall.
        </AppText>
      </Card>
      <View style={styles.actions}>
        <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
        <Button label="Save" onPress={save} disabled={saving} />
      </View>
      <View style={styles.danger}>
        <Button label="Delete room" variant="danger" onPress={remove} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  grow: { flex: 1 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  danger: { alignItems: 'flex-start', marginTop: spacing.lg },
});
