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

/**
 * On the web the database lives in the browser's storage, which only one tab can open at a
 * time; a second tab fails with this error from the storage API.
 */
export function isOpenInAnotherTab(error: Error): boolean {
  return /createSyncAccessHandle|Access Handles cannot be created/.test(error.message);
}

/** Last resort for the whole app, e.g. when the database could not be opened. */
export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useLogged(error);
  if (isOpenInAnotherTab(error)) {
    return (
      <ErrorState
        title="Roomventory is open in another tab"
        message="Your data can only be open in one tab at a time. Close the other tab, then reload this one."
        // A reload rather than `retry`: after the failed open, the tab's database worker is
        // left unusable and only a fresh page can open the data.
        primary={{ label: 'Reload', onPress: () => window.location.reload() }}
      />
    );
  }
  return (
    <ErrorState
      title="Roomventory could not start"
      message="Something went wrong while opening your data. Nothing has been deleted. Try again, or restart the app."
      detail={detailFor(error)}
      primary={{ label: 'Try again', onPress: retry }}
    />
  );
}
