import { router, useLocalSearchParams } from 'expo-router';

import { EntryDetail } from '@/features/lists/entry-detail';
import { Screen } from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

export default function EntryScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  return (
    <Screen>
      <EntryDetail id={id} onDeleted={() => router.back()} standalone />
    </Screen>
  );
}
