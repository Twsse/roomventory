import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDb } from '@/db/database-provider';
import {
  deleteList,
  getList,
  listEntries,
  renameList,
  setListColor,
  type List,
} from '@/db/lists-repository';
import { defaultAccent, type AccentName } from '@/domain/colors';
import { useAsyncError } from '@/features/errors/use-async-error';
import {
  AccentPicker,
  AppText,
  Button,
  Card,
  confirmDestructive,
  EmptyState,
  MonogramTile,
  Screen,
  spacing,
  TextField,
  showError,
} from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

/** Name and colour of a list, and deleting it; kept off the list page so that stays on entries. */
export default function EditListScreen() {
  const db = useDb();
  const fail = useAsyncError();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [original, setOriginal] = useState<List | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [color, setColor] = useState<AccentName>(defaultAccent);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getList(db, id).then((list) => {
      if (!active) return;
      setOriginal(list);
      if (list) {
        setName(list.name);
        setColor(list.color);
      }
    }, fail);
    return () => {
      active = false;
    };
  }, [db, id, fail]);

  if (original === undefined) return null;
  if (original === null) {
    return (
      <Screen scroll={false}>
        <Stack.Screen options={{ title: 'Edit list' }} />
        <EmptyState
          icon="help-circle-outline"
          title="List not found"
          message="It may have been deleted."
        />
      </Screen>
    );
  }
  const list = original;
  const nameError = name.trim() === '' ? 'Give it a name' : null;

  async function save() {
    if (nameError) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    try {
      await renameList(db, list.id, name);
      await setListColor(db, list.id, color);
      router.back();
    } catch (error) {
      showError('Could not save list', error);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    const count = (await listEntries(db, { listId: list.id })).length;
    const confirmed = await confirmDestructive(
      `Delete ${list.name}?`,
      count === 0
        ? 'This cannot be undone.'
        : `Its ${count === 1 ? 'entry is' : `${count} entries are`} deleted too. This cannot be undone.`,
      'Delete',
    );
    if (!confirmed) return;
    await deleteList(db, list.id);
    router.dismissTo('/lists');
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Edit list' }} />
      <Card>
        <View style={styles.preview}>
          <MonogramTile name={name || list.name} color={color} size={48} />
          <TextField
            containerStyle={styles.grow}
            label="Name"
            value={name}
            onChangeText={setName}
            error={showErrors ? nameError : null}
          />
        </View>
      </Card>
      <Card>
        <AppText variant="label">Colour</AppText>
        <AccentPicker value={color} onChange={setColor} />
      </Card>
      <View style={styles.actions}>
        <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
        <Button label="Save" onPress={save} disabled={saving} />
      </View>
      <View style={styles.danger}>
        <Button label="Delete list" variant="danger" onPress={remove} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  grow: { flex: 1 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  danger: { alignItems: 'flex-start', marginTop: spacing.lg },
});
