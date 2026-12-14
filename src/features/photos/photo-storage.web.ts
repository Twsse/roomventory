import type { ImagePickerAsset } from 'expo-image-picker';

/**
 * Web photo storage: browsers give no durable file system, so the photo is kept in the
 * database itself as a data URI. Deleting the row deletes the photo.
 */

export async function storePickedPhoto(asset: ImagePickerAsset): Promise<string> {
  if (asset.uri.startsWith('data:')) return asset.uri;
  if (!asset.base64) throw new Error('The picked photo could not be read');
  return `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`;
}

export function resolvePhotoUri(stored: string): string {
  return stored;
}

export function deletePhotoFile(_stored: string): void {}

export function deleteUnreferencedPhotoFiles(_referenced: Set<string>): void {}

/** Web already stores photos as data URIs, so backups use them as they are. */
export async function photoToDataUri(stored: string): Promise<string> {
  return stored;
}

export async function photoFromDataUri(dataUri: string): Promise<string> {
  return dataUri;
}
