import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/**
 * Runs `load` whenever the screen gains focus, so lists refresh after returning from an
 * edit screen. `load` must be stable (wrap it in useCallback).
 */
export function useFocusQuery<T>(load: () => Promise<T>): {
  data: T | undefined;
  reload: () => Promise<void>;
} {
  const [data, setData] = useState<T>();

  const reload = useCallback(async () => {
    setData(await load());
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      load().then((result) => {
        if (active) setData(result);
      });
      return () => {
        active = false;
      };
    }, [load]),
  );

  return { data, reload };
}
