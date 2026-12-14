import { router, type ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';

import { ErrorState } from '@/ui';

/** Error details help while developing; users get the plain message only. */
function detailFor(error: Error): string | undefined {
  return __DEV__ ? error.message : undefined;
}

function useLogged(error: Error) {
  useEffect(() => {
    console.error('Screen failed', error);
  }, [error]);
}

/**
 * Shown in place of a screen that crashed or could not load its data. The header and tab
 * bar stay, so the rest of the app can still be used. Export it from a route file as
 * `ErrorBoundary`.
 */
export function ScreenErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useLogged(error);
  return (
    <ErrorState
      title="This screen ran into a problem"
      message="Your data is safe. Try again, or go back and carry on elsewhere."
      detail={detailFor(error)}
      primary={{ label: 'Try again', onPress: retry }}
      secondary={{
        label: 'Go back',
        onPress: () => (router.canGoBack() ? router.back() : router.replace('/')),
      }}
    />
  );
}

/** Last resort for the whole app, e.g. when the database could not be opened. */
export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useLogged(error);
  return (
    <ErrorState
      title="Roomventory could not start"
      message="Something went wrong while opening your data. Nothing has been deleted. Try again, or restart the app."
      detail={detailFor(error)}
      primary={{ label: 'Try again', onPress: retry }}
    />
  );
}
