import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { deleteAllData } from '@/db/backup';
import { useDb } from '@/db/database-provider';
import { listAllPhotoUris } from '@/db/photos-repository';
import { deleteUnreferencedPhotoFiles } from '@/features/photos/photo-storage';
import { AppText, Button, Card, confirmDestructive, showError } from '@/ui';

/**
 * Settings card to delete all rooms, furniture, layouts, lists and photos, e.g. after
 * exploring the sample home. The settings themselves are kept.
 */
export function StartOverCard() {
  const db = useDb();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function deleteEverything() {
    const confirmed = await confirmDestructive(
      'Delete everything?',
      'All rooms, layouts, furniture, lists and photos on this device are deleted. ' +
        'Export a backup first if you might want them back. This cannot be undone.',
      'Delete everything',
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      await deleteAllData(db);
      deleteUnreferencedPhotoFiles(await listAllPhotoUris(db));
      setDone(true);
    } catch (error) {
      showError('Could not delete everything', error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <AppText variant="heading">Start over</AppText>
      <AppText muted>
        Delete all rooms, layouts, furniture, lists and photos, for example after trying the sample
        home. Your settings stay.
      </AppText>
      <View style={styles.action}>
        <Button
          label="Delete everything"
          variant="danger"
          onPress={deleteEverything}
          disabled={busy}
        />
      </View>
      {done ? (
        <AppText variant="caption" muted>
          Everything was deleted. The app is empty again, and the sample home can be loaded from any
          tab.
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  action: { alignItems: 'flex-start' },
});
