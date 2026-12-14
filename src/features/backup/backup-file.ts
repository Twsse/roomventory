import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/**
 * Native backup files: exports are written to the cache and handed to the share sheet,
 * where they can be saved to Files/Drive or sent elsewhere. The web version downloads.
 */

export async function saveBackupFile(fileName: string, json: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(json);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'Save backup',
  });
}

/** Lets the user pick a backup file and returns its text, or null if cancelled. */
export async function pickBackupFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    // Android often labels .json files as generic binary data, so allow any file there.
    type: Platform.OS === 'android' ? '*/*' : 'application/json',
    copyToCacheDirectory: true,
  });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  return new File(asset.uri).text();
}
