import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import {
  createEntry,
  getEntry,
  getListFieldLabels,
  listLists,
  updateEntry,
  type ListSummary,
} from '@/db/lists-repository';
import { listRooms, type RoomSummary } from '@/db/rooms-repository';
import type { EntryField } from '@/domain/entry-fields';
import { useAsyncError } from '@/features/errors/use-async-error';
import {
  AppText,
  Button,
  Card,
  ChipSelect,
  EmptyState,
  IconButton,
  Screen,
  spacing,
  TextField,
  showError,
} from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

/** A field row being edited; `key` keeps React rows stable while rows are added/removed. */
type FieldRow = EntryField & { key: number };

export default function EditEntryScreen() {
  const db = useDb();
  const fail = useAsyncError();
  const params = useLocalSearchParams<{ id?: string; listId?: string }>();
  const id = params.id ? Number(params.id) : null;

  const [loaded, setLoaded] = useState(false);
  const [found, setFound] = useState(id === null);
  const [lists, setLists] = useState<ListSummary[]>([]);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [name, setName] = useState('');
  const [listId, setListId] = useState<number | null>(null);
  const [roomId, setRoomId] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [fields, setFields] = useState<FieldRow[]>([]);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const nextKey = useRef(0);

  function toRows(source: EntryField[]): FieldRow[] {
    return source.map((field) => ({ ...field, key: nextKey.current++ }));
  }

  function blankRows(labels: string[]): FieldRow[] {
    return toRows(labels.map((label) => ({ label, value: '' })));
  }

  useEffect(() => {
    let active = true;
    (async () => {
      const [listList, roomList, entry] = await Promise.all([
        listLists(db),
        listRooms(db),
        id === null ? Promise.resolve(null) : getEntry(db, id),
      ]);
      if (!active) return;
      setLists(listList);
      setRooms(roomList);
      if (entry) {
        setFound(true);
        setName(entry.name);
        setListId(entry.listId);
        setRoomId(entry.roomId);
        setNotes(entry.notes);
        setFields(toRows(entry.fields));
      } else if (id === null) {
        // A new entry starts with the fields its siblings use.
        const seedList = params.listId ? Number(params.listId) : (listList[0]?.id ?? null);
        const labels = seedList === null ? [] : await getListFieldLabels(db, seedList);
        if (!active) return;
        setListId(seedList);
        setFields(blankRows(labels.length > 0 ? labels : ['']));
      }
      setLoaded(true);
    })().catch(fail);
    return () => {
      active = false;
    };
    // Load once per entry; params.listId only seeds a new entry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id, fail]);

  if (!loaded) return null;
  if (!found || lists.length === 0) {
    return (
      <Screen scroll={false}>
        <Stack.Screen options={{ title: 'Entry' }} />
        <EmptyState
          icon={found ? 'list-outline' : 'help-circle-outline'}
          title={found ? 'No lists yet' : 'Entry not found'}
          message={found ? 'Create a list first.' : 'It may have been deleted.'}
        />
      </Screen>
    );
  }

  const nameError = name.trim() === '' ? 'Give the entry a name' : null;
  const fieldErrors = fields.map((field) =>
    field.label.trim() === '' && field.value.trim() !== '' ? 'Add a label' : null,
  );
  const valid = !nameError && listId !== null && fieldErrors.every((error) => error === null);

  function updateField(key: number, change: Partial<EntryField>) {
    setFields((current) =>
      current.map((field) => (field.key === key ? { ...field, ...change } : field)),
    );
  }

  async function changeList(newListId: number | null) {
    if (newListId === null) return;
    setListId(newListId);
    // While a new entry is still untouched, follow the chosen list's usual fields.
    if (id === null && fields.every((field) => field.value.trim() === '')) {
      const labels = await getListFieldLabels(db, newListId);
      setFields(blankRows(labels.length > 0 ? labels : ['']));
    }
  }

  async function save() {
    if (!valid || listId === null) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    const input = {
      listId,
      roomId,
      name,
      notes,
      fields: fields.map(({ label, value }) => ({ label, value })),
    };
    try {
      if (id === null) {
        const newId = await createEntry(db, input);
        router.replace({ pathname: '/entries/[id]', params: { id: newId } });
      } else {
        await updateEntry(db, id, input);
        router.back();
      }
    } catch (error) {
      showError('Could not save entry', error);
    } finally {
      setSaving(false);
    }
  }

  const listOptions = lists.map((list) => ({ value: list.id, label: list.name }));
  const roomOptions = [
    { value: null, label: 'No room' },
    ...rooms.map((room) => ({ value: room.id, label: room.name })),
  ];

  return (
    <Screen>
      <Stack.Screen options={{ title: id === null ? 'New entry' : 'Edit entry' }} />
      <Card>
        <TextField
          label="Name"
          placeholder="e.g. Living room TV"
          value={name}
          onChangeText={setName}
          error={showErrors ? nameError : null}
          autoFocus={id === null}
        />
        <AppText variant="label">List</AppText>
        <ChipSelect<number | null> options={listOptions} value={listId} onChange={changeList} />
        <AppText variant="label">Room</AppText>
        <ChipSelect<number | null> options={roomOptions} value={roomId} onChange={setRoomId} />
      </Card>
      <Card>
        <AppText variant="label">Details</AppText>
        <AppText variant="caption" muted>
          Any label and value, e.g. Model: LG C3, Base: E27, Size: 42 EU. Rows left empty are not
          saved.
        </AppText>
        {fields.map((field, index) => (
          <View key={field.key} style={styles.fieldRow}>
            <TextField
              containerStyle={styles.labelField}
              placeholder="Label"
              accessibilityLabel={`Field ${index + 1} label`}
              value={field.label}
              onChangeText={(label) => updateField(field.key, { label })}
              error={showErrors ? fieldErrors[index] : null}
            />
            <TextField
              containerStyle={styles.valueField}
              placeholder="Value"
              accessibilityLabel={`Field ${index + 1} value`}
              value={field.value}
              onChangeText={(value) => updateField(field.key, { value })}
            />
            <IconButton
              icon="close"
              label={`Remove field ${field.label || index + 1}`}
              onPress={() => setFields((current) => current.filter((f) => f.key !== field.key))}
            />
          </View>
        ))}
        <View style={styles.addField}>
          <Button
            label="Add field"
            variant="secondary"
            onPress={() => setFields((current) => [...current, ...blankRows([''])])}
          />
        </View>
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
        <Button label={id === null ? 'Add entry' : 'Save'} onPress={save} disabled={saving} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fieldRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  labelField: { flex: 2 },
  valueField: { flex: 3 },
  addField: { alignItems: 'flex-start' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
