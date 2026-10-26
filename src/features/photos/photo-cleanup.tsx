import { useEffect } from 'react';

import { useDb } from '@/db/database-provider';
import { listAllPhotoUris } from '@/db/photos-repository';

import { deleteUnreferencedPhotoFiles } from './photo-storage';

/**
 * Deleting furniture, entries or lists removes their photo rows via ON DELETE CASCADE but
 * not the files. This removes such leftover files once per app start.
 */
export function PhotoCleanup() {
  const db = useDb();
  useEffect(() => {
    listAllPhotoUris(db)
      .then(deleteUnreferencedPhotoFiles)
      .catch((error) => console.warn('Photo cleanup failed', error));
  }, [db]);
  return null;
}
