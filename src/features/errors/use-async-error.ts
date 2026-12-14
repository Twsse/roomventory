import { useCallback, useState } from 'react';

/**
 * Error boundaries only see errors thrown while rendering. This returns a function to
 * pass a failed promise's error to: it is rethrown on the next render, so the screen's
 * error boundary shows it.
 */
export function useAsyncError(): (error: unknown) => void {
  const [error, setError] = useState<{ value: unknown }>();
  if (error) throw error.value instanceof Error ? error.value : new Error(String(error.value));
  return useCallback((value: unknown) => setError({ value }), []);
}
