import { useState } from 'react';
import { View } from 'react-native';

import {
  BackupError,
  createBackup,
  parseBackup,
  restoreBackup,
  type PhotoCodec,
} from '@/db/backup';
import { useDb } from '@/db/database-provider';
import { listAllPhotoUris } from '@/db/photos-repository';
import {
  deleteUnreferencedPhotoFiles,
  photoFromDataUri,
  photoToDataUri,
} from '@/features/photos/photo-storage';
import { useSettings } from '@/features/settings/settings-context';
import { AppText, Button, Card, confirmDestructive, spacing, useTheme } from '@/ui';

import { pickBackupFile, saveBackupFile } from './backup-file';

const photoCodec: PhotoCodec = { toDataUri: photoToDataUri, fromDataUri: photoFromDataUri };

type Status = { kind: 'busy' | 'done' | 'error'; message: string } | null;

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/** Settings card to export everything to a JSON file and restore from one. */
export function BackupCard() {
  const db = useDb();
  const colors = useTheme();
  const { reloadSettings } = useSettings();
  const [status, setStatus] = useState<Status>(null);
  const busy = status?.kind === 'busy';

  async function run(busyMessage: string, task: () => Promise<string | null>) {
    setStatus({ kind: 'busy', message: busyMessage });
    try {
      const message = await task();
      setStatus(message ? { kind: 'done', message } : null);
    } catch (error) {
      console.warn('Backup failed', error);
      const message =
        error instanceof BackupError
          ? error.message
          : `Something went wrong: ${error instanceof Error ? error.message : String(error)}`;
      setStatus({ kind: 'error', message });
    }
  }

  const exportBackup = () =>
    run('Preparing backup…', async () => {
      const backup = await createBackup(db, photoCodec);
      const date = backup.exportedAt.slice(0, 10);
      await saveBackupFile(`roomventory-backup-${date}.json`, JSON.stringify(backup));
      return 'Backup created.';
    });

  const importBackup = () =>
    run('Reading backup…', async () => {
      const text = await pickBackupFile();
      if (text === null) return null;
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        throw new BackupError('This file is not a Roomventory backup.');
      }
      const backup = parseBackup(json);
      const { tables } = backup;
      const date = backup.exportedAt ? ` from ${backup.exportedAt.slice(0, 10)}` : '';
      const confirmed = await confirmDestructive(
        'Restore backup?',
        `Everything on this device will be replaced by the backup${date}: ` +
          `${plural(tables.rooms.length, 'room')}, ${plural(tables.items.length, 'furniture item')} ` +
          `and ${plural(tables.lists.length, 'list')}. This cannot be undone.`,
        'Restore',
      );
      if (!confirmed) return null;
      setStatus({ kind: 'busy', message: 'Restoring…' });
      try {
        await restoreBackup(db, backup, photoCodec);
      } finally {
        // Removes the previous data's photos, or the new ones if the restore failed.
        deleteUnreferencedPhotoFiles(await listAllPhotoUris(db));
      }
      await reloadSettings();
      return `Restored ${plural(tables.rooms.length, 'room')}, ${plural(tables.items.length, 'furniture item')} and ${plural(tables.lists.length, 'list')}.`;
    });

  return (
    <Card>
      <AppText variant="heading">Backup</AppText>
      <AppText muted>
        Save all rooms, layouts, furniture, lists and photos to a file, or restore from one.
        Restoring replaces everything on this device.
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Button label="Export backup" onPress={exportBackup} disabled={busy} />
        <Button
          label="Restore from file"
          variant="secondary"
          onPress={importBackup}
          disabled={busy}
        />
      </View>
      {status ? (
        <AppText
          variant="caption"
          muted={status.kind === 'busy'}
          style={status.kind === 'error' ? { color: colors.danger } : undefined}>
          {status.message}
        </AppText>
      ) : null}
    </Card>
  );
}
