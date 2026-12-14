import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAsyncError } from '@/features/errors/use-async-error';

/**
 * Runs `load` whenever the screen gains focus, so lists refresh after returning from an
 * edit screen. `load` must be stable (wrap it in useCallback).
 *
 * A failed load goes to the screen's error boundary instead of leaving it empty.
 */
export function useFocusQuery<T>(load: () => Promise<T>): {
  data: T | undefined;
  reload: () => Promise<void>;
} {
  const [data, setData] = useState<T>();
  const fail = useAsyncError();

  const reload = useCallback(async () => {
    try {
      setData(await load());
    } catch (error) {
      fail(error);
    }
  }, [load, fail]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      load().then(
        (result) => {
          if (active) setData(result);
        },
        (error) => {
          if (active) fail(error);
        },
      );
      return () => {
        active = false;
      };
    }, [load, fail]),
  );

  return { data, reload };
}
