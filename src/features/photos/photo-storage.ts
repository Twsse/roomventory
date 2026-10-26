import { Directory, File, Paths } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';

/**
 * Native photo storage: picked photos are copied into the app's document directory so they
 * survive the picker's cache being cleared. The database stores a path relative to the
 * document directory ("photos/…"), because iOS can move the app container between
 * launches. The web version is in photo-storage.web.ts.
 */

const FOLDER = 'photos';

function photoDirectory(): Directory {
  const directory = new Directory(Paths.document, FOLDER);
  directory.create({ idempotent: true, intermediates: true });
  return directory;
}

/** Copies a picked photo into app storage and returns the value to save in the database. */
export async function storePickedPhoto(asset: ImagePickerAsset): Promise<string> {
  const extension = asset.uri.split('.').pop()?.toLowerCase() || 'jpg';
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  await new File(asset.uri).copy(new File(photoDirectory(), name));
  return `${FOLDER}/${name}`;
}

/** Turns a stored photo value into a URI an <Image> can show. */
export function resolvePhotoUri(stored: string): string {
  return new File(Paths.document, stored).uri;
}

export function deletePhotoFile(stored: string): void {
  const file = new File(Paths.document, stored);
  if (file.exists) file.delete();
}

/** Deletes stored photo files that no database row points at any more. */
export function deleteUnreferencedPhotoFiles(referenced: Set<string>): void {
  for (const entry of photoDirectory().list()) {
    if (entry instanceof File && !referenced.has(`${FOLDER}/${entry.name}`)) entry.delete();
  }
}
