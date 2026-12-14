import { router, useLocalSearchParams } from 'expo-router';

import { ItemDetail } from '@/features/items/item-detail';
import { Screen } from '@/ui';

export { ScreenErrorBoundary as ErrorBoundary } from '@/features/errors/error-boundaries';

export default function ItemScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  return (
    <Screen>
      <ItemDetail id={id} onDeleted={() => router.back()} standalone />
    </Screen>
  );
}
